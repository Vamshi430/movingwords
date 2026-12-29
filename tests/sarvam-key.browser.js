async () => {
 const store='wordroom:sarvam-key',before=localStorage.getItem(store),originalFetch=window.fetch,dialog=document.getElementById('sarvamKeyDialog');
 const results={};
 try{
  localStorage.removeItem(store);sessionStorage.removeItem(store);sessionStorage.removeItem('wordroom:key-card-hidden');await checkSarvamServer();updateSarvamKeyUI();
  // The project library leads with a key card (with the how-to video) until a key is saved.
  const card=$('sarvamKeyCard'),cardVideo=card.querySelector('video'),cardPlay=card.querySelector('.key-card-play');
  results.keyCardShowsWithoutKey=!card.hidden&&!!card.closest('#library')&&cardVideo.getAttribute('src')==='site/media/sarvam-key.mp4'&&card.textContent.includes('100 free credits');
  results.keyCardVideoStartsClean=!cardVideo.controls&&!cardPlay.hidden&&cardVideo.preload==='none';
  cardPlay.click();
  results.keyCardPlayShowsControls=cardPlay.hidden&&cardVideo.controls&&!cardVideo.muted;
  cardVideo.pause();
  $('sarvamKeyCardAdd').click();
  results.keyCardOpensDialog=dialog.open;dialog.close();
  results.headerAsksForKey=$('sarvamKeyButton').textContent.includes('Add Sarvam key')&&!$('sarvamKeyButton').classList.contains('ready');
  results.noKeyStored=!readSarvamKey();
  results.aiCallStopsWithoutKey=(await ensureSarvamKey('Add your key for this test.'))===false;
  results.dialogOpens=dialog.open&&$('sarvamKeyMessage').textContent==='Add your key for this test.';
  $('sarvamKeyInput').value='not a key';$('sarvamKeySave').click();
  results.malformedKeyRejected=dialog.open&&!localStorage.getItem(store)&&!$('sarvamKeyMessage').hidden;
  $('sarvamKeyInput').value='  sk_test_movingwords_1234567890  ';$('sarvamKeyRemember').checked=true;$('sarvamKeySave').click();
  results.savedAndClosed=!dialog.open&&localStorage.getItem(store)==='sk_test_movingwords_1234567890';
  results.keyCardHidesWithKey=card.hidden;
  results.headerShowsKey=$('sarvamKeyButton').textContent.includes('Sarvam key')&&$('sarvamKeyButton').classList.contains('ready');
  results.inlineChipReady=$('sttKey').classList.contains('ready');
  results.aiCallProceedsWithKey=(await ensureSarvamKey())===true;
  let sent=null;
  let serverCalls=0;window.fetch=async(url,init={})=>{if(String(url).startsWith('/api/'))serverCalls++;if(String(url)==='https://api.sarvam.ai/v1/chat/completions'){sent=init.headers||{};return new Response(JSON.stringify({choices:[{finish_reason:'stop',message:{content:'{"keywords":[]}'}}]}),{status:200,headers:{'Content-Type':'application/json'}});}return originalFetch(url,init);};
  $('generatePlacement').click();
  for(let i=0;i<50&&!sent;i++)await new Promise(r=>setTimeout(r,20));
  // The key goes straight to Sarvam; no Moving Words server is asked.
  results.keySentStraightToSarvam=sent?.['api-subscription-key']==='sk_test_movingwords_1234567890'&&serverCalls===0;
  window.fetch=originalFetch;
  openSarvamKeyDialog();$('sarvamKeyRemember').checked=false;$('sarvamKeyInput').value='sk_session_only_1234567890';$('sarvamKeySave').click();
  results.sessionOnlyWhenNotRemembered=!localStorage.getItem(store)&&sessionStorage.getItem(store)==='sk_session_only_1234567890';
  openSarvamKeyDialog();$('sarvamKeyRemove').click();dialog.close();
  results.removed=!readSarvamKey()&&$('sarvamKeyButton').textContent.includes('Add Sarvam key');
  results.keyCardReturnsWhenKeyRemoved=!card.hidden;
  $('sarvamKeyCardLater').click();
  results.notNowHidesForThisSession=card.hidden&&sessionStorage.getItem('wordroom:key-card-hidden')==='1';
  results.rejectedKeyReopensDialog=handleSarvamKeyError({code:'KEY_REJECTED'})&&dialog.open&&$('sarvamKeyMessage').textContent.includes('did not accept');
  dialog.close();
  results.unrelatedErrorIgnored=handleSarvamKeyError({code:'TIMEOUT'})===false&&!dialog.open;
  // The how-to video opens inline from the dialog and is hidden and paused again when the dialog closes.
  openSarvamKeyDialog();const video=$('sarvamKeyVideo'),toggle=$('sarvamKeyVideoToggle');
  results.videoStartsHidden=video.hidden&&toggle.getAttribute('aria-expanded')==='false'&&video.preload==='none';
  toggle.click();
  results.videoOpens=!video.hidden&&toggle.getAttribute('aria-expanded')==='true'&&toggle.textContent.includes('Hide the video')&&video.getAttribute('src')==='site/media/sarvam-key.mp4';
  results.videoHasSound=!video.muted&&!video.hasAttribute('muted');
  const closed=new Promise(r=>dialog.addEventListener('close',r,{once:true}));dialog.close();await closed;
  results.videoClosesWithDialog=video.hidden&&video.paused&&toggle.getAttribute('aria-expanded')==='false'&&toggle.textContent.includes('Watch how');
 }finally{
  window.fetch=originalFetch;if(dialog.open)dialog.close();
  sessionStorage.removeItem('wordroom:key-card-hidden');const cv=$('sarvamKeyCard').querySelector('video');cv.pause();cv.controls=false;$('sarvamKeyCard').querySelector('.key-card-play').hidden=false;
  sessionStorage.removeItem(store);if(before===null)localStorage.removeItem(store);else localStorage.setItem(store,before);updateSarvamKeyUI();
  $('applyPlacement').hidden=true;
 }
 return results;
}
