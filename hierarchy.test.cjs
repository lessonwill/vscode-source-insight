const assert=require('node:assert/strict');
const build=require('./hierarchy');
class Position {constructor(line,character=0){this.line=line;this.character=character}}
const p=(i,c)=>new Position(i,c);
const uri={scheme:'file',path:'/chain.cpp',toString:()=>'/chain.cpp'};
const lines=['void bottom(){ /*top();*/ }','void middle(){ bottom(); bottom(); }','void top(){ middle(); top(); }'];
const names=['bottom','middle','top'];
const doc={languageId:'cpp',uri,version:1,lineCount:3,lineAt:i=>({text:lines[i],range:{end:p(i,lines[i].length)}}),
getWordRangeAtPosition:pos=>({start:pos,end:p(pos.line,5+names[pos.line].length)}),getText:r=>r?names[r.start.line]:lines.join('\n'),
positionAt:n=>{let a=lines.join('\n').slice(0,n).split('\n');return p(a.length-1,a.at(-1).length)},
offsetAt:pos=>lines.slice(0,pos.line).reduce((n,l)=>n+l.length+1,0)+pos.character};
const syms=names.map((name,i)=>({name,kind:11,pos:p(i,5),end:i}));
const items=syms.map(s=>({name:s.name,uri,kind:11,selectionRange:{start:s.pos}}));
let useApi=false,report,jump;
const v={Position,SymbolKind:{Function:11,Method:5,Constructor:8},workspace:{asRelativePath:x=>x.path},
commands:{executeCommand:async(cmd,item,pos)=>{
 if(!useApi)return [];
 if(cmd==='vscode.prepareCallHierarchy')return [items[pos.line]];
 if(cmd==='vscode.provideIncomingCalls'){
   const i=items.indexOf(item);
   return i===2?[]:[{from:items[i+1],fromRanges:[{start:p(i+1,15)}]}];
 }
 if(cmd==='vscode.provideOutgoingCalls'){
   const i=items.indexOf(item);
   return [{to:items[i-1],fromRanges:[{start:p(i,15)}]}];
 }
 throw Error(cmd)
}}};
const tree=build(v,{workspaceState:{get:()=> 'in',update:()=>{}}},t=>report=t,t=>jump=t,()=>{});
const flush=()=>new Promise(resolve=>setImmediate(resolve));
const expand=i=>tree.handle({kind:'expandTree',index:report.rows[i].id});
(async()=>{
 for(const native of [false,true]){
  useApi=native;
  tree.update(doc,p(0,5),syms);
  await tree.handle({kind:'direction',value:'in'});
  await tree.handle({kind:'reloadTree'});await flush();
  assert.equal(report.rows[1].name,'middle');
  assert.equal(!!report.rows[1].local,!native);
  if(!native)assert.equal(report.rows[1].sites,2);
  await expand(1);assert.equal(report.rows[2].name,'top');
  await expand(1);assert.equal(report.rows.length,2);
  await expand(1);assert.equal(report.rows.length,3);
  await tree.handle({kind:'jumpTree',index:report.rows[1].id,site:0});
  assert.equal(jump.pos.line,1);assert(report.pinned);
  tree.update(doc,p(2,5),syms);assert.equal(report.rows[0].name,'bottom');
  await tree.handle({kind:'pinTree'});
  await tree.handle({kind:'direction',value:'out'});await flush();
  assert.equal(report.rows[0].name,'top');
  assert.equal(report.rows[1].name,'middle');
  if(!native)assert(report.rows[2].cycle);
  await expand(1);assert.equal(report.rows[2].name,'bottom');
  assert.equal(report.rows[2].depth,2);
  await tree.handle({kind:'direction',value:'refs'});assert(tree.refs());
 }
 console.log('PASS · native mock + document fallback, 3 levels in both directions, duplicates, recursion, pin, jump, collapse, references');
})().catch(e=>{console.error(e);process.exitCode=1});
