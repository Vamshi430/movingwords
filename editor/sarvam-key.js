'use strict';
// The visitor's own Sarvam API key: kept in this browser only, and sent with each AI request straight to Sarvam
// (editor/sarvam-api.mjs). No Moving Words server sees it. A self-hosted server with its own key is used only by
// visitors who have no key of their own.
const SARVAM_KEY_STORE='wordroom:sarvam-key';
const SARVAM_KEYS_URL='https://indus.sarvam.ai/key-management';
const sarvamServer={serverKey:false,checked:false};
function readSarvamKey(){try{return localStorage.getItem(SARVAM_KEY_STORE)||sessionStorage.getItem(SARVAM_KEY_STORE)||'';}catch{return '';}}
function writeSarvamKey(key,remember){try{localStorage.removeItem(SARVAM_KEY_STORE);sessionStorage.removeItem(SARVAM_KEY_STORE);if(key)(remember?localStorage:sessionStorage).setItem(SARVAM_KEY_STORE,key);}catch{}updateSarvamKeyUI();}
function sarvamKeyLooksValid(key){return /^[A-Za-z0-9._-]{16,256}$/.test(key);}
// A static copy of Moving Words (Cloudflare Pages and the like) has no server to ask.
const staticHosting=document.querySelector('meta[name="movingwords-hosting"]')?.content==='static';
async function checkSarvamServer(){
 if(sarvamServer.checked)return sarvamServer;
 if(!staticHosting)try{const response=await fetch('/api/status');if(response.ok){const data=await response.json();sarvamServer.serverKey=!!data.serverKey;}}catch{}
 sarvamServer.checked=true;updateSarvamKeyUI();return sarvamServer;
}
// Before an AI call: true when a key is available, otherwise the key dialog opens and the call should stop.
async function ensureSarvamKey(reason){
 if(readSarvamKey())return true;
 if((await checkSarvamServer()).serverKey)return true;
 openSarvamKeyDialog(reason||'This needs a Sarvam key. Watch the video to get one for free, then paste it here.');return false;
}
// After an AI call fails: opens the dialog when the failure is about the key.
function handleSarvamKeyError(data){
 const code=data&&data.code;
 if(code==='KEY_REQUIRED'||code==='KEY_REJECTED'||code==='KEY_INVALID'){openSarvamKeyDialog(code==='KEY_REQUIRED'?'This needs a Sarvam key. Watch the video to get one for free, then paste it here.':'Sarvam did not accept this key. Create a new one and paste it here; the video shows how.');return true;}
 if(code==='NO_CREDITS'){openSarvamKeyDialog('Your Sarvam credits have run out. Add credits in the Sarvam dashboard, then try again.');return true;}
 return false;
}
// Sarvam calls: with the visitor's own key, straight from this browser to Sarvam; without one, through this
// Moving Words server if it has its own key. Errors carry the codes handleSarvamKeyError understands.
let sarvamApiModule;
const sarvamApi=()=>sarvamApiModule??=import('./sarvam-api.mjs');
async function viaServer(path,init){
 const response=await fetch(path,{...init,headers:{'X-Moving-Words-Request':'1',...init.headers}});const data=await response.json().catch(()=>({}));
 if(!response.ok)throw Object.assign(Error(data.error||'Request failed'),{code:data.code});return data;
}
async function sarvamTranscribe(wav,{language,mode,duration,signal}){
 const key=readSarvamKey();
 try{
  if(key)return await (await sarvamApi()).transcribeWithSarvam(wav,{key,language,mode,duration,signal});
  return await viaServer('/api/transcribe?'+new URLSearchParams({language,mode}),{method:'POST',headers:{'Content-Type':'audio/wav'},body:wav,signal});
 }catch(error){if(error.name==='AbortError')throw error;handleSarvamKeyError(error);throw error;}
}
async function sarvamPlacement(words,duration){
 const key=readSarvamKey();
 try{
  if(key){const api=await sarvamApi();return await api.generatePlacement(api.validateTranscriptInput({words,duration}),key);}
  return await viaServer('/api/caption-placement',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({words,duration})});
 }catch(error){handleSarvamKeyError(error);throw error;}
}
// The 30-second video that shows how to get a key: the same player in the dialog and on the project library's card.
// Its poster stays clean until the visitor asks for the video; then the normal controls take over.
function sarvamKeyVideoMarkup(id){return `<div class="key-card-media"><video id="${id}" class="key-card-video" src="site/media/sarvam-key.mp4" poster="site/media/sarvam-key.jpg" playsinline preload="none" aria-label="Video: getting a free Sarvam key and adding it to Moving Words"></video><button type="button" class="key-card-play"><span aria-hidden="true"></span>Watch how · 30 s</button></div>`;}
function playSarvamKeyVideo(video){video.closest('.key-card-media').querySelector('.key-card-play').hidden=true;video.controls=true;video.play().catch(()=>{});}
function resetSarvamKeyVideo(video){video.pause();video.controls=false;if(video.currentTime)video.load();video.closest('.key-card-media').querySelector('.key-card-play').hidden=false;}
document.addEventListener('click',e=>{const play=e.target.closest?.('.key-card-play');if(play)playSarvamKeyVideo(play.parentElement.querySelector('video'));});
// A line for every place that needs the key: it opens the dialog with the video already playing, and goes away once a key is ready.
function sarvamKeyHelp(){
 const help=create('button',{type:'button',className:'key-help'});help.innerHTML='<i aria-hidden="true"></i><span>How to get a free key<small>30 s video · 100 free credits</small></span>';
 help.onclick=()=>openSarvamKeyDialog('',true);return help;
}
const sarvamKeyDialog=create('dialog',{id:'sarvamKeyDialog',className:'key-dialog'});
sarvamKeyDialog.setAttribute('aria-labelledby','sarvamKeyTitle');
sarvamKeyDialog.innerHTML=`<form method="dialog" class="key-dialog-close"><button class="dialog-close" aria-label="Close">×</button></form>
<div class="key-dialog-grid">
<div class="key-dialog-watch">
<h2 id="sarvamKeyTitle">Get your free Sarvam key</h2>
<p class="key-lead">Moving Words uses <a href="https://www.sarvam.ai" target="_blank" rel="noopener">Sarvam AI</a> to turn speech into captions. A new Sarvam account gets <b>100 free credits</b>, enough for about 200 minutes of video.</p>
${sarvamKeyVideoMarkup('sarvamKeyVideo')}
<p class="key-foot"><a href="/docs#sarvam-key" target="_blank" rel="noopener">Read the full guide ↗</a></p>
</div>
<div class="key-dialog-steps">
<p id="sarvamKeyMessage" class="key-message" role="alert" hidden></p>
<ol class="key-steps">
<li><span>1</span><div><b>Sign up on Sarvam, free</b><small>Open the <a href="${SARVAM_KEYS_URL}" target="_blank" rel="noopener">Sarvam dashboard ↗</a> and create an account.</small></div></li>
<li><span>2</span><div><b>Create a key and copy it</b><small>Go to <em>API Keys</em>. Sarvam shows a key only once, so copy it straight away.</small></div></li>
<li><span>3</span><div><b>Paste it here</b><small>That’s it. After the free credits, you pay Sarvam only for what you use.</small></div></li>
</ol>
<label class="field" for="sarvamKeyInput">Your Sarvam key</label>
<div class="key-input"><input id="sarvamKeyInput" type="password" autocomplete="off" spellcheck="false" placeholder="Paste your Sarvam key"><button id="sarvamKeyReveal" type="button" class="text-button" aria-pressed="false">Show</button></div>
<label class="check"><input id="sarvamKeyRemember" type="checkbox" checked> Remember on this device</label>
<p class="key-privacy">Your key stays in this browser and goes straight to Sarvam with each request. No Moving Words server sees it. Your video never leaves your device; transcription sends only the audio.</p>
<p id="sarvamServerNote" class="key-privacy" hidden>This server has its own key too. If you add yours, Moving Words uses yours.</p>
<div class="key-actions"><button id="sarvamKeyRemove" type="button" class="text-button">Remove key</button><button id="sarvamKeySave" type="button" class="primary">Save key</button></div>
</div>
</div>`;
document.body.append(sarvamKeyDialog);
function openSarvamKeyDialog(message,watch=false){
 const note=$('sarvamKeyMessage');note.hidden=!message;note.textContent=message||'';
 const key=readSarvamKey();$('sarvamKeyInput').value=key;$('sarvamKeyTitle').textContent=key?'Your Sarvam key':'Get your free Sarvam key';$('sarvamKeyRemove').hidden=!key;
 $('sarvamKeyRemember').checked=!key||(()=>{try{return !!localStorage.getItem(SARVAM_KEY_STORE);}catch{return true;}})();
 $('sarvamServerNote').hidden=!sarvamServer.serverKey;
 if(!sarvamKeyDialog.open)sarvamKeyDialog.showModal();
 // Focus must not scroll the video out of view on small screens.
 sarvamKeyDialog.scrollTop=0;if(watch)playSarvamKeyVideo($('sarvamKeyVideo'));else setTimeout(()=>$('sarvamKeyInput').focus({preventScroll:true}),0);
}
$('sarvamKeyReveal').onclick=()=>{const input=$('sarvamKeyInput'),show=input.type==='password';input.type=show?'text':'password';$('sarvamKeyReveal').textContent=show?'Hide':'Show';$('sarvamKeyReveal').setAttribute('aria-pressed',String(show));};
$('sarvamKeySave').onclick=()=>{
 const key=$('sarvamKeyInput').value.trim(),note=$('sarvamKeyMessage');
 if(!sarvamKeyLooksValid(key)){note.hidden=false;note.textContent=key?'That does not look like a Sarvam key. Copy it again from the dashboard.':'Paste your key first.';$('sarvamKeyInput').focus();return;}
 writeSarvamKey(key,$('sarvamKeyRemember').checked);sarvamKeyDialog.close();status('Sarvam key saved in this browser');
};
sarvamKeyDialog.addEventListener('close',()=>resetSarvamKeyVideo($('sarvamKeyVideo')));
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
  button.title=own?'Your Sarvam key is saved in this browser':sarvamServer.serverKey?'This server has a Sarvam key. Add your own to use it instead.':'Get a free Sarvam key to transcribe; the video shows how';
 }
 const card=document.getElementById('sarvamKeyCard');
 // The card waits for the server check, so it never flashes on a server that has its own key.
 if(card){const show=!ready&&sarvamServer.checked&&!keyCardDismissed();if(card.hidden===show){card.hidden=!show;if(!show)card.querySelector('video')?.pause();}}
 const inline=document.getElementById('sttKey');if(inline){inline.textContent=ready?'Sarvam key ✓':'Add Sarvam key';inline.classList.toggle('ready',ready);}
 for(const help of document.querySelectorAll('.key-help'))help.hidden=ready||!sarvamServer.checked;
}
// The project library opens with a key card until a key is saved, so nobody discovers the key only when Transcribe stops them.
// "Not now" hides it for this browser session; it comes back on the next visit.
const KEY_CARD_HIDDEN='wordroom:key-card-hidden';
const sarvamKeyCard=create('section',{id:'sarvamKeyCard',className:'key-card'});
sarvamKeyCard.setAttribute('aria-labelledby','sarvamKeyCardTitle');sarvamKeyCard.hidden=true;
sarvamKeyCard.innerHTML=`${sarvamKeyVideoMarkup('sarvamKeyCardVideo')}
<div class="key-card-body">
<div class="eyebrow">Before you start · takes a minute</div>
<h2 id="sarvamKeyCardTitle">Get your free Sarvam key</h2>
<p>To turn your speech into captions, Moving Words uses <a href="https://www.sarvam.ai" target="_blank" rel="noopener">Sarvam AI</a> with your own key. You pay Sarvam only for what you use, and new Sarvam accounts get <b>100 free credits</b>: enough for about 200 minutes of video.</p>
<div class="key-card-actions"><button id="sarvamKeyCardAdd" type="button" class="primary">Add Sarvam key</button><button id="sarvamKeyCardLater" type="button" class="text-button">Not now</button></div>
<small>The video shows every step. Styles, editing and export work without a key.</small>
</div>`;
document.querySelector('#library .library-top')?.before(sarvamKeyCard);
$('sarvamKeyCardAdd').onclick=()=>{sarvamKeyCard.querySelector('video').pause();openSarvamKeyDialog();};
$('sarvamKeyCardLater').onclick=()=>{try{sessionStorage.setItem(KEY_CARD_HIDDEN,'1');}catch{}sarvamKeyCard.querySelector('video').pause();updateSarvamKeyUI();};
function keyCardDismissed(){try{return sessionStorage.getItem(KEY_CARD_HIDDEN)==='1';}catch{return false;}}
// Site links show only on the project library screen.
const libraryView=document.getElementById('library');
if(libraryView){const sync=()=>document.body.classList.toggle('in-library',!libraryView.hidden);new MutationObserver(sync).observe(libraryView,{attributes:true,attributeFilter:['hidden']});sync();}
window.addEventListener('storage',e=>{if(e.key===SARVAM_KEY_STORE)updateSarvamKeyUI();});
updateSarvamKeyUI();checkSarvamServer();
