importScripts('../node_modules/@mediapipe/tasks-vision/vision_bundle.js');
const {FilesetResolver,FaceLandmarker,ImageSegmenter}=Vision;
let resolver,face,segmenter,delegate=null;
// Detection runs on the computer's graphics chip when it has a real one, so the processor stays free.
// A browser with only software graphics (SwiftShader, llvmpipe) runs it about three times slower than
// the processor path, so it keeps the processor there. If the graphics path fails, it falls back too.
function realGraphicsChip(){
 try{
  const gl=new OffscreenCanvas(1,1).getContext('webgl2');if(!gl)return false;
  const info=gl.getExtension('WEBGL_debug_renderer_info'),name=String(info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
 }catch{return false;}
}
async function createTask(Task,model,options){
 delegate??=realGraphicsChip()?'GPU':'CPU';
 const make=use=>Task.createFromOptions(resolver,{...options,baseOptions:{modelAssetPath:new URL('../assets/models/'+model,self.location.href).href,delegate:use}});
 if(delegate==='GPU'){try{return await make('GPU');}catch{delegate='CPU';}}
 return make('CPU');
}
function useProcessor(){delegate='CPU';face?.close();segmenter?.close();face=segmenter=null;}
async function prepare(needsFace,needsMask){
 resolver??=await FilesetResolver.forVisionTasks(new URL('../node_modules/@mediapipe/tasks-vision/wasm',self.location.href).href);
 if(needsFace&&!face)face=await createTask(FaceLandmarker,'face_landmarker.task',{runningMode:'IMAGE',numFaces:1,minFaceDetectionConfidence:.5,minFacePresenceConfidence:.5});
 if(needsMask&&!segmenter)segmenter=await createTask(ImageSegmenter,'selfie_segmenter.tflite',{runningMode:'IMAGE',outputConfidenceMasks:true,outputCategoryMask:false});
}
function detect(bitmap,needsFace,needsMask){
 let box=null,mask=null;
 if(needsFace){const landmarks=face.detect(bitmap).faceLandmarks[0];if(landmarks){const xs=landmarks.map(p=>p.x),ys=landmarks.map(p=>p.y);box={x:Math.min(...xs),y:Math.min(...ys),width:Math.max(...xs)-Math.min(...xs),height:Math.max(...ys)-Math.min(...ys)};}}
 if(needsMask){const result=segmenter.segment(bitmap);try{const confidence=result.confidenceMasks?.[0];if(confidence)mask={width:confidence.width,height:confidence.height,values:new Float32Array(confidence.getAsFloat32Array())};}finally{result.close();}}
 return {box,mask};
}
async function processMessage({data}){
 const {id,bitmap,needsFace,needsMask}=data;
 try{
  await prepare(needsFace,needsMask);
  let result;
  try{result=detect(bitmap,needsFace,needsMask);}
  catch(error){if(delegate!=='GPU')throw error;useProcessor();await prepare(needsFace,needsMask);result=detect(bitmap,needsFace,needsMask);}
  const {box,mask}=result;
  self.postMessage({id,box,mask,delegate},mask?[mask.values.buffer]:[]);
 }catch(error){self.postMessage({id,error:error.message||String(error)});}
 finally{bitmap?.close();}
}

let queue=Promise.resolve();self.onmessage=event=>{queue=queue.then(()=>processMessage(event));};
