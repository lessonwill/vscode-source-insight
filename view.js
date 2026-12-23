'use strict';
const host=acquireVsCodeApi();
const send=(kind,index)=>host.postMessage({kind,index});
const body=document.body, id=body.id;
let data={rows:[]};
function el(tag,cls,parent,text){
  const node=document.createElement(tag);
  if(cls)node.className=cls;
  if(text!=null)node.textContent=text;
  if(parent)parent.append(node);
  return node;
}
function button(parent,text,kind,title,cls=''){
  const b=el('button',cls,parent,text);
  b.title=title||text;
  b.onclick=()=>send(kind);
  return b;
}
function row(parent,cells,i,active,details){
  const b=el('button','row'+(active?' active':''),parent);
  b.title=details||cells.join('   ');
  cells.forEach(t=>el('span','',b,t));
  b.onclick=()=>send('open',i);
  return b;
}
const gradient=(parent,labels)=>{const h=el('div','header',parent);for(const label of labels)el('span','',h,label);return h};
let render,renderTree;
if(id==='siContext'){
  const left=el('section','left',body),right=el('section','right',body);
  const title=el('div','strip',left);
  const preview=el('div','preview',left);
  const bar=el('div','strip',right);
  bar.classList.add('relationBar');
  button(bar,'Relation','references','Find References (Ctrl+/)','relationName');
  const tabs={};
  for(const [value,text,tip] of [['in','Callers','Functions that call this function'],['out','Callees','Functions called by this function'],['refs','References','Show all reference locations']]){
    const b=button(bar,text,'direction',tip);
    b.onclick=()=>host.postMessage({kind:'direction',value});
    tabs[value]=b;
  }
  const count=el('small','',bar);
  const pin=button(bar,'Pin','pinTree','Pin the current call tree');
  button(bar,'↻','reloadTree','Refresh results');
  const header=gradient(right,['Function','Definition File','Line']);
  const rows=el('div','list',right);
  let state={mode:'in',rows:[]},currentRoot,siteIndex=new Map();
  function renderReferences(){
    rows.replaceChildren();
    const word=data.word;
    count.textContent=word?(data.pending?'Searching…':(data.local?'Text matches in file':'References')+'  ·  '+(data.count>500?'500+':data.count)):'References';
    if(word)el('div','root',rows,word);
    data.rows.forEach(([line,file,num,full],i)=>row(rows,[line,file,num],i+1,false,full+':'+num+'\n'+line));
    if(!data.pending && !data.rows.length && word)el('div','hint',rows,'No references found.');
  }
  renderTree=tree=>{
    state=tree;
    const refs=tree.mode==='refs';
    for(const [k,b] of Object.entries(tabs))b.setAttribute('aria-pressed',String(k===tree.mode));
    pin.hidden=refs;
    pin.disabled=!tree.rows.length;
    pin.textContent=tree.pinned?'Unpin':'Pin';
    pin.setAttribute('aria-pressed',String(tree.pinned));
    pin.title=tree.pinned?'Follow the cursor again':'Pin the current call tree';
    header.children[0].textContent=refs?'Name / Reference':'Function';
    header.children[1].textContent=refs?'File':'Definition File';
    header.children[2].textContent='Line';
    if(refs){renderReferences();return}
    const root=tree.rows[0];
    const scroll=root?.id===currentRoot?rows.scrollTop:0;
    if(root?.id!==currentRoot)siteIndex.clear();
    currentRoot=root?.id;
    rows.replaceChildren();
    count.textContent=tree.rows.some(x=>x.loading)?'Searching…':tree.rows.some(x=>x.local)?'* Inferred':root?'Results: '+(tree.rows.length-1):'';
    if(!root){el('div','hint',rows,'Select a function or place the cursor inside its body.');return}
    for(const n of tree.rows){
      const line=el('div','row branch'+(!n.depth?' rootNode':''),rows);
      const name=el('div','treeName',line);
      for(let i=0;i<Math.min(n.depth,40);i++)el('i','stem',name);
      const label=n.loading?'…':n.cycle?'↩':n.leaf?'·':n.expanded?'−':'+';
      const tip=n.cycle?'Recursive call to':n.leaf?'No more calls for':n.expanded?'Collapse':'Expand';
      const toggle=button(name,label,'expandTree',tip+' '+n.name,'toggle');
      toggle.setAttribute('aria-label',tip+' '+n.name);
      toggle.disabled=n.leaf;
      if(!n.leaf)toggle.setAttribute('aria-expanded',String(n.expanded));
      toggle.onclick=()=>send('expandTree',n.id);
      const jump=button(name,n.name+(n.cycle?'  [recursive]':'')+(n.local?'  *':''),'jumpTree',n.path+':'+n.line+'  '+n.detail+(n.local?' · Inferred from references or the current file':''),'nodeName');
      jump.onclick=()=>send('jumpTree',n.id);
      if(n.sites){
        const at=siteIndex.get(n.id)||0;
        const site=button(name,n.sites>1?'Site '+(at+1)+'/'+n.sites:'Call Site','jumpTree','Go to call site'+(n.sites>1?'. Click again to go to the next site':'')+' · '+n.siteFile+':'+n.siteLine,'site');
        site.onclick=()=>{
          const idx=siteIndex.get(n.id)||0;
          siteIndex.set(n.id,(idx+1)%n.sites);
          host.postMessage({kind:'jumpTree',index:n.id,site:idx});
          if(n.sites>1)site.textContent='Site '+(siteIndex.get(n.id)+1)+'/'+n.sites;
        };
      }
      el('span','',line,n.file).title=n.path;
      el('span','',line,String(n.line));
    }
    if(root.leaf)el('div','hint',rows,'No '+(tree.mode==='in'?'callers':'callees')+' found. Switch direction or click ↻ after indexing finishes.');
    rows.scrollTop=scroll;
  };
  const tokens=/(\/\/.*|\/\*.*?\*\/|"(?:[^"\\]|\\.)*"|'[^']*'|\b\d+\b|\b[A-Za-z_]\w*\b)/g;
  render=()=>{
    title.replaceChildren();preview.replaceChildren();
    const word=data.word;
    if(data.lines){
      const jump=button(title,word,'definition','Go to definition','strong');
      jump.onclick=()=>send('open',0);
      el('small','',title,data.title);
      const code=el('pre','',preview);
      data.lines.forEach((line,k)=>{
        const div=el('div',k===data.line?'current':'',code);
        for(const part of line.split(tokens)){
          if(!part)continue;
          const cls=part===word?'hit':/^[/]/.test(part)?'comment':/^\d/.test(part)?'num':
            /^(int|float|bool|char|class|return|if|for|const|void|static|switch|typedef|enum|struct|else|function|let|var|export)$/.test(part)?'keyword':
            /^[A-Za-z_]/.test(part)?'ident':'';
          el('span',cls,div,part);
        }
        if(!line)div.textContent=' ';
      });
      preview.scrollTop=0;
    }else{
      el('b','',title,word||'Context');
      el('div','hint',preview,word?'No definition available.':'Select a symbol in the editor to preview its definition.');
    }
    if(state.mode==='refs')renderReferences();
  };
}else{
  const project=id==='siProject';
  const top=el('div','strip',body);
  let title;
  if(project){
    button(top,'Project Files','findFile','Quick Open (Ctrl+P)','tab');
    button(top,'Project Symbols','projectSymbols','Search all workspace symbols (Ctrl+T)');
    button(top,'Folders','folders','Open Explorer (Ctrl+Shift+E)');
  }else title=el('strong','',top,'Symbols');
  const input=el('input','',body);
  input.type='search';input.placeholder=project?'File Name (Ctrl+O)':'Symbol Name (Alt+L)';
  input.setAttribute('aria-label',input.placeholder);
  if(project)gradient(body,['File Name','Directory']);
  const list=el('div','list',body);
  const foot=el('div','strip footer',body);
  if(!project){button(foot,'←','goBack','Go back');button(foot,'→','goForward','Go forward');}
  button(foot,'↻','refresh','Refresh');
  const status=el('small','',foot);
  const icons={Function:'ƒ',Method:'ƒ',Class:'C',Struct:'S',Enum:'E',Field:'F',Variable:'V',Constant:'#',Interface:'I',Namespace:'N',Module:'M'};
  let limit=250;
  render=()=>{
    if(title)title.textContent=data.title||'Symbols';
    const q=input.value.toLowerCase().trim();
    list.replaceChildren();
    const indices=[];
    data.rows.forEach((r,i)=>{if(!q||r.join(' ').toLowerCase().includes(q))indices.push(i)});
    const active=indices.indexOf(data.active);
    const start=!q&&active>=limit?Math.max(0,active-30):0;
    const batch=indices.slice(start,start+limit);
    if(start){
      const before=el('button','more',list,'↑ Show earlier files');
      before.onclick=()=>{limit=Math.max(limit,active+100);render();list.scrollTop=0};
    }
    for(const i of batch){
      const r=data.rows[i];
      const cells=project?r:[icons[r[1]]||'◆',r[0]];
      row(list,cells,i,data.active===i,r.join('   '));
    }
    if(indices.length>start+limit){
      const more=el('button','more',list,'Show more…');
      more.onclick=()=>{const y=list.scrollTop;limit+=250;render();list.scrollTop=y};
    }
    if(!indices.length)el('div','hint',list,q?'No matches':project?'Open a folder to browse project files.':'Open a source file to see its symbols.');
    if(project && data.workspace===false)button(list,'Open Folder…','openFolder',null,'more');
    status.textContent=indices.length+(data.limited?'+':'')+(project?' files':' symbols');
    list.querySelector('.active')?.scrollIntoView({block:'nearest'});
  };
  input.oninput=()=>{limit=250;render()};
  input.onkeydown=e=>{
    if(e.key==='Enter')list.querySelector('.row')?.click();
    if(e.key==='Escape'){input.value='';render();send('editor')}
  };
}
window.addEventListener('message',e=>{
  if(e.data.tree){renderTree?.(e.data);return}
  if(e.data.focusSearch){const input=body.querySelector('input');input?.focus();input?.select();return}
  data=e.data;render();
});
send('ready');
