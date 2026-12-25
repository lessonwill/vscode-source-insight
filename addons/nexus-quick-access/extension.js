'use strict';
const vscode = require('vscode');
const readCatalog = require('./catalog');
const RECENT = 'nxQuickRecent', FAVORITES = 'nxQuickFavorites';
const exec = (...args) => vscode.commands.executeCommand(...args);

function activate(context) {
  const store = context.globalState;
  let recent = store.get('recent', []), favorites = store.get('favorites', []);
  let catalog = new Map(), signature, failed = false;
  const changed = new vscode.EventEmitter();
  const keep = d => context.subscriptions.push(d);
  keep(changed);
  function refresh() {
    try {
      const list = readCatalog(context.globalStorageUri.fsPath);
      const next = JSON.stringify(list);
      if (signature !== next || failed) {
        catalog = new Map(list.map(p => [p.key,p]));
        signature = next;
        failed = false;
        changed.fire();
      }
      return true;
    } catch {
      if (!failed) vscode.window.showWarningMessage('Nexus profiles unavailable. Try Refresh Quick Access.');
      failed = true;
      return false;
    }
  }
  function save(which, list) {
    if (which === 'recent') recent = list;
    else favorites = list;
    changed.fire();
    return store.update(which, list);
  }
  function record(key) {
    if (key && recent[0] !== key) return save('recent', [key, ...recent.filter(k => k !== key && catalog.has(k))].slice(0,10));
  }
  function provider(id) {
    return {
      onDidChangeTreeData: changed.event,
      getChildren: parent => parent ? [] : (id === RECENT ? recent : favorites).map(k => catalog.get(k)).filter(Boolean),
      getTreeItem(p) {
        const item = new vscode.TreeItem(p.name);
        item.id = p.key;
        item.contextValue = favorites.includes(p.key) ? 'nxStar' : 'nxPlain';
        item.iconPath = new vscode.ThemeIcon(({serial:'plug',localShell:'terminal',server:'remote'})[p.kind]);
        item.description = p.type;
        item.tooltip = [p.name, p.type, p.group].filter(Boolean).join(' · ');
        item.command = {command:'nxQuick.open', title:'Connect', arguments:[p.key]};
        return item;
      }
    };
  }
  const views = [RECENT,FAVORITES].map(id => vscode.window.createTreeView(id,{treeDataProvider:provider(id)}));
  for (const view of views) {
    keep(view);
    keep(view.onDidChangeVisibility(e => { if (e.visible) refresh(); }));
  }
  const command = (id, handler) => keep(vscode.commands.registerCommand('nxQuick.' + id,handler));
  async function add(item) {
    if (!refresh()) return;
    const id = item?.server?.id || item?.profile?.id;
    const matches = id ? [...catalog.values()].filter(p => p.id === id) : [];
    let key = item?.key || (matches.length === 1 ? matches[0].key : undefined);
    if (!key) {
      const items = [...catalog.values()].filter(p => !favorites.includes(p.key))
        .sort((a,b) => a.name.localeCompare(b.name,undefined,{numeric:true}))
        .map(p => ({label:p.name,description:[p.type,p.group].filter(Boolean).join(' · '),key:p.key}));
      if (!items.length) return vscode.window.showInformationMessage('No additional saved Nexus profiles available.');
      key = (await vscode.window.showQuickPick(items,{title:'Add to Favorites',matchOnDescription:true,placeHolder:'Choose a saved Nexus connection'}))?.key;
    }
    if (catalog.has(key) && !favorites.includes(key)) await save('favorites',[key,...favorites]);
  }
  command('add',add);
  command('pick',() => add());
  command('remove',item => item?.key && save('favorites',favorites.filter(k => k !== item.key)));
  command('forget',item => item?.key && save('recent',recent.filter(k => k !== item.key)));
  command('clear',async () => {
    if (recent.length && await vscode.window.showWarningMessage('Clear recent Nexus connections? Favorites and saved profiles will be kept.',{modal:true},'Clear Recent') === 'Clear Recent') await save('recent',[]);
  });
  command('refresh',refresh);
  command('open',async key => {
    if (!refresh()) return;
    const p = catalog.get(key);
    if (!p) return vscode.window.showWarningMessage('This Nexus profile is no longer available.');
    await exec('nexus.' + p.kind + '.connect',p.id,{noPickerFallback:true});
  });

  // Match only saved Nexus terminals. Never inspect input, output or shell history.
  const known = new WeakMap();
  function identify(t) {
    if (known.has(t)) return known.get(t);
    const name = t.name.replace(/^● /,'');
    let matches = [...catalog.values()].filter(p => name === 'Nexus ' + p.type + ': ' + p.name);
    if (!matches.length) matches = [...catalog.values()].filter(p => p.kind === 'serial' &&
      (name === 'Nexus Serial: ' + p.name + ' [Smart Follow]' || (p.port && name === 'Nexus Serial: ' + p.port)));
    if (matches.length === 1) {
      known.set(t,matches[0].key);
      return matches[0].key;
    }
  }
  let retry;
  function observe(t) {
    if (!t || !/^(?:● )?Nexus (SSH|Telnet|Serial|Local Shell): /.test(t.name)) return;
    const key = identify(t);
    if (key && catalog.has(key)) return record(key);
    clearTimeout(retry);
    retry = setTimeout(() => {
      if (vscode.window.terminals.includes(t) && refresh() && (!vscode.window.activeTerminal || vscode.window.activeTerminal === t)) record(identify(t));
    },1800);
  }
  keep({dispose:() => clearTimeout(retry)});
  keep(vscode.window.onDidOpenTerminal(observe));
  keep(vscode.window.onDidChangeActiveTerminal(observe));
  keep(vscode.window.onDidChangeWindowState(e => { if (e.focused) refresh(); }));
  refresh();
  for (const t of vscode.window.terminals) if (!recent.includes(identify(t))) observe(t);
  observe(vscode.window.activeTerminal);

  // Move only these two views within their existing container, once.
  async function arrange() {
    for (const id of [FAVORITES,RECENT]) {
      await exec(id + '.focus');
      for (let step=0;step<10;step++) await exec('views.moveViewUp');
    }
    await exec('nexusCommandCenter.focus');
    await store.update('arranged',true);
  }
  command('arrange',arrange);
  if (vscode.extensions.getExtension('sentriflow.vscode-nexterminal') && !store.get('arranged') && !vscode.workspace.workspaceFolders?.length) {
    const timer = setTimeout(() => arrange().catch(() => {}),1200);
    keep({dispose:() => clearTimeout(timer)});
  }
}
module.exports = {activate};
