'use strict';
let activeTimelineDrag=null,timelineClipboard=[];
function leaveSelectTool(){marqueeTool=false;marqueeButton.setAttribute('aria-pressed','false');$('captionTrack').classList.remove('select-mode');}
function clearTimelineSelection(){timelineSelection.clear();selected=-1;previewTextSelected=false;leaveSelectTool();paintTimelineSelection();updateTextSelectionBox();}
function manageTimelineDrag(element,event,before){
 if(!element.onpointermove)return;
 const finish=element.onpointerup,cancel=element.onpointercancel,previousLost=element.onlostpointercapture;
 const id=event.pointerId;
 const end=(cancelled=false)=>{
  if(activeTimelineDrag?.element!==element)return;activeTimelineDrag=null;
  element.onpointerup=null;element.onpointercancel=null;element.onlostpointercapture=previousLost;
  if(cancelled){cancel?.({type:'pointercancel'});if(before){restoreSnapshot(before);timelineSelection.clear();paintTimelineSelection();}}
  else finish?.({type:'pointerup'});
  element.onpointermove=null;leaveSelectTool();
  try{if(element.hasPointerCapture(id))element.releasePointerCapture(id);}catch{}
  if(typeof scheduleWorkspaceSave==='function')scheduleWorkspaceSave();
 };
 activeTimelineDrag={element,id,end};element.onpointerup=()=>end();element.onpointercancel=()=>end(true);element.onlostpointercapture=()=>end();
}
const managedCaptionDrag=startCaptionDrag;startCaptionDrag=function(e,index,edge,item){const before=studioSnapshot();managedCaptionDrag(e,index,edge,item);manageTimelineDrag(item,e,before);};
const managedMediaDrag=startMediaDrag;startMediaDrag=function(e,edge,item){clearTimelineSelection();item.focus();const before=studioSnapshot();managedMediaDrag(e,edge,item);manageTimelineDrag(item,e,before);};
window.addEventListener('pointerup',e=>{if(activeTimelineDrag&&e.pointerId===activeTimelineDrag.id)activeTimelineDrag.end();},true);
window.addEventListener('pointercancel',e=>{if(activeTimelineDrag&&e.pointerId===activeTimelineDrag.id)activeTimelineDrag.end(true);},true);
window.addEventListener('blur',()=>activeTimelineDrag?.end(true));
document.addEventListener('visibilitychange',()=>{if(document.hidden)activeTimelineDrag?.end(true);});
document.addEventListener('pointerdown',e=>{
 if(exporting||$('editor').hidden)return;
 activeTimelineDrag?.end();
 const target=e.target;
 // Inspector actions retain the group they're editing; blank workspace clicks dismiss it.
 if(target.closest('.word-stepper,.inspector,[data-panel="captions"],.caption,.timeline-tools,.play-controls,.text-resize,.preview-targets,dialog,#undo,#redo'))return;
 if(target.closest('.caption-clip')||target===$('captionTrack'))return;
 if(target===canvas){const r=canvas.getBoundingClientRect();if(previewTarget==='text'||hitCaption((e.clientX-r.left)/r.width*canvas.width,(e.clientY-r.top)/r.height*canvas.height))return;}
 clearTimelineSelection();
},true);
function deleteTimelineCaptions(){
 const group=stylingTargets();if(!group.length)return;checkpoint();captions=captions.filter(c=>!group.includes(c));clearTimelineSelection();renderCaptions();draw();scheduleWorkspaceSave();
}
$('deleteCaption').onclick=()=>{if(!exporting)deleteTimelineCaptions();};
function pasteTimelineCaptions(at){
 if(!timelineClipboard.length)return;checkpoint();const first=Math.min(...timelineClipboard.map(c=>c.start)),oldEnd=sourceDuration(),followEnd=trimRange.end>=oldEnd-.02;
 const copies=structuredClone(timelineClipboard);for(const c of copies){const start=c.start,end=c.end;c.start=Math.max(0,at)+start-first;c.end=c.start+end-start;retimeWords(c,start,end);}
 captions.push(...copies);captions.sort((a,b)=>a.start-b.start);timelineSelection=new Set(copies);selected=captions.indexOf(copies[0]);if(followEnd)trimRange.end=sourceDuration();renderCaptions();useTimelineStyleSelection();timeline.focus({preventScroll:true});scheduleWorkspaceSave();
}
document.addEventListener('keydown',e=>{
 if(exporting||$('editor').hidden||document.querySelector('dialog[open]')||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.target.isContentEditable)return;
 const key=e.key.toLowerCase(),mod=e.ctrlKey||e.metaKey,stop=()=>{e.preventDefault();e.stopImmediatePropagation();};
 if(key==='escape'){stop();activeTimelineDrag?.end(true);clearTimelineSelection();return;}
 if(!timeline.contains(document.activeElement))return;
 if(mod&&['c','x','v','d','a'].includes(key)){
  stop();if(key==='a'){timelineSelection=new Set(captions);useTimelineStyleSelection();return;}
  if(key==='v'){pasteTimelineCaptions(time-captionDelay());return;}
  const group=stylingTargets();if(!group.length)return;timelineClipboard=structuredClone(group);
  if(key==='x')deleteTimelineCaptions();else if(key==='d')pasteTimelineCaptions(Math.max(...group.map(c=>c.end)));else status(group.length+' copied');
 }else if(['delete','backspace'].includes(key)){stop();deleteTimelineCaptions();}
 else if(['home','end'].includes(key)){stop();seek(key==='home'?validTrim().start:validTrim().end);}
},true);
// Earlier key handlers run first, so use window capture for commands they already handle.
window.addEventListener('keydown',e=>{
 if(exporting||$('editor').hidden||document.querySelector('dialog[open]')||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.target.isContentEditable)return;
 if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();activeTimelineDrag?.end(true);clearTimelineSelection();}
 else if(timeline.contains(document.activeElement)&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='a'){e.preventDefault();e.stopImmediatePropagation();timelineSelection=new Set(captions);useTimelineStyleSelection();}
 else if(timeline.contains(document.activeElement)&&['Delete','Backspace'].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();deleteTimelineCaptions();}
},true);
shortcuts.querySelector('div').insertAdjacentHTML('beforeend','<br>Empty click / Esc: deselect · Esc during drag: cancel<br>Ctrl/⌘ + C / X / V: copy / cut / paste captions<br>Ctrl/⌘ + D: duplicate captions · Home / End: seek');
