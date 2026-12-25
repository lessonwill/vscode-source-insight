'use strict';
const v = require('vscode');
const fs = require('node:fs');
const path = require('node:path');
const {spawn} = require('node:child_process');
const {randomBytes} = require('node:crypto');
const base = path.join(process.env.LOCALAPPDATA, 'VSCode-NexusTerminal');
const home = path.join(process.env.LOCALAPPDATA, 'VSCode-ModePicker');
const file = path.join(home,'startup.json');
const modes = ['source','terminal'];
const cmd = (...a) => v.commands.executeCommand(...a);
function read() {
  try {
    const m = JSON.parse(fs.readFileSync(file,'utf8')).start;
    if (modes.includes(m)) return m;
  } catch {}
  return 'welcome';
}
function save(start) {
  if (read() === start) return;
  fs.mkdirSync(home,{recursive:true});
  const tmp=file+'.'+process.pid+'.tmp';
  fs.writeFileSync(tmp,JSON.stringify({start},null,2)+'\n','utf8');
  fs.renameSync(tmp,file);
}
function launch(target) {
  const exe=path.join(v.env.appRoot,'..','..','..','Code.exe');
  const app=fs.existsSync(exe)?exe:process.execPath;
  if (path.basename(app).toLowerCase() !== 'code.exe') throw Error('User VS Code unavailable');
  const args=['--reuse-window','--locale=en','--skip-welcome','--skip-release-notes'];
  if(target==='terminal') {
    const data=path.join(base,'Data'), extensions=path.join(base,'Extensions');
    if(!fs.existsSync(path.join(extensions,'extensions.json'))) throw Error('Terminal not installed');
    args.push('--user-data-dir',data,'--extensions-dir',extensions);
  }
  const env={...process.env};
  for(const k of Object.keys(env)) if(/^(ELECTRON_RUN_AS_NODE|VSCODE_.*)$/i.test(k)) delete env[k];
  return new Promise((ok,no)=>{
    const child=spawn(app,args,{env,cwd:process.env.USERPROFILE,shell:false,windowsHide:false,detached:true,stdio:'ignore'});
    child.once('error',no);
    child.once('spawn',()=>{child.unref();ok()});
  });
}
exports.activate=async context=>{
  const terminal=path.resolve(context.globalStorageUri.fsPath).toLowerCase().startsWith(path.resolve(base,'Data').toLowerCase()+path.sep);
  const current=terminal?'terminal':'source';
  const keep=x=>context.subscriptions.push(x);
  const button=v.window.createStatusBarItem(v.StatusBarAlignment.Left,9);
  button.text='$(layout) Switch Mode';
  button.command='localMode.switch';
  button.tooltip='Source Insight / SecureCRT  (Ctrl+Alt+F12)';
  keep(button);button.show();
  let panel,busy=false;
  async function choose(mode,remember) {
    if(busy||!modes.includes(mode))return;
    busy=true;
    try {
      if(mode!==current) await launch(mode);
      save(remember?mode:'welcome');
      panel?.dispose();
      if(mode===current) {
        if(terminal) await cmd('nexusCommandCenter.focus');
        else await cmd('si.restore');
      }
    }catch{
      v.window.showErrorMessage('Could not open this mode. Check the local VS Code installations and try again.');
      if(!panel)show();
    }finally{busy=false}
  }
  function show() {
    if(panel){panel.reveal();return}
    const p=v.window.createWebviewPanel('localModePicker','Welcome to VS Code',v.ViewColumn.Active,{enableScripts:true,localResourceRoots:[],retainContextWhenHidden:true});
    panel=p;
    p.iconPath=new v.ThemeIcon('layout');
    p.onDidDispose(()=>{if(panel===p)panel=undefined});
    p.webview.onDidReceiveMessage(m=>{
      if(panel!==p||!m)return;
      if(m.action==='open')return choose(m.mode,m.remember===true);
      if(m.action==='reset')try{save('welcome')}catch{v.window.showErrorMessage('Unable to save startup preference.')}
    });
    p.webview.html=require('./page')(randomBytes(18).toString('hex'),read());
  }
  keep(v.commands.registerCommand('localMode.switch',show));
  keep({dispose:()=>panel?.dispose()});
  if(terminal||v.env.remoteName)return;
  // A restored editor may be the only tab. The stock Welcome page is optional.
  // All local extension hosts in a desktop session share the parent Code process.
  const session=String(process.ppid);
  const first=context.globalState.get('desktopSession')!==session;
  if(first)await context.globalState.update('desktopSession',session);
  const project=!!(v.workspace.workspaceFile||v.workspace.workspaceFolders?.length);
  const tabs=()=>v.window.tabGroups.all.flatMap(g=>g.tabs);
  if(!project&&!tabs().length)await new Promise(r=>setTimeout(r,850));
  if(panel)return;
  const all=tabs();
  const stock=all.find(t=>t.isActive && !t.isDirty && !t.isPinned && !t.input?.uri &&
    !t.input?.viewType && /^(Welcome|欢迎|歡迎)$/.test(t.label));
  if(!project && !all.length && v.workspace.getConfiguration('workbench').get('startupEditor')==='welcomePage'){
    // The direct Source Insight shortcut requests a blank --skip-welcome window.
    if(v.extensions.getExtension('local-tools.si-workbench'))await cmd('si.restore').catch(()=>{});
    return;
  }
  if(!first && (project || (all.length && !stock)))return;
  if(stock && all.length===1 && !project)await v.window.tabGroups.close(stock,true);
  const pref=read();
  if(pref==='welcome')show();
  else await choose(pref,true);
};
