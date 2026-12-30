'use strict';
const subjectMaskCanvas=document.createElement('canvas'),subjectLayer=document.createElement('canvas');
function mediaPlacement(W,H,image,face){
 const iw=image.videoWidth||image.width,ih=image.videoHeight||image.height;
 const fit=settings.faceTracking&&face?'cover':settings.mediaFit;
 const scale=(fit==='cover'?Math.max:Math.min)(W/iw,H/ih)*settings.mediaScale;
 const width=iw*scale*settings.mediaWidth,height=ih*scale*settings.mediaHeight;
 // Reframing moves toward the face only as far as the picture still fills the frame, so no empty edge shows.
 // A picture the user scaled smaller than the frame keeps the full move.
 const keep=(shift,room)=>room<-.5?shift:Math.max(-Math.max(0,room),Math.min(Math.max(0,room),shift));
 const dx=settings.faceTracking&&face?keep((.5-face.x-face.width/2)*width,(width-W)/2):0;
 const dy=settings.faceTracking&&face?keep((.4-face.y-face.height/2)*height,(height-H)/2):0;
 return {width,height,dx,dy,x:W/2+settings.mediaX*W/100,y:H/2+settings.mediaY*H/100,angle:settings.mediaRotation*Math.PI/180};
}
function paintMediaImage(context,image,p){
 context.save();context.translate(p.x,p.y);context.rotate(p.angle);context.globalAlpha=settings.mediaOpacity;
 context.drawImage(image,-p.width/2+p.dx,-p.height/2+p.dy,p.width,p.height);context.restore();
}
function foregroundImage(image,mask,W){
 const iw=image.videoWidth||image.width,ih=image.videoHeight||image.height;
 if(subjectMaskCanvas.width!==mask.width||subjectMaskCanvas.height!==mask.height){subjectMaskCanvas.width=mask.width;subjectMaskCanvas.height=mask.height;}
 const mc=subjectMaskCanvas.getContext('2d'),pixels=mc.createImageData(mask.width,mask.height),threshold=Number(settings.subjectEdge)||.5;
 for(let i=0;i<mask.values.length;i++){const t=Math.max(0,Math.min(1,(mask.values[i]-(threshold-.15))/.3));pixels.data[i*4+3]=Math.round(t*t*(3-2*t)*255);}
 mc.putImageData(pixels,0,0);
 if(subjectLayer.width!==iw||subjectLayer.height!==ih){subjectLayer.width=iw;subjectLayer.height=ih;}
 const sc=subjectLayer.getContext('2d');sc.clearRect(0,0,iw,ih);sc.drawImage(image,0,0,iw,ih);sc.globalCompositeOperation='destination-in';
 sc.filter=settings.subjectFeather?'blur('+(settings.subjectFeather*iw/Math.max(W,1))+'px)':'none';sc.drawImage(subjectMaskCanvas,0,0,iw,ih);sc.filter='none';sc.globalCompositeOperation='source-over';return subjectLayer;
}
// Styles placed from the face. Beside (Small Big Small, Side Block): the block goes into the clear space left or right
// of the face, alternating sides caption by caption when both sides have room, narrowed to that space, at face height.
// When neither side has room (a face filling a 9:16 crop) it sits at chest height, swinging left and right. Over the
// head (Behind You): centred on the face, low enough that the head covers the lower part of the word. The style's
// vertical setting still moves it up or down. With no face in view: beside styles swing around the centre.
function besideFacePlacement(W,H,caption,style,spec,face,p){
 const index=Math.max(0,captions.indexOf(caption)),prefer=index%2?'right':'left',other=s=>s==='left'?'right':'left';
 const swing=spec.sideSwingPct||22,offset=(Number(style.position)||50)-(spec.defaultYPct??50);
 if(!face||!p)return spec.overHead?{}:{textX:50+(prefer==='left'?-swing:swing),fitWidthPct:Math.max(30,100-2*swing-6)};
 const corner=(fx,fy)=>{const px=(fx-.5)*p.width+p.dx,py=(fy-.5)*p.height+p.dy;return {x:(p.x+px*Math.cos(p.angle)-py*Math.sin(p.angle))/W*100,y:(p.y+px*Math.sin(p.angle)+py*Math.cos(p.angle))/H*100};};
 const a=corner(face.x,face.y),b=corner(face.x+face.width,face.y+face.height),left=Math.max(0,Math.min(a.x,b.x)-3),right=Math.min(100,Math.max(a.x,b.x)+3),top=Math.min(a.y,b.y),bottom=Math.max(a.y,b.y);
 if(spec.overHead)return {textX:refClamp((left+right)/2,20,80),position:refClamp(top+(spec.headOverlapPct??-3)+offset,8,80)};
 // Beside needs about a third of the frame free, or the words get too small: then chest height.
 const room={left,right:100-right},need=spec.besideRoomPct??36;let side=prefer;if(room[side]<need&&room[other(side)]>room[side])side=other(side);
 if(room[side]<need)return {textX:50+(prefer==='left'?-1:1)*(spec.chestSwingPct??14),position:refClamp(bottom+12+offset,20,88),fitWidthPct:64};
 return {textX:side==='left'?left/2:(right+100)/2,position:refClamp((top+bottom)/2+offset,10,90),fitWidthPct:room[side]*.94};
}
function renderStudioFrame(context,W,H,image,at,subject,options={}){
 if(context===ctx&&$('captionSafetyStatus'))$('captionSafetyStatus').textContent='';
 context.clearRect(0,0,W,H);context.fillStyle=options.captionsOnly?options.chroma:settings.background;context.fillRect(0,0,W,H);
 const showImage=image&&mediaActive(at)&&settings.mediaVisible&&!options.captionsOnly;
 const p=image?mediaPlacement(W,H,image,subject?.box):null;
 if(showImage)paintMediaImage(context,image,p);
 // While an animation is being tried out, its caption plays over the paused picture.
 const trial=context===ctx?textMotionTrial():null;
 const captionTime=trial?trial.at:at-captionDelay(),caption=trial?trial.caption:captions.find(c=>captionTime>=c.start&&captionTime<c.end);
 if(caption){const style={...settings,...caption.style};
  if(settings.textTracking&&!caption.aiPlacement&&subject?.box&&p){const face=subject.box,px=(face.x+face.width/2-.5)*p.width+p.dx,py=(face.y+face.height+.07-.5)*p.height+p.dy;
   style.textX=Math.max(5,Math.min(95,(p.x+px*Math.cos(p.angle)-py*Math.sin(p.angle))/W*100+(style.textX-50)));
   style.position=Math.max(5,Math.min(95,(p.y+px*Math.sin(p.angle)+py*Math.cos(p.angle))/H*100+(style.position-50)));
  }
  const sideSpec=typeof referenceSpec==='function'?referenceSpec(style):null;
  if((sideSpec?.besideFace||sideSpec?.overHead)&&!caption.aiPlacement)Object.assign(style,besideFacePlacement(W,H,caption,style,sideSpec,showImage&&!(subject?.heldFace&&subject.at-(subject.faceSeenAt??subject.at)>.6)?subject?.box:null,p));
  const placement=(typeof captionRenderPlacement==='function'?captionRenderPlacement:safeCaptionPlacement)(W,H,caption,style,(showImage||options.captionsOnly)&&!(subject?.heldFace&&subject.at-(subject.faceSeenAt??subject.at)>.6)?subject?.box:null,p);
  paintCaption(context,W,H,caption,placement.style,captionTime,trial?true:options.animate??playing);
  if(context===ctx){const indicator=$('captionSafetyStatus');if(indicator)indicator.textContent=!settings.safeCaptions?'':placement.unresolved?'Face overlap · adjust manually':placement.faceAvoided?'Moved off face':placement.adjusted?'Fitted to frame':'';}

 }
 if(showImage&&caption&&captionBehindSubject(caption)&&subject?.mask)paintMediaImage(context,foregroundImage(image,subject.mask,W),p);
}
let offlineRendering=false;
draw=function(){
 if(offlineRendering)return;
 previewSubject();const image=videoURL&&video.readyState>=2&&video.videoWidth?video:null;
 const subject=previewSubjectResult();
 renderStudioFrame(ctx,canvas.width,canvas.height,image,time,subject,{});
};
