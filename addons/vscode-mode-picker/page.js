'use strict';
module.exports=(nonce,pref)=>`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}';">
<title>Welcome to VS Code</title>
<style nonce="${nonce}">
:root{color-scheme:light;--bg:#f6f8fc;--card:white;--ink:#152440;--mid:#51617a;--line:#dbe2ec;--blue:#215bc6;--green:#087462;--bluebg:#edf3ff;--greenbg:#e2f6f1}
body.vscode-dark,body.vscode-high-contrast{color-scheme:dark;--bg:#111720;--card:#1b2432;--ink:#f2f6ff;--mid:#b2c0d6;--line:#334158;--blue:#88b8ff;--green:#60d6bb;--bluebg:#20375a;--greenbg:#143c3b}
*{box-sizing:border-box}body{background:var(--bg);color:var(--ink);margin:0;padding:0;min-height:100vh;display:grid;place-items:center;font:14px/1.5 "Segoe UI",sans-serif}
main{width:min(760px,91vw);padding:clamp(16px,6vh,70px) 0}
h1,h2,p{margin:0}h1{font-size:clamp(26px,4.6vw,38px);line-height:1.2;font-weight:650;letter-spacing:-1.1px}
header p{font-size:16px;color:var(--mid);margin-top:7px}
section{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin:26px 0 20px}
article{border-radius:15px;background:var(--card);padding:clamp(16px,3.5vw,26px);display:flex;flex-direction:column;border:1px solid var(--line);box-shadow:0 4px 14px #182b4b08;--accent:var(--blue);--tint:var(--bluebg)}
article+article{--accent:var(--green);--tint:var(--greenbg)}
.icon{background:var(--tint);color:var(--accent);width:48px;height:48px;border-radius:13px;display:grid;place-items:center}
svg{width:28px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
h2{margin:15px 0 6px;font-size:22px;letter-spacing:-.45px;font-weight:650}
article p{flex:1;color:var(--mid);margin:0 0 22px;font-size:14px}
button{background:var(--accent);color:var(--card);font:600 14px "Segoe UI",sans-serif;padding:11px 15px;border:none;border-radius:8px;display:flex;align-items:center;justify-content:space-between;gap:6px;cursor:pointer}
button svg{width:18px}button:hover{filter:brightness(1.12)}button:focus-visible,label:has(:focus-visible){outline:2px solid var(--accent,var(--blue));outline-offset:4px}
fieldset{border:none;padding:0;margin:0;display:flex;gap:9px 24px;flex-wrap:wrap}label{display:flex;align-items:center;gap:7px;cursor:pointer}input{margin:0;accent-color:var(--blue);width:15px;height:15px}
footer{border-top:1px solid var(--line);margin-top:20px;padding-top:15px;font-size:13px;color:var(--mid);display:flex;align-items:center;gap:8px;flex-wrap:wrap}kbd{border:1px solid var(--line);border-radius:5px;background:var(--card);font:12px 'Segoe UI';padding:2px 6px}
@media(max-width:535px){section{grid-template-columns:1fr;gap:12px;margin:15px 0}article{display:grid;grid-template-columns:auto 1fr;gap:4px 14px}article p,button{grid-column:1/-1}article p{margin:5px 0 10px}.icon{height:38px;width:38px}h2{margin:2px 0}}
@media(max-height:520px){main{padding:12px 0}section{margin:12px 0}article{padding:14px}.icon{width:34px;height:34px}h2{margin:6px 0}article p{margin-bottom:12px}footer{margin-top:12px;padding-top:10px}}
</style></head><body><main>
<header><h1>Welcome to VS Code</h1><p>Choose your mode</p></header>
<section aria-label="Modes">
<article><div class="icon"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M7 7l-5 5 5 5m10-10 5 5-5 5M14 4l-4 16"/></svg></div>
<h2>Source Insight</h2><p>Browse projects, jump to symbols and trace function calls.</p>
<button id="source">Open Code Editor<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 12h16m-6-6 6 6-6 6"/></svg></button></article>
<article><div class="icon"><svg aria-hidden="true" viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="m6 9 3 3-3 3m6 0h5"/></svg></div>
<h2>SecureCRT</h2><p>Open SSH, Telnet and serial connections in Nexus Terminal.</p>
<button id="terminal">Open Terminal<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 12h16m-6-6 6 6-6 6"/></svg></button></article>
</section>
<fieldset aria-label="On startup"><label><input type="radio" name="start" id="always" ${pref==='welcome'?'checked':''}>Always show Welcome</label><label><input type="radio" name="start" id="remember" ${pref!=='welcome'?'checked':''}>Remember my choice</label></fieldset>
<footer><kbd>Ctrl + Alt + F12</kbd> Switch Mode</footer></main>
<script nonce="${nonce}">
const api=acquireVsCodeApi(), byId=id=>document.getElementById(id);
for(const mode of ['source','terminal'])byId(mode).onclick=()=>api.postMessage({action:'open',mode,remember:byId('remember').checked});
byId('always').onchange=()=>api.postMessage({action:'reset'});
</script></body></html>`;
