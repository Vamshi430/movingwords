'use strict';
Object.assign(studioDefaults,{clipOffset:0,clipIn:0,clipOut:0});
Object.assign(settings,{clipOffset:0,clipIn:0,clipOut:0});
function mediaRange(){
 const full=sourceSeconds||Math.max(1,...captions.map(c=>c.end));
 const out=Math.max(.05,Math.min(full,Number(settings.clipOut)||full));
 const input=Math.max(0,Math.min(out-.05,Number(settings.clipIn)||0));
 const start=Math.max(0,Number(settings.clipOffset)||0);
 return {start,end:start+out-input,input,out};
}
function mediaActive(at=time){const r=mediaRange();return at>=r.start&&at<r.end;}
function sourceTime(at){const r=mediaRange();return Math.max(r.input,Math.min(r.out,at-r.start+r.input));}
sourceDuration=function(){return Math.max(1,mediaRange().end,...captions.map(c=>c.end));};
duration=sourceDuration;
seek=function(t){
 time=Math.max(0,Math.min(sourceDuration(),t));
 if(videoURL){const target=sourceTime(time);if(Math.abs(video.currentTime-target)>.01)video.currentTime=target;if(!mediaActive())video.pause();}
 syncAudio();updateTransport();
};
let mediaPlayPending=false;
async function playSource(){
 if(mediaPlayPending||!videoURL||!mediaActive()||!playing)return;
 mediaPlayPending=true;
 try{await video.play();if(!playing||!mediaActive())video.pause();}
 catch{playing=false;status('Playback unavailable');}
 finally{mediaPlayPending=false;}
}
setPlaying=async function(value){
 if(exporting&&!value)return;
 if(value){const r=validTrim();if(time<r.start||time>=r.end-.01)seek(r.start);const cut=mergedCuts().find(c=>time>=c.start&&time<c.end);if(cut)seek(cut.end);if(!outputDuration())return;}
 playing=value;last=performance.now();
 if(value&&videoURL&&mediaActive()){await playSource();last=performance.now();}
 else video.pause();
 syncAudio();updateTransport();
};
frame=function(now){
 if(playing){
  const wasActive=mediaActive(),r=mediaRange();
  if(videoURL&&wasActive&&!video.paused&&!video.ended)time=Math.max(time,video.currentTime-r.input+r.start);
  else if(!mediaPlayPending)time=Math.min(sourceDuration(),time+(now-last)/1000);
  const cut=mergedCuts().find(c=>time>=c.start&&time<c.end);if(cut)seek(cut.end);
  if(time>=validTrim().end-.015){time=validTrim().end;playing=false;video.pause();}
  else if(videoURL){if(mediaActive()){if(!wasActive)video.currentTime=sourceTime(time);if(video.paused&&!video.ended)playSource();}else video.pause();}
 }
 last=now;syncAudio();draw();updateTransport();requestAnimationFrame(frame);
};
const clipSyncAudio=syncAudio;
syncAudio=function(){
 clipSyncAudio();
 const gain=settings.muteAudio||!mediaActive()?0:effectiveSourceGain();
 if(studioGain)studioGain.gain.value=gain;else video.volume=Math.min(1,gain);
};
const clipRenderTimeline=renderTimeline;
renderTimeline=function(){
 clipRenderTimeline();
 const clip=$('videoTrack').firstElementChild;if(!clip)return;
 const r=mediaRange(),pps=pixelsPerSecond();
 clip.style.left=r.start*pps+'px';clip.style.width=(r.end-r.start)*pps+'px';
 clip.title='Drag to move · Edges to trim';clip.tabIndex=0;clip.setAttribute('role','button');clip.setAttribute('aria-label','Video clip: drag to move; drag edges to trim');
 clip.onpointerdown=e=>startMediaDrag(e,'move',clip);
 for(const edge of ['left','right'])clip.querySelector('.'+edge).onpointerdown=e=>startMediaDrag(e,edge,clip);
 clip.onkeydown=e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key)||exporting)return;e.preventDefault();checkpoint();const old=sourceDuration();settings.clipOffset=Math.max(0,settings.clipOffset+(e.key==='ArrowLeft'?-.1:.1));if(trimRange.end>=old-.02)trimRange.end=sourceDuration();renderTimeline();};
 paintWaveform();
};
function changeMediaRange(original,edge,delta){
 if(edge==='move')settings.clipOffset=Math.max(0,original.start+delta);
 else if(edge==='left'){
  const shift=Math.max(-Math.min(original.input,original.start),Math.min(original.out-original.input-.1,delta));
  settings.clipIn=original.input+shift;settings.clipOffset=original.start+shift;
 }else settings.clipOut=Math.max(original.input+.1,Math.min(sourceSeconds||original.out,original.out+delta));
}
function startMediaDrag(e,edge,clip){
 if(exporting||e.button!==0)return;
 e.preventDefault();e.stopPropagation();checkpoint();setPlaying(false);
 const original=mediaRange(),x=e.clientX,pps=pixelsPerSecond(),oldDuration=sourceDuration(),followEnd=trimRange.end>=oldDuration-.02;
 clip.setPointerCapture(e.pointerId);clip.classList.add('dragging');
 clip.onpointermove=event=>{
  changeMediaRange(original,edge,(event.clientX-x)/pps);
  const r=mediaRange();clip.style.left=r.start*pps+'px';clip.style.width=(r.end-r.start)*pps+'px';
  if(followEnd)trimRange.end=sourceDuration();
  paintWaveform();seek(edge==='right'?Math.max(r.start,r.end-.02):r.start);
  $('trimEnd').value=trimRange.end.toFixed(2);
 };
 const finish=()=>{clip.onpointermove=null;clip.onpointerup=null;clip.onpointercancel=null;clip.classList.remove('dragging');renderTimeline();updateInspector();};
 clip.onpointerup=finish;clip.onpointercancel=finish;
}
paintWaveform=function(){
 const el=$('waveform'),w=$('timelineContent').clientWidth;el.width=Math.min(16000,Math.max(1,w));el.height=34;
 const c=el.getContext('2d'),r=mediaRange(),total=sourceDuration(),css=getComputedStyle(el);
 // Colours come from the theme (--wave-bg, --wave-fill), so the track follows light and dark.
 c.fillStyle=css.getPropertyValue('--wave-bg').trim()||'#28443f';c.fillRect(r.start/total*el.width,0,(r.end-r.start)/total*el.width,34);
 c.fillStyle=css.getPropertyValue('--wave-fill').trim()||'#91cbb9';
 if(!wavePeaks){c.font='10px sans-serif';c.fillText(sourceFile?'Audio':'Silent',r.start/total*el.width+10,22);return;}
 for(let x=0;x<el.width;x+=3){const t=x/el.width*total;if(t<r.start||t>=r.end)continue;const source=t-r.start+r.input,peak=wavePeaks[Math.min(wavePeaks.length-1,Math.floor(source/sourceSeconds*wavePeaks.length))],h=Math.max(1,Math.min(31,peak*110));c.fillRect(x,(34-h)/2,2,h);}
};
// Replacing a file starts its clip at zero. Opening saved projects preserves placement.
const clipReplaceMedia=$('videoInput').onchange;
$('videoInput').onchange=async()=>{if(!$('videoInput').files[0])return;checkpoint();Object.assign(settings,{clipOffset:0,clipIn:0,clipOut:0});await clipReplaceMedia();};
