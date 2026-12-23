'use strict';
const v=require('vscode');
const run=v.commands.executeCommand;
module.exports=function setup(ctx,ui){
  const reg=(name,f)=>ctx.subscriptions.push(v.commands.registerCommand('si.'+name,async()=>{
    const ed=v.window.activeTextEditor||ui.current();
    if(ed) await f(ed,ed.document,ed.selection.active,ed.selection);
  }));
  const range=(a,b)=>new v.Range(a,b);
  const select=(ed,a,b=a)=>{ed.selection=new v.Selection(a,b);ed.revealRange(ed.selection,v.TextEditorRevealType.InCenterIfOutsideViewport)};
  for(const [name,command] of Object.entries({back:'workbench.action.navigateBack',forward:'workbench.action.navigateForward'})) reg(name,()=>run(command));
  reg('definition',ed=>ui.navigate(ed,false));
  reg('references',ed=>ui.navigate(ed,true));
  reg('focusSymbols',()=>ui.focus('siSymbols'));
  reg('openFiles',()=>v.workspace.workspaceFolders?.length?ui.focus('siProject'):run('workbench.action.files.openFile'));
  reg('toggleSymbols',()=>ui.visible('siSymbols')?run('workbench.action.toggleAuxiliaryBar'):ui.focus('siSymbols'));
  reg('sortSymbols',()=>ui.sort());
  for(const mode of ['B','C','D']) reg('layout'+mode,async()=>{
    await run('workbench.action.closePanel');
    await run('workbench.action.closeSidebar');
    await run('workbench.action.closeAuxiliaryBar');
    if(mode!=='D') await run(mode==='B'?'siSymbols.view.focus':'siProject.view.focus');
    await run('workbench.action.focusActiveEditorGroup');
  });
  for(const delta of [1,-1]){
    reg(delta===1?'nextFunction':'prevFunction',(ed,d,p)=>{
      let funcs=ui.symbols().filter(x=>[v.SymbolKind.Function,v.SymbolKind.Method,v.SymbolKind.Constructor].includes(x.kind));
      if(delta===-1) funcs=funcs.reverse();
      const f=funcs.find(s=>delta*(s.pos.line-p.line)>0);
      if(f)select(ed,f.pos);
    });
    reg(delta===1?'blockDown':'blockUp',(ed,d,p)=>{
      let i=p.line;
      while(i>=0 && i<d.lineCount && !d.lineAt(i).isEmptyOrWhitespace)i+=delta;
      while(i>=0 && i<d.lineCount && d.lineAt(i).isEmptyOrWhitespace)i+=delta;
      select(ed,d.lineAt(Math.max(0,Math.min(d.lineCount-1,i))).range.start);
    });
    reg(delta===1?'parenRight':'parenLeft',(ed,d,p)=>{
      const text=d.getText();
      for(let i=d.offsetAt(p)+delta;i>=0 && i<text.length;i+=delta)
        if('(){}[]'.includes(text[i]))return select(ed,d.positionAt(i));
    });
  }
  reg('selectionStart',(ed,d,p,s)=>select(ed,s.start));
  reg('selectionEnd',(ed,d,p,s)=>select(ed,s.end));
  reg('selectWord',(ed,d,p)=>{const r=d.getWordRangeAtPosition(p);if(r)select(ed,r.start,r.end)});
  reg('selectSentence',(ed,d,p)=>{
    const text=d.getText(),pos=d.offsetAt(p);
    let start=pos,end=pos;
    while(start>0 && !/[;{}。！？]/.test(text[start-1]))start--;
    while(end<text.length && !/[;{}。！？]/.test(text[end]))end++;
    while(start<end && /\s/.test(text[start]))start++;
    select(ed,d.positionAt(start),d.positionAt(Math.min(text.length,end+1)));
  });
  reg('newLine',async(ed,d,p,s)=>{
    const at=s.start;
    if(await ed.edit(b=>b.replace(s,'\n')))select(ed,at);
  });
  for(const op of ['copyLine','cutLine','copyRight','cutRight']){
    reg(op,async(ed,d,p,s)=>{
      const whole=op.endsWith('Line'),cut=op.startsWith('cut');
      const start=whole?d.lineAt(s.start.line).range.start:p;
      const end=whole?d.lineAt(s.end.line).rangeIncludingLineBreak.end:d.lineAt(p.line).range.end;
      const r=range(start,end);
      let text=d.getText(r);
      if(whole && !text.endsWith('\n'))text+=d.eol===v.EndOfLine.CRLF?'\r\n':'\n';
      if(!text)return;
      const version=d.version;
      await v.env.clipboard.writeText(text);
      if(d.version!==version)return;
      if(cut)await ed.edit(b=>b.delete(r));
      else select(ed,start,end);
    });
  }
  reg('pasteLine',async(ed,d,p)=>{
    const at=d.lineAt(p.line).range.start,version=d.version;
    const text=await v.env.clipboard.readText();
    if(d.version===version && text)await ed.edit(b=>b.insert(at,text));
  });
  const marks=()=>ctx.workspaceState.get('si.bookmarks',[]);
  const history=[];
  ctx.subscriptions.push(v.window.onDidChangeTextEditorSelection(e=>{
    const s=e.selections[0];
    if(!s || s.isEmpty || e.textEditor.document.offsetAt(s.end)-e.textEditor.document.offsetAt(s.start)>512)return;
    const d=e.textEditor.document,txt=d.getText(s).trim();
    if(txt && txt!==history[0]?.label)history.unshift({label:txt,uri:d.uri,selection:s,description:v.workspace.asRelativePath(d.uri)+':'+(s.start.line+1)});
    history.length=Math.min(30,history.length);
  }));
  reg('selectionHistory',async()=>{
    const item=await v.window.showQuickPick(history,{placeHolder:'Selection History'});
    if(item)await v.window.showTextDocument(item.uri,{selection:item.selection});
  });
  reg('bookmarks',async(ed,d,p)=>{
    const list=marks(),uri=d.uri.toString();
    const j=list.findIndex(x=>x.uri===uri && x.line===p.line);
    const item=await v.window.showQuickPick([{label:j<0?'$(add) Add bookmark':'$(remove) Remove bookmark',toggle:true},...list.map(x=>({...x,description:v.workspace.asRelativePath(v.Uri.parse(x.uri))+':'+(x.line+1)}))],{placeHolder:'Bookmarks'});
    if(!item)return;
    if(item.toggle){
      if(j<0){
        const label=await v.window.showInputBox({prompt:'Bookmark name',value:d.lineAt(p.line).text.trim().slice(0,75)||'Line '+(p.line+1)});
        if(!label)return;
        list.push({uri,line:p.line,label});
      }else list.splice(j,1);
      await ctx.workspaceState.update('si.bookmarks',list);
    }else{
      const point=new v.Position(item.line,0);
      await v.window.showTextDocument(v.Uri.parse(item.uri),{selection:range(point,point)});
    }
  });
  const palette=['#fff18a','#b4efff','#def792','#ffcfb4','#ebc4ff'].map(backgroundColor=>v.window.createTextEditorDecorationType({backgroundColor,color:'#131722',overviewRulerColor:backgroundColor}));
  ctx.subscriptions.push(...palette);
  const words=new Map();
  function paint(ed){
    const doc=ed.document;
    if(doc.lineCount>100000)return;
    const text=doc.getText();
    const bins=palette.map(()=>[]);
    for(const [word,index] of words){
      const regex=new RegExp('\\b'+word+'\\b','g');
      for(const m of text.matchAll(regex)){
        if(bins[index].length>=5000)break;
        bins[index].push(range(doc.positionAt(m.index),doc.positionAt(m.index+word.length)));
      }
    }
    palette.forEach((type,i)=>ed.setDecorations(type,bins[i]));
  }
  reg('highlight',(ed,d,p)=>{
    const wordRange=d.getWordRangeAtPosition(p,/[a-zA-Z_]\w*/);
    if(!wordRange)words.clear();
    else{
      const word=d.getText(wordRange);
      if(words.has(word))words.delete(word);
      else{
        if(words.size>=10)words.delete(words.keys().next().value);
        words.set(word,words.size%palette.length);
      }
    }
    v.window.visibleTextEditors.forEach(paint);
  });
  ctx.subscriptions.push(v.window.onDidChangeVisibleTextEditors(eds=>{if(words.size)eds.forEach(paint)}));
};
