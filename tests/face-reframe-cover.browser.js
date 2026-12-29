async () => {
 // Face reframe moves the picture toward the face, but never so far that the frame shows an empty edge.
 const saved=studioSnapshot(),id=studioId;
 const check=(v,m)=>{if(!v)throw Error(m)};
 try{
  Object.assign(settings,{faceTracking:true,mediaScale:1,mediaWidth:1,mediaHeight:1,mediaX:0,mediaY:0,mediaRotation:0,mediaFit:'contain',mediaOpacity:1});
  const source=document.createElement('canvas');source.width=1920;source.height=1080;
  const sc=source.getContext('2d');sc.fillStyle='#3a6df0';sc.fillRect(0,0,1920,1080);
  // Faces high in the shot, at the side, and in a corner: each would pull the picture past an edge.
  const faces=[{x:.45,y:.04,width:.1,height:.18},{x:.02,y:.3,width:.1,height:.18},{x:.86,y:.7,width:.12,height:.22}];
  const frames=[[720,1280],[720,720],[864,1080]];
  let checked=0;
  for(const [W,H]of frames)for(const face of faces){
   const p=mediaPlacement(W,H,source,face);
   const left=p.x+p.dx-p.width/2,right=p.x+p.dx+p.width/2,top=p.y+p.dy-p.height/2,bottom=p.y+p.dy+p.height/2;
   check(left<=.5&&right>=W-.5&&top<=.5&&bottom>=H-.5,`Empty edge at ${W}x${H} for face ${JSON.stringify(face)}: ${[left,right,top,bottom].map(v=>v.toFixed(1))}`);
   const c=document.createElement('canvas');c.width=W;c.height=H;const ctx=c.getContext('2d');
   paintMediaImage(ctx,source,p);
   const px=ctx.getImageData(0,0,W,H).data;
   for(const [x,y]of [[0,0],[W-1,0],[0,H-1],[W-1,H-1],[W>>1,0],[W>>1,H-1],[0,H>>1],[W-1,H>>1]])check(px[(y*W+x)*4+3]===255,`Unpainted pixel at ${x},${y} in ${W}x${H}`);
   checked++;
  }
  // Room left over is still used: a face at the side of a wide shot moves toward the middle of a portrait frame.
  const p=mediaPlacement(720,1280,source,faces[1]);check(p.dx>0,'Reframe no longer follows the face');
  return {checked,followsFace:true};
 }finally{restoreSnapshot(saved);studioId=id;}
}
