'use strict';
Object.assign(studioDefaults,{faceTracking:false,textTracking:false,behindSubject:false,trackingSmooth:.65,subjectEdge:.5,subjectFeather:1.5});
Object.assign(settings,{faceTracking:false,textTracking:false,behindSubject:false,trackingSmooth:.65,subjectEdge:.5,subjectFeather:1.5});
const visionState={worker:null,pending:new Map(),sequence:0,generation:0,latest:null,busy:false,error:'',lastRequest:-Infinity,missingSince:null};
styleKeys.push('behindSubject');
// A caption's own Behind setting wins; otherwise the project setting, otherwise the style itself (Behind You sits
// behind the person by design, and its Behind button turns that off for one caption).
function captionBehindSubject(caption){const own=caption?.style?.behindSubject;if(own!==undefined)return !!own;if(settings.behindSubject)return true;return !!(caption&&typeof referenceSpec==='function'&&referenceSpec({...settings,...caption.style})?.behindSubject);}
function behindSubjectAt(at){const t=at-captionDelay();const caption=captions.find(c=>t>=c.start&&t<c.end);return !!caption&&captionBehindSubject(caption);}
function needsSubjectMask(){return captions.some(captionBehindSubject);}
function visionEnabled(){return settings.faceTracking||settings.textTracking||settings.safeCaptions||needsSubjectMask();}
function resetVision(){visionState.generation++;visionState.latest=null;visionState.lastRequest=-Infinity;visionState.error='';visionState.missingSince=null;}
function visionWorker(){
 if(!visionState.worker){
  const worker=new Worker('editor/vision-worker.js');visionState.worker=worker;
  worker.onmessage=({data})=>{const pending=visionState.pending.get(data.id);if(!pending)return;visionState.pending.delete(data.id);clearTimeout(pending.timer);data.error?pending.reject(Error(data.error)):pending.resolve(data);};
  worker.onerror=()=>{for(const pending of visionState.pending.values()){clearTimeout(pending.timer);pending.reject(Error('Vision worker unavailable'));}visionState.pending.clear();worker.terminate();visionState.worker=null;};
 }
 return visionState.worker;
}
async function analyzeSubject(image,at,{fresh=false}={}){
 if(!visionEnabled()||!image)return null;
 const worker=visionWorker(),id=++visionState.sequence,generation=visionState.generation;
 const width=image.videoWidth||image.width,height=image.videoHeight||image.height,ratio=Math.min(1,640/Math.max(width,height));
 const bitmap=await createImageBitmap(image,{resizeWidth:Math.max(1,Math.round(width*ratio)),resizeHeight:Math.max(1,Math.round(height*ratio))});
 const needsFace=settings.faceTracking||settings.textTracking||settings.safeCaptions,needsMask=needsSubjectMask();
 const data=await new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>{visionState.pending.delete(id);reject(Error('Person detection timed out'));},60000);
  visionState.pending.set(id,{resolve,reject,timer});worker.postMessage({id,bitmap,needsFace,needsMask},[bitmap]);
 });
 if(generation!==visionState.generation)return null;
 const previous=visionState.latest,detectedFace=!!data.box;
 stabilizeSubject(data,previous,at,fresh);
 const result={...data,at,generation,faceSeenAt:detectedFace?at:previous?.faceSeenAt};visionState.latest=result;visionState.error='';
 if(needsFace&&!detectedFace){visionState.missingSince??=performance.now();if(performance.now()-visionState.missingSince>600||!previous)setSubjectStatus('No face');}
 else{visionState.missingSince=null;setSubjectStatus('Ready');}return result;
}
// Hold the last anchor through missed detections; never jump back to the manual position.
// Explicit seeks, source changes and effect changes reset this history.
function stabilizeSubject(data,previous,at,fresh=false){
 const continuous=!fresh&&previous&&at>=previous.at&&at-previous.at<2;
 if(continuous&&previous.box){
  if(data.box){const smooth=Number(settings.trackingSmooth)||0,blend=smooth?Math.exp(-Math.max(.001,at-previous.at)/(.04+smooth*.35)):0;for(const key of ['x','y','width','height'])data.box[key]=previous.box[key]*blend+data.box[key]*(1-blend);}
  else{data.box={...previous.box};data.heldFace=true;}
 }
 if(data.mask&&continuous&&previous.mask&&data.mask.values.length===previous.mask.values.length){const blend=Math.min(.2,(Number(settings.trackingSmooth)||0)*.2);for(let i=0;i<data.mask.values.length;i++)data.mask.values[i]=data.mask.values[i]*(1-blend)+previous.mask.values[i]*blend;}
 return data;
}
function previewSubjectResult(){
 const latest=visionState.latest;if(!latest||latest.generation!==visionState.generation)return null;
 const age=sourceTime(time)-latest.at;if(age<-.05)return null;
 // Face anchors can wait for the worker. Masks must remain close to the actual frame.
 return age<.3?latest:{...latest,mask:null};
}
function setSubjectStatus(value){const el=$('subjectStatus');if(el.textContent!==value)el.textContent=value;}
function previewSubject(){
 if(exporting||preparingExport||!visionEnabled()||!videoURL||video.readyState<2||!video.videoWidth||!mediaActive()||visionState.busy||visionState.error)return;
 const at=sourceTime(time);if(Math.abs(at-visionState.lastRequest)<.08&&visionState.latest)return;
 visionState.lastRequest=at;visionState.busy=true;if(!visionState.latest)setSubjectStatus('Loading…');
 analyzeSubject(video,at).catch(error=>{visionState.error=error.message;setSubjectStatus('Unavailable');status(error.message);}).finally(()=>{visionState.busy=false;});
}
const subjectPanel=create('section',{className:'subject-controls'});
subjectPanel.innerHTML='<div class="sectionhead"><h3>Person</h3><span id="subjectStatus" role="status">Off</span></div><label class="check"><input id="safeCaptions" type="checkbox" checked>Safe captions</label><label class="check"><input id="faceTracking" type="checkbox">Face tracking</label><label class="check"><input id="textTracking" type="checkbox">Text tracking</label><label class="check"><input id="behindSubject" type="checkbox">Behind person</label><details class="subject-adjust"><summary>Adjust</summary><label class="field">Smoothing<input id="trackingSmooth" type="range" min="0" max="0.9" step="0.05" value="0.65"></label><label class="field">Edge<input id="subjectEdge" type="range" min="0.25" max="0.75" step="0.01" value="0.5"></label><label class="field">Feather<input id="subjectFeather" type="range" min="0" max="6" step="0.25" value="1.5"></label><button id="retrySubject" class="text-button">Refresh</button></details>';
document.querySelector('.stage').append(subjectPanel);
for(const key of ['safeCaptions','faceTracking','textTracking','behindSubject','trackingSmooth','subjectEdge','subjectFeather'])$(key).oninput=()=>{if(exporting)return;checkpoint();const value=$(key).type==='checkbox'?$(key).checked:Number($(key).value);if(key==='behindSubject')setStyle(key,value);else settings[key]=value;resetVision();setSubjectStatus(visionEnabled()?'Loading…':'Off');draw();};
$('retrySubject').onclick=()=>{resetVision();draw();};
const visionLoadMedia=loadMedia;loadMedia=async function(file){resetVision();return visionLoadMedia(file);};
const visionRestore=restoreSnapshot;restoreSnapshot=function(s){resetVision();return visionRestore(s);};

const subjectSeek=seek;seek=function(at){if(visionEnabled()&&Math.abs(at-time)>.08)resetVision();return subjectSeek(at);};
