'use strict';
// Select anything on the timeline and delete it: captions and pieces of the video.
// The video and its audio are one source, so their rows share pieces: split them at the playhead (S),
// click or box-select a piece, and Delete cuts it out (a Cut you can restore). A drag that starts on
// empty space, or anywhere with the Select tool, box-selects across every row it covers.
Object.assign(studioDefaults,{mediaSplits:[]});
if(!Array.isArray(settings.mediaSplits))settings.mediaSplits=[];
let mediaSelection=[];

// Pieces of the media clip in timeline time: the clip split at its split points, minus cut parts.
function mediaPieces(){
 const r=mediaRange();if(r.end-r.start<.01)return [];
 const splits=(settings.mediaSplits||[]).map(s=>s-r.input+r.start).filter(t=>t>r.start+.01&&t<r.end-.01);
 const bounds=[r.start,...splits,r.end].sort((a,b)=>a-b),cuts=mergedCuts(),pieces=[];
 for(let i=0;i<bounds.length-1;i++){
  let parts=[{start:bounds[i],end:bounds[i+1]}];
  for(const c of cuts)parts=parts.flatMap(p=>c.end<=p.start||c.start>=p.end?[p]:[...(c.start>p.start+.01?[{start:p.start,end:c.start}]:[]),...(c.end<p.end-.01?[{start:c.end,end:p.end}]:[])]);
  pieces.push(...parts);
 }
 return pieces;
}
const samePiece=(a,b)=>Math.abs(a.start-b.start)<1e-3&&Math.abs(a.end-b.end)<1e-3;
function selectedMediaPieces(){const pieces=mediaPieces();mediaSelection=mediaSelection.filter(s=>pieces.some(p=>samePiece(p,s)));return mediaSelection;}
function pieceAt(t){return mediaPieces().find(p=>t>=p.start&&t<p.end)||null;}

function paintMediaSelection(){
 selectedMediaPieces();const pps=pixelsPerSecond(),r=mediaRange(),cuts=mergedCuts();
 for(const track of [$('videoTrack'),$('audioTrack')]){
  track.querySelectorAll('.media-piece,.media-split').forEach(el=>el.remove());
  for(const s of settings.mediaSplits||[]){
   const t=s-r.input+r.start;if(t<=r.start+.01||t>=r.end-.01||cuts.some(c=>t>c.start&&t<c.end))continue;
   const line=create('div',{className:'media-split'});line.style.left=t*pps+'px';track.append(line);
  }
  for(const p of mediaSelection){const box=create('div',{className:'media-piece selected'});box.style.left=p.start*pps+'px';box.style.width=Math.max(2,(p.end-p.start)*pps)+'px';track.append(box);}
 }
}
const selectAllRenderTimeline=renderTimeline;renderTimeline=function(){selectAllRenderTimeline();paintMediaSelection();};

function plural(n,word){return n+' '+word+(n===1?'':'s');}
function selectionSummary(caps,pieces){
 const parts=[caps&&plural(caps,'caption'),pieces&&plural(pieces,'video piece')].filter(Boolean);
 return parts.length>1?parts.slice(0,-1).join(', ')+' and '+parts.at(-1):parts[0]||'';
}
function clearCaptionSelection(){timelineSelection.clear();selected=-1;paintTimelineSelection();}
const selectAllClear=clearTimelineSelection;clearTimelineSelection=function(){selectAllClear();if(mediaSelection.length){mediaSelection=[];paintMediaSelection();}};

// One delete for everything selected, in one undo step. With video pieces selected, only captions that
// were explicitly selected go too (a box selection or Shift/Ctrl adds).
function deleteTimelineSelection(){
 if(exporting)return;
 const pieces=[...selectedMediaPieces()];
 const caps=pieces.length?selectedTimelineCaptions():stylingTargets();
 if(!pieces.length&&!caps.length)return;
 setPlaying(false);checkpoint();
 captions=captions.filter(c=>!caps.includes(c));
 for(const p of pieces)cutRanges.push({id:crypto.randomUUID(),start:p.start,end:p.end});
 timelineSelection.clear();selected=-1;mediaSelection=[];
 renderCaptions();renderCuts();renderTimeline();scheduleWorkspaceSave();draw();timeline.focus({preventScroll:true});
 status('Deleted '+selectionSummary(caps.length,pieces.length)+(pieces.length?' · restore video in the Cut step or undo':''));
}
deleteTimelineCaptions=deleteTimelineSelection;
$('deleteCaption').onclick=()=>{if(!exporting)deleteTimelineSelection();};
$('deleteCaption').title='Delete everything selected';

