const fs=require('fs'),assert=require('node:assert/strict'),path=require('path'),vm=require('node:vm');
let saved,actions=[],spawned=[],panel,active,commands={},opened=0;
const env={LOCALAPPDATA:'C:\\Local',USERPROFILE:'C:\\Test'};
const testFs={readFileSync(){if(!saved)throw Error();return saved},existsSync:()=>true,mkdirSync(){},writeFileSync(f,d){saved=d},renameSync(){}};
const state=new Map();const globalState={get:k=>state.get(k),update:(k,v)=>state.set(k,v)};
const v={TabInputWebview:class{},StatusBarAlignment:{Left:1},ViewColumn:{Active:1},ThemeIcon:class{},env:{appRoot:'C:\\Apps\\VS Code\\build\\resources\\app'},workspace:{getConfiguration:()=>({get:()=> 'welcomePage'})},extensions:{getExtension:()=>true},commands:{registerCommand:(name,f)=>commands[name]=f,executeCommand:async c=>{actions.push(c)}},window:{
createStatusBarItem:()=>({show(){}}),
tabGroups:{get all(){return [{tabs:active}]},close:async t=>{assert.equal(t.isDirty,false);active=[];return true}},
createWebviewPanel(){opened++;return panel={webview:{onDidReceiveMessage(f){this.send=f}},onDidDispose(f){this.dispose=()=>{this.closed=true;f()};},reveal(){}}}}};
function fakeSpawn(file,args,opts){assert(!opts.shell);assert(file.endsWith('Code.exe'));spawned.push(args);return {once(e,f){if(e==='spawn')f()},unref(){}}}
const mod={exports:{}};
new Function('module','exports','require','process',fs.readFileSync(__dirname+'/extension.js','utf8'))(mod,mod.exports,n=>n==='vscode'?v:n==='node:fs'?testFs:n==='node:child_process'?{spawn:fakeSpawn}:n==='./page'?require('./page'):require(n),{env,execPath:'C:\\Apps\\Code.exe'});
const boot=async (terminal=false,tabs=[{label:'Welcome',isActive:true,isDirty:false}])=>{active=tabs;panel=undefined;await mod.exports.activate({globalState,subscriptions:[],globalStorageUri:{fsPath:terminal?'C:\\Local\\VSCode-NexusTerminal\\Data\\User\\globalStorage\\local-tools.vscode-mode-picker':'C:\\Roaming\\Code\\User\\globalStorage\\local-tools.vscode-mode-picker'}})};
const pick=(mode,remember=false)=>panel.webview.send({action:'open',mode,remember});
(async()=>{
 await boot();const html=panel.webview.html;assert(html.includes('id="always" checked'));new vm.Script(html.split(/<script[^>]*>/)[1].split('</script>')[0]);
 await pick('source');assert(panel.closed);assert.equal(actions.at(-1),'si.restore');assert(!saved);
 await boot();await pick('terminal',true);assert(spawned[0].includes('--user-data-dir'));assert.equal(JSON.parse(saved).start,'terminal');
 await boot();assert(!panel);assert.equal(spawned.length,2);
 await boot(true);assert(!panel);commands['localMode.switch']();assert(panel.webview.html.includes('id="remember" checked'));
 await pick('source',true);assert(!spawned.at(-1).includes('--user-data-dir'));assert.equal(JSON.parse(saved).start,'source');
 await boot();assert(!panel);assert.equal(actions.at(-1),'si.restore');
 commands['localMode.switch']();await panel.webview.send({action:'reset'});await boot();assert(panel.webview.html.includes('id="always" checked'));
 await boot(false,[{label:'Welcome',isActive:true,isDirty:false,input:{uri:'file:///Welcome'}}]);assert(!panel);
 await boot(false,[]);assert(!panel);await boot(true);commands['localMode.switch']();await pick('terminal');assert.equal(actions.at(-1),'nexusCommandCenter.focus');
 v.workspace.workspaceFolders=[{}];await boot();assert(!panel);assert.equal(spawned.length,3);
 state.clear();
 const restored=[{label:'demo.c',input:{uri:'file:///demo.c'},isActive:true,isDirty:true}];
 await boot(false,restored);assert(panel);assert.equal(active,restored);
 await boot(false,restored);assert(!panel);state.clear();v.workspace.workspaceFolders=[];
 await boot(false,restored);assert(panel);assert.equal(active,restored);
 v.workspace.getConfiguration=()=>({get:()=> 'none'});await boot(false,[]);assert(panel);
 console.log('PASS restored dirty editor, restored folder, subsequent open, startup without stock Welcome');
console.log('PASS default English Welcome, direct mode, file and workspace protection, both remember choices, reset, switching, launch arguments and page JS');
})().catch(e=>{console.error(e);process.exitCode=1});
