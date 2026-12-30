'use strict';
// How captions arrive and leave, and the shadow behind them. Shared by the built-in styles (studio.js) and the
// catalogue styles (template-renderer.js), so preview and export draw the same thing.
// Every animation also fades: x, y and blur are in letter heights, scale is the size a word starts from.
const TEXT_MOTIONS={
 fade:{time:.24},
 slide:{y:.5,time:.3},'slide-down':{y:-.5,time:.3},'slide-left':{x:.6,time:.3},'slide-right':{x:-.6,time:.3},
 blur:{blur:.22,time:.4},'blur-up':{y:.45,blur:.16,time:.45},
 pop:{scale:.78,time:.2},shrink:{scale:1.3,time:.3}
};
// Leaving captions carry on in the direction of their name: Slide up leaves upwards.
const TEXT_EXITS={fade:{},slide:{y:-.5},'slide-down':{y:.5},blur:{blur:.22},pop:{scale:.78}};
const TEXT_EASES={out:[.16,1,.3,1],'in-out':[.74,0,.19,1],in:[.55,0,1,.45]};
const textClamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function textEase(t,kind){
 t=textClamp(t,0,1);if(kind==='linear'||t===0||t===1)return t;
 if(kind==='bounce')return 1+2.7*(t-1)**3+1.7*(t-1)**2;
 // Cubic bezier, solved for the point in time by halving.
 const [x1,y1,x2,y2]=TEXT_EASES[kind]||TEXT_EASES.out,curve=(a,b,u)=>3*(1-u)*(1-u)*u*a+3*(1-u)*u*u*b+u*u*u;
 let low=0,high=1,u=t;for(let i=0;i<24;i++){if(curve(x1,x2,u)<t)low=u;else high=u;u=(low+high)/2;}
 return curve(y1,y2,u);
}
const textStill=()=>({alpha:1,scale:1,x:0,y:0,rotate:0,blur:0,elapsed:0,progress:1});
function textMotionAt(move,eased,base){
 const rest=1-eased;
 return {...textStill(),alpha:textClamp(eased,0,1),scale:1+((move.scale??1)-1)*rest,x:(move.x||0)*base*rest,y:(move.y||0)*base*rest,blur:Math.max(0,(move.blur||0)*base*rest)};
}
// The chosen entrance for a word that starts at wordStart, or null when the style's own animation runs.
function textEntrance(style,at,wordStart,captionStart,base){
 const move=TEXT_MOTIONS[style.animation];if(!move)return null;
 const start=style.animationUnit==='caption'?captionStart:wordStart,elapsed=at-start;
 if(elapsed<0)return {...textStill(),alpha:0,elapsed,progress:0};
 const progress=textClamp(elapsed/Math.max(.05,Number(style.animationTime)||move.time),0,1);
 return {...textMotionAt(move,textEase(progress,style.animationEase),base),elapsed,progress};
}
// Adds the exit to any entrance. It runs in the caption's last moments, never longer than a third of it.
function withTextExit(fx,style,at,caption,base,animate){
 const move=TEXT_EXITS[style.animationOut];if(!animate||!move||fx.alpha<=0)return fx;
 const time=Math.min(Math.max(.05,Number(style.animationTime)||.25),(caption.end-caption.start)/3),left=textClamp((caption.end-at)/Math.max(.01,time),0,1);
 if(left>=1)return fx;
 const out=textMotionAt(move,textEase(left,style.animationEase==='bounce'?'out':style.animationEase),base);
 return {...fx,alpha:fx.alpha*out.alpha,scale:fx.scale*out.scale,x:fx.x+out.x,y:fx.y+out.y,blur:Math.max(fx.blur,out.blur)};
}
// Canvas shadows and blur filters ignore the canvas scale, so sizes are converted to real pixels here.
function canvasScale(context){const m=context.getTransform();return Math.hypot(m.a,m.b)||1;}
// shadow: 'template' keeps the style's own shadow, 'none' removes it, 'custom' uses the five controls.
const ownShadow=style=>!style.shadow||style.shadow==='template';
const customShadow=style=>style.shadow==='custom'&&Number(style.shadowStrength)>0;
// Draws only the shadow of whatever draw() paints: the shape itself lands far outside the canvas. All the shadows of a
// caption are drawn before any of its letters, so one word's shadow never darkens the word next to it.
function paintTextShadow(context,style,base,blur,draw){
 const m=context.getTransform(),scale=canvasScale(context),far=context.canvas.width*4+4000,strength=textClamp(Number(style.shadowStrength)/100,0,2);
 const angle=(Number(style.shadowAngle)||0)*Math.PI/180,distance=(Number(style.shadowDistance)||0)/100*base*scale,soft=(Number(style.shadowBlur)||0)/100*base*scale;
 const hex=/^#[0-9a-f]{6}$/i.test(style.shadowColor)?style.shadowColor:'#000000';
 // Above 100% a second layer is added on top of the first.
 for(const alpha of [Math.min(1,strength),strength-1]){
  if(alpha<=0)continue;
  context.save();context.filter='none';context.setTransform(m.a,m.b,m.c,m.d,m.e-far,m.f);
  context.shadowColor=hex+Math.round(alpha*255).toString(16).padStart(2,'0');context.shadowBlur=soft+blur*2;
  context.shadowOffsetX=far+Math.cos(angle)*distance;context.shadowOffsetY=Math.sin(angle)*distance;
  draw();context.restore();
 }
}
// Trying an animation: the caption at the playhead (or the selected one) plays once over the paused picture.
let textTrial=null;
function tryTextMotion(){
 if(playing||exporting||!captions.length)return;
 const at=time-captionDelay(),caption=captions.find(c=>at>=c.start&&at<c.end)||captions[selected];if(!caption)return;
 textTrial={caption,started:performance.now()};
}
function textMotionTrial(){
 if(!textTrial)return null;
 const {caption,started}=textTrial,at=caption.start+(performance.now()-started)/1000;
 if(playing||exporting||at>=caption.end||!captions.includes(caption)){textTrial=null;return null;}
 return {caption,at};
}
