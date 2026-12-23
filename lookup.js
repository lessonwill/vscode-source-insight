'use strict';
module.exports = function makeLookup(v) {
  let active;
  return function lookup(ed) {
    active?.hide();
    const doc=ed.document, s=ed.selection;
    const wordRange=doc.getWordRangeAtPosition(s.start);
    const selected=!s.isEmpty && s.start.line===s.end.line ? doc.getText(s).trim() : '';
    const original=selected || (wordRange?doc.getText(wordRange):'');
    const project=!!v.workspace.workspaceFolders?.length;
    const pick=active=v.window.createQuickPick();
    pick.title='Find References';
    pick.placeholder='Enter a symbol name and press Enter to search';
    pick.value=original;
    pick.valueSelection=[0,original.length];
    pick.sortByLabel=false;
    const search={label:project?'$(search) Search Entire Project':'$(search) Search Open Files',alwaysShow:true,description:'Enter · Case-sensitive, whole words only'};
    const current={label:'$(file-code) Search Current File Only',alwaysShow:true};
    let results=[],complete=false,closed=false;
    function render(){
      if(closed)return;
      const text=pick.value.trim();
      const same=text===original && !!wordRange && original===doc.getText(wordRange);
      const items=[search,current];
      if(same){
        const label=complete?(results.length?'References from language service: '+results.length:'No references from the language service. Press Enter to search for text.'):'Looking up references…';
        items.push({label,kind:v.QuickPickItemKind.Separator},...results);
      }
      pick.items=items;
      pick.activeItems=[search];
    }
    pick.onDidChangeValue(render);
    pick.onDidHide(()=>{closed=true;if(active===pick)active=undefined;pick.dispose()});
    pick.onDidAccept(async()=>{
      const query=pick.value.trim();
      if(!query)return;
      const item=pick.activeItems[0] || search;
      pick.hide();
      try{
        if(item.target){
          const {uri,range}=item.target;
          await v.window.showTextDocument(uri,{selection:range,preview:false});
          return;
        }
        const whole=/^[\p{L}\p{N}_$]+$/u.test(query);
        if(item===current){
          await v.commands.executeCommand('editor.actions.findWithArgs',{searchString:query,isRegex:false,matchWholeWord:whole,isCaseSensitive:true,findInSelection:false});
          return;
        }
        const opts={query,matchWholeWord:whole,isCaseSensitive:true,isRegexp:false,triggerSearch:true,focusResults:true,onlyOpenEditors:!project,contextLines:0,filesToInclude:'',filesToExclude:'',useExcludeSettingsAndIgnoreFiles:true,showIncludesExcludes:false};
        await v.commands.executeCommand('search.action.openNewEditor',opts);
      }catch(err){v.window.showErrorMessage('Could not find references — '+err.message)}
    });
    render();
    pick.show();
    if(!wordRange || !original || original!==doc.getText(wordRange))return;
    const seen=new Set();
    v.commands.executeCommand('vscode.executeReferenceProvider',doc.uri,wordRange.start).then(refs=>{
      if(closed)return;
      for(const target of refs||[]){
        const {uri,range}=target;
        if(!uri || !range || !['file','vscode-remote','untitled'].includes(uri.scheme))continue;
        const {line,character}=range.start;
        const key=uri.toString()+':'+line+':'+character;
        if(seen.has(key))continue;
        seen.add(key);
        const label=v.workspace.asRelativePath(uri,true)+':'+(line+1)+':'+(character+1);
        results.push({label,description:original,alwaysShow:true,target});
      }
      complete=true;
      if(pick.activeItems[0]===search || !pick.activeItems.length)render();
    },()=>{complete=true;if(!closed && pick.activeItems[0]===search)render()});
  };
};
