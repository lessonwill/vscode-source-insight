'use strict';
const path = require('node:path');

// Nexus 2.8 uses its VS Code global state for saved profiles. Project only
// the fields used in the UI. Do not load addresses, credentials or commands.
function readCatalog(storage) {
  const { DatabaseSync } = require('node:sqlite');
  const db = new DatabaseSync(path.join(storage, '..', 'state.vscdb'), {readOnly:true});
  try {
    const query = db.prepare(`SELECT
      json_extract(p.value,'$.id') AS id, json_extract(p.value,'$.name') AS name,
      json_extract(p.value,'$.group') AS folder, json_extract(p.value,'$.protocol') AS protocol,
      json_extract(p.value,'$.path') AS portName
      FROM ItemTable AS t, json_each(CAST(t.value AS TEXT), ?) AS p
      WHERE t.key = 'sentriflow.vscode-nexterminal' COLLATE NOCASE`);
    const result = [];
    for (const [kind, collection] of [['server','servers'],['serial','serialProfiles'],['localShell','localShellProfiles']]) {
      for (const row of query.all('$."nexus.' + collection + '"')) {
        if (!row.id || !row.name) continue;
        const type = kind === 'serial' ? 'Serial' : kind === 'localShell' ? 'Local Shell' :
          String(row.protocol).toLowerCase() === 'telnet' ? 'Telnet' : 'SSH';
        result.push({key:kind + ':' + row.id, kind, id:row.id, name:row.name, group:row.folder || '', type,
          port:kind === 'serial' ? row.portName : undefined});
      }
    }
    return result;
  } finally { db.close(); }
}
module.exports = readCatalog;
