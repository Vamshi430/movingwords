async () => {
 const old=structuredClone(captions),oldSettings=structuredClone(settings),oldSelected=selected,oldScope=$('styleScope').value,back=[...historyBack],forward=[...historyForward];
 const track=$('captionTrack'),capture=track.setPointerCapture;track.setPointerCapture=()=>{};
 try{
 captions=split('one two three four five six seven eight nine ten eleven twelve',0,8);timelineSelection.clear();renderTimeline();
 const before=captions.map(c=>[c.start,c.end]);marqueeTool=true;
 const r=track.getBoundingClientRect(),pps=pixelsPerSecond(),x=r.left+(captions[0].start+.1)*pps,y=r.top+5,end=r.left+(captions[1].end-.1)*pps;
 track.dispatchEvent(new PointerEvent('pointerdown',{button:0,pointerId:1,clientX:x,clientY:y,bubbles:true}));
 window.dispatchEvent(new PointerEvent('pointermove',{pointerId:1,clientX:end,clientY:y}));window.dispatchEvent(new PointerEvent('pointerup',{pointerId:1,clientX:end,clientY:y}));
 if(timelineSelection.size!==2)throw Error('Expected 2 selections: '+timelineSelection.size);
 if($('styleScope').value!=='selected')throw Error('Scope not selected');
 const target=referenceCatalogue.bases.find(s=>s.id!=='none');await applyReferenceTemplate(target);
 if(!captions.slice(0,2).every(c=>c.style?.template==='ref:'+target.id)||captions.slice(2).some(c=>c.style))throw Error('Template scope leaked');
 setStyle('textColor','#12abcd');if(!captions.slice(0,2).every(c=>c.style.textColor==='#12abcd')||captions.slice(2).some(c=>c.style))throw Error('Colour scope leaked');
 if(JSON.stringify(before)!==JSON.stringify(captions.map(c=>[c.start,c.end])))throw Error('Selection moved captions');
 return {passed:true,selected:timelineSelection.size,scope:$('styleScope').selectedOptions[0].text,template:target.name};
 }finally{track.setPointerCapture=capture;captions=old;Object.assign(settings,oldSettings);selected=oldSelected;$('styleScope').value=oldScope;timelineSelection.clear();marqueeTool=false;historyBack=back;historyForward=forward;renderCaptions();draw();saveRecovery();await persistProject();}
}
