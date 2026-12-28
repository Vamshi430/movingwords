async () => {
 const record=(await dbOperation('readonly',s=>s.getAll()))[0];await loadProject(record);$('exportDialog').close();
 const saved=studioSnapshot(),savedId=studioId,previousDownload=download,oldChoice={...exportChoice};studioId=null;
 const results={};let input;
 try{
  const M=await mediaTools(),picture=await createImageBitmap(await (await fetch('tests/fixtures/portrait.jpg')).blob());
  const src=document.createElement('canvas');src.width=400;src.height=500;const c=src.getContext('2d');
  const output=new M.Output({format:new M.WebMOutputFormat(),target:new M.BufferTarget()});
  const vs=new M.CanvasSource(src,{codec:'vp9',bitrate:1500000}),as=new M.AudioSampleSource({codec:'opus',bitrate:96000});output.addVideoTrack(vs,{frameRate:20});output.addAudioTrack(as);await output.start();
  for(let i=0;i<32;i++){c.fillStyle='#c8c8c8';c.fillRect(0,0,400,500);c.drawImage(picture,Math.sin(i/31*Math.PI)*45-20,0,400,500);await vs.add(i/20,.05);}
  const data=new Float32Array(48000*1.6);for(let i=0;i<data.length;i++)data[i]=Math.sin(i/48000*440*Math.PI*2)*.1;
  const sample=new M.AudioSample({data,format:'f32-planar',sampleRate:48000,numberOfChannels:1,timestamp:0});await as.add(sample);sample.close();await output.finalize();picture.close();
  await loadMedia(new File([output.target.buffer],'person-test.webm',{type:'video/webm'}));
  Object.assign(settings,{aspect:'original',clipOffset:.2,clipIn:.1,clipOut:1.4,faceTracking:true,textTracking:false,behindSubject:true,captionDelay:.1,mediaScale:1,mediaWidth:1,mediaHeight:1,mediaX:0,mediaY:0,mediaRotation:0,mediaOpacity:1,mediaVisible:true,volume:.5,muteAudio:false,template:'subtitle',font:'sans-serif',size:80,textX:50,position:30,animation:'none'});
  captions=[{start:0,end:1.5,words:[{text:'HELLO',start:0,end:1.5,highlight:false}]}];trimRange={start:0,end:1.5};cutRanges=[{start:.7,end:.9,id:'test-cut'}];syncWorkspace();exportChoice.resolution='source';exportChoice.fps='source';$('exportContainer').value='webm';$('exportFormat').value='video';
  let blob;download=b=>{blob=b;};await exportVideo();if(!blob)throw Error($('exportStatus').textContent);
  input=new M.Input({source:new M.BlobSource(blob),formats:M.ALL_FORMATS});const vt=await input.getPrimaryVideoTrack(),at=await input.getPrimaryAudioTrack();
  results.source=sourceMetadata;results.frames=(await vt.computePacketStats()).packetCount;results.duration=await input.computeDuration();results.audio=!!at;results.dimensions=[await vt.getDisplayWidth(),await vt.getDisplayHeight()];
  const sink=new M.AudioBufferSink(at);let early=0,earlyN=0,later=0,laterN=0;
  for await(const b of sink.buffers()){const a=b.buffer.getChannelData(0);for(let i=0;i<a.length;i++){const t=b.timestamp+i/b.buffer.sampleRate;if(t<.1){early+=a[i]*a[i];earlyN++;}if(t>.3&&t<.6){later+=a[i]*a[i];laterN++;}}}
  results.silentGapRms=Math.sqrt(early/earlyN);results.audioRms=Math.sqrt(later/laterN);
  const sourceInput=new M.Input({source:new M.BlobSource(sourceFile),formats:M.ALL_FORMATS}),track=await sourceInput.getPrimaryVideoTrack(),frames=new M.CanvasSink(track);
  const frameA=await frames.getCanvas(.1),subject=await analyzeSubject(frameA.canvas,.1,{fresh:true});
  results.face=subject.box;results.mask=!!subject.mask;
  const before=document.createElement('canvas'),after=document.createElement('canvas');before.width=after.width=400;before.height=after.height=500;
  settings.faceTracking=false;settings.behindSubject=false;renderStudioFrame(before.getContext('2d'),400,500,frameA.canvas,.4,subject,{animate:true});settings.behindSubject=true;renderStudioFrame(after.getContext('2d'),400,500,frameA.canvas,.4,subject,{animate:true});
  const a=before.getContext('2d').getImageData(0,0,400,500).data,b=after.getContext('2d').getImageData(0,0,400,500).data;let changed=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>50)changed++;results.occlusionChangedPixels=changed;
  const atlas=document.createElement('canvas');atlas.id='subjectTestAtlas';atlas.width=800;atlas.height=540;const ac=atlas.getContext('2d');ac.fillStyle='#111722';ac.fillRect(0,0,800,540);ac.drawImage(before,0,40);ac.drawImage(after,400,40);ac.fillStyle='white';ac.font='18px sans-serif';ac.fillText('Before',20,26);ac.fillText('Behind person',420,26);Object.assign(atlas.style,{position:'fixed',left:'20px',top:'20px',zIndex:999999,width:'800px'});document.body.append(atlas);
  sourceInput.dispose();
  results.expectedFrames=Math.ceil(outputDuration()*20-1e-8);results.status=$('exportStatus').textContent;
 }finally{input?.dispose();download=previousDownload;Object.assign(exportChoice,oldChoice);await loadMedia(record.media);restoreSnapshot(saved);studioId=savedId;saveSignature=saved;seek(0);}
 return results;
}
