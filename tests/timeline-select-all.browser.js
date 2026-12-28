async () => {
 // Anything on the timeline can be selected and deleted: video pieces and captions, together or alone.
 const saved=studioSnapshot(),id=studioId;studioId=null;
 const wait=()=>new Promise(r=>setTimeout(r,60)),results={};
 const content=$('timelineContent'),xAt=t=>content.getBoundingClientRect().left+t*pixelsPerSecond();
 const rowY=el=>{const r=el.getBoundingClientRect();return r.top+r.height/2;};
 const press=(target,x,y,opts={})=>target.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,button:0,pointerId:7,clientX:x,clientY:y,...opts}));
 const release=(x,y)=>window.dispatchEvent(new PointerEvent('pointerup',{pointerId:7,clientX:x,clientY:y}));
 const moveTo=(x,y)=>window.dispatchEvent(new PointerEvent('pointermove',{pointerId:7,clientX:x,clientY:y}));
 try{
  captions=Array.from({length:8},(_,i)=>({start:i,end:i+.9,words:[{text:'line '+i,start:i,end:i+.9}]}));
  cutRanges=[];settings.mediaSplits=[];settings.clipOffset=0;settings.clipIn=0;settings.clipOut=0;sourceSeconds=8;trimRange={start:0,end:8};
  renderCaptions();renderTimeline();await wait();
  const clip=$('videoTrack').firstElementChild;
  // A click on the video row selects its one piece; Delete cuts it, undo brings it back.
  press(clip,xAt(2),rowY(clip));release(xAt(2),rowY(clip));
  results.clickSelectsVideo=mediaSelection.length===1&&Math.abs(mediaSelection[0].start)<1e-3&&timelineSelection.size===0;
  deleteTimelineSelection();
  results.deleteCutsVideo=cutRanges.length===1&&Math.abs(cutRanges[0].end-mediaRange().end)<1e-3&&captions.length===8;
  $('undo').click();await wait();
  results.undoRestoresVideo=cutRanges.length===0;
  // Split at 3 s and 6 s, select the middle piece, delete it.
  press(clip,xAt(1),rowY(clip));release(xAt(1),rowY(clip));
  seek(3);$('splitCaption').click();seek(6);$('splitCaption').click();await wait();
  results.splitMakesPieces=mediaPieces().length===3&&$('videoTrack').querySelectorAll('.media-split').length===2;
  press($('videoTrack').firstElementChild,xAt(4.5),rowY(clip));release(xAt(4.5),rowY(clip));
  $('deleteCaption').click();await wait();
  results.middlePieceCut=cutRanges.length===1&&Math.abs(cutRanges[0].start-3)<1e-3&&Math.abs(cutRanges[0].end-6)<1e-3;
  // A box from the audio row up to the text row selects captions and video together; one Delete removes both.
  $('undo').click();await wait();
  const audioY=rowY($('audioTrack')),textY=rowY($('captionTrack'));
  // The audio row sits inside the bottom auto-scroll zone. Starting a box there and dragging up must not scroll the
  // tracks down: box select scrolls only when dragged toward an edge.
  const scroller=$('timelineScroll');scroller.scrollTop=0;
  const nearBottom=scroller.getBoundingClientRect().bottom-audioY<16&&scroller.scrollHeight>scroller.clientHeight;
  press($('waveform'),xAt(6.2),audioY);moveTo(xAt(6.2)+4,audioY-2);await new Promise(r=>setTimeout(r,250));release(xAt(6.2)+4,audioY-2);
  results.pressDoesNotScroll=nearBottom&&scroller.scrollTop===0;
  scroller.scrollTop=0;await wait();
  press($('waveform'),xAt(6.2),audioY);moveTo(xAt(7.5),textY);release(xAt(7.5),textY);await wait();
  results.boxSelectsAcrossRows=timelineSelection.size===2&&mediaSelection.length===1;
  const historyBefore=historyBack.length;$('deleteCaption').click();await wait();
  results.oneStepDeletesAll=captions.length===6&&cutRanges.length===1&&historyBack.length===historyBefore+1;
  $('undo').click();await wait();
  results.oneUndoRestoresAll=captions.length===8&&cutRanges.length===0;
 }finally{restoreSnapshot(saved);studioId=id;mediaSelection=[];renderTimeline();saveRecovery();}
 return results;
}
