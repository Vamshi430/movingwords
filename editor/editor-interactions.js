'use strict';
let previewTarget='auto';
const targetTools=create('div',{className:'preview-targets'});
for(const [value,label] of [['auto','Auto'],['text','Text'],['video','Video']]){
 const button=create('button',{textContent:label,title:value==='auto'?'Drag whatever you click':'Drag '+label.toLowerCase(),className:'text-button'});button.setAttribute('aria-pressed',String(value===previewTarget));
 button.onclick=()=>{previewTarget=value;for(const b of targetTools.children)b.setAttribute('aria-pressed',String(b===button));};targetTools.append(button);
}
document.querySelector('.preview-footer').prepend(targetTools);
const captionHitCanvas=document.createElement('canvas');
function captionPreviewBounds(){
 const W=canvas.width,H=canvas.height;captionHitCanvas.width=W;captionHitCanvas.height=H;
 const c=captionHitCanvas.getContext('2d',{willReadFrequently:true}),image=videoURL&&video.readyState>=2&&video.videoWidth?video:null;
 renderStudioFrame(c,W,H,image,time,previewSubjectResult(),{captionsOnly:true,chroma:'transparent',animate:false});
 const pixels=c.getImageData(0,0,W,H).data;let left=W,right=0,top=H,bottom=0;
 for(let py=0;py<H;py+=2)for(let px=0;px<W;px+=2)if(pixels[(py*W+px)*4+3]>30){left=Math.min(left,px);right=Math.max(right,px);top=Math.min(top,py);bottom=Math.max(bottom,py);}
 const pad=W*.015;return left<=right?{left:left-pad,top:top-pad,width:right-left+pad*2,height:bottom-top+pad*2}:null;
}
function hitCaption(x,y){const b=captionPreviewBounds();return b&&x>=b.left&&x<=b.left+b.width&&y>=b.top&&y<=b.top+b.height;}
canvas.onpointerdown=e=>{
 if(exporting||e.button!==0)return;e.preventDefault();setPlaying(false);
 const bounds=canvas.getBoundingClientRect(),x=e.clientX,y=e.clientY;
 const textMode=previewTarget==='text'||(previewTarget==='auto'&&hitCaption((x-bounds.left)/bounds.width*canvas.width,(y-bounds.top)/bounds.height*canvas.height));
 previewTextSelected=textMode;
 if(textMode){const index=captions.findIndex(c=>time-captionDelay()>=c.start&&time-captionDelay()<c.end);if(index<0)return;selected=index;}
 checkpoint();let style=textMode?{...settings,...captions[selected]?.style}:settings;
 if(textMode&&captions[selected]?.aiPlacement){
  const image=videoURL&&video.readyState>=2?video:null,subject=previewSubjectResult(),p=image?mediaPlacement(canvas.width,canvas.height,image,subject?.box):null;
  style=captionRenderPlacement(canvas.width,canvas.height,captions[selected],style,subject?.box,p).style;
  captions[selected].style={...captions[selected].style,textX:style.textX,position:style.position};captions[selected].aiPlacement.manual=true;
  timelineSelection=new Set([captions[selected]]);$('styleScope').value='selected';
 }
 const startX=textMode?style.textX:settings.mediaX,startY=textMode?style.position:settings.mediaY;
 $('previewHint').textContent=textMode?'Text':'Video';updateTextSelectionBox(true);canvas.setPointerCapture(e.pointerId);
 canvas.onpointermove=event=>{let dx=(event.clientX-x)/bounds.width*100,dy=(event.clientY-y)/bounds.height*100;
  if(event.shiftKey){if(Math.abs(dx)>Math.abs(dy))dy=0;else dx=0;}if(event.ctrlKey||event.metaKey){dx*=.1;dy*=.1;}
  if(textMode){setStyle('textX',Math.max(5,Math.min(95,startX+dx)));setStyle('position',Math.max(5,Math.min(95,startY+dy)));}
  else{settings.mediaX=Math.max(-100,Math.min(100,startX+dx));settings.mediaY=Math.max(-100,Math.min(100,startY+dy));}updateInspector();draw();
 };
 const finish=()=>{canvas.onpointermove=null;canvas.onpointerup=null;canvas.onpointercancel=null;scheduleWorkspaceSave();};canvas.onpointerup=finish;canvas.onpointercancel=finish;
};
let timelineSelection=new Set(),selectionAnchor=0;
function selectedTimelineCaptions(){timelineSelection=new Set([...timelineSelection].filter(c=>captions.includes(c)));return [...timelineSelection];}
function paintTimelineSelection(){document.querySelectorAll('.caption-clip').forEach((el,i)=>{const chosen=timelineSelection.size?timelineSelection.has(captions[i]):i===selected;el.classList.toggle('selected',chosen);el.setAttribute('aria-pressed',String(chosen));});}
const interactionRenderTimeline=renderTimeline;renderTimeline=function(){interactionRenderTimeline();selectedTimelineCaptions();paintTimelineSelection();};
const singleCaptionDrag=startCaptionDrag;
startCaptionDrag=function(e,index,edge,item){
 if(exporting||e.button!==0)return;e.preventDefault();e.stopPropagation();item.focus();
 if(e.ctrlKey||e.metaKey){if(timelineSelection.has(captions[index]))timelineSelection.delete(captions[index]);else timelineSelection.add(captions[index]);selected=index;selectionAnchor=index;paintTimelineSelection();return;}
 if(e.shiftKey){const lo=Math.min(selectionAnchor,index),hi=Math.max(selectionAnchor,index);timelineSelection=new Set(captions.slice(lo,hi+1));selected=index;paintTimelineSelection();return;}
 if(!timelineSelection.has(captions[index]))timelineSelection=new Set([captions[index]]);selected=index;selectionAnchor=index;
 if(edge!=='move'){timelineSelection=new Set([captions[index]]);return singleCaptionDrag(e,index,edge,item);}
 checkpoint();setPlaying(false);const group=selectedTimelineCaptions().map(c=>({c,original:structuredClone(c)})),x=e.clientX,pps=pixelsPerSecond(),min=Math.min(...group.map(g=>g.c.start));
 const anchors=[0,time-captionDelay(),...captions.filter(c=>!timelineSelection.has(c)).flatMap(c=>[c.start,c.end])];
 const total=sourceDuration(),max=Math.max(...group.map(g=>g.c.end));item.setPointerCapture(e.pointerId);paintTimelineSelection();
 item.onpointermove=event=>{
  let delta=(event.clientX-x)/pps;
  if(!event.altKey){let correction=8/pps;for(const g of group)for(const edgeTime of [g.original.start,g.original.end])for(const anchor of anchors){const d=anchor-edgeTime-delta;if(Math.abs(d)<Math.abs(correction))correction=d;}if(Math.abs(correction)<8/pps)delta+=correction;}
  delta=Math.max(-min,Math.min(Math.max(0,total-max),delta));
  for(const {c,original} of group){c.start=original.start+delta;c.end=original.end+delta;c.words=structuredClone(original.words);retimeWords(c,original.start,original.end);const el=$('captionTrack').children[captions.indexOf(c)];el.style.left=(c.start+captionDelay())*pps+'px';}
  seek(captions[index].start+captionDelay());
 };
 const finish=()=>{item.onpointermove=null;item.onpointerup=null;item.onpointercancel=null;renderCaptions();};item.onpointerup=finish;item.onpointercancel=finish;
};
const timeline=document.querySelector('.timeline');timeline.tabIndex=0;
timeline.addEventListener('pointerdown',e=>{if(!e.target.closest('button,input,select,.caption-clip,.video-clip'))timeline.focus({preventScroll:true});});
document.addEventListener('keydown',e=>{
 if(exporting||$('editor').hidden||document.querySelector('dialog[open]')||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.target.isContentEditable)return;
 if(!timeline.contains(document.activeElement))return;
 const modifier=e.ctrlKey||e.metaKey,key=e.key.toLowerCase();
 const stop=()=>{e.preventDefault();e.stopImmediatePropagation();};
 if(modifier&&key==='a'){stop();timelineSelection=new Set(captions);paintTimelineSelection();}
 else if(key==='escape'){stop();timelineSelection.clear();paintTimelineSelection();}
 else if(['delete','backspace'].includes(key)&&timelineSelection.size){stop();checkpoint();captions=captions.filter(c=>!timelineSelection.has(c));timelineSelection.clear();selected=Math.max(0,Math.min(selected,captions.length-1));renderCaptions();}
 else if(['arrowleft','arrowright'].includes(key)){
  stop();const step=(key==='arrowleft'?-1:1)*(e.shiftKey?10:1)/30;
  if(modifier){const group=selectedTimelineCaptions();if(!group.length&&captions[selected])group.push(captions[selected]);if(!group.length)return;checkpoint();const delta=Math.max(-Math.min(...group.map(c=>c.start)),Math.min(Math.max(0,sourceDuration()-Math.max(...group.map(c=>c.end))),step));for(const c of group){const oldStart=c.start,oldEnd=c.end;c.start+=delta;c.end+=delta;retimeWords(c,oldStart,oldEnd);}renderCaptions();timeline.focus({preventScroll:true});}
  else seek(Math.max(0,Math.min(sourceDuration(),time+step)));
 }
},true);
$('timelineScroll').addEventListener('wheel',e=>{
 if(e.ctrlKey||e.metaKey){e.preventDefault();const scroll=$('timelineScroll'),old=pixelsPerSecond(),r=scroll.getBoundingClientRect(),x=e.clientX-r.left,at=(scroll.scrollLeft+x)/old;$('timelineZoom').value=Math.max(.01,Math.min(300,Number($('timelineZoom').value)*Math.exp(-e.deltaY*.002)));renderTimeline();scroll.scrollLeft=at*pixelsPerSecond()-x;}
 else if(e.shiftKey){e.preventDefault();$('timelineScroll').scrollLeft+=e.deltaY||e.deltaX;}
},{passive:false});
const shortcuts=create('details',{className:'timeline-shortcuts'});shortcuts.innerHTML='<summary>Shortcuts</summary><div>Shift-click: range · Ctrl/⌘-click: toggle<br>Drag: move selection · Alt-drag: no snap<br>← / →: 1/30 s · Shift: 10 steps<br>Ctrl/⌘ + arrows: move captions<br>Ctrl/⌘ + A: select captions · Delete: remove<br>Ctrl/⌘ + wheel: zoom · Shift + wheel: scroll<br>Preview: Shift locks axis · Ctrl/⌘ slows drag</div>';document.querySelector('.timeline-footer').append(shortcuts);

