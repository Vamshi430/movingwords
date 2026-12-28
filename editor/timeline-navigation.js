'use strict';
const timelinePan=create('label',{className:'timeline-pan',textContent:'Scroll'}),timelinePanRange=create('input',{id:'timelinePan',type:'range',min:0,max:0,value:0,step:1,ariaLabel:'Scroll timeline left or right'});timelinePan.append(timelinePanRange);document.querySelector('.timeline-footer').prepend(timelinePan);
function syncTimelinePan(){const scroll=$('timelineScroll'),max=Math.max(0,scroll.scrollWidth-scroll.clientWidth);timelinePanRange.max=max;timelinePanRange.value=scroll.scrollLeft;timelinePanRange.disabled=max===0;}
timelinePanRange.oninput=()=>{$('timelineScroll').scrollLeft=Number(timelinePanRange.value);};
$('timelineScroll').addEventListener('scroll',syncTimelinePan,{passive:true});
const timelinePanObserver=new ResizeObserver(syncTimelinePan);timelinePanObserver.observe($('timelineScroll'));timelinePanObserver.observe($('timelineContent'));
syncTimelinePan();
const panRenderTimeline=renderTimeline;renderTimeline=function(){panRenderTimeline();syncTimelinePan();};
