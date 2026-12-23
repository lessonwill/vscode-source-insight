'use strict';
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const os=require('node:os');
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const jsonc=require('./jsonc/main.js');
const pkg='local-tools.si-workbench', version='1.3.3', cpp='ms-vscode.cpptools';
const digest=buf=>crypto.createHash('sha256').update(buf).digest('hex');
const hashFile=f=>digest(fs.readFileSync(f));
const read=f=>fs.existsSync(f)?fs.readFileSync(f,'utf8'):null;
const mkdir=d=>fs.mkdirSync(d,{recursive:true});
const write=(p,data)=>fs.writeFileSync(p,data,{encoding:'utf8',flag:'wx'});
const stamp=()=>new Date().toISOString().replace(/[:.]/g,'-')+'-'+crypto.randomBytes(3).toString('hex');
const file=n=>path.join(__dirname,n);
const vsix=file('si-workbench.vsix'),prefs=file('preferences.json');
const action=process.argv[2];
const test=action==='test';
function parsed(text){
  const errors=[];
  const body=(text??'').replace(/^\uFEFF/,'');
  const root=jsonc.parseTree(body,errors,{allowTrailingComma:true,allowEmptyContent:true});
  if(errors.length || (root && root.type!=='object') || body.includes('\uFFFD') || body.includes('\0'))
    throw Error('settings.json must be a valid UTF-8 JSONC object. Fix it in VS Code and try again.');
  const entries=new Map();
  for(const p of root?.children||[]){
    const [k,v]=p.children;
    if(entries.has(k.value))throw Error('Duplicate top-level setting found. Resolve it in VS Code first.');
    entries.set(k.value,v);
  }
  return {body,root,entries,bom:(text||'').startsWith('\uFEFF')?'\uFEFF':''};
}
function patch(text,values){
  const {body,root,entries,bom}=parsed(text);
  const eol=body.includes('\r\n')?'\r\n':'\n';
  const indent=body.match(/^[ \t]+(?=")/m)?.[0]||'    ';
  const edits=[],missing=[];
  for(const [key,val] of Object.entries(values)){
    const node=entries.get(key);
    if(!node)missing.push(indent+JSON.stringify(key)+': '+JSON.stringify(val));
    else if(jsonc.getNodeValue(node)!==val)edits.push({offset:node.offset,length:node.length,content:JSON.stringify(val)});
  }
  let out=jsonc.applyEdits(body,edits);
  if(missing.length){
    const insert=missing.join(','+eol);
    if(root){
      const at=root.offset+1;
      out=out.slice(0,at)+eol+insert+(entries.size?',':'')+(/^[\r\n]/.test(out.slice(at))?'':eol)+out.slice(at);
    }else out+=(out?eol:'')+'{'+eol+insert+eol+'}'+eol;
  }
  const result=bom+out;
  const fields=parsed(result).entries;
  for(const [k,val] of Object.entries(values))assert.equal(jsonc.getNodeValue(fields.get(k)),val);
  return result;
}
function undo(text,old,values,applied){
  if(digest(text??'')===applied)return old??'{}\r\n';
  const original=parsed(old).entries;
  let {body,bom}=parsed(text);
  for(const [k,val] of Object.entries(values)){
    const now=parsed(body).entries.get(k);
    if(!now || jsonc.getNodeValue(now)!==val)continue;
    if(original.has(k)){
      const before=original.get(k);
      body=body.slice(0,now.offset)+parsed(old).body.slice(before.offset,before.offset+before.length)+body.slice(now.offset+now.length);
    }else{
      body=jsonc.applyEdits(body,jsonc.modify(body,[k],undefined,{}));
    }
  }
  parsed(body);
  return bom+body;
}
function replace(p,previous,next){
  if(previous===next)return;
  if(fs.existsSync(p) && fs.lstatSync(p).isSymbolicLink())throw Error('Refusing to replace a settings symlink: '+p);
  if(read(p)!==previous)throw Error('Settings changed during installation. Please run again.');
  const temp=p+'.'+stamp()+'.tmp';
  write(temp,next);
  try{fs.renameSync(temp,p)}catch(err){if(fs.existsSync(temp))fs.unlinkSync(temp);throw err}
}
function compare(a,b){
  const va=a.split('.').map(Number),vb=b.split('.').map(Number);
  for(let i=0;i<3;i++)if(va[i]!==vb[i])return va[i]-vb[i];
  return 0;
}
function main(){
  if(!['install','restore','test'].includes(action))throw Error('Use Install.cmd or Restore.cmd.');
  const checks=JSON.parse(read(file('checksums.json')));
  for(const f of ['si-workbench.vsix','preferences.json']){
    if(hashFile(file(f))!==checks[f])throw Error('Package checksum mismatch: '+f);
  }
  const goal=JSON.parse(read(prefs));
  assert.equal(Object.keys(goal).length,33);
  assert.equal(goal['workbench.colorTheme'],'Source Insight Classic');
  const home=path.dirname(process.execPath);
  const launcher=read(path.join(home,'bin','code.cmd'));
  const release=launcher?.match(/\.\.\\([0-9a-f]{8,40})\\resources\\app\\out\\cli\.js/i)?.[1];
  const cli=path.join(home,release||'','resources','app','out','cli.js');
  if(!fs.existsSync(cli))throw Error('Unsupported VS Code installation path: '+home);
  const work=test?fs.mkdtempSync(path.join(os.tmpdir(),'SI-kit-test-')):null;
  const data=test?path.join(work,'local profile'):path.join(process.env.APPDATA,'Code');
  const args=test?['--user-data-dir',data,'--extensions-dir',path.join(work,'extensions')]:[];
  const user=path.join(data,'User'),settings=path.join(user,'settings.json');
  const folder=path.join(user,'SI-Layout-Backups'),record=path.join(folder,'active.json');
  if(test)console.log('Isolated test directory:',work);
  function code(params,timeout=120000){
    const p=spawnSync(process.execPath,[cli,...args,...params],{
      encoding:'utf8',windowsHide:true,timeout,maxBuffer:8*1024*1024,
      env:{...process.env,ELECTRON_RUN_AS_NODE:'1',VSCODE_IPC_HOOK_CLI:''}});
    if(p.error || p.status!==0)throw Error(p.error?.message || p.stderr || p.stdout || 'VS Code CLI failed');
    return p.stdout;
  }
  function installed(){
    const list=new Map();
    for(const line of code(['--list-extensions','--show-versions']).split(/\r?\n/)){
      const m=line.trim().match(/^([^@\s]+)@([^\s]+)$/);
      if(m)list.set(m[1].toLowerCase(),m[2]);
    }
    return list;
  }
  function install(){
    const before=read(settings),after=patch(before,goal);
    const prior=installed();
    const previous=prior.get(pkg);
    if(previous && compare(previous,version)>0)throw Error('A newer SI extension is already installed. This package will not downgrade it.');
    mkdir(folder);
    const state=read(record);
    let baseline=state?JSON.parse(state):null;
    if(!baseline){
      const backup='before-'+stamp()+'.jsonc';
      if(before!==null)write(path.join(folder,backup),before);
      baseline={backup:before===null?null:backup,wasInstalled:!!previous};
    }else if(before!==after && before!==null){
      write(path.join(folder,'retry-'+stamp()+'.jsonc'),before);
    }
    console.log('Settings backups:',folder);
    if(previous!==version){
      console.log('Installing Source Insight Layout '+version+' ...');
      code(['--install-extension',vsix,'--force']);
      if(installed().get(pkg)!==version)throw Error('Extension verification failed. Settings have not been changed.');
    }else console.log('Source Insight Layout '+version+' is already installed.');
    const next=JSON.stringify({...baseline,applied:digest(after),version},null,2);
    replace(record,state,next);
    try{replace(settings,before,after)}catch(e){
      if(state!==null)replace(record,next,state);
      throw e;
    }
    console.log('Verified '+Object.keys(goal).length+' settings and SI '+version+'.');
    if(!test && !prior.has(cpp)){
      try{
        console.log('Installing Microsoft C/C++ from the VS Code Marketplace ...');
        code(['--install-extension',cpp],180000);
        if(!installed().has(cpp))throw Error('C/C++ not found after installation.');
        console.log('Microsoft C/C++ installed.');
      }catch(e){
        console.warn('WARNING: Microsoft C/C++ was not installed. The SI layout is ready.');
        console.warn('For full C/C++ navigation, install ms-vscode.cpptools when online.');
      }
    }
  }
  function restore(){
    const state=read(record);
    if(!state){console.log('No active backup from this installer. Nothing changed.');return}
    const rec=JSON.parse(state);
    if(rec.version!==version || (rec.backup!==null && !/^before-[0-9TZ-]+[a-f0-9]+\.jsonc$/.test(rec.backup)))throw Error('Invalid backup record.');
    const old=rec.backup===null?null:read(path.join(folder,rec.backup));
    if(rec.backup!==null && old===null)throw Error('Missing backup. No changes made.');
    const now=read(settings);
    if(now!==null){
      const restored=undo(now,old,goal,rec.applied);
      write(path.join(folder,'pre-restore-'+stamp()+'.jsonc'),now);
      replace(settings,now,restored);
    }
    if(!rec.wasInstalled && installed().get(pkg)===version)code(['--uninstall-extension',pkg]);
    fs.renameSync(record,path.join(folder,'restored-'+stamp()+'.json'));
    console.log('Original layout settings restored. Other extensions were kept.');
  }
  if(test){
    const sample='\uFEFF{\r\n    // Keep this comment\r\n    "editor.fontSize": 18,\r\n    "other": { "x": "a//b", },\r\n}\r\n';
    mkdir(user);write(settings,sample);
    assert.throws(()=>patch('{invalid}',goal));
    assert.throws(()=>patch('{"a":1,"a":2}',goal));
    install();
    const merged=read(settings);
    assert(merged.includes('// Keep this comment') && merged.includes('"x": "a//b"'));
    assert.equal(patch(merged,goal),merged);
    install();restore();
    assert.equal(read(settings),sample);
    assert(!installed().has(pkg));
    const edited=patch(merged,{'editor.fontSize':17,'test.extra':true});
    const partial=parsed(undo(edited,sample,goal,digest(merged))).entries;
    assert.equal(jsonc.getNodeValue(partial.get('editor.fontSize')),17);
    assert.equal(jsonc.getNodeValue(partial.get('test.extra')),true);
    assert(!partial.has('workbench.colorTheme'));
    assert(patch(null,goal).includes('Source Insight Classic'));
    console.log('PASS: isolated VSIX install, repeat install, JSONC merge and restore.');
  }else if(action==='restore')restore();
  else install();
}
try{main()}catch(err){console.error('ERROR:',err.message);process.exitCode=1}
