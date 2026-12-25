'use strict';
const assert = require('node:assert/strict');
const fs = require('fs');
const data = new Map(), cmds = {}, trees = {}, events = {}, calls = [];
let list = Array.from({length:14},(_,i)=>{
 const [kind,type]=[['server','SSH'],['server','Telnet'],['serial','Serial'],['localShell','Local Shell']][i%4];
 return {key:kind+':id'+i,id:'id'+i,name:'Demo '+i,kind,type,port:'COM'+i};
});
let choice='Clear Recent', pick=-1;
const api = {extensions:{getExtension:()=>true},
 EventEmitter:class {fire(){}}, TreeItem:class{constructor(label){this.label=label}}, ThemeIcon:class{},
 workspace:{workspaceFolders:[1]},
 commands:{registerCommand:(name,handler)=>{cmds[name]=handler},executeCommand:(...args)=>calls.push(args)},
 window:{createTreeView:(name,o)=>{trees[name]=o.treeDataProvider;return {onDidChangeVisibility(){}}},
 onDidChangeActiveTerminal:f=>events.active=f,onDidOpenTerminal:f=>events.open=f,onDidChangeWindowState:f=>events.focus=f,
 terminals:[],showQuickPick:items=>items[pick],showWarningMessage:()=>choice}
};
function activate(){
 const ext={exports:{}};
 new Function('module','require',fs.readFileSync(__dirname+'/extension.js','utf8'))(ext,id => id==='vscode'?api:()=>list);
 ext.exports.activate({subscriptions:[],globalStorageUri:{},globalState:{get:(k,d)=>data.get(k)??d,update:(k,v)=>data.set(k,structuredClone(v))}});
}
const rows=(id='Recent')=>trees['nxQuick'+id].getChildren();
const fav=()=>rows('Favorites');
const run=(id,p)=>cmds['nxQuick.'+id](p);
async function test(){
 activate();
 events.open({name:'Local'});assert.equal(rows().length,0);
 const tabs=list.map(p=>({name:'Nexus '+p.type+': '+p.name}));
 for(const t of tabs) events.open(t);
 assert.deepEqual(rows(),list.slice(4).reverse());
 events.active(tabs[6]);events.active(tabs[6]);assert.equal(rows()[0],list[6]);assert.equal(rows().length,10);
 events.open({name:'● Nexus Serial: Demo 10 [Smart Follow]'});assert.equal(rows()[0],list[10]);
 events.open({name:'Nexus Serial: COM2'});assert.equal(rows()[0],list[2]);
 await run('add',rows()[0]);await run('add',{profile:{id:'id2'}});await run('add',{server:{id:'id1'}});
 assert.deepEqual(fav(),[list[1],list[2]]);
 pick=0;await run('pick');assert.equal(fav().length,3);
 assert.equal(trees.nxQuickRecent.getTreeItem(rows()[0]).contextValue,'nxStar');
 assert.equal(calls.length,0);
 for(const p of list.slice(0,4)){
   const c=trees.nxQuickRecent.getTreeItem(p).command;
   await cmds[c.command](...c.arguments);
   assert.deepEqual(calls.at(-1),['nexus.'+p.kind+'.connect',p.id,{noPickerFallback:true}]);
 }
 assert.equal(calls.length,4);
 list[2]={...list[2],name:'Renamed'};
 activate();assert.equal(fav()[2].name,'Renamed');assert.equal(rows()[0].name,'Renamed');assert.equal(rows().length,10);
 assert(!JSON.stringify([...data]).includes('Demo'));
 await run('remove',fav()[0]);assert.equal(fav().length,2);
 await run('forget',rows()[0]);assert.equal(rows().length,9);
 choice=undefined;await run('clear');assert.equal(rows().length,9);
 choice='Clear Recent';await run('clear');activate();assert.equal(rows().length,0);assert.equal(fav().length,2);
 list=list.filter(p=>p.id!=='id2');await run('open','serial:id2');assert.equal(calls.length,4);assert.equal(fav().length,1);
 console.log('PASS recent limit/order/dedup, activity, serial, favorites, picker, context, persistence, 4 command mappings, rename, deletion, clear and cancel');
}
test().catch(e=>{console.error(e);process.exitCode=1});
