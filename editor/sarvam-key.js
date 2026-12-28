'use strict';
// The visitor's own Sarvam API key: kept in this browser only, sent with each AI request as X-Sarvam-Key.
// The server passes it to Sarvam for that one request and never stores or logs it.
const SARVAM_KEY_STORE='wordroom:sarvam-key';
const SARVAM_KEYS_URL='https://indus.sarvam.ai/key-management';
const sarvamServer={serverKey:false,checked:false};
function readSarvamKey(){try{return localStorage.getItem(SARVAM_KEY_STORE)||sessionStorage.getItem(SARVAM_KEY_STORE)||'';}catch{return '';}}
function writeSarvamKey(key,remember){try{localStorage.removeItem(SARVAM_KEY_STORE);sessionStorage.removeItem(SARVAM_KEY_STORE);if(key)(remember?localStorage:sessionStorage).setItem(SARVAM_KEY_STORE,key);}catch{}updateSarvamKeyUI();}
function sarvamKeyHeaders(){const key=readSarvamKey();return key?{'X-Sarvam-Key':key}:{};}
function sarvamKeyLooksValid(key){return /^[A-Za-z0-9._-]{16,256}$/.test(key);}
async function checkSarvamServer(){
 if(sarvamServer.checked)return sarvamServer;
 try{const response=await fetch('/api/status');if(response.ok){const data=await response.json();sarvamServer.serverKey=!!data.serverKey;}}catch{}
 sarvamServer.checked=true;updateSarvamKeyUI();return sarvamServer;
}
// Before an AI call: true when a key is available, otherwise the key dialog opens and the call should stop.
async function ensureSarvamKey(reason){
 if(readSarvamKey())return true;
 if((await checkSarvamServer()).serverKey)return true;
 openSarvamKeyDialog(reason||'Add your Sarvam API key to use this feature.');return false;
}
// After an AI call fails: opens the dialog when the failure is about the key.
function handleSarvamKeyError(data){
 const code=data&&data.code;
 if(code==='KEY_REQUIRED'||code==='KEY_REJECTED'||code==='KEY_INVALID'){openSarvamKeyDialog(code==='KEY_REQUIRED'?'Add your Sarvam API key to use this feature.':'Sarvam did not accept this key. Paste a new one.');return true;}
 if(code==='NO_CREDITS'){openSarvamKeyDialog('Your Sarvam credits have run out. Add credits in the Sarvam dashboard, then try again.');return true;}
 return false;
}
const sarvamKeyDialog=create('dialog',{id:'sarvamKeyDialog',className:'key-dialog'});
sarvamKeyDialog.setAttribute('aria-labelledby','sarvamKeyTitle');
sarvamKeyDialog.innerHTML=`<form method="dialog" class="key-dialog-close"><button class="dialog-close" aria-label="Close">×</button></form>
<div class="eyebrow">AI features</div>
<h2 id="sarvamKeyTitle">Your Sarvam API key</h2>
<p class="key-lead">Transcription and AI placement run on <a href="https://www.sarvam.ai" target="_blank" rel="noopener">Sarvam AI</a> with your own key. New Sarvam accounts get ₹100 of free credits, about 3 hours of transcription at today’s price.</p>
<button id="sarvamKeyVideoToggle" type="button" class="key-video-toggle" aria-expanded="false" aria-controls="sarvamKeyVideo"><span aria-hidden="true">▶</span><b>Watch how, 30 seconds</b></button>
<video id="sarvamKeyVideo" class="key-video" src="site/media/sarvam-key.mp4" poster="site/media/sarvam-key.jpg" controls muted playsinline preload="none" aria-label="Video: getting a Sarvam key and adding it to Wordroom" hidden></video>
<p id="sarvamKeyMessage" class="key-message" role="alert" hidden></p>
<ol class="key-steps">
<li><span>1</span><div><b>Sign up on Sarvam</b><small>Open the <a href="${SARVAM_KEYS_URL}" target="_blank" rel="noopener">Sarvam dashboard ↗</a> and create a free account.</small></div></li>
<li><span>2</span><div><b>Create a key</b><small>Go to <em>API Keys</em> and choose to create a new key.</small></div></li>
<li><span>3</span><div><b>Copy it straight away</b><small>Sarvam shows a key only once. If you lose it, delete it there and make a new one.</small></div></li>
<li><span>4</span><div><b>Paste it below</b><small>That’s it. Every AI feature in Wordroom can now use it.</small></div></li>
</ol>
<label class="field" for="sarvamKeyInput">API key</label>
<div class="key-input"><input id="sarvamKeyInput" type="password" autocomplete="off" spellcheck="false" placeholder="Paste your Sarvam key"><button id="sarvamKeyReveal" type="button" class="text-button" aria-pressed="false">Show</button></div>
<label class="check"><input id="sarvamKeyRemember" type="checkbox" checked> Remember on this device</label>
<p class="key-privacy">Your key stays in this browser. Each AI request sends it to this Wordroom server, which passes it to Sarvam and never stores or logs it. Your video never leaves your device; transcription sends only the audio.</p>
<p id="sarvamServerNote" class="key-privacy" hidden>This server has its own key too. If you add yours, Wordroom uses yours.</p>
<div class="key-actions"><button id="sarvamKeyRemove" type="button" class="text-button">Remove key</button><button id="sarvamKeySave" type="button" class="primary">Save key</button></div>
<p class="key-foot"><a href="/docs#sarvam-key" target="_blank" rel="noopener">Read the full guide ↗</a></p>`;
document.body.append(sarvamKeyDialog);
function openSarvamKeyDialog(message){
 const note=$('sarvamKeyMessage');note.hidden=!message;note.textContent=message||'';
 const key=readSarvamKey();$('sarvamKeyInput').value=key;$('sarvamKeyRemove').hidden=!key;
 $('sarvamKeyRemember').checked=!key||(()=>{try{return !!localStorage.getItem(SARVAM_KEY_STORE);}catch{return true;}})();
 $('sarvamServerNote').hidden=!sarvamServer.serverKey;
 if(!sarvamKeyDialog.open)sarvamKeyDialog.showModal();
 setTimeout(()=>$('sarvamKeyInput').focus(),0);
}
$('sarvamKeyReveal').onclick=()=>{const input=$('sarvamKeyInput'),show=input.type==='password';input.type=show?'text':'password';$('sarvamKeyReveal').textContent=show?'Hide':'Show';$('sarvamKeyReveal').setAttribute('aria-pressed',String(show));};
$('sarvamKeySave').onclick=()=>{
 const key=$('sarvamKeyInput').value.trim(),note=$('sarvamKeyMessage');
 if(!sarvamKeyLooksValid(key)){note.hidden=false;note.textContent=key?'That does not look like a Sarvam key. Copy it again from the dashboard.':'Paste your key first.';$('sarvamKeyInput').focus();return;}
 writeSarvamKey(key,$('sarvamKeyRemember').checked);sarvamKeyDialog.close();status('Sarvam key saved in this browser');
};
// The how-to video plays inline, and stops when it is hidden or the dialog closes.
function showSarvamKeyVideo(open){const video=$('sarvamKeyVideo'),toggle=$('sarvamKeyVideoToggle');video.hidden=!open;toggle.setAttribute('aria-expanded',String(open));toggle.querySelector('b').textContent=open?'Hide the video':'Watch how, 30 seconds';if(open)video.play().catch(()=>{});else video.pause();}
$('sarvamKeyVideoToggle').onclick=()=>showSarvamKeyVideo($('sarvamKeyVideo').hidden);
sarvamKeyDialog.addEventListener('close',()=>showSarvamKeyVideo(false));
$('sarvamKeyInput').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('sarvamKeySave').click();}};
$('sarvamKeyRemove').onclick=()=>{writeSarvamKey('',false);$('sarvamKeyInput').value='';$('sarvamKeyRemove').hidden=true;status('Sarvam key removed from this browser');};
// A key button in the header, so the key is always one click away.
const sarvamKeyButton=create('button',{id:'sarvamKeyButton',className:'key-button',type:'button'});
sarvamKeyButton.onclick=()=>openSarvamKeyDialog();
const libraryKeyButton=document.getElementById('libraryKey');if(libraryKeyButton)libraryKeyButton.onclick=()=>openSarvamKeyDialog();
document.querySelector('.header-actions')?.prepend(sarvamKeyButton);
function updateSarvamKeyUI(){
 const own=!!readSarvamKey(),ready=own||sarvamServer.serverKey;
 for(const button of [sarvamKeyButton,document.getElementById('libraryKey')].filter(Boolean)){
  button.classList.toggle('ready',ready);
  button.innerHTML=`<i aria-hidden="true"></i>${own?'Sarvam key':sarvamServer.serverKey?'Server key':'Add Sarvam key'}`;
  button.title=own?'Your Sarvam key is saved in this browser':sarvamServer.serverKey?'This server has a Sarvam key. Add your own to use it instead.':'AI features need your own Sarvam API key';
 }
 const inline=document.getElementById('sttKey');if(inline){inline.textContent=ready?'Sarvam key ✓':'Add Sarvam key';inline.classList.toggle('ready',ready);}
}
// Site links show only on the project library screen.
const libraryView=document.getElementById('library');
if(libraryView){const sync=()=>document.body.classList.toggle('in-library',!libraryView.hidden);new MutationObserver(sync).observe(libraryView,{attributes:true,attributeFilter:['hidden']});sync();}
window.addEventListener('storage',e=>{if(e.key===SARVAM_KEY_STORE)updateSarvamKeyUI();});
updateSarvamKeyUI();checkSarvamServer();