Object.assign(studioDefaults,{textScale:1});settings.textScale??=1;styleKeys.push('textScale');
let previewTextSelected=false,selectionSignature='';
const textSelectionBox=create('div',{id:'textSelectionBox',hidden:true});
$('canvasFrame').append(textSelectionBox);
function updateTextSelectionBox(force=false){
 const caption=captions.find(c=>time-captionDelay()>=c.start&&time-captionDelay()<c.end);
 if(!previewTextSelected||!caption||playing||exporting||$('editor').hidden){textSelectionBox.hidden=true;selectionSignature='';return;}
 const signature=JSON.stringify([caption,settings,canvas.width,canvas.height,visionState.latest?.sequence,visionState.latest?.at]);
 if(!force&&signature===selectionSignature)return;selectionSignature=signature;
 const b=captionPreviewBounds();textSelectionBox.hidden=!b;if(!b)return;
 Object.assign(textSelectionBox.style,{left:b.left/canvas.width*100+'%',top:b.top/canvas.height*100+'%',width:b.width/canvas.width*100+'%',height:b.height/canvas.height*100+'%'});
}
for(const corner of ['nw','ne','sw','se']){
 const handle=create('button',{className:'text-resize '+corner,title:'Resize caption',ariaLabel:'Resize caption '+corner});textSelectionBox.append(handle);
 handle.onpointerdown=e=>{
  if(exporting||e.button!==0)return;e.preventDefault();e.stopPropagation();
  const index=captions.findIndex(c=>time-captionDelay()>=c.start&&time-captionDelay()<c.end);if(index<0)return;selected=index;setPlaying(false);checkpoint();
  const r=textSelectionBox.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,initial=Math.max(10,Math.hypot(e.clientX-cx,e.clientY-cy)),style={...settings,...captions[selected].style},scale=style.textScale||1;
  handle.setPointerCapture(e.pointerId);
  handle.onpointermove=event=>{let ratio=Math.hypot(event.clientX-cx,event.clientY-cy)/initial;if(event.ctrlKey||event.metaKey)ratio=1+(ratio-1)*.1;setStyle('textScale',Math.max(.2,Math.min(4,scale*ratio)));updateInspector();draw();};
  const finish=()=>{handle.onpointermove=null;handle.onpointerup=null;handle.onpointercancel=null;};handle.onpointerup=finish;handle.onpointercancel=finish;
 };
 handle.onkeydown=e=>{if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)||exporting)return;e.preventDefault();e.stopPropagation();checkpoint();const style={...settings,...captions[selected]?.style};setStyle('textScale',Math.max(.2,Math.min(4,(style.textScale||1)+(['ArrowUp','ArrowRight'].includes(e.key)?1:-1)*(e.shiftKey?.1:.02))));draw();};
 handle.ondblclick=e=>{e.preventDefault();checkpoint();setStyle('textScale',1);draw();};
}
const selectionDraw=draw;draw=function(){selectionDraw();if(!offlineRendering)updateTextSelectionBox();};
document.addEventListener('keydown',e=>{if(e.key==='Escape'){previewTextSelected=false;updateTextSelectionBox();}});
