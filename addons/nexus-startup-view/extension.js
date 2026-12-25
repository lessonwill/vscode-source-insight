'use strict';
const vscode = require('vscode');

exports.activate = async function () {
  // Show the connection list only in empty windows of this dedicated instance.
  if (vscode.workspace.workspaceFile || vscode.workspace.workspaceFolders?.length) return;
  const nexus = vscode.extensions.getExtension('sentriflow.vscode-nexterminal');
  if (!nexus) {
    const open = 'Find Nexus Terminal';
    const choice = await vscode.window.showWarningMessage(
      'Install Nexus Terminal in this window, then reload to enable connections.', open);
    if (choice === open) await vscode.commands.executeCommand('workbench.extensions.search', '@id:sentriflow.vscode-nexterminal');
    return;
  }
  try {
    await nexus.activate();
    await vscode.commands.executeCommand('nexusCommandCenter.focus');
    // Provide a local tab in an empty instance. Never submit input or connect a device.
    if (!vscode.window.terminals.length && !vscode.window.tabGroups.all.some(g => g.tabs.length)) {
      const terminal = vscode.window.createTerminal({
        name: 'Local',
        location: vscode.TerminalLocation.Editor
      });
      terminal.show();
    }
  } catch (error) {
    console.warn('Nexus startup view was unavailable.', error.message);
  }
};
