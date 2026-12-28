importScripts('../node_modules/@mediapipe/tasks-vision/vision_bundle.js');
const {FilesetResolver,FaceLandmarker,ImageSegmenter}=Vision;
let resolver,face,segmenter;
async function prepare(needsFace,needsMask){
 resolver??=await FilesetResolver.forVisionTasks(new URL('../node_modules/@mediapipe/tasks-vision/wasm',self.location.href).href);
 if(needsFace&&!face)face=await FaceLandmarker.createFromOptions(resolver,{baseOptions:{modelAssetPath:new URL('../assets/models/face_landmarker.task',self.location.href).href,delegate:'CPU'},runningMode:'IMAGE',numFaces:1,minFaceDetectionConfidence:.5,minFacePresenceConfidence:.5});
 if(needsMask&&!segmenter)segmenter=await ImageSegmenter.createFromOptions(resolver,{baseOptions:{modelAssetPath:new URL('../assets/models/selfie_segmenter.tflite',self.location.href).href,delegate:'CPU'},runningMode:'IMAGE',outputConfidenceMasks:true,outputCategoryMask:false});
}
async function processMessage({data}){
 const {id,bitmap,needsFace,needsMask}=data;
 try{
  await prepare(needsFace,needsMask);
  let box=null,mask=null;
  if(needsFace){const landmarks=face.detect(bitmap).faceLandmarks[0];if(landmarks){const xs=landmarks.map(p=>p.x),ys=landmarks.map(p=>p.y);box={x:Math.min(...xs),y:Math.min(...ys),width:Math.max(...xs)-Math.min(...xs),height:Math.max(...ys)-Math.min(...ys)};}}
  if(needsMask){const result=segmenter.segment(bitmap);try{const confidence=result.confidenceMasks?.[0];if(confidence)mask={width:confidence.width,height:confidence.height,values:new Float32Array(confidence.getAsFloat32Array())};}finally{result.close();}}
  self.postMessage({id,box,mask},mask?[mask.values.buffer]:[]);
 }catch(error){self.postMessage({id,error:error.message||String(error)});}
 finally{bitmap?.close();}
}

let queue=Promise.resolve();self.onmessage=event=>{queue=queue.then(()=>processMessage(event));};
