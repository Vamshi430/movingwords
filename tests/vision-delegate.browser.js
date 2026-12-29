async () => {
 // Detection uses the graphics chip only when the browser has a real one; software graphics keeps the processor.
 const worker=new Worker('editor/vision-worker.js');
 try{
  const gl=new OffscreenCanvas(1,1).getContext('webgl2'),info=gl?.getExtension('WEBGL_debug_renderer_info');
  const renderer=gl?String(info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)):'none';
  const expected=gl&&!/swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer)?'GPU':'CPU';
  const ask=async()=>{const bitmap=await createImageBitmap(await(await fetch('tests/fixtures/portrait.jpg')).blob());return new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Worker timed out')),60000);worker.onmessage=({data})=>{clearTimeout(timer);data.error?reject(Error(data.error)):resolve(data);};worker.postMessage({id:1,bitmap,needsFace:true,needsMask:true},[bitmap]);});};
  const first=await ask(),second=await ask();
  if(first.delegate!==expected)throw Error(`Used ${first.delegate} on "${renderer}", expected ${expected}`);
  if(!first.box||first.box.width<.1)throw Error('No face found');
  if(!first.mask||first.mask.values.length!==first.mask.width*first.mask.height)throw Error('No person mask');
  if(Math.abs(first.box.x-second.box.x)>.001)throw Error('Detections differ between runs');
  return {delegate:first.delegate,renderer:renderer.slice(0,60),faceLeft:+first.box.x.toFixed(3)};
 }finally{worker.terminate();}
}
