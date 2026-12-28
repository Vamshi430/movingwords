async () => {
 const store='wordroom:sarvam-key',before=localStorage.getItem(store),originalFetch=window.fetch,dialog=document.getElementById('sarvamKeyDialog');
 const results={};
 try{
  localStorage.removeItem(store);sessionStorage.removeItem(store);updateSarvamKeyUI();
  results.headerAsksForKey=$('sarvamKeyButton').textContent.includes('Add Sarvam key')&&!$('sarvamKeyButton').classList.contains('ready');
  results.noHeaderWithoutKey=!('X-Sarvam-Key' in sarvamKeyHeaders());
  results.aiCallStopsWithoutKey=(await ensureSarvamKey('Add your key for this test.'))===false;
  results.dialogOpens=dialog.open&&$('sarvamKeyMessage').textContent==='Add your key for this test.';
  $('sarvamKeyInput').value='not a key';$('sarvamKeySave').click();
  results.malformedKeyRejected=dialog.open&&!localStorage.getItem(store)&&!$('sarvamKeyMessage').hidden;
  $('sarvamKeyInput').value='  sk_test_wordroom_1234567890  ';$('sarvamKeyRemember').checked=true;$('sarvamKeySave').click();
  results.savedAndClosed=!dialog.open&&localStorage.getItem(store)==='sk_test_wordroom_1234567890';
  results.headerShowsKey=$('sarvamKeyButton').textContent.includes('Sarvam key')&&$('sarvamKeyButton').classList.contains('ready');
  results.inlineChipReady=$('sttKey').classList.contains('ready');
  results.aiCallProceedsWithKey=(await ensureSarvamKey())===true;
  let sent=null;
  window.fetch=async(url,init={})=>{if(String(url).includes('/api/caption-placement')){sent=init.headers||{};return new Response(JSON.stringify({keywords:[]}),{status:200,headers:{'Content-Type':'application/json'}});}return originalFetch(url,init);};
  $('generatePlacement').click();
  for(let i=0;i<50&&!sent;i++)await new Promise(r=>setTimeout(r,20));
  results.keySentWithRequest=sent?.['X-Sarvam-Key']==='sk_test_wordroom_1234567890';
  window.fetch=originalFetch;
  openSarvamKeyDialog();$('sarvamKeyRemember').checked=false;$('sarvamKeyInput').value='sk_session_only_1234567890';$('sarvamKeySave').click();
  results.sessionOnlyWhenNotRemembered=!localStorage.getItem(store)&&sessionStorage.getItem(store)==='sk_session_only_1234567890';
  openSarvamKeyDialog();$('sarvamKeyRemove').click();dialog.close();
  results.removed=!readSarvamKey()&&$('sarvamKeyButton').textContent.includes('Add Sarvam key');
  results.rejectedKeyReopensDialog=handleSarvamKeyError({code:'KEY_REJECTED'})&&dialog.open&&$('sarvamKeyMessage').textContent.includes('did not accept');
  dialog.close();
  results.unrelatedErrorIgnored=handleSarvamKeyError({code:'TIMEOUT'})===false&&!dialog.open;
  // The how-to video opens inline from the dialog and is hidden and paused again when the dialog closes.
  openSarvamKeyDialog();const video=$('sarvamKeyVideo'),toggle=$('sarvamKeyVideoToggle');
  results.videoStartsHidden=video.hidden&&toggle.getAttribute('aria-expanded')==='false'&&video.preload==='none';
  toggle.click();
  results.videoOpens=!video.hidden&&toggle.getAttribute('aria-expanded')==='true'&&toggle.textContent.includes('Hide the video')&&video.getAttribute('src')==='site/media/sarvam-key.mp4';
  const closed=new Promise(r=>dialog.addEventListener('close',r,{once:true}));dialog.close();await closed;
  results.videoClosesWithDialog=video.hidden&&video.paused&&toggle.getAttribute('aria-expanded')==='false'&&toggle.textContent.includes('Watch how');
 }finally{
  window.fetch=originalFetch;if(dialog.open)dialog.close();
  sessionStorage.removeItem(store);if(before===null)localStorage.removeItem(store);else localStorage.setItem(store,before);updateSarvamKeyUI();
  $('applyPlacement').hidden=true;
 }
 return results;
}
