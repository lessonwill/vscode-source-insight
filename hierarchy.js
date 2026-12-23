'use strict';
// Keep language-service objects in the extension host. Only opaque row ids go to the view.
module.exports = function hierarchy(v, ctx, emit, open, reschedule, scan=()=>[]) {
  const run=v.commands.executeCommand;
  const valid=x=>x && ['file','vscode-remote','untitled'].includes(x.scheme);
  const fn=s=>[v.SymbolKind.Function,v.SymbolKind.Method,v.SymbolKind.Constructor].includes(s.kind);
  const plain=s=>s.split('(')[0].split('::').pop().trim();
  const key=x=>x.uri.toString()+'#'+x.pos.line+':'+x.pos.character;
  const path=u=>v.workspace.asRelativePath(u,true);
  const leaf=u=>u.path.split('/').pop();
  let mode=ctx.workspaceState.get('si.direction','in');
  let pinned=false, latest, anchor, signature='', root, nextId=0, generation=0;
  const nodes=new Map();
  const info=()=>({mode,pinned});
  const call=async(id,...args)=>{
    try{return await run(id,...args)||[]}catch{return []}
  };
  function publish(){
    const rows=[];
    function visit(n,depth){
      const loc=n.sites[0] || n;
      rows.push({id:n.id,name:n.name,detail:n.detail||'',file:leaf(n.uri),path:path(n.uri),
        line:n.pos.line+1,sites:n.sites.length,siteFile:leaf(loc.uri),siteLine:loc.pos.line+1,
        depth,expanded:n.expanded,loading:n.loading,cycle:n.cycle,local:n.local,
        leaf:n.cycle || (n.children!==undefined && !n.children.length)});
      if(n.expanded)n.children?.forEach(c=>visit(c,depth+1));
    }
    if(root)visit(root,0);
    emit({tree:true,...info(),rows});
  }
  function create(item,parent,sites=[]){
    const n={...item,id:++nextId,parent,expanded:false,loading:false,sites,cycle:false};
    for(let a=parent;a;a=a.parent)if(key(a)===key(n)){n.cycle=true;break}
    nodes.set(n.id,n);
    return n;
  }
  function fromService(item){
    return {name:item.name.split('(')[0],detail:item.name+' '+(item.detail||''),uri:item.uri,pos:item.selectionRange.start,item,local:false};
  }
  function candidate(doc,p,symbols){
    const funcs=coveredFunctions(doc,symbols);
    const range=doc.getWordRangeAtPosition(p,/[a-zA-Z_]\w*/);
    const word=range?doc.getText(range):'';
    const owner=funcs.filter(s=>s.pos.line<=p.line && s.end>=p.line).at(-1);
    const atName=word && owner && plain(owner.name)===word && owner.pos.line===p.line;
    const isCall=word && !/^(if|switch|while|for|sizeof|catch|return|static_cast|dynamic_cast|reinterpret_cast|alignof)$/.test(word)
      && /^\s*\(/.test(doc.lineAt(p.line).text.slice(range.end.character));
    if(!owner && !word)return;
    const chosen=atName || isCall || !owner;
    const name=chosen?word:plain(owner.name);
    const pos=chosen?range.start:owner.pos;
    const col=doc.lineAt(pos.line).text.indexOf(name,pos.character);
    return {uri:doc.uri,pos:col<0?pos:new v.Position(pos.line,col),name,funcs,doc,version:doc.version};
  }
  const supplemental=new WeakMap();
  function coveredFunctions(doc,symbols){
    const known=symbols.filter(fn);
    let saved=supplemental.get(doc);
    if(!saved || saved.version!==doc.version){
      saved={version:doc.version,funcs:scan(doc).filter(fn)};
      supplemental.set(doc,saved);
    }
    const lines=new Set(known.map(s=>s.pos.line));
    return known.concat(saved.funcs.filter(s=>!lines.has(s.pos.line))).sort((a,b)=>a.pos.line-b.pos.line);
  }
  // A document-only approximation for unindexed C/C++. Ignore comments and quoted literals.
  function localGraph(source){
    if(source.graph)return source.graph;
    const {doc,funcs,uri}=source;
    const graph=source.graph={defs:[],edges:[]};
    if(!['c','cpp','objective-c','objective-cpp','cuda-cpp'].includes(doc.languageId) || doc.lineCount>40000)return graph;
    const text=doc.getText().replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g,m=>m.replace(/[^\n\r]/g,' '));
    for(let i=0;i<funcs.length;i++){
      const s=funcs[i];
      const name=plain(s.name);
      const col=doc.lineAt(s.pos.line).text.indexOf(name,s.pos.character);
      if(col<0)continue;
      const pos=new v.Position(s.pos.line,col);
      const start=doc.offsetAt(pos);
      let end=doc.offsetAt(doc.lineAt(Math.min(s.end,doc.lineCount-1)).range.end);
      const next=funcs[i+1];
      if(next && next.pos.line>s.pos.line)end=Math.min(end,doc.offsetAt(next.pos));
      const body=text.indexOf('{',start);
      if(body<0 || body>=end || text.slice(start,body).includes(';'))continue;
      let level=1;
      for(let k=body+1;k<end;k++){
        if(text[k]==='{')level++;
        if(text[k]==='}' && --level===0){end=k+1;break}
      }
      graph.defs.push({uri,name,pos,body,end});
    }
    const names=new Map();
    for(const d of graph.defs) names.set(d.name,names.has(d.name)?null:d);
    for(const d of graph.defs){
      const body=text.slice(d.body,d.end);
      for(const m of body.matchAll(/\b([A-Za-z_]\w*)\s*\(/g)){
        const to=names.get(m[1]);
        if(to)graph.edges.push({from:d,to,site:{uri,pos:doc.positionAt(d.body+m.index)}});
      }
    }
    return graph;
  }
  // If the C++ call hierarchy has no edges, map actual symbol references to enclosing functions.
  async function callersByReference(n,g){
    const refs=await call('vscode.executeReferenceProvider',n.uri,n.pos);
    if(g!==generation || !refs.length)return [];
    const result=[],docs=new Map();
    for(const r of refs){
      if(g!==generation)return [];
      if(!valid(r.uri) || !r.range || !/\.(c|cc|cpp|cxx|h|hpp|hxx|hh|inl|cu|m|mm)$/i.test(r.uri.path))continue;
      const source=r.uri.toString();
      if(!docs.has(source)){
        if(docs.size>=40)continue;
        const d=source===anchor.uri.toString()?anchor.doc:await v.workspace.openTextDocument(r.uri).then(x=>x,()=>null);
        if(g!==generation)return [];
        if(!d || d.lineCount>40000){docs.set(source,null);continue}
        const local=source===anchor.uri.toString()?anchor:{uri:r.uri,doc:d,funcs:coveredFunctions(d,[])};
        docs.set(source,{d,defs:localGraph(local).defs});
      }
      const cached=docs.get(source);
      if(!cached)continue;
      const {d,defs}=cached;
      const pos=r.range.start,offset=d.offsetAt(pos);
      if(!/^\s*\(/.test(d.lineAt(pos.line).text.slice(r.range.end.character)))continue;
      const owner=defs.find(x=>x.body<offset && x.end>offset);
      if(owner)result.push({item:{...owner,local:true},sites:[{uri:r.uri,pos}]});
    }
    return result;
  }
  function group(edges){
    const groups=new Map();
    for(const {item,sites} of edges){
      const id=key(item);
      if(!groups.has(id))groups.set(id,{item,sites:[]});
      const entry=groups.get(id);
      entry.sites.push(...sites);
    }
    return [...groups.values()].sort((a,b)=>a.item.name.localeCompare(b.item.name));
  }
  async function expand(n){
    if(n.cycle || n.loading || n.children)return;
    const g=generation, incoming=mode==='in';
    n.loading=true;n.expanded=true;publish();
    try{
      let item=n.item;
      if(!item){
        const at=plain(n.name).length>1?new v.Position(n.pos.line,n.pos.character+1):n.pos;
        const prepared=await call('vscode.prepareCallHierarchy',n.uri,at);
        if(g!==generation)return;
        item=prepared.find(x=>valid(x.uri) && fn(x) && plain(x.name)===plain(n.name))
          || prepared.find(x=>valid(x.uri) && fn(x));
        if(item)Object.assign(n,fromService(item));
      }
      let edges=[];
      if(item){
        const result=await call(incoming?'vscode.provideIncomingCalls':'vscode.provideOutgoingCalls',item);
        if(g!==generation)return;
        for(const c of result){
          const other=incoming?c.from:c.to;
          if(!valid(other?.uri) || !other.selectionRange)continue;
          const sites=(c.fromRanges||[]).map(r=>({uri:incoming?other.uri:item.uri,pos:r.start}));
          edges.push({item:fromService(other),sites});
        }
      }
      if(!edges.length && incoming && v.workspace.isTrusted && anchor && ['c','cpp','objective-c','objective-cpp','cuda-cpp'].includes(anchor.doc.languageId)){
        edges=await callersByReference(n,g);
        if(g!==generation)return;
      }
      if(!edges.length && anchor && n.uri.toString()===anchor.uri.toString() && !anchor.doc.isClosed && anchor.version===anchor.doc.version){
        const graph=localGraph(anchor);
        const matches=graph.defs.filter(x=>x.name===plain(n.name));
        const def=matches.find(x=>x.pos.line===n.pos.line) || (matches.length===1?matches[0]:undefined);
        if(def){
          if(!item){n.pos=def.pos;n.local=true}
          edges=graph.edges.filter(e=>(incoming?e.to:e.from)===def)
            .map(e=>({item:{...(incoming?e.from:e.to),local:true},sites:[e.site]}));
          if(edges.length)n.local=true;
        }else if(!item)n.local=true;
      }
      if(g!==generation)return;
      n.children=group(edges).map(e=>create(e.item,n,e.sites));
    }catch(err){
      console.warn('SI hierarchy',err.message);
      if(g===generation){n.children=[];n.local=true}
    }finally{
      if(g===generation){n.loading=false;publish()}
    }
  }
  function rebuild(source,force=false){
    const sig=source?key(source)+'#'+source.version+'#'+mode:'';
    if(!force && sig===signature && root && !(root.local && source.funcs.length!==anchor.funcs.length))return;
    signature=sig;anchor=source;generation++;nodes.clear();
    root=source && mode!=='refs'?create({uri:source.uri,pos:source.pos,name:source.name}):null;
    if(root)void expand(root);else publish();
  }
  function update(doc,p,symbols){
    latest=doc?candidate(doc,p,symbols):undefined;
    if(!pinned && mode!=='refs')rebuild(latest);
  }
  async function handle(msg){
    switch(msg.kind){
      case 'direction':
        if(!['in','out','refs'].includes(msg.value))break;
        if(mode===msg.value){publish();break}
        mode=msg.value;
        if(mode==='refs')pinned=false;
        rebuild(pinned?anchor:latest,true);
        void ctx.workspaceState.update('si.direction',mode);
        reschedule();break;
      case 'pinTree':
        if(!root)break;
        pinned=!pinned;
        if(!pinned)rebuild(latest);
        publish();break;
      case 'reloadTree':
        if(mode==='refs'){reschedule();break}
        rebuild(pinned?anchor:latest,true);break;
      case 'expandTree':{
        const n=nodes.get(msg.index);
        if(!n || n.cycle)break;
        if(!n.children && !n.loading)await expand(n);
        else{n.expanded=!n.expanded;publish()}
        break;
      }
      case 'jumpTree':{
        const n=nodes.get(msg.index);
        if(!n)break;
        const site=Number.isInteger(msg.site)?n.sites[msg.site]:null;
        if(!pinned){pinned=true;publish()}
        await open(site||n);
        break;
      }
    }
  }
  return {update,publish,handle,refs:()=>mode==='refs'};
};
