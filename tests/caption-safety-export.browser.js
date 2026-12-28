async () => {
 const saved=studioSnapshot(),id=studioId,media=sourceFile,oldDownload=download,choice={...exportChoice};
 const controls=Object.fromEntries(['exportContainer','exportFormat','exportEngine'].map(k=>[k,$(k).value]));
 let picture,decoded;const check=(v,m)=>{if(!v)throw Error(m)};
 try{
 studioId=null;
 const M=await mediaTools();picture=await createImageBitmap(await(await fetch('tests/fixtures/portrait.jpg')).blob());
 const source=document.createElement('canvas');source.width=360;source.height=640;source.getContext('2d').drawImage(picture,0,0,360,640);
 const output=new M.Output({format:new M.WebMOutputFormat(),target:new M.BufferTarget()}),track=new M.CanvasSource(source,{codec:'vp9',bitrate:500000});
 output.addVideoTrack(track,{frameRate:10});await output.start();for(let i=0;i<10;i++)await track.add(i/10,.1);await output.finalize();
 settings.sourceAutoBalance=false;await loadMedia(new File([output.target.buffer],'safe-caption-test.webm',{type:'video/webm'}));
 Object.assign(settings,{safeCaptions:true,faceTracking:false,textTracking:false,behindSubject:false,faceTracking:false,aspect:'portrait',mediaFit:'cover',mediaScale:1,mediaWidth:1,mediaHeight:1,mediaX:0,mediaY:0,mediaRotation:0,mediaVisible:true,clipOffset:0,clipIn:0,clipOut:1,sfxClips:[],captionDelay:0,template:'subtitle',font:'Arial',fontOverride:true,size:90,textX:95,position:95,textScale:2,textRotation:20,animation:'pop'});
 captions=[{start:0,end:1,words:[{text:'Safe',start:0,end:.5},{text:'captions',start:.5,end:1}]}];trimRange={start:0,end:1};cutRanges=[];showEditor();syncWorkspace();
 let blob;download=b=>blob=b;Object.assign(exportChoice,{resolution:360,fps:30,quality:'low'});$('exportContainer').value='mp4';$('exportFormat').value='video';$('exportEngine').value='frames';
 await exportVideo();check(blob?.size>1000,'Export failed: '+$('exportStatus').textContent);
 decoded=new M.Input({formats:M.ALL_FORMATS,source:new M.BlobSource(blob)});const videoTrack=await decoded.getPrimaryVideoTrack();check(videoTrack,'No exported video');
 return {mp4Bytes:blob.size,frames:(await videoTrack.computePacketStats()).packetCount,faceDetectionEnabled:visionEnabled(),paidCalls:0};
 }finally{decoded?.dispose();picture?.close();download=oldDownload;Object.assign(exportChoice,choice);for(const[k,v]of Object.entries(controls))$(k).value=v;await loadMedia(media);restoreSnapshot(saved);studioId=id;resetVision();renderTimeline();}
}
