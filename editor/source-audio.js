'use strict';
// Your video's own audio, in the Video step: volume, mute, and an even loudness (-16 LUFS).
// Above 0 dB the media element cannot play louder, so playback then runs through a gain and the same
// soft limiter the export applies, and what you hear matches the exported file.
Object.assign(studioDefaults,{sourceAutoBalance:true});settings.sourceAutoBalance??=true;

// A soft knee leaves normal levels untouched and rounds overloaded peaks.
function audioLimit(x){const a=Math.abs(x),ceiling=10**(-1/20),knee=.75;return a<=knee?x:Math.sign(x)*(knee+(ceiling-knee)*Math.tanh((a-knee)/(ceiling-knee)));}
let sourceLimiter=null;
function sourceOutput(){
 if(sourceLimiter)return sourceLimiter;
 const ctx=audioContext||new AudioContext();audioContext=ctx;
 const shaper=ctx.createWaveShaper(),curve=new Float32Array(65537);
 for(let i=0;i<curve.length;i++)curve[i]=audioLimit((i/(curve.length-1)*2-1)*8);
 shaper.curve=curve;shaper.oversample='4x';
 // Scale into the curve's domain so boosted audio has room before the knee.
 const headroom=ctx.createGain();headroom.gain.value=1/8;headroom.connect(shaper);shaper.connect(ctx.destination);
 if(!audioDestination)audioDestination=ctx.createMediaStreamDestination();shaper.connect(audioDestination);
 if(!audioSource)audioSource=ctx.createMediaElementSource(video);
 if(!studioGain){studioGain=ctx.createGain();audioSource.connect(studioGain);}else studioGain.disconnect();
 studioGain.connect(headroom);video.volume=1;sourceLimiter=headroom;return sourceLimiter;
}
const limitedSyncAudio=syncAudio;syncAudio=function(){if(effectiveSourceGain()>1)sourceOutput();limitedSyncAudio();};

