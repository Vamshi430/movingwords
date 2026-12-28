async () => {
 const saved=studioSnapshot(),id=studioId,back=[...historyBack],forward=[...historyForward],scope=$('styleScope').value,selection=selected,at=time;
 const check=(v,m)=>{if(!v)throw Error(m)};studioId=null;
 try{
 await setPlaying(false);settings.wordCount=3;captions=split('one two three four five six',0,6);selected=0;renderCaptions();$('styleScope').value='all';templateLibraryFilter='all';$('templateSearch').value='';gallerySignature='';renderTemplates();
 const before=studioSnapshot(),untouched=JSON.stringify(captions[0]),globalSettings=JSON.stringify(settings);
 const drag=(card,target)=>{const dt=new DataTransfer();card.dispatchEvent(new DragEvent('dragstart',{bubbles:true,cancelable:true,dataTransfer:dt}));check(!!dt.getData(templateDragType),'No template payload');target.dispatchEvent(new DragEvent('dragover',{bubbles:true,cancelable:true,dataTransfer:dt}));check(target.classList.contains('template-drop-target'),'No target feedback');target.dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:dt}));check(!document.querySelector('.template-drop-target'),'Stale drop feedback');};
 const card=$('templates').querySelector('[data-template-id^="ref:"]'),templateId=card.dataset.templateId;check(card.draggable,'Card is not draggable');drag(card,$('captionTrack').children[1]);
 check(captions[1].style.template===templateId,'Timeline drop failed');check(JSON.stringify(captions[0])===untouched,'Drop changed another caption');check(JSON.stringify(settings)===globalSettings,'Drop changed global style');
 $('undo').click();check(studioSnapshot()===before,'Undo failed');$('redo').click();check(captions[1].style.template===templateId,'Redo failed');
 const legacy=$('templates').querySelector('[data-template-id]:not([data-template-id^="ref:"])'),legacyId=legacy.dataset.templateId;drag(legacy,$('captions').children[0]);check(captions[0].style.template===legacyId,'Caption card drop failed');check(captions[1].style.template===templateId,'Second drop affected first');
 check(!applyDroppedTemplate('invalid',0),'Invalid template accepted');
 return {timelineDrop:true,captionListDrop:true,referenceAndOriginal:true,targetOnly:true,undoRedo:true};
 }finally{restoreSnapshot(saved);studioId=id;historyBack=back;historyForward=forward;selected=selection;$('styleScope').value=scope;timelineSelection.clear();updateHistory();renderTemplates();seek(at);saveRecovery();}
}
