'use strict';
// Explicit toolbar actions share the same commands as keyboard editing.
const basicsTools=document.querySelector('.timeline-tools');
const duplicateClipButton=create('button',{id:'duplicateClip',textContent:'Duplicate',title:'Duplicate selected clips · Ctrl/⌘ D'});
const fitTimelineButton=create('button',{id:'fitTimeline',textContent:'Fit',title:'Fit the full timeline'});
basicsTools.insertBefore(duplicateClipButton,$('deleteCaption'));basicsTools.append(fitTimelineButton);
$('deleteCaption').setAttribute('aria-label','Delete selected clips');
$('splitCaption').title='Split the selected caption at the playhead · S';
$('timelineZoom').min='.01';$('timelineZoom').step='.01';
fitTimelineButton.onclick=()=>{if(exporting)return;$('timelineZoom').value=Math.max(.01,Math.min(300,$('timelineScroll').clientWidth/Math.max(1,sourceDuration())));$('timelineScroll').scrollLeft=0;renderTimeline();scheduleWorkspaceSave();};
duplicateClipButton.onclick=()=>{
 if(exporting)return;
 const group=stylingTargets();if(!group.length){status('Select captions to duplicate');return;}timelineClipboard=structuredClone(group);pasteTimelineCaptions(Math.max(...group.map(c=>c.end)));
};
function splitCaptionAtPlayhead(){
 if(exporting)return;
 const at=time-captionDelay(),targets=stylingTargets(),c=targets.find(c=>at>c.start+.02&&at<c.end-.02)||(!targets.length?captions.find(c=>at>c.start+.02&&at<c.end-.02):null);
 if(!c||c.words.length<2){status('Place the playhead inside a caption with at least two words');return;}
 const words=c.words.map((w,i)=>({...w,start:Number.isFinite(w.start)?w.start:c.start+(c.end-c.start)*i/c.words.length,end:Number.isFinite(w.end)?w.end:c.start+(c.end-c.start)*(i+1)/c.words.length}));
 const candidates=words.slice(1).map((w,i)=>({i:i+1,at:w.start})).filter(b=>b.at>c.start&&b.at<c.end);
 if(!candidates.length){status('Caption has no valid word boundary');return;}
 const boundary=candidates.reduce((best,b)=>Math.abs(b.at-at)<Math.abs(best.at-at)?b:best),index=captions.indexOf(c);
 checkpoint();const first={...structuredClone(c),end:boundary.at,words:words.slice(0,boundary.i)},second={...structuredClone(c),start:boundary.at,words:words.slice(boundary.i)};
 // The attached sound belongs to the original start; splitting text must not repeat it.
 delete second.sfx;if(second.uid)second.uid=crypto.randomUUID();
 captions.splice(index,1,first,second);timelineSelection=new Set([second]);selected=index+1;renderCaptions();draw();scheduleWorkspaceSave();status('Split at word boundary');
}
$('splitCaption').onclick=()=>splitCaptionAtPlayhead();
// Losing pointer capture must end ruler scrubbing, just like other timeline drags.
$('ruler').onpointercancel=$('ruler').onlostpointercapture=()=>{$('ruler').onpointermove=null;};