// Split: a selected video piece splits the video; otherwise captions split as before,
// and the video splits when there is no caption under the playhead.
function splitMediaAtPlayhead(){
 const r=mediaRange(),at=time;
 if(!mediaActive(at)){status('Move the playhead over the video to split it');return;}
 if(mergedCuts().some(c=>at>=c.start&&at<c.end)){status('The playhead is in a cut part of the video');return;}
 const src=sourceTime(at),splits=settings.mediaSplits||[];
 if(at-r.start<.05||r.end-at<.05||splits.some(s=>Math.abs(s-src)<.05)){status('The video is already split here');return;}
 setPlaying(false);checkpoint();settings.mediaSplits=[...splits,src].sort((a,b)=>a-b);
 const right=pieceAt(at+.001);mediaSelection=right?[right]:[];clearCaptionSelection();
 renderTimeline();scheduleWorkspaceSave();status('Split the video at '+at.toFixed(2)+' s · the right piece is selected');
}
const selectAllSplit=$('splitCaption').onclick;
$('splitCaption').onclick=()=>{
 if(exporting)return;
 if(selectedMediaPieces().length){splitMediaAtPlayhead();return;}
 const at=time-captionDelay(),targets=stylingTargets();
 const captionHere=(targets.length?targets:captions).some(c=>at>c.start+.02&&at<c.end-.02&&c.words.length>1);
 if(captionHere||!mediaActive(time))selectAllSplit();else splitMediaAtPlayhead();
};
$('splitCaption').title='Split at the playhead: the selected video piece or caption · S';

// New media starts unsplit.
const selectAllReplaceMedia=$('videoInput').onchange;$('videoInput').onchange=async(...args)=>{if($('videoInput').files[0])settings.mediaSplits=[];return selectAllReplaceMedia(...args);};
const selectAllCreate=$('createProject').onclick;$('createProject').onclick=async(...args)=>{if(!setupEditing||setupSource)settings.mediaSplits=[];return selectAllCreate(...args);};

function selectMediaPiece(t,add){
 const piece=pieceAt(t);
 if(!piece){if(!add){mediaSelection=[];clearCaptionSelection();paintMediaSelection();}status(mergedCuts().some(c=>t>=c.start&&t<c.end)?'This part is cut · restore it in the Cut step':'No video here');return;}
 if(add){const i=mediaSelection.findIndex(s=>samePiece(s,piece));if(i>=0)mediaSelection.splice(i,1);else mediaSelection.push(piece);}
 else{mediaSelection=[piece];clearCaptionSelection();}
 paintMediaSelection();
 const caps=selectedTimelineCaptions().length,pieces=mediaSelection.length;
 status(caps||pieces?selectionSummary(caps,pieces)+' selected'+(pieces&&!caps?' · Delete cuts it out, S splits at the playhead':''):'No selection');
}

// Box selection across every row the box covers.
const timelineMarquee=create('div',{id:'timelineMarquee',hidden:true});$('timelineContent').append(timelineMarquee);
function startTimelineMarquee(e){
 const content=$('timelineContent'),scroll=$('timelineScroll'),add=e.shiftKey||e.ctrlKey||e.metaKey;
 const prior={caps:new Set(add?selectedTimelineCaptions():[]),pieces:add?[...selectedMediaPieces()]:[]};
 const point=(x,y)=>{const r=content.getBoundingClientRect();return {x:Math.max(0,Math.min(content.clientWidth,x-r.left)),y:Math.max(0,Math.min(content.clientHeight,y-r.top))};};
 const origin=point(e.clientX,e.clientY),start={x:e.clientX,y:e.clientY};let last={x:e.clientX,y:e.clientY},moved=false,raf=0,done=false;
 const rowHit=(el,top,bottom)=>el&&el.offsetHeight&&el.offsetTop<bottom&&el.offsetTop+el.offsetHeight>top;
 function update(){
  const p=point(last.x,last.y),left=Math.min(origin.x,p.x),right=Math.max(origin.x,p.x),top=Math.min(origin.y,p.y),bottom=Math.max(origin.y,p.y),pps=pixelsPerSecond();
  moved||=Math.hypot(last.x-start.x,last.y-start.y)>3;
  timelineMarquee.hidden=!moved;Object.assign(timelineMarquee.style,{left:left+'px',top:top+'px',width:Math.max(1,right-left)+'px',height:Math.max(1,bottom-top)+'px'});
  if(!moved)return;
  const caps=rowHit($('captionTrack'),top,bottom)?captions.filter(c=>(c.start+captionDelay())*pps<=right&&(c.end+captionDelay())*pps>=left):[];
  const pieces=rowHit($('videoTrack'),top,bottom)||rowHit($('audioTrack'),top,bottom)?mediaPieces().filter(p=>p.start*pps<=right&&p.end*pps>=left):[];
  timelineSelection=new Set([...prior.caps,...caps]);selected=timelineSelection.size?captions.indexOf([...timelineSelection][0]):-1;paintTimelineSelection();
  mediaSelection=[...prior.pieces,...pieces.filter(p=>!prior.pieces.some(q=>samePiece(p,q)))];paintMediaSelection();
 }
 // Scroll only once the box is being dragged toward an edge, so pressing on the bottom row does not shift the tracks.
 function autoScroll(){if(moved){const r=scroll.getBoundingClientRect();if(last.x>r.right-24&&last.x>start.x)scroll.scrollLeft+=12;else if(last.x<r.left+24&&last.x<start.x)scroll.scrollLeft-=12;if(last.y>r.bottom-6&&last.y>start.y)scroll.scrollTop+=8;else if(last.y<r.top+6&&last.y<start.y)scroll.scrollTop-=8;update();}raf=requestAnimationFrame(autoScroll);}
 const move=event=>{if(event.pointerId!==e.pointerId)return;last={x:event.clientX,y:event.clientY};update();};
 function finish(cancelled){
  if(done)return;done=true;cancelAnimationFrame(raf);window.removeEventListener('pointermove',move,true);window.removeEventListener('pointerup',up,true);window.removeEventListener('pointercancel',cancel,true);
  timelineMarquee.hidden=true;if(activeTimelineDrag?.element===content)activeTimelineDrag=null;leaveSelectTool();
  if(cancelled){timelineSelection=new Set(prior.caps);mediaSelection=prior.pieces;paintTimelineSelection();paintMediaSelection();return;}
  if(!moved){if(!add){mediaSelection=[];clearCaptionSelection();paintMediaSelection();}return;}
  const caps=selectedTimelineCaptions().length,pieces=selectedMediaPieces().length;
  if(caps)useTimelineStyleSelection();
  status(caps||pieces?selectionSummary(caps,pieces)+' selected':'No selection');
 }
 const up=event=>{if(event.pointerId!==e.pointerId)return;last={x:event.clientX,y:event.clientY};update();finish(false);};
 const cancel=event=>{if(event.pointerId===e.pointerId)finish(true);};
 window.addEventListener('pointermove',move,true);window.addEventListener('pointerup',up,true);window.addEventListener('pointercancel',cancel,true);
 activeTimelineDrag={element:content,id:e.pointerId,end:(cancelled=false)=>finish(cancelled)};
 raf=requestAnimationFrame(autoScroll);
}

