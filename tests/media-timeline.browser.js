async () => {
 const record=(await dbOperation('readonly',s=>s.getAll()))[0];if(record)await loadProject(record);const originalMedia=sourceFile;
 const saved=studioSnapshot(),id=studioId,oldDownload=download;studioId=null;
 const result={};
 let ac,stream,osc;
 try{
  const surface=document.createElement('canvas');surface.width=320;surface.height=180;
  const brush=surface.getContext('2d');brush.fillStyle='#ff734d';brush.fillRect(0,0,320,180);
  stream=surface.captureStream(20);ac=new AudioContext();await ac.resume();const dest=ac.createMediaStreamDestination();osc=ac.createOscillator();const gain=ac.createGain();gain.gain.value=.02;osc.connect(gain);gain.connect(dest);osc.start();
  for(const t of dest.stream.getAudioTracks())stream.addTrack(t);
  const recorder=new MediaRecorder(stream,{mimeType:'video/webm'}),chunks=[];
  recorder.ondataavailable=e=>chunks.push(e.data);
  const done=new Promise(r=>recorder.onstop=r);recorder.start(100);
  const timer=setInterval(()=>{brush.fillStyle='#ff734d';brush.fillRect(0,0,320,180);brush.fillStyle='white';brush.fillText(String(performance.now()),20,40);},40);
  await new Promise(r=>setTimeout(r,1700));recorder.stop();await done;clearInterval(timer);osc.stop();stream.getTracks().forEach(t=>t.stop());await ac.close();ac=null;
  await loadMedia(new File(chunks,'timeline-test.webm',{type:'video/webm'}));
  captions=[];settings.captionDelay=0;Object.assign(settings,{clipOffset:0,clipIn:0,clipOut:0});
  const original=mediaRange();changeMediaRange(original,'move',.5);result.move=Math.abs(mediaRange().start-.5)<.001;
  changeMediaRange(mediaRange(),'left',.2);result.leftTrim=Math.abs(mediaRange().input-.2)<.001&&Math.abs(mediaRange().start-.7)<.001;
  const before=mediaRange();changeMediaRange(before,'right',-.2);result.rightTrim=Math.abs(mediaRange().out-(before.out-.2))<.001;
  trimRange={start:0,end:sourceDuration()};cutRanges=[];syncWorkspace();
  seek(.2);draw();result.gap=!mediaActive()&&(studioGain?studioGain.gain.value===0:video.volume===0);
  seek(.9);await new Promise(r=>setTimeout(r,100));result.seek=Math.abs(video.currentTime-.4)<.1;
  const clip=$('videoTrack').firstElementChild;
  result.clipPosition=Math.abs(parseFloat(clip.style.left)-mediaRange().start*pixelsPerSecond())<1;
  result.handles=!!clip.onpointerdown&&!!clip.querySelector('.left').onpointerdown&&!!clip.querySelector('.right').onpointerdown;
  result.numeric=[];for(const config of transformNumbers){
   const slider=$(config.key);slider.value=config.home-(config.snap/2);slider.oninput();
   const snapped=Math.abs(settings[config.key]-config.home)<.0001;
   const number=$(config.key+'Number');number.value=(config.home-config.snap/2)*config.factor;number.onchange();
   const exact=Math.abs(settings[config.key]-(config.home-config.snap/2))<.0001;
   result.numeric.push({key:config.key,snapped,exact});
   settings[config.key]=config.home;
  }
  let exported;download=b=>{exported=b;};await exportVideo();
  if(!exported)throw Error($('exportStatus').textContent);
  const decoded=document.createElement('video'),url=URL.createObjectURL(exported);decoded.src=url;
  await new Promise((resolve,reject)=>{decoded.onloadeddata=resolve;decoded.onerror=reject;});
  result.export={bytes:exported.size,width:decoded.videoWidth,height:decoded.videoHeight};
  URL.revokeObjectURL(url);
  const snap=studioSnapshot();settings.clipOffset=0;restoreSnapshot(snap);result.persisted=Math.abs(settings.clipOffset-.7)<.001;
  result.noHorizontalOverflow=document.documentElement.scrollWidth<=innerWidth;
 }finally{
  download=oldDownload;stream?.getTracks().forEach(t=>t.stop());if(ac)await ac.close();
  await loadMedia(originalMedia);restoreSnapshot(saved);studioId=id;saveSignature=saved;seek(0);setPanel('media');setInspector('transform');
 }
 return result;
}
