async () => {
 const saved=studioSnapshot(),oldTime=time,back=[...historyBack],forward=[...historyForward];
 const check=(ok,message)=>{if(!ok)throw Error(message);};
 try{
 captions=split('one two three four five six seven eight nine',0,6);renderCaptions();timelineSelection=new Set(captions.slice(0,2));selected=0;useTimelineStyleSelection();
 document.querySelector('.inspector').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0}));check(timelineSelection.size===2,'Inspector lost selection');
 $('ruler').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:1,clientX:0}));check(!timelineSelection.size&&selected===-1,'Outside did not deselect');
 timelineSelection=new Set([captions[0]]);selected=0;const item=$('captionTrack').children[0];item.setPointerCapture=()=>{};const old=studioSnapshot();
 startCaptionDrag({button:0,clientX:0,pointerId:22,preventDefault(){},stopPropagation(){}},0,'move',item);
 check(!!activeTimelineDrag,'Drag not registered');item.onpointermove({clientX:15,altKey:true});
 window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));check(!activeTimelineDrag&&!item.onpointermove,'Escape left handler');check(studioSnapshot()===old,'Escape did not revert');
 const second=$('captionTrack').children[0];second.setPointerCapture=()=>{};startCaptionDrag({button:0,clientX:0,pointerId:23,preventDefault(){},stopPropagation(){}},0,'move',second);
 window.dispatchEvent(new PointerEvent('pointerup',{pointerId:23,bubbles:true}));check(!activeTimelineDrag&&!second.onpointermove,'Outside release failed');
 timelineSelection=new Set([captions[0]]);selected=0;timeline.focus();const n=captions.length;
 timeline.dispatchEvent(new KeyboardEvent('keydown',{key:'d',ctrlKey:true,bubbles:true}));check(captions.length===n+1,'Duplicate failed');
 timeline.dispatchEvent(new KeyboardEvent('keydown',{key:'Delete',bubbles:true}));check(captions.length===n,'Delete selection failed');
 return {passed:['inspector retains selection','outside deselects','Escape restores drag','release ends drag','duplicate','delete']};
 }finally{activeTimelineDrag?.end(true);restoreSnapshot(saved);time=oldTime;historyBack=back;historyForward=forward;timelineSelection.clear();leaveSelectTool();renderCaptions();saveRecovery();await persistProject();}
}
