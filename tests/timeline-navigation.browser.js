async () => {
 const saved=studioSnapshot(),id=studioId,zoom=$('timelineZoom').value,at=time;studioId=null;const wait=()=>new Promise(r=>setTimeout(r,100)),check=(v,m)=>{if(!v)throw Error(m)};
 try{
 settings.captionDelay=0;
 captions=Array.from({length:8},(_,i)=>({start:1+i,end:2+i,words:[{text:'test',start:1+i,end:2+i}]}));$('timelineZoom').value=300;renderTimeline();await wait();
 check(!$('sfxTrack')&&!document.querySelector('.sfx-lane,.extra-sfx-label'),'A sound effects row is still on the timeline');
 const rows=[...$('timelineContent').querySelectorAll(':scope > .track')].map(t=>t.id);
 check(['videoTrack','captionTrack','audioTrack'].every(id=>rows.includes(id)),'Timeline rows are not Video, Text and Audio: '+rows.join(','));
 const scroll=$('timelineScroll');scroll.scrollTop=scroll.scrollHeight;await wait();const ruler=$('ruler').getBoundingClientRect(),viewport=scroll.getBoundingClientRect();check(Math.abs(ruler.top-viewport.top)<2,'Ruler scrolled away');
 $('timelinePan').value=350;$('timelinePan').dispatchEvent(new Event('input',{bubbles:true}));check(Math.abs(scroll.scrollLeft-350)<1,'Horizontal scroll '+JSON.stringify({left:scroll.scrollLeft,max:$('timelinePan').max,value:$('timelinePan').value,width:scroll.clientWidth,total:scroll.scrollWidth}));
 timelineSeek({clientX:viewport.left+100});check(time>1,'Seek while scrolled');
 return {threeRows:true,pinnedRuler:true,horizontalScroll:true,seekWhileScrolled:true};
 }finally{$('timelineZoom').value=zoom;restoreSnapshot(saved);studioId=id;$('timelineScroll').scrollTop=0;seek(at);renderTimeline();saveRecovery();}
}
