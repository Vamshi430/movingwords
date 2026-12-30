'use strict';
Object.assign(studioDefaults,{safeCaptions:true});settings.safeCaptions??=true;
const captionSafetyCanvas=document.createElement('canvas'),captionSafetyCache=new Map();
function captionEnvelope(caption,style,W,H){
 const scale=W/320,h=Math.round(H/scale),probe={...style,textX:50,position:50,textScale:1,preview:false,animationOut:'none',
  // A soft or far shadow must not push the words around, so only the words are measured.
  shadow:style.shadow==='custom'?'none':style.shadow};
 const geometry=Object.fromEntries([...styleKeys,'textScale','preview'].map(key=>[key,probe[key]]));
 const key=JSON.stringify([h,geometry,{start:caption.start,end:caption.end,words:caption.words.map(w=>[w.text,w.start,w.end,w.highlight]),manualHighlights:caption.manualHighlights,highlightLayout:caption.highlightLayout}]);if(captionSafetyCache.has(key))return captionSafetyCache.get(key);
 captionSafetyCanvas.width=960;captionSafetyCanvas.height=h*3;
 const c=captionSafetyCanvas.getContext('2d',{willReadFrequently:true});
 let left=960,right=-1,top=h*3,bottom=-1;
 // Measure the whole settled line plus entrance/active states, not just its anchor.
 const states=[{at:caption.end,animate:false},...caption.words.map(w=>({at:(w.start??caption.start)+.12,animate:true}))];
 for(const state of states){
  c.clearRect(0,0,960,h*3);c.save();c.translate(320,h);paintCaption(c,320,h,caption,probe,state.at,state.animate);c.restore();
  const pixels=c.getImageData(0,0,960,h*3).data;
  for(let y=0;y<h*3;y+=2)for(let x=0;x<960;x+=2)if(pixels[(y*960+x)*4+3]>8){left=Math.min(left,x);right=Math.max(right,x+2);top=Math.min(top,y);bottom=Math.max(bottom,y+2);}
 }
 if(right<left)return null;
 // Pad for subpixel raster differences and unsampled animation overshoot.
 const pad=8,box={left:(left-480-pad)/320,right:(right-480+pad)/320,top:(top-h*1.5-pad)/320,bottom:(bottom-h*1.5+pad)/320};
 if(captionSafetyCache.size>200)captionSafetyCache.delete(captionSafetyCache.keys().next().value);
 captionSafetyCache.set(key,box);return box;
}
function transformedFaceBox(face,p){
 const points=[];for(const x of [face.x,face.x+face.width])for(const y of [face.y,face.y+face.height]){
  const px=(x-.5)*p.width+p.dx,py=(y-.5)*p.height+p.dy;
  points.push({x:p.x+px*Math.cos(p.angle)-py*Math.sin(p.angle),y:p.y+px*Math.sin(p.angle)+py*Math.cos(p.angle)});
 }
 return {left:Math.min(...points.map(p=>p.x)),right:Math.max(...points.map(p=>p.x)),top:Math.min(...points.map(p=>p.y)),bottom:Math.max(...points.map(p=>p.y))};
}
function safeCaptionPlacement(W,H,caption,style,face,p){
 if(!settings.safeCaptions)return {style,adjusted:false};
 const box=captionEnvelope(caption,style,W,H);if(!box)return {style,adjusted:false};
 const margin=Math.min(W,H)*.035,availableW=W-2*margin,availableH=H-2*margin;
 const scale=Math.min(Number(style.textScale)||1,availableW/((box.right-box.left)*W),availableH/((box.bottom-box.top)*W));
 const offsets={left:box.left*W*scale,right:box.right*W*scale,top:box.top*W*scale,bottom:box.bottom*W*scale};
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 let x=clamp(W*(Number(style.textX)||50)/100,margin-offsets.left,W-margin-offsets.right);
 let y=clamp(H*(Number(style.position)||50)/100,margin-offsets.top,H-margin-offsets.bottom);
 let faceAvoided=false,unresolved=false;
 if(face&&p){
  const f=transformedFaceBox(face,p),gap=Math.min(W,H)*.025;
  const intersects=(xx,yy)=>xx+offsets.right>f.left-gap&&xx+offsets.left<f.right+gap&&yy+offsets.bottom>f.top-gap&&yy+offsets.top<f.bottom+gap;
  if(f.right>0&&f.left<W&&f.bottom>0&&f.top<H&&intersects(x,y)){
   const centered=clamp((f.left+f.right)/2,margin-offsets.left,W-margin-offsets.right);
   const above=f.top-gap-offsets.bottom,below=f.bottom+gap-offsets.top;
   if(above+offsets.top>=margin){x=centered;y=above;faceAvoided=true;}
   else if(below+offsets.bottom<=H-margin){x=centered;y=below;faceAvoided=true;}
   else{
    // A close-up may leave no vertical space. Try either side before retaining a safe frame position.
    const candidates=[{x:f.left-gap-offsets.right,y},{x:f.right+gap-offsets.left,y}];
    const free=candidates.find(q=>q.x+offsets.left>=margin&&q.x+offsets.right<=W-margin&&!intersects(q.x,q.y));
    if(free){x=free.x;y=free.y;faceAvoided=true;}else unresolved=true;
   }
  }
 }
 return {style:{...style,textX:x/W*100,position:y/H*100,textScale:scale},adjusted:faceAvoided||scale!==(Number(style.textScale)||1)||Math.abs(x-W*(Number(style.textX)||50)/100)>.1||Math.abs(y-H*(Number(style.position)||50)/100)>.1,faceAvoided,unresolved,bounds:{left:x+offsets.left,right:x+offsets.right,top:y+offsets.top,bottom:y+offsets.bottom}};
}
document.fonts?.addEventListener('loadingdone',()=>captionSafetyCache.clear());

const captionSafetyStatus=create('span',{id:'captionSafetyStatus',role:'status'});
subjectPanel.append(captionSafetyStatus);

async function analyzeFrameSubject(image,at){
 const explicit=settings.faceTracking||settings.textTracking||needsSubjectMask();
 if(visionState.error&&!explicit)return null;
 try{return await analyzeSubject(image,at);}catch(error){
  if(explicit)throw error;
  visionState.error=error.message;setSubjectStatus('Face detection unavailable');return null;
 }
}
