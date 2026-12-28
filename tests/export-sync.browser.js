async () => {
 // Sound stays in sync with the picture after export, frame counts are whole frames, and the source rate is exact.
 // The source is made here: 25 fps WebM with a white flash and a beep together at 1.0 s and 2.0 s, and audio that
 // runs 8 ms past the last frame. A cut from 1.4 to 1.6 s moves the second pair to 1.8 s.
 const record=(await dbOperation('readonly',s=>s.getAll()))[0];await loadProject(record);$('exportDialog').close();
 const saved=studioSnapshot(),savedId=studioId,previousDownload=download,oldChoice={...exportChoice},container=$('exportContainer').value;studioId=null;
 const results={};let input;
 try{
  const M=await mediaTools(),fps=25,seconds=3;
  const src=document.createElement('canvas');src.width=320;src.height=180;const c=src.getContext('2d');
  const output=new M.Output({format:new M.WebMOutputFormat(),target:new M.BufferTarget()});
  const vs=new M.CanvasSource(src,{codec:'vp9',bitrate:800000}),as=new M.AudioSampleSource({codec:'opus',bitrate:96000});
  output.addVideoTrack(vs,{frameRate:fps});output.addAudioTrack(as);await output.start();
  for(let i=0;i<fps*seconds;i++){c.fillStyle=i===25||i===50?'#fff':'#000';c.fillRect(0,0,320,180);await vs.add(i/fps,1/fps);}
  const rate=48000,data=new Float32Array(Math.round(rate*(seconds+.008)));
  for(const start of [1,2])for(let i=0;i<rate*.04;i++)data[Math.round(start*rate)+i]=Math.sin(i/rate*1000*Math.PI*2)*.5;
  const sample=new M.AudioSample({data,format:'f32-planar',sampleRate:rate,numberOfChannels:1,timestamp:0});await as.add(sample);sample.close();await output.finalize();
  await loadMedia(new File([output.target.buffer],'sync-test.webm',{type:'video/webm'}));
  results.sourceRate=sourceMetadata.fps;
  Object.assign(settings,{aspect:'original',clipOffset:0,clipIn:0,clipOut:0,faceTracking:false,textTracking:false,behindSubject:false,captionDelay:0,mediaScale:1,mediaWidth:1,mediaHeight:1,mediaX:0,mediaY:0,mediaRotation:0,mediaOpacity:1,mediaVisible:true,mediaFit:'contain',volume:1,muteAudio:false,sourceAutoBalance:false,template:'subtitle',font:'sans-serif',size:40,position:90,animation:'none'});
  captions=[{start:0,end:.5,words:[{text:'sync',start:0,end:.5,highlight:false}]}];trimRange={start:0,end:sourceDuration()};cutRanges=[{start:1.4,end:1.6,id:'sync-cut'}];syncWorkspace();
  exportChoice.resolution='source';exportChoice.fps='source';$('exportContainer').value='mp4';$('exportFormat').value='video';
  const expectedFrames=Math.round(outputDuration()*fps);
  let blob;download=b=>{blob=b;};await exportVideo();if(!blob)throw Error($('exportStatus').textContent);
  // Read the result back the way a player does: decode it in a <video> for the picture and with Web Audio for the sound.
  const url=URL.createObjectURL(blob),v=document.createElement('video');v.muted=true;v.src=url;await new Promise((ok,no)=>{v.onloadeddata=ok;v.onerror=no;});
  const probe=document.createElement('canvas');probe.width=32;probe.height=18;const p=probe.getContext('2d');const flashes=[];
  input=new M.Input({source:new M.BlobSource(blob),formats:M.ALL_FORMATS});const vt=await input.getPrimaryVideoTrack();
  results.frames=(await vt.computePacketStats()).packetCount;results.outputRate=await measureFrameRate(M,vt);
  for await(const frame of new M.CanvasSink(vt).canvases()){p.drawImage(frame.canvas,0,0,32,18);const px=p.getImageData(16,9,1,1).data;if(px[0]>200&&(!flashes.length||frame.timestamp-flashes.at(-1)>.2))flashes.push(+frame.timestamp.toFixed(3));}
  const audio=await new AudioContext().decodeAudioData(await blob.arrayBuffer()),ch=audio.getChannelData(0),beeps=[];
  for(let i=0;i<ch.length;i++)if(Math.abs(ch[i])>.1){const t=i/audio.sampleRate;if(!beeps.length||t-beeps.at(-1)>.2)beeps.push(+t.toFixed(4));}
  URL.revokeObjectURL(url);
  results.flashes=flashes;results.beeps=beeps;
  results.exactSourceRate=results.sourceRate===25;
  // Whole frames for the edited length (Opus pads the source's audio to 20 ms blocks, so the editor's own duration is used).
  results.wholeFrames=results.frames===expectedFrames&&results.outputRate===25;
  results.flashesWhereExpected=flashes.length===2&&Math.abs(flashes[0]-1)<.021&&Math.abs(flashes[1]-1.8)<.021;
  // Within 8 ms: a player can't tell, and the AAC encoder's own 21 ms delay would fail it.
  results.soundInSync=beeps.length===2&&beeps.every((t,i)=>Math.abs(t-flashes[i])<.008);
 }finally{download=previousDownload;Object.assign(exportChoice,oldChoice);$('exportContainer').value=container;restoreSnapshot(saved);studioId=savedId;saveSignature=saved;input?.dispose();}
 return results;
}
