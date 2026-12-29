'use strict';
let mediaToolsPromise,sourceMetadata={width:0,height:0,fps:30,hdr:false};
function mediaTools(){return mediaToolsPromise??=import('../node_modules/mediabunny/dist/bundles/mediabunny.min.mjs');}
// Register against the same Mediabunny module via index.html's import map.
let aacFallbackPromise,aacFallbackActive=false;
// The bundled AAC encoder (FFmpeg's) starts every file with 1024 samples of encoder delay. Audio fed to it starts
// 1024 samples before zero, so the MP4 gets an edit list that hides the delay and the sound lines up with the picture.
// Browsers' own AAC encoders differ per platform and are left as they are.
const AAC_FALLBACK_DELAY=1024;
async function ensureAacEncoder(M,config){
 if(await M.canEncodeAudio('aac',config))return true;
 try{
  await (aacFallbackPromise??=import('../node_modules/@mediabunny/aac-encoder/dist/bundles/mediabunny-aac-encoder.mjs').then(module=>module.registerAacEncoder()).catch(error=>{aacFallbackPromise=null;throw error;}));
  aacFallbackActive=await M.canEncodeAudio('aac',config);return aacFallbackActive;
 }catch{return false;}
}
// Frame rate from the first packets' timestamps: (count - 1) / span, which is exact even when a container stores no
// frame durations (WebM). Close to a standard rate it snaps to it; a phone's variable rate snaps to the nearest common one.
const STANDARD_RATES=[24000/1001,24,25,30000/1001,30,48,50,60000/1001,60,90,100,120000/1001,120],COMMON_RATES=[24,25,30,48,50,60,120];
async function measureFrameRate(M,track){
 const times=[];for await(const packet of new M.EncodedPacketSink(track).packets(undefined,undefined,{metadataOnly:true})){times.push(packet.timestamp);if(times.length>=241)break;}
 times.sort((a,b)=>a-b);const span=times.at(-1)-times[0];if(times.length<3||!(span>0))return 30;
 const rate=(times.length-1)/span;
 const nearest=(list,tolerance)=>{const best=list.reduce((a,b)=>Math.abs(rate-b)<Math.abs(rate-a)?b:a);return Math.abs(rate-best)/best<tolerance?best:null;};
 return nearest(STANDARD_RATES,.003)??nearest(COMMON_RATES,.02)??rate;
}
// Video the browser can't decode (most often HEVC from an iPhone) imports as a black picture, so it is named at once.
const CODEC_NAMES={hevc:'HEVC (H.265)',av1:'AV1',vp9:'VP9',vp8:'VP8',avc:'H.264'};
function unplayableMessage(codec){
 const name=CODEC_NAMES[codec]||(codec?codec.toUpperCase():'this');
 return codec==='hevc'?`This browser can't play HEVC (H.265) video, the format iPhones record by default, so it can't show or export the picture. Safari plays it, and so do Chrome and Edge on most Macs, Windows PCs and phones. Or convert it to MP4 (H.264), or set your iPhone's Camera › Formats to Most Compatible.`
  :`This browser can't play ${name} video, so it can't show or export the picture. Convert it to MP4 (H.264) first.`;
}
async function inspectSource(file){
 sourceMetadata={width:video.videoWidth||0,height:video.videoHeight||0,fps:30,hdr:false,unplayable:null};showMediaWarning('');if(!file)return;
 const M=await mediaTools(),input=new M.Input({formats:M.ALL_FORMATS,source:new M.BlobSource(file)});
 try{const track=await input.getPrimaryVideoTrack();if(!track)return;
  if(!await track.canDecode()){sourceMetadata.unplayable=await track.getCodec()||'unknown';showMediaWarning(unplayableMessage(sourceMetadata.unplayable));return;}
  const color=await track.getColorSpace();
  sourceMetadata={width:await track.getDisplayWidth(),height:await track.getDisplayHeight(),fps:Math.max(1,Math.min(120,await measureFrameRate(M,track))),hdr:['smpte2084','arib-std-b67'].includes(color.transfer),unplayable:null};
 }finally{input.dispose();}
}
function showMediaWarning(text){
 let note=document.getElementById('mediaWarning');
 if(!note){note=create('p',{id:'mediaWarning',className:'media-warning'});note.setAttribute('role','alert');$('mediaCard').after(note);}
 note.textContent=text;note.hidden=!text;if(text)status(text);
}
// The same check in New project, before anything is created: a video file whose picture has no size can't be decoded.
$('setupVideo').addEventListener('loadedmetadata',async()=>{
 const file=setupSource,note=setupWarning();if(!file?.type.startsWith('video')||$('setupVideo').videoWidth){note.hidden=true;return;}
 let codec=null;try{const M=await mediaTools(),input=new M.Input({formats:M.ALL_FORMATS,source:new M.BlobSource(file)});try{codec=await (await input.getPrimaryVideoTrack())?.getCodec();}finally{input.dispose();}}catch{}
 if(setupSource!==file)return;note.textContent=unplayableMessage(codec);note.hidden=false;
});
$('setupVideo').addEventListener('error',()=>{if(!setupSource?.type.startsWith('video'))return;const note=setupWarning();note.textContent="This browser can't open this video. Convert it to MP4 (H.264) first.";note.hidden=false;});
$('setupFile').addEventListener('change',()=>{setupWarning().hidden=true;});
function setupWarning(){let note=document.getElementById('setupWarning');if(!note){note=create('p',{id:'setupWarning',className:'setup-warning'});note.setAttribute('role','alert');note.hidden=true;$('setupFileName').after(note);}return note;}
const frameLoadMedia=loadMedia;
loadMedia=async function(file){await frameLoadMedia(file);try{await inspectSource(file);}catch{status('Source rate unavailable · using 30 fps');}};
const previousExportSize=exportSize;
exportSize=function(){
 if(exportChoice.resolution!=='source')return previousExportSize();
 if(!sourceMetadata.width||!sourceMetadata.height){const old=exportChoice.resolution;exportChoice.resolution=1080;const size=previousExportSize();exportChoice.resolution=old;return size;}
 if(settings.aspect==='original')return {width:Math.round(sourceMetadata.width/2)*2,height:Math.round(sourceMetadata.height/2)*2};
 const old=exportChoice.resolution;exportChoice.resolution=Math.min(sourceMetadata.width,sourceMetadata.height);const size=previousExportSize();exportChoice.resolution=old;return size;
};
function chosenFps(){return exportChoice.fps==='source'?sourceMetadata.fps||30:Number(exportChoice.fps);}
function exportTimelineTime(outTime,ranges){let cursor=0;for(const r of ranges){const length=r.end-r.start;if(outTime<cursor+length-1e-9)return r.start+outTime-cursor;cursor+=length;}return ranges.at(-1).end;}
async function exportAudioTrack(M,track,source,ranges,total,abort,lead=0){
 const rate=track?await track.getSampleRate():48000,channels=track?await track.getNumberOfChannels():2,sink=track?new M.AudioBufferSink(track):null,mr=mediaRange();let written=0,rangeOffset=0;
 async function emit(data,frames){if(!frames)return;abort();for(let i=0;i<data.length;i++)data[i]=audioLimit(data[i]);const sample=new M.AudioSample({format:'f32-planar',data,sampleRate:rate,numberOfChannels:channels,timestamp:(written-lead)/rate});try{await source.add(sample);}finally{sample.close();}written+=frames;}
 async function silenceUntil(seconds){const target=Math.round(seconds*rate);while(written<target){const frames=Math.min(8192,target-written);await emit(new Float32Array(frames*channels),frames);}}
 for(const range of ranges){const start=Math.max(range.start,mr.start),end=Math.min(range.end,mr.end);
  if(track&&end>start){const from=start-mr.start+mr.input,to=end-mr.start+mr.input;
   for await(const wrapped of sink.buffers(from,to)){
    abort();const buffer=wrapped.buffer;
    const a=Math.max(from,wrapped.timestamp),b=Math.min(to,wrapped.timestamp+buffer.duration);if(b<=a)continue;
    const first=Math.max(0,Math.ceil((a-wrapped.timestamp)*rate-1e-6)),last=Math.min(buffer.length,Math.round((b-wrapped.timestamp)*rate));
    const outputStart=rangeOffset+(wrapped.timestamp+first/rate-mr.input+mr.start-range.start);
    await silenceUntil(outputStart);
    const skip=Math.max(0,written-Math.round(outputStart*rate)),count=Math.max(0,last-first-skip);if(!count)continue;
    const data=new Float32Array(count*channels);for(let channel=0;channel<channels;channel++){const input=buffer.getChannelData(channel);for(let i=0;i<count;i++)data[channel*count+i]=input[first+skip+i]*effectiveSourceGain();}
    await emit(data,count);
   }
  }
  rangeOffset+=range.end-range.start;await silenceUntil(rangeOffset);
 }
 await silenceUntil(total);
}
// The one export path: each frame is drawn at its exact time and encoded with WebCodecs (through Mediabunny),
// so nothing depends on playback speed, the tab can sit in the background, and face effects render exactly.
// Lets the page repaint the progress bar between frames. A message-channel task is used instead of setTimeout,
// which browsers slow to once a second in background tabs.
const yieldChannel=new MessageChannel();
function yieldToPage(){return new Promise(resolve=>{yieldChannel.port1.onmessage=()=>resolve();yieldChannel.port2.postMessage(0);});}
const WEBCODECS_MISSING='Export needs a browser with WebCodecs: a recent Chrome, Edge, Firefox or Safari.';
exportVideo=async function(){
 if(exporting||preparingExport)return;
 const controls=[...document.querySelectorAll('button,input,select,textarea')].map(el=>[el,el.disabled]);
 const previous={time,width:canvas.width,height:canvas.height};let output,input,videoSource,audioSource,framesIterator;
 await setPlaying(false);preparingExport=true;exporting=true;offlineRendering=true;cancelRecording=false;controls.forEach(([el])=>el.disabled=true);$('cancelExport').hidden=false;$('cancelExport').disabled=false;$('exportProgress').hidden=false;$('exportProgress').value=0;$('exportStatus').classList.add('working');$('exportStatus').setAttribute('aria-busy','true');$('exportStatus').textContent='Preparing…';resetVision();
 const abort=()=>{if(cancelRecording)throw Error('CANCELLED');};
 try{
  if(!window.VideoEncoder||!window.VideoDecoder)throw Error(WEBCODECS_MISSING);
  const M=await mediaTools(),size=exportSize(),fps=chosenFps(),ranges=keptRanges(),total=outputDuration(),captionsOnly=$('exportFormat').value==='captions';if(!total)throw Error('Nothing to export');
  let videoTrack=null,audioTrack=null;if(sourceFile){input=new M.Input({formats:M.ALL_FORMATS,source:new M.BlobSource(sourceFile)});videoTrack=await input.getPrimaryVideoTrack();if(!captionsOnly&&!settings.muteAudio&&settings.volume>0)audioTrack=await input.getPrimaryAudioTrack();}
  // A picture the browser can't decode stops a video export; a captions-only export simply goes without it.
  if(videoTrack&&!await videoTrack.canDecode()){if(captionsOnly)videoTrack=null;else throw Error(unplayableMessage(await videoTrack.getCodec()));}
  if(audioTrack&&!await audioTrack.canDecode())throw Error('Source audio codec unavailable');
  const hasAudio=!!audioTrack,audioRate=audioTrack?await audioTrack.getSampleRate():48000,audioChannels=audioTrack?await audioTrack.getNumberOfChannels():2;
  const bitrate=Math.round(size.width*size.height*fps*({low:.055,medium:.10,high:.18}[exportChoice.quality]));
  const {container,codec,audioCodec}=await resolveFrameFormat(M,{size,fps,bitrate,hasAudio,audioRate,audioChannels});
  $('exportSummary').textContent=total.toFixed(1)+'s · '+(container==='mp4'?'MP4':'WebM');
  for(const c of captions){const style={...settings,...c.style};await ensureTemplateFonts(referenceSpec(style));if(style.fontOverride&&style.font!=='CustomCaptionFont')await ensureTemplateFonts({fontFamily:style.font});}await document.fonts.ready;abort();
  canvas.width=size.width;canvas.height=size.height;
  output=new M.Output({format:container==='mp4'?new M.Mp4OutputFormat({fastStart:'in-memory'}):new M.WebMOutputFormat(),target:new M.BufferTarget()});
  videoSource=new M.CanvasSource(canvas,{codec,bitrate,latencyMode:'quality',keyFrameInterval:2});output.addVideoTrack(videoSource,{frameRate:fps});
  if(hasAudio){audioSource=new M.AudioSampleSource({codec:audioCodec,bitrate:192000});output.addAudioTrack(audioSource);}
  // Whole frames only: audio that runs a few milliseconds past the last frame (common in WebM) doesn't add a sliver of a frame.
  await output.start();const count=Math.max(1,Math.round(total*fps));
  const timestampAt=index=>exportTimelineTime(index/fps,ranges);
  function* sourceTimestamps(){for(let i=0;i<count;i++){const at=timestampAt(i);if(mediaActive(at))yield sourceTime(at);}}
  if(videoTrack)framesIterator=new M.CanvasSink(videoTrack,{poolSize:2}).canvasesAtTimestamps(sourceTimestamps());
  const opts={captionsOnly,chroma:exportChoice.chroma,animate:true};
  for(let i=0;i<count;i++){
   abort();const at=timestampAt(i);let image=null;
   if(framesIterator&&mediaActive(at)){const next=await framesIterator.next();image=next.value?.canvas||null;}
   const subject=image&&visionEnabled()?await analyzeFrameSubject(image,sourceTime(at)):null;
   if(!captionsOnly&&behindSubjectAt(at)&&image&&!subject?.mask)throw Error('Person mask unavailable');
   renderStudioFrame(ctx,size.width,size.height,image,at,subject,opts);
   await videoSource.add(i/fps,Math.min(1/fps,total-i/fps));
   $('exportProgress').value=(i+1)/count*(audioSource?.9:1);$('exportStatus').textContent='Rendering '+(i+1)+' / '+count;
   if(i%6===0)await yieldToPage();
  }
  if(audioSource){$('exportStatus').textContent='Audio…';await exportAudioTrack(M,audioTrack,audioSource,ranges,total,abort,audioCodec==='aac'&&aacFallbackActive?AAC_FALLBACK_DELAY:0);}
  abort();$('exportStatus').textContent='Finalizing…';await output.finalize();abort();
  download(new Blob([output.target.buffer],{type:container==='mp4'?'video/mp4':'video/webm'}),studioTitle+(captionsOnly?'-captions':'')+'.'+container);
  $('exportProgress').value=1;$('exportStatus').textContent='Downloaded · '+container.toUpperCase()+' · '+count+' frames';
 }catch(error){if(output&&output.state!=='finalized')await output.cancel().catch(()=>{});$('exportStatus').textContent=error.message==='CANCELLED'?'Cancelled':'Export failed: '+error.message;}
 finally{
  $('exportStatus').classList.remove('working');$('exportStatus').setAttribute('aria-busy','false');await framesIterator?.return?.().catch(()=>{});input?.dispose();exporting=false;preparingExport=false;offlineRendering=false;canvas.width=previous.width;canvas.height=previous.height;controls.forEach(([el,disabled])=>el.disabled=disabled);$('cancelExport').hidden=true;resetVision();seek(previous.time);updateWordCount();updateHistory();draw();
 }
};
// Source defaults preserve native dimensions when the frame matches the source.
const originalResolution=create('button',{textContent:'Original'});originalResolution.dataset.resolution='source';originalResolution.setAttribute('aria-pressed','true');document.querySelector('.resolutions').prepend(originalResolution);
const originalRate=create('button',{textContent:'Source'});originalRate.dataset.fps='source';originalRate.setAttribute('aria-pressed','true');document.querySelector('[data-fps]').parentElement.prepend(originalRate);
exportChoice.resolution='source';exportChoice.fps='source';
for(const button of document.querySelectorAll('[data-resolution],[data-fps]'))button.onclick=()=>{const key=button.hasAttribute('data-resolution')?'resolution':'fps',value=button.dataset[key];exportChoice[key]=value==='source'?value:Number(value);chooseButtons('[data-'+key+']','data-'+key,value);updateExportOptions();};
const baseUpdateExport=updateExportOptions;
let formatCheckSequence=0;
async function resolveFrameFormat(M,{size,fps,bitrate,hasAudio,audioRate=48000,audioChannels=2},requested=$('exportContainer').value){
 const candidates=requested==='mp4'?['mp4']:requested==='webm'?['webm']:['mp4','webm'],failures=[];
 for(const container of candidates){const codec=container==='mp4'?'avc':'vp9',audioCodec=container==='mp4'?'aac':'opus';
  const videoOK=await M.canEncodeVideo(codec,{width:size.width,height:size.height,bitrate,frameRate:fps});
  const audioConfig={sampleRate:audioRate,numberOfChannels:audioChannels,bitrate:192000};
  const audioOK=!hasAudio||(videoOK&&container==='mp4'?await ensureAacEncoder(M,audioConfig):await M.canEncodeAudio(audioCodec,audioConfig));
  if(videoOK&&audioOK)return {container,codec,audioCodec};
  failures.push(container.toUpperCase()+': '+(!videoOK?'video encoder unavailable at this resolution / frame rate':'audio encoder unavailable'));
 }
 throw Error(failures.join(' · ')+(requested==='mp4'?' · Choose Auto or WebM':' · Try 720p / 30 fps'));
}
async function previewFrameFormat(){
 const M=await mediaTools(),size=exportSize(),fps=chosenFps(),captionsOnly=$('exportFormat').value==='captions';let input;
 try{
  input=sourceFile?new M.Input({formats:M.ALL_FORMATS,source:new M.BlobSource(sourceFile)}):null;
  const picture=input&&!captionsOnly?await input.getPrimaryVideoTrack():null;
  if(picture&&!await picture.canDecode())throw Error(unplayableMessage(await picture.getCodec()));
  const track=input&&!captionsOnly&&!settings.muteAudio&&settings.volume>0?await input.getPrimaryAudioTrack():null;
  return await resolveFrameFormat(M,{size,fps,bitrate:Math.round(size.width*size.height*fps*({low:.055,medium:.10,high:.18}[exportChoice.quality])),hasAudio:!!track,audioRate:track?await track.getSampleRate():48000,audioChannels:track?await track.getNumberOfChannels():2});
 }finally{input?.dispose();}
}
updateExportOptions=function(){
 const sequence=++formatCheckSequence;baseUpdateExport();const kind=$('exportFormat').value;
 if(kind!=='srt'){
  const size=exportSize();$('exportDimensions').textContent=size.width+' × '+size.height+' / '+chosenFps().toFixed(2).replace(/\.00$/,'');$('startExport').textContent='Export';
  $('startExport').disabled=true;$('exportStatus').textContent='';$('exportSummary').textContent=outputDuration().toFixed(1)+'s · Checking…';
  const check=window.VideoEncoder&&window.VideoDecoder?previewFrameFormat():Promise.reject(Error(WEBCODECS_MISSING));
  check.then(({container})=>{if(sequence!==formatCheckSequence||exporting)return;$('exportSummary').textContent=outputDuration().toFixed(1)+'s · '+(container==='mp4'?'MP4':'WebM');$('startExport').disabled=false;}).catch(error=>{if(sequence!==formatCheckSequence||exporting)return;$('exportSummary').textContent=outputDuration().toFixed(1)+'s · Unsupported';$('exportStatus').textContent=error.message;$('startExport').disabled=true;});
 }
 if(sourceMetadata.hdr)$('exportStatus').textContent='HDR source · SDR output';
};
$('exportContainer').onchange=()=>updateExportOptions();
chooseButtons('[data-resolution]','data-resolution','source');chooseButtons('[data-fps]','data-fps','source');