// Pointer routing for the timeline rows. Runs before the rows' own handlers.
window.addEventListener('pointerdown',e=>{
 if(exporting||e.button!==0||document.querySelector('dialog[open]'))return;
 const target=e.target,content=$('timelineContent');
 if(!(target instanceof Element)||!content.contains(target)||target.closest('#ruler,#playhead'))return;
 const videoClip=$('videoTrack').firstElementChild,onEdge=target.closest('#videoTrack .left,#videoTrack .right');
 const onVideo=!!videoClip&&videoClip.contains(target)&&!onEdge,onAudio=!!target.closest('#audioTrack');
 const empty=target===content||target.classList.contains('track');
 if(!marqueeTool&&!onVideo&&!onAudio&&!empty)return;
 if(onEdge&&!marqueeTool)return;
 e.preventDefault();e.stopImmediatePropagation();e.stopPropagation();setPlaying(false);
 if(marqueeTool||empty){timeline.focus({preventScroll:true});startTimelineMarquee(e);return;}
 // A video or audio press: a click selects the piece; a drag moves the clip (video) or box-selects (audio).
 (onVideo?videoClip:$('audioTrack')).focus({preventScroll:true});
 const add=e.shiftKey||e.ctrlKey||e.metaKey,startX=e.clientX,startY=e.clientY;
 const t=(e.clientX-content.getBoundingClientRect().left)/pixelsPerSecond();
 const cleanup=()=>{window.removeEventListener('pointermove',move,true);window.removeEventListener('pointerup',up,true);window.removeEventListener('pointercancel',cleanup,true);};
 const move=event=>{
  if(event.pointerId!==e.pointerId||Math.hypot(event.clientX-startX,event.clientY-startY)<=3)return;
  cleanup();
  if(onVideo)startMediaDrag(e,'move',videoClip);
  else{startTimelineMarquee(e);window.dispatchEvent(new PointerEvent('pointermove',{pointerId:e.pointerId,clientX:event.clientX,clientY:event.clientY}));}
 };
 const up=event=>{if(event.pointerId!==e.pointerId)return;cleanup();selectMediaPiece(t,add);};
 window.addEventListener('pointermove',move,true);window.addEventListener('pointerup',up,true);window.addEventListener('pointercancel',cleanup,true);
},true);

// Clicking elsewhere leaves the video selection, except Shift or Ctrl clicks that add a caption to it.
document.addEventListener('pointerdown',e=>{
 if(!mediaSelection.length||!(e.target instanceof Element))return;
 if(e.target.closest('#videoTrack,#audioTrack,.timeline-tools,.play-controls,#ruler,.inspector,dialog,#undo,#redo,#panel-cuts,[data-panel="cuts"]'))return;
 if((e.shiftKey||e.ctrlKey||e.metaKey)&&e.target.closest('.caption-clip'))return;
 mediaSelection=[];paintMediaSelection();
},true);

$('marqueeTool').title='Drag across the timeline to select captions and video pieces';
$('marqueeTool').ariaLabel='Box-select on the timeline';
shortcuts.querySelector('div').insertAdjacentHTML('beforeend','<br>Drag on empty timeline space: box-select captions and video<br>Click the video or audio row: select a video piece · S: split it at the playhead · Delete: cut it out');
