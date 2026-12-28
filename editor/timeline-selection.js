'use strict';
function stylingTargets(){const group=selectedTimelineCaptions();return group.length?group:captions[selected]?[captions[selected]]:[];}
function useTimelineStyleSelection(){
 const group=selectedTimelineCaptions();
 if(group.length){selected=captions.indexOf(group[0]);$('styleScope').value='selected';setInspector('templates');}
 updateInspector();renderTemplates();paintTimelineSelection();
}
const selectionPaint=paintTimelineSelection;paintTimelineSelection=function(){
 selectionPaint();updateWordCount();const count=stylingTargets().length;
 $('styleScope').querySelector('[value="selected"]').textContent=count>1?'Selected ('+count+')':'Selected';
};
const selectionStartDrag=startCaptionDrag;startCaptionDrag=function(e,...args){selectionStartDrag(e,...args);if(e.shiftKey||e.ctrlKey||e.metaKey)useTimelineStyleSelection();};
let marqueeTool=false;
const marqueeButton=create('button',{id:'marqueeTool',textContent:'Select',title:'Drag across captions to select a group',ariaLabel:'Drag-select captions'});
marqueeButton.setAttribute('aria-pressed','false');document.querySelector('.timeline-tools').prepend(marqueeButton);
marqueeButton.onclick=()=>{marqueeTool=!marqueeTool;marqueeButton.setAttribute('aria-pressed',String(marqueeTool));$('captionTrack').classList.toggle('select-mode',marqueeTool);};
const marquee=create('div',{id:'captionMarquee',hidden:true});$('timelineContent').append(marquee);
let suppressMarqueeClick=false;
$('captionTrack').addEventListener('click',e=>{if(suppressMarqueeClick){e.stopImmediatePropagation();suppressMarqueeClick=false;}},true);
$('captionTrack').addEventListener('pointerdown',e=>{
 if(exporting||e.button!==0||(!marqueeTool&&e.target!==$('captionTrack')))return;
 e.preventDefault();e.stopImmediatePropagation();setPlaying(false);timeline.focus({preventScroll:true});
 const track=$('captionTrack'),scroll=$('timelineScroll'),prior=new Set(selectedTimelineCaptions()),add=e.shiftKey||e.ctrlKey||e.metaKey;
 const coordinate=x=>Math.max(0,Math.min(track.clientWidth,x-track.getBoundingClientRect().left));
 const origin=coordinate(e.clientX),initialX=e.clientX;let lastX=e.clientX,moved=false,raf;
 track.setPointerCapture(e.pointerId);
 function update(){
  const current=coordinate(lastX),left=Math.min(origin,current),right=Math.max(origin,current),pps=pixelsPerSecond();
  moved ||= Math.abs(lastX-initialX)>3;
  marquee.hidden=!moved;Object.assign(marquee.style,{left:left+'px',width:Math.max(1,right-left)+'px',top:track.offsetTop+'px',height:track.offsetHeight+'px'});
  const hits=captions.filter(c=>(c.start+captionDelay())*pps<=right&&(c.end+captionDelay())*pps>=left);
  timelineSelection=new Set([...(add?prior:[]),...hits]);selected=timelineSelection.size?captions.indexOf([...timelineSelection][0]):-1;paintTimelineSelection();
 }
 function autoScroll(){const box=scroll.getBoundingClientRect();if(lastX>box.right-24)scroll.scrollLeft+=12;else if(lastX<box.left+24)scroll.scrollLeft-=12;update();raf=requestAnimationFrame(autoScroll);}
 track.onpointermove=event=>{lastX=event.clientX;update();};raf=requestAnimationFrame(autoScroll);
 const finish=event=>{cancelAnimationFrame(raf);track.onpointermove=null;track.onpointerup=null;track.onpointercancel=null;marquee.hidden=true;
  if(event.type==='pointercancel'){timelineSelection=prior;selected=prior.size?captions.indexOf([...prior][0]):selected;paintTimelineSelection();return;}
  update();marquee.hidden=true;suppressMarqueeClick=true;setTimeout(()=>suppressMarqueeClick=false,0);
  marqueeTool=false;marqueeButton.setAttribute('aria-pressed','false');track.classList.remove('select-mode');useTimelineStyleSelection();status(timelineSelection.size?timelineSelection.size+' selected':'No selection');
 };
 track.onpointerup=finish;track.onpointercancel=finish;
 if(typeof manageTimelineDrag==='function')manageTimelineDrag(track,e,null);
},true);
// Selecting a different line explicitly leaves a prior timeline group.
const selectionSelectLine=selectLine;selectLine=function(index){timelineSelection=new Set(captions[index]?[captions[index]]:[]);selectionSelectLine(index);paintTimelineSelection();};
