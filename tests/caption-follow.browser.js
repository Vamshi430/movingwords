async () => {
 const saved=studioSnapshot(),id=studioId,at=time,panel=currentPanel;studioId=null;
 const check=(v,m)=>{if(!v)throw Error(m)},wait=()=>new Promise(r=>setTimeout(r,80));
 try{
 await setPlaying(false);settings.wordCount=3;settings.captionDelay=.2;captions=split(Array.from({length:60},(_,i)=>'word'+i).join(' '),0,20);timelineSelection.clear();selected=0;renderCaptions();setPanel('captions');await wait();
 const source=document.querySelector('.source-panel');source.scrollTop=0;time=15.4;playing=true;followPlaybackCaption();playing=false;
 const active=$('captions').children[15],box=source.getBoundingClientRect(),r=active.getBoundingClientRect();check(source.scrollTop>0&&r.top>=box.top-1&&r.bottom<=box.bottom+1,'Playback scroll');check(active.classList.contains('playing')&&$('captionTrack').children[15].classList.contains('playing'),'Playback highlight');
 const input=active.querySelector('input[type=text]');input.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0}));check(selected===15&&$('captionTrack').children[15].classList.contains('selected'),'List to timeline');check(active.querySelector('input[type=text]')===input,'Input rebuilt');
 const clip=$('captionTrack').children[1];clip.setPointerCapture=()=>{};clip.hasPointerCapture=()=>false;clip.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0,pointerId:56,clientX:100}));activeTimelineDrag?.end();await wait();
 check(selected===1&&$('captions').children[1].classList.contains('selected'),'Timeline to list');const target=$('captions').children[1].getBoundingClientRect();check(target.top>=box.top-1&&target.bottom<=box.bottom+1,'Reveal list caption');
 const originalSelection=[...timelineSelection];time=8.5;playing=true;followPlaybackCaption();playing=false;check([...timelineSelection].every((c,i)=>c===originalSelection[i]),'Playback replaced editing selection');followPlaybackCaption();check(!$('captions').querySelector('.playing'),'Paused highlight');
 return {autoScroll:true,playbackHighlights:true,listToTimeline:true,timelineToList:true,inputPreserved:true,selectionPreservedDuringPlayback:true};
 }finally{playing=false;restoreSnapshot(saved);studioId=id;seek(at);setPanel(panel);saveRecovery();}
}