// Even loudness: measure the source once (BS.1770) and correct it toward -16 LUFS, keeping 3 dB of peak headroom.
const sourceMeasurements=new WeakMap();
let sourceMeasureTask=null,sourceMeasureFile=null;
const sourceAudioSection=create('div',{className:'source-audio'});
sourceAudioSection.innerHTML='<div class="sectionhead"><h3>Audio</h3></div><label class="check"><input id="sourceAutoBalance" type="checkbox">Even out the volume · −16 LUFS</label><output id="sourceBalanceStatus" aria-live="polite"></output>';
const sourceVolumeField=$('volume').closest('label'),sourceMuteField=$('muteAudio').closest('label');
sourceAudioSection.querySelector('.sectionhead').after(sourceVolumeField,sourceMuteField);
$('mediaTransform').after(sourceAudioSection);
const sourceBalanceStatus=$('sourceBalanceStatus');
// One drag of the volume, or one mute click, is one undo step; the label shows the volume in dB.
let sourceVolumeEditing=false;
for(const id of ['volume','muteAudio']){
 $(id).addEventListener('input',()=>{if(!exporting&&!sourceVolumeEditing){checkpoint();sourceVolumeEditing=true;}},true);
 $(id).addEventListener('change',()=>{sourceVolumeEditing=false;saveRecovery();scheduleWorkspaceSave();});
}
const labelledSyncAudio=syncAudio;syncAudio=function(){labelledSyncAudio();$('sourceDbValue').textContent=dbLabel(gainToDb(settings.volume??1));};
globalThis.getSourceBalanceGain=()=>settings.sourceAutoBalance&&sourceFile?(sourceMeasurements.get(sourceFile)?.gain??1):1;
// A balance under 0.05 dB reads as 0.0 dB, never −0.0 dB.
const signedDb=db=>{const v=Math.abs(db)<.05?0:db;return (v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(1)+' dB';};
function renderSourceBalance(){
 $('sourceAutoBalance').checked=settings.sourceAutoBalance!==false;
 const measured=sourceFile&&sourceMeasurements.get(sourceFile);
 sourceBalanceStatus.textContent=!sourceFile?'No source audio':sourceMeasureFile===sourceFile?'Measuring…':measured?.error?measured.error:measured?.lufs===null?'No measurable audio':measured?measured.lufs.toFixed(1)+' LUFS · '+signedDb(20*Math.log10(measured.gain))+' balance':'Not measured';
}
async function ensureSourceBalance(){
 if(!sourceFile||settings.sourceAutoBalance===false)return;
 const file=sourceFile;if(sourceMeasurements.has(file)){renderSourceBalance();return;}
 if(sourceMeasureTask){await sourceMeasureTask;if(file!==sourceFile)return;if(sourceMeasurements.has(file))return;}
 sourceMeasureFile=file;renderSourceBalance();
 sourceMeasureTask=(async()=>{
  let input;
  try{
   const M=await mediaTools();input=new M.Input({formats:M.ALL_FORMATS,source:new M.BlobSource(file)});
   const track=await input.getPrimaryAudioTrack();if(!track)throw Error('No source audio');
   const seconds=await track.computeDuration();if(seconds>600)throw Error('Even volume supports up to 10 minutes');
   const channels=await track.getNumberOfChannels();if(channels>2)throw Error('Even volume supports mono or stereo');
   const context=new OfflineAudioContext(channels,Math.max(1,Math.ceil(seconds*48000)),48000),sink=new M.AudioBufferSink(track);
   for await(const wrapped of sink.buffers()){
    const node=context.createBufferSource();node.buffer=wrapped.buffer;node.connect(context.destination);node.start(Math.max(0,wrapped.timestamp));
   }
   const rendered=await context.startRendering(),result=measureLoudness48(Array.from({length:channels},(_,i)=>rendered.getChannelData(i)));
   // Leave 3 dB sample-peak headroom; do not force compression.
   const correction=result.lufs===null?0:Math.max(-24,Math.min(12,-16-result.lufs,result.peak>0?-3-20*Math.log10(result.peak):12));
   sourceMeasurements.set(file,{...result,gain:10**(correction/20)});
  }catch(error){sourceMeasurements.set(file,{gain:1,error:error.message});}
  finally{input?.dispose();sourceMeasureFile=null;sourceMeasureTask=null;if(file===sourceFile){renderSourceBalance();syncAudio();}}
 })();
 await sourceMeasureTask;
}
$('sourceAutoBalance').onchange=async()=>{if(exporting)return;checkpoint();settings.sourceAutoBalance=$('sourceAutoBalance').checked;await ensureSourceBalance();syncAudio();renderSourceBalance();saveRecovery();scheduleWorkspaceSave();};
const balancedLoadMedia=loadMedia;loadMedia=async function(file){await balancedLoadMedia(file);renderSourceBalance();if(file)void ensureSourceBalance();};
let balancePlayRequest=0;const balancedPlaying=setPlaying;setPlaying=async function(value){const request=++balancePlayRequest,waiting=value&&sourceFile&&settings.sourceAutoBalance!==false&&!sourceMeasurements.has(sourceFile);if(waiting)status('Evening out the volume before playback…');if(value)await ensureSourceBalance();if(waiting)status('Volume evened out');if(request!==balancePlayRequest)return;return balancedPlaying(value);};
const balancedExport=exportVideo;exportVideo=async function(){const file=sourceFile;await ensureSourceBalance();if(sourceFile!==file){$('exportStatus').textContent='Source changed. Export again.';return;}return balancedExport();};
const balancedPanel=setPanel;setPanel=function(panel){balancedPanel(panel);renderSourceBalance();if(panel==='media')void ensureSourceBalance();};
renderSourceBalance();
// An audio context made before any click starts suspended. Resume it first, while the click still counts.
const resumingPlaying=setPlaying;setPlaying=async function(value){if(value&&audioContext?.state==='suspended')await audioContext.resume().catch(()=>{});return resumingPlaying(value);};
