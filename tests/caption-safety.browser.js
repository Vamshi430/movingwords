async () => {
 const saved=studioSnapshot(),id=studioId;
 const check=(v,m)=>{if(!v)throw Error(m)};
 let image;
 try{
 studioId=null;settings.safeCaptions=true;settings.faceTracking=false;settings.textTracking=false;settings.behindSubject=false;
 Object.assign(settings,{mediaScale:1,mediaWidth:1,mediaHeight:1,mediaX:0,mediaY:0,mediaRotation:0,mediaFit:'cover',mediaVisible:true});
 const caption={start:0,end:2,words:[{text:'Keep',start:0,end:.6},{text:'every',start:.6,end:1.2},{text:'word',start:1.2,end:2}]};
 captions=[caption];trimRange={start:0,end:2};cutRanges=[];
 const style={...settings,template:'subtitle',size:100,font:'Arial',textX:95,position:95,textScale:3,textRotation:30,animation:'pop'};
 const ratios=[[360,640],[640,360],[500,500]];
 for(const [W,H]of ratios){
  const result=safeCaptionPlacement(W,H,caption,style,null,null),b=result.bounds;
  check(b.left>=0&&b.right<=W&&b.top>=0&&b.bottom<=H,'Frame bounds escaped '+W+'x'+H);
  const c=document.createElement('canvas');c.width=W;c.height=H;
  paintCaption(c.getContext('2d'),W,H,caption,result.style,1.4,true);
  const pixels=c.getContext('2d').getImageData(0,0,W,H).data;
  for(let x=0;x<W;x++)check(pixels[x*4+3]===0&&pixels[((H-1)*W+x)*4+3]===0,'Caption touching top/bottom');
  for(let y=0;y<H;y++)check(pixels[(y*W)*4+3]===0&&pixels[(y*W+W-1)*4+3]===0,'Caption touching sides');
 }
 image=await createImageBitmap(await(await fetch('tests/fixtures/portrait.jpg')).blob());
 const detected=await analyzeSubject(image,0,{fresh:true});check(detected?.box,'Local face detector found no face');
 const W=360,H=640,p=mediaPlacement(W,H,image,detected.box),f=transformedFaceBox(detected.box,p);
 const faceStyle={...style,size:50,textScale:1,textRotation:0,textX:(f.left+f.right)/2/W*100,position:(f.top+f.bottom)/2/H*100};
 const result=safeCaptionPlacement(W,H,caption,faceStyle,detected.box,p);
 check(result.faceAvoided&&!result.unresolved,'Face overlap not resolved');
 check(result.bounds.bottom<f.top||result.bounds.top>f.bottom||result.bounds.right<f.left||result.bounds.left>f.right,'Moved caption still covers face');
 const centeredFace={x:.3,y:.4,width:.4,height:.3},plain={width:W,height:H,x:W/2,y:H/2,dx:0,dy:0,angle:0};
 const above=safeCaptionPlacement(W,H,caption,{...faceStyle,textX:50,position:55},centeredFace,plain);
 check(above.faceAvoided&&above.bounds.bottom<H*.4,'Did not prefer above face when space available');
 const before=JSON.stringify(caption);renderStudioFrame(document.createElement('canvas').getContext('2d'),W,H,image,.8,detected,{captionsOnly:true,chroma:'transparent'});check(JSON.stringify(caption)===before,'Safety changed saved caption');
 let templateChecks=0;
 for(const spec of referenceCatalogue.templates){
  const candidate={...settings,...templateDefaults(spec),font:'Arial',fontOverride:true,textScale:2,textRotation:20,textX:95,position:95};
  const placed=safeCaptionPlacement(360,640,caption,candidate,null,null);
  check(placed.bounds&&placed.bounds.left>=0&&placed.bounds.right<=360&&placed.bounds.top>=0&&placed.bounds.bottom<=640,'Template unsafe: '+spec.id);
  templateChecks++;
 }
 const originalAnalyze=analyzeSubject;try{
  analyzeSubject=async()=>{throw Error('Test worker unavailable')};visionState.error='';
  check(await analyzeFrameSubject(image,1)===null,'Optional face failure blocked export');
  settings.faceTracking=true;let rejected=false;try{await analyzeFrameSubject(image,1);}catch{rejected=true;}check(rejected,'Explicit face tracking failure hidden');settings.faceTracking=false;
 }finally{analyzeSubject=originalAnalyze;visionState.error='';}
 settings.safeCaptions=false;check(safeCaptionPlacement(W,H,caption,faceStyle,detected.box,p).style===faceStyle,'Opt-out ignored');
 return {templateChecks,optionalDetectorFailureHandled:true,ratios:3,oversizedRotatedTextFits:true,localFaceDetected:true,aboveFace:true,noProjectMutation:true,optOut:true,paidCalls:0};
 }finally{image?.close();restoreSnapshot(saved);studioId=id;resetVision();renderTimeline();}
}
