'use strict';
const v = require('vscode');
const path = require('path');
const exec = v.commands.executeCommand;
const base = uri => path.posix.basename(uri.path);
const same = (a,b) => a?.toString() === b?.toString();
const supported = ed => ed && ['file','vscode-remote','untitled'].includes(ed.document.uri.scheme);
const empty = () => [];
const cLike = doc => ['c','cpp','objective-c','objective-cpp','cuda-cpp'].includes(doc.languageId);

function localSymbols(doc) {
  if (!cLike(doc) || doc.lineCount > 40000) return [];
  const result = [];
  const re = /^[ \t]*(?:#[ \t]*(include|define)[ \t]+([^\s(]+)|(?:[\w:<>]+[ \t*&]+){0,14}(?:[A-Za-z_]\w*::)*([A-Za-z_]\w*)[ \t]*\([^;{}#]{0,1500}\)\s*(?:const\s*)?(?:noexcept\s*)?\{)/gm;
  const src = doc.getText();
  for (const m of src.matchAll(re)) {
    const name=m[2] || m[3];
    if (/^(if|for|switch|while|catch)$/.test(name)) continue;
    const pos=doc.positionAt(m.index+(m[1]?m[0].indexOf(name):m[0].slice(0,m[0].indexOf('(')).lastIndexOf(name)));
    result.push({name, kind:m[1] ? 13 : 11, pos, end:pos.line});
  }
  result.forEach((s,i)=>s.end=(result[i+1]?.pos.line ?? doc.lineCount)-1);
  return result;
}

exports.activate = function(context) {
  const views={}, targets={}, cached={};
  const sub = (...items)=>context.subscriptions.push(...items);
  let editor=v.window.activeTextEditor, shown=false, timer, retry, fileTimer;
  let files=[], symbols=[], lastDoc, lastVersion, seq=0, fileSeq=0;
  let alphabetical=false;
  const decl=v.window.createTextEditorDecorationType({color:'#000080',fontWeight:'bold'});
  context.subscriptions.push(decl);
  const send=(id,data,links=[])=>{
    targets[id]=links;
    cached[id]=data;
    if(views[id]?.visible) views[id].webview.postMessage(data);
  };
  const loc=(uri,pos)=>({uri,pos});
  async function openTarget(target){
    if(!target) return;
    const options={preview:false,viewColumn:v.ViewColumn.Active};
    if(target.pos) options.selection=new v.Range(target.pos,target.pos);
    await v.window.showTextDocument(target.uri,options);
  }
  const calls=require('./hierarchy')(v,context,tree=>{
    if(views.siContext?.visible)views.siContext.webview.postMessage(tree);
  },openTarget,()=>schedule(10),localSymbols);
  const actions={
    folders:'workbench.view.explorer',projectSymbols:'workbench.action.showAllSymbols',
    findFile:'workbench.action.quickOpen', goBack:'workbench.action.navigateBack',
    goForward:'workbench.action.navigateForward', openFolder:'workbench.action.files.openFolder',
    references:'si.references',definition:'editor.action.revealDefinition'
  };
  for (const id of ['siSymbols','siProject','siContext']) {
    sub(v.window.registerWebviewViewProvider(id+'.view',{
      resolveWebviewView(view) {
        views[id]=view;
        const web=view.webview;
        web.options={enableScripts:true,localResourceRoots:[context.extensionUri]};
        web.onDidReceiveMessage(async msg=>{
          if(msg.kind==='ready'){
            if(cached[id]) web.postMessage(cached[id]);
            if(id==='siContext')calls.publish();
            if(id==='siProject') updateFiles();
            schedule(10);
          } else if(msg.kind==='editor'){
            await exec('workbench.action.focusActiveEditorGroup');
          } else if(msg.kind==='open' && Number.isInteger(msg.index)){
            await openTarget(targets[id]?.[msg.index]);
          } else if(msg.kind==='refresh'){
            lastDoc=null;
            updateFiles();
            schedule(10);
          } else if(Object.hasOwn(actions,msg.kind)){
            await exec(actions[msg.kind]);
          } else if(id==='siContext'){
            await calls.handle(msg);
          }
        });
        const asset=f=>web.asWebviewUri(v.Uri.joinPath(context.extensionUri,f));
        web.html='<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src '+web.cspSource+'; script-src '+web.cspSource+';"><link rel="stylesheet" href="'+asset('view.css')+'"></head><body id="'+id+'"><script src="'+asset('view.js')+'"></script></body></html>';
        view.onDidChangeVisibility(()=>{if(view.visible){if(cached[id]) web.postMessage(cached[id]);if(id==='siContext')calls.publish();schedule(50)}});
        view.onDidDispose(()=>{if(views[id]===view) delete views[id]});
      }
    },{webviewOptions:{retainContextWhenHidden:true}}));
  }
  function renderFiles(){
    const active=editor?.document.uri;
    const all=files.slice();
    if(active && active.scheme!=='untitled' && !all.some(x=>same(x,active))) all.unshift(active);
    const rows=all.map(uri=>{
      const rel=v.workspace.asRelativePath(uri,true);
      return [base(uri),path.dirname(rel)];
    });
    send('siProject',{rows,active:all.findIndex(x=>same(x,active)),workspace:!!v.workspace.workspaceFolders?.length,limited:files.length>=15000},all.map(x=>loc(x)));
  }
  async function updateFiles(){
    const n=++fileSeq;
    const items=v.workspace.workspaceFolders?.length ?
      await v.workspace.findFiles('**/*','**/{.git,.svn,node_modules,.cache,.vscode-test}/**',15000).then(x=>x,empty):
      v.workspace.textDocuments.filter(d=>d.uri.scheme==='file').map(d=>d.uri);
    if(n!==fileSeq) return;
    files=items.sort((a,b)=>base(a).localeCompare(base(b)));
    renderFiles();
  }
  function refreshFiles() {
    clearTimeout(fileTimer);
    fileTimer=setTimeout(updateFiles,500);
  }
  async function loadSymbols(doc,n) {
    const list=await exec('vscode.executeDocumentSymbolProvider',doc.uri).then(x=>x||[],empty);
    if(n!==seq) return;
    let out=[];
    const visit=(items,level=0)=>items.forEach(s=>{
      const range=s.range || s.location?.range;
      if(!range) return;
      if(s.kind!==v.SymbolKind.Variable || !level)
        out.push({name:s.name,kind:s.kind,pos:(s.selectionRange || range).start,end:range.end.line});
      if(s.children) visit(s.children,level+1);
    });
    visit(list);
    if(!out.length) out=localSymbols(doc);
    symbols=out.sort((a,b)=>a.pos.line-b.pos.line);
    if(cLike(doc) && editor?.document===doc){
      const ranges=[];
      for(const symbol of symbols){
        const pos=symbol.pos;
        if(![v.SymbolKind.Function,v.SymbolKind.Method,v.SymbolKind.Struct,v.SymbolKind.Class,v.SymbolKind.Constructor].includes(symbol.kind))continue;
        const name=symbol.name.split('(')[0].split('::').pop();
        const line=doc.lineAt(pos.line).text;
        const col=line.indexOf(name,pos.character);
        if(col>=0)ranges.push(new v.Range(pos.line,col,pos.line,col+name.length));
      }
      editor.setDecorations(decl,ranges);
    }
    lastDoc=doc;
    lastVersion=doc.version;
  }
  function renderSymbols(doc,p){
    let active=-1;
    const display=alphabetical?[...symbols].sort((a,b)=>a.name.localeCompare(b.name)):symbols;
    const rows=display.map((s,i)=>{
      if(s.pos.line<=p.line && s.end>=p.line) active=i;
      return [s.name.replace(/\(.*/,''),v.SymbolKind[s.kind]||'Symbol'];
    });
    send('siSymbols',{title:base(doc.uri),rows,active},display.map(s=>loc(doc.uri,s.pos)));
  }
  async function inspect(doc,p,n) {
    const range=doc.getWordRangeAtPosition(p,/[a-zA-Z_]\w*/);
    const word=range ? doc.getText(range) : '';
    if(!word || /^(for|return|int|void|if|else|const|static|while|break|case|switch|char|struct|typedef)$/.test(word)){
      send('siContext',{rows:[],word:''}); return;
    }
    const defPromise=exec('vscode.executeDefinitionProvider',doc.uri,p).then(x=>x?.[0],()=>undefined);
    const refPromise=calls.refs()?exec('vscode.executeReferenceProvider',doc.uri,p).then(x=>x||[],empty):null;
    let def=await defPromise;
    if(n!==seq) return;
    const match=symbols.find(s=>s.name.split('(')[0]===word);
    const uri=def?.targetUri || def?.uri || (match && doc.uri);
    const pos=(def?.targetSelectionRange || def?.targetRange || def?.range)?.start || match?.pos;
    const target=uri && ['file','vscode-remote','untitled'].includes(uri.scheme) && pos ? loc(uri,pos) : null;
    const data={word,rows:[],pending:true};
    if(target){
      const d=same(uri,doc.uri)?doc:await v.workspace.openTextDocument(uri).then(x=>x,()=>null);
      if(d && pos.line<d.lineCount) {
        const start=Math.max(0,pos.line-3);
        data.title=base(uri)+'  ·  '+(pos.line+1);
        data.lines=[];
        data.line=pos.line-start;
        for(let i=start;i<Math.min(pos.line+28,d.lineCount);i++) data.lines.push(d.lineAt(i).text.slice(0,500));
      }
    }
    if(n!==seq) return;
    send('siContext',data,[target]);
    if(!refPromise)return;
    const refs=await refPromise;
    if(n!==seq) return;
    let locations=refs.filter(r=>r.uri && r.range && ['file','vscode-remote','untitled'].includes(r.uri.scheme)).map(r=>loc(r.uri,r.range.start));
    if(!locations.length && cLike(doc) && doc.lineCount<40000){
      data.local=true;
      const pattern=new RegExp('\\b'+word+'\\b','g');
      for(const m of doc.getText().matchAll(pattern)){
        locations.push(loc(doc.uri,doc.positionAt(m.index)));
        if(locations.length>=501) break;
      }
    }
    data.count=locations.length;
    data.pending=false;
    const visible=locations.slice(0,500);
    const docs=new Map(v.workspace.textDocuments.map(d=>[d.uri.toString(),d]));
    data.rows=visible.map(t=>{
      const d=docs.get(t.uri.toString());
      const owner=same(t.uri,doc.uri) && symbols.find(s=>[v.SymbolKind.Function,v.SymbolKind.Method].includes(s.kind) && s.pos.line<=t.pos.line && s.end>=t.pos.line);
      const line=owner?owner.name.split('(')[0]:d && t.pos.line<d.lineCount ? d.lineAt(t.pos.line).text.trim().slice(0,160) : word;
      return [line,base(t.uri),String(t.pos.line+1),v.workspace.asRelativePath(t.uri,true)];
    });
    send('siContext',data,[target,...visible]);
  }
  async function refresh(n){
    if(!supported(editor)) {
      calls.update();
      send('siSymbols',{title:'Symbols',rows:[]});
      send('siContext',{word:'',rows:[]});return;
    }
    const doc=editor.document,p=editor.selection.active;
    if(lastDoc!==doc || lastVersion!==doc.version) await loadSymbols(doc,n);
    if(n!==seq) return;
    renderSymbols(doc,p);
    if(views.siContext?.visible){
      calls.update(doc,p,symbols);
      await inspect(doc,p,n);
    }
  }
  function schedule(ms=420){
    clearTimeout(timer);
    const n=++seq;
    timer=setTimeout(()=>refresh(n).catch(err=>console.warn('SI layout',err.message)),ms);
  }
  async function layout(){
    shown=true;
    await exec('siContext.view.focus',{preserveFocus:true});
    await exec('workbench.action.positionPanelBottom');
    await exec('workbench.action.alignPanelJustify');
    for(const id of ['siProject','siSymbols']) await exec(id+'.view.focus',{preserveFocus:true});
    if(editor) await exec('workbench.action.focusActiveEditorGroup');
    schedule(50);
  }
  function changed(ed){
    if(!ed && v.window.visibleTextEditors.length) return;
    editor=ed;
    lastDoc=null;
    if(!shown && supported(ed)) layout().catch(console.warn);
    if(views.siProject) renderFiles();
    schedule(100);
    clearTimeout(retry);
    retry=setTimeout(()=>{lastDoc=null;schedule(50)},4000);
  }
  sub(v.commands.registerCommand('si.restore',layout),
    v.window.onDidChangeActiveTextEditor(changed),
    v.window.onDidChangeTextEditorSelection(e=>{if(e.textEditor===editor) schedule()}),
    v.workspace.onDidChangeTextDocument(e=>{if(e.document===editor?.document) schedule(650)}),
    v.workspace.onDidChangeWorkspaceFolders(refreshFiles),
    v.workspace.onDidCreateFiles(refreshFiles),v.workspace.onDidDeleteFiles(refreshFiles),
    v.workspace.onDidRenameFiles(refreshFiles),
    {dispose:()=>{clearTimeout(timer);clearTimeout(fileTimer);clearTimeout(retry);seq++;fileSeq++}});
  const lookup=require('./lookup')(v);
  require('./shortcuts')(context,{
    current:()=>editor, symbols:()=>symbols, visible:id=>views[id]?.visible,
    async navigate(ed,refs){
      const d=ed.document,p=ed.selection.active;
      if(refs)return lookup(ed);
      const command='editor.action.revealDefinition';
      if(!cLike(d) || v.workspace.isTrusted)return exec(command);
      const r=d.getWordRangeAtPosition(p,/[a-zA-Z_]\w*/);
      if(!r)return;
      const word=d.getText(r);
      const def=symbols.find(s=>s.name.split('(')[0]===word);
      if(def)await openTarget(loc(d.uri,def.pos));
      else await exec(command);
    },
    focus:async id=>{
      await exec(id+'.view.focus');
      if(views[id])await views[id].webview.postMessage({focusSearch:true});
    },
    sort:()=>{alphabetical=!alphabetical;if(editor)renderSymbols(editor.document,editor.selection.active)}
  });
  changed(editor);
};
