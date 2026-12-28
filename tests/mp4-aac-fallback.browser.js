async () => {
 // When the browser cannot encode AAC itself, MP4 export falls back to the bundled AAC encoder and keeps the
 // source audio. Every exported sample passes through the soft limiter used for boosts above 0 dB.
 const nativeSupport=AudioEncoder.isConfigSupported;
 AudioEncoder.isConfigSupported=async config=>config.codec.startsWith('mp4a')?{supported:false,config}:nativeSupport.call(AudioEncoder,config);
 const saved=studioSnapshot(),id=studioId,media=sourceFile,font=localFontFile,oldDownload=download,choice={...exportChoice},back=[...historyBack],forward=[...historyForward],panel=currentPanel;
 const controls=Object.fromEntries(['exportContainer','exportFormat','exportEngine'].map(k=>[k,$(k).value]));
 const check=(v,m)=>{if(!v)throw Error(m)},limit=audioLimit;let input,blob,limited=0;
 try{
  // Two seconds of a 440 Hz tone at peak .5.
  const samples=Float32Array.from({length:2*16000},(_,i)=>.5*Math.sin(i/16000*2*Math.PI*440));
  audioLimit=x=>{limited++;return limit(x);};
  studioId=null;await loadMedia(new File([wavBytes(samples)],'tone.wav',{type:'audio/wav'}));
  Object.assign(settings,{template:'subtitle',font:'Arial',fontOverride:true,aspect:'landscape',faceTracking:false,textTracking:false,behindSubject:false,captionDelay:0,volume:1,muteAudio:false,sourceAutoBalance:false});
  captions=split('one two three four',0,2);trimRange={start:0,end:2};cutRanges=[];showEditor();syncWorkspace();
  download=b=>blob=b;Object.assign(exportChoice,{resolution:360,fps:30,quality:'low'});$('exportContainer').value='mp4';$('exportFormat').value='video';$('exportEngine').value='frames';
  await exportVideo();check(blob?.size>1000,$('exportStatus').textContent);check(!$('exportStatus').classList.contains('working'),'Export spinner did not stop');
  const M=await mediaTools();input=new M.Input({formats:M.ALL_FORMATS,source:new M.BlobSource(blob)});const track=await input.getPrimaryAudioTrack();
  check(track,'Export missing sound track');check(track.codec==='aac','Expected AAC audio');check(blob.type==='video/mp4','Expected MP4 container');
  let peak=0;for await(const part of new M.AudioBufferSink(track).buffers()){const data=part.buffer.getChannelData(0);for(let i=0;i<data.length;i++)peak=Math.max(peak,Math.abs(data[i]));}
  check(peak>.4&&peak<.65,'Export changed the source level: peak '+peak);
  check(limited>=2*16000,'Export skipped the limiter: '+limited+' samples');
  return {aacFallback:true,exportBytes:blob.size,exportAudioPeak:Number(peak.toFixed(3)),limiterSamples:limited};
 }finally{
  AudioEncoder.isConfigSupported=nativeSupport;audioLimit=limit;input?.dispose();download=oldDownload;Object.assign(exportChoice,choice);for(const [k,v]of Object.entries(controls))$(k).value=v;
  await loadMedia(media);localFontFile=font;restoreSnapshot(saved);studioId=id;historyBack=back;historyForward=forward;setPanel(panel);renderTimeline();updateHistory();saveRecovery();
 }
}
