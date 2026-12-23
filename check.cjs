const assert=require('node:assert/strict'),fs=require('node:fs');
const pkg=require('./package.json');
let registered={},clip='',ed;
class P { constructor(line,character){Object.assign(this,{line,character})} }
class Range {
  constructor(a,b,c,d){this.start=typeof a==='number'?new P(a,b):a;this.end=typeof a==='number'?new P(c,d):b;this.active=this.end;}
  get isEmpty(){return this.start.line===this.end.line&&this.start.character===this.end.character}
}
const inert=()=>({dispose(){}});
const v={
 Position:P,Range,Selection:Range,TextEditorRevealType:{InCenterIfOutsideViewport:0},EndOfLine:{CRLF:2},
 commands:{registerCommand:(name,f)=>{registered[name]=f;return inert()},executeCommand:async()=>{}},
 window:{onDidChangeTextEditorSelection:inert,onDidChangeVisibleTextEditors:inert,createTextEditorDecorationType:inert},
 env:{clipboard:{writeText:async s=>clip=s,readText:async()=>clip}},
 workspace:{onDidChangeWorkspaceFolders:inert}
};
const loader=require('node:module');
const old=loader._load;
loader._load=function(id,...rest){return id==='vscode'?v:old.call(this,id,...rest)};
const ui={current:()=>ed,symbols:()=>[]};
require('./shortcuts')({subscriptions:[]},ui);
loader._load=old;
const keys=pkg.contributes.keybindings;
assert.equal(keys.length,new Set(keys.map(k=>k.key)).size);
for(const cmd of pkg.contributes.commands)assert(cmd.command==='si.restore'||registered[cmd.command],cmd.command);
for(const k of keys)if(k.command.startsWith('si.'))assert(pkg.contributes.commands.some(c=>c.command===k.command),k.key);
function fixture(text,l,c){
 const doc={
   version:1,eol:1,get lineCount(){return text.split('\n').length},
   getText:r=>r?text.slice(doc.offsetAt(r.start),doc.offsetAt(r.end)):text,
   offsetAt:p=>text.split('\n').slice(0,p.line).reduce((a,b)=>a+b.length+1,0)+p.character,
   lineAt:i=>{
     const line=text.split('\n')[i],a=new P(i,0),b=new P(i,line.length);
     return {text:line,range:new Range(a,b),rangeIncludingLineBreak:new Range(a,i+1<doc.lineCount?new P(i+1,0):b),isEmptyOrWhitespace:!line.trim()};
   }
 };
 const p=new P(l,c);
 const replace=(r,t)=>{text=text.slice(0,doc.offsetAt(r.start))+t+text.slice(doc.offsetAt(r.end));doc.version++};
 ed={document:doc,selection:new Range(p,p),revealRange:inert,edit:async f=>{f({replace,delete:r=>replace(r,''),insert:(p,s)=>replace(new Range(p,p),s)});return true}};
 return doc;
}
const press=key=>registered[keys.find(k=>k.key===key).command]();
(async()=>{
 let doc=fixture('one\ntwo\nthree',0,1);
 await press('ctrl+k');assert.equal(clip,'one\n');
 await press('ctrl+k');assert.equal(clip,'one\ntwo\n');
 doc=fixture('start\nend',1,2);await press('ctrl+p');assert.equal(doc.getText(),'start\none\ntwo\nend');
 doc=fixture('first\nsecond',0,1);await press('ctrl+u');assert.equal(doc.getText(),'second');assert.equal(clip,'first\n');
 doc=fixture('abcde',0,2);await press('ctrl+shift+k');assert.equal(clip,'cde');
 doc=fixture('abcde',0,2);await press('ctrl+;');assert.equal(doc.getText(),'ab');
 doc=fixture('ab',0,1);await press('ctrl+enter');assert.equal(doc.getText(),'a\nb');assert.equal(ed.selection.active.character,1);
 console.log('PASS: '+keys.length+' distinct key combinations, '+Object.keys(registered).length+' shortcut handlers, copy/extend/paste/cut/right/split with mock document and clipboard');
})().catch(e=>{console.error(e);process.exitCode=1});
