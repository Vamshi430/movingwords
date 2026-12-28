async () => {
 // Even out the volume: the source is measured once (BS.1770) and corrected toward -16 LUFS. Playback gain and
 // the exported file agree, and the output ceiling holds.
 const saved=studioSnapshot(),id=studioId,media=sourceFile,oldDownload=download,choice={...exportChoice},back=[...historyBack],forward=[...historyForward];
 const controls=Object.fromEntries(['exportContainer','exportFormat','exportEngine'].map(k=>[k,$(k).value]));
 const check=(v,m)=>{if(!v)throw Error(m)};let exported,input;
 try{
  studioId=null;Object.assign(settings,{sourceAutoBalance:true,volume:1,muteAudio:false,clipOffset:0,clipIn:0,clipOut:0,captionDelay:0,faceTracking:false,textTracking:false,behindSubject:false,template:'subtitle',font:'Arial',fontOverride:true});
  const wave=wavBytes(Float32Array.from({length:32000},(_,i)=>.1*Math.sin(2*Math.PI*1000*i/16000)));
  await loadMedia(new File([wave],'voice-test.wav',{type:'audio/wav'}));await ensureSourceBalance();
  const measured=sourceMeasurements.get(sourceFile);
  check(Number.isFinite(measured?.lufs),'Loudness measurement failed: '+sourceBalanceStatus.textContent);
  check(Math.abs(measured.lufs+23)<.15,'Unexpected source loudness '+measured.lufs);
  check(Math.abs(measured.lufs+20*Math.log10(effectiveSourceGain())+16)<.001,'Source did not target -16 LUFS');
  check(/LUFS · [+−]?\d+\.\d dB balance/.test(sourceBalanceStatus.textContent),'Status does not show the measurement: '+sourceBalanceStatus.textContent);
  captions=[{start:.5,end:1.5,words:[{text:'speech',start:.5,end:1.5}]}];trimRange={start:0,end:2};cutRanges=[];showEditor();setPanel('media');syncAudio();
  check(studioGain&&Math.abs(studioGain.gain.value-effectiveSourceGain())<1e-3,'Playback gain differs from the export gain');
  check(Math.abs(audioLimit(100))<=10**(-1/20),'Output ceiling failed');
  download=b=>exported=b;Object.assign(exportChoice,{resolution:360,fps:30,quality:'low'});
  $('exportContainer').value='mp4';$('exportFormat').value='video';$('exportEngine').value='frames';
  await exportVideo();check(exported?.size>1000,'Export failed: '+$('exportStatus').textContent);
  const M=await mediaTools();input=new M.Input({formats:M.ALL_FORMATS,source:new M.BlobSource(exported)});
  const track=await input.getPrimaryAudioTrack();check(track,'Missing exported audio');
  let peak=0;for await(const part of new M.AudioBufferSink(track).buffers())for(const sample of part.buffer.getChannelData(0))peak=Math.max(peak,Math.abs(sample));
  // The tone peaks at .1; +7.1 dB of balance brings it to about .23 in the file.
  check(Math.abs(peak-.1*effectiveSourceGain())<.03,'Export gain differs from the measured balance: '+peak);
  $('sourceAutoBalance').click();await new Promise(r=>setTimeout(r,50));
  check(settings.sourceAutoBalance===false&&Math.abs(effectiveSourceGain()-1)<1e-9,'Turning even volume off did not restore the original level');
  return {sourceLufs:measured.lufs,sourceBalanceDb:20*Math.log10(measured.gain),playbackExportAgree:true,mp4Bytes:exported.size,exportPeak:Number(peak.toFixed(3)),offRestores:true,paidCalls:0};
 }finally{
  input?.dispose();download=oldDownload;Object.assign(exportChoice,choice);for(const[k,v]of Object.entries(controls))$(k).value=v;
  await loadMedia(media);restoreSnapshot(saved);studioId=id;historyBack=back;historyForward=forward;syncAudio();renderTimeline();updateHistory();saveRecovery();
 }
}
