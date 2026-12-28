async () => {
 // Transcribe must show it is working the whole time: a spinner button with a running clock,
 // a bar that keeps moving while Sarvam is slow, the part being sent, and a clear end state.
 const saved=studioSnapshot(),id=studioId,media=sourceFile,oldFetch=window.fetch,oldEnsure=ensureSarvamKey,panel=currentPanel,back=[...historyBack],forward=[...historyForward];
 const check=(v,m)=>{if(!v)throw Error(m)},sleep=ms=>new Promise(r=>setTimeout(r,ms));
 const until=async(ready,label,ms=5000)=>{const end=performance.now()+ms;while(performance.now()<end){const v=ready();if(v)return v;await sleep(50);}throw Error('Timed out: '+label);};
 const barWidth=()=>parseFloat($('transcriptionBar').style.width)||0;
 const pending=[];const results={},directProblems=[];
 try{
  // 30 seconds of a quiet tone: two 25-second parts.
  const samples=Float32Array.from({length:30*16000},(_,i)=>.2*Math.sin(i/16000*2*Math.PI*220));
  studioId=null;await loadMedia(new File([wavBytes(samples)],'progress-test.wav',{type:'audio/wav'}));
  trimRange={start:0,end:sourceDuration()};cutRanges=[];showEditor();setPanel('captions');
  ensureSarvamKey=async()=>true;
  window.fetch=(url,options)=>{
   // With the visitor's key, each part goes straight to Sarvam from the browser.
   if(!String(url).startsWith('https://api.sarvam.ai/speech-to-text'))return oldFetch(url,options);
   const form=options.body;if(!(form instanceof FormData)||form.get('model')!=='saaras:v4'||!form.get('language_code')||!form.get('mode')||form.get('with_timestamps')!=='true'||!(form.get('file') instanceof Blob)||!options.headers?.['api-subscription-key'])directProblems.push('bad request');
   return new Promise((resolve,reject)=>{
    options.signal?.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')));
    pending.push(()=>resolve({ok:true,json:async()=>({transcript:'one two three',timestamps:{words:['one','two','three'],start_time_seconds:[.5,1.2,2],end_time_seconds:[1.1,1.9,3]}})}));
   });
  };

  $('transcribe').click();
  await until(()=>pending.length===1,'first part request');
  check($('transcribe').classList.contains('working')&&$('transcribe').getAttribute('aria-busy')==='true','Button does not show it is busy');
  check(/^Transcribing… 0:0\d$/.test($('transcribe').textContent),'Button has no running clock: '+$('transcribe').textContent);
  check(!$('transcriptionProgress').hidden,'Progress bar hidden');
  check($('transcriptionStep').textContent==='Sarvam is transcribing · part 1 of 2','Step text: '+$('transcriptionStep').textContent);
  results.busyButton=true;

  const firstClock=$('transcribe').querySelector('.stt-clock').textContent,firstBar=barWidth();
  await sleep(1300);
  check($('transcribe').querySelector('.stt-clock').textContent!==firstClock,'Clock did not move while waiting');
  check(barWidth()>firstBar,'Bar did not move while waiting');
  check(barWidth()<50,'Bar passed the first part before it came back');
  results.notStale=true;

  pending.shift()();
  await until(()=>pending.length===1,'second part request');
  check($('transcriptionStep').textContent.endsWith('part 2 of 2'),'Second part not shown');
  check(barWidth()>=50,'Bar did not reach half after the first part');
  check(/left|almost done/.test($('transcriptionLeft').textContent),'No time left estimate after the first part');
  results.partsAndEstimate=true;

  pending.shift()();
  await until(()=>!transcriptionAbort,'finish');
  check(/^Done · \d+ captions? in 0:0\d$/.test($('transcriptionStatus').textContent),'End status: '+$('transcriptionStatus').textContent);
  check($('transcribe').textContent==='Transcribe'&&!$('transcribe').classList.contains('working')&&!$('transcribe').disabled,'Button not reset');
  check($('transcriptionProgress').hidden,'Progress still showing after finishing');
  check(captions.length>0,'No captions made');
  results.doneState=true;

  $('transcribe').click();
  await until(()=>pending.length===1,'cancel run request');
  $('cancelTranscription').click();
  await until(()=>!transcriptionAbort,'cancel');
  check($('transcriptionStatus').textContent==='Cancelled','Cancel status: '+$('transcriptionStatus').textContent);
  check($('transcriptionProgress').hidden&&$('transcribe').textContent==='Transcribe','Progress not cleared after cancel');
  results.cancelClears=true;
  results.straightToSarvam=directProblems.length===0;
 }finally{
  transcriptionAbort?.abort();await until(()=>!transcriptionAbort,'cleanup',3000).catch(()=>{});
  window.fetch=oldFetch;ensureSarvamKey=oldEnsure;$('transcriptionStatus').textContent='';
  await loadMedia(media);restoreSnapshot(saved);studioId=id;historyBack=back;historyForward=forward;setPanel(panel);renderTimeline();updateHistory();saveRecovery();
 }
 return results;
}
