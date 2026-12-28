async () => {
 // Dropping a style on one of several selected captions styles all of them; a drop elsewhere styles only its target.
 // While dragging, the tile follows the cursor, shrinks, and says what a drop will do.
 const saved=studioSnapshot(),id=studioId,back=[...historyBack],forward=[...historyForward],scope=$('styleScope').value,count=settings.wordCount;
 const check=(v,m)=>{if(!v)throw Error(m)},results={};studioId=null;
 const ghost=document.querySelector('.template-drag-ghost'),badge=()=>ghost.querySelector('.tdg-badge');
 const event=(type,target,dt,x=0,y=0)=>target.dispatchEvent(new DragEvent(type,{bubbles:true,cancelable:true,dataTransfer:dt,clientX:x,clientY:y}));
 const centre=el=>{const r=el.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2];};
 try{
  await setPlaying(false);settings.wordCount=2;captions=split('one two three four five six seven eight nine',0,9);selected=1;
  renderCaptions();$('styleScope').value='all';templateLibraryFilter='all';$('templateSearch').value='';gallerySignature='';renderTemplates();
  check(captions.length===5,'Expected five captions');
  timelineSelection=new Set(captions.slice(1,4));paintTimelineSelection();
  const card=$('templates').querySelector('[data-template-id^="ref:"]:not(.active)'),templateId=card.dataset.templateId,before=studioSnapshot();
  const dt=new DataTransfer(),[cx,cy]=centre(card);
  event('dragstart',card,dt,cx,cy);
  check(!ghost.hidden&&ghost.querySelector('.template canvas'),'No dragged tile');
  const startScale=parseFloat(ghost.querySelector('.tdg-card').style.transform.match(/scale\(([\d.]+)\)/)[1]);
  check(startScale>.95,'Tile does not start at full size');
  event('dragover',document.querySelector('.stage')||document.body,dt,cx-400,cy+100);
  const awayScale=parseFloat(ghost.querySelector('.tdg-card').style.transform.match(/scale\(([\d.]+)\)/)[1]);
  check(awayScale<.6,'Tile did not shrink away from the gallery: '+awayScale);
  results.tileShrinks=true;
  const target=$('captionTrack').children[2],[tx,ty]=centre(target);
  event('dragover',target,dt,tx,ty);
  check(document.querySelectorAll('.template-drop-target').length===6,'All three selected captions should light up in the list and the timeline');
  check(badge().textContent==='Apply to 3 captions'&&!badge().hidden,'Label: '+badge().textContent);
  results.selectionLightsUp=true;
  event('drop',target,dt,tx,ty);
  check(ghost.hidden&&!document.querySelector('.template-drop-target'),'Drag feedback left behind');
  check([1,2,3].every(i=>captions[i].style?.template===templateId),'Not every selected caption got the style');
  check(!captions[0].style?.template&&!captions[4].style?.template,'An unselected caption changed');
  check(timelineSelection.size===3,'Selection was lost');
  results.dropStylesSelection=true;
  $('undo').click();check(studioSnapshot()===before,'One undo should restore all three');
  $('redo').click();check([1,2,3].every(i=>captions[i].style?.template===templateId),'Redo failed');
  results.oneUndo=true;
  const other=$('templates').querySelector(`[data-template-id^="ref:"]:not([data-template-id="${templateId}"])`),otherId=other.dataset.templateId,dt2=new DataTransfer();
  event('dragstart',other,dt2,...centre(other));
  const outside=$('captionTrack').children[4];event('dragover',outside,dt2,...centre(outside));
  check(badge().textContent==='Apply to this caption'&&document.querySelectorAll('.template-drop-target').length===2,'Outside target feedback');
  event('drop',outside,dt2,...centre(outside));
  check(captions[4].style.template===otherId&&[1,2,3].every(i=>captions[i].style.template===templateId),'Drop outside the selection changed other captions');
  check(timelineSelection.size===1&&timelineSelection.has(captions[4]),'Drop outside should select only its target');
  results.dropOutsideTargetOnly=true;
  const dt3=new DataTransfer();event('dragstart',card,dt3,...centre(card));event('dragend',card,dt3);
  check(ghost.hidden,'Cancelled drag left the tile on screen');
  results.cancelHidesTile=true;
 }finally{restoreSnapshot(saved);studioId=id;historyBack=back;historyForward=forward;settings.wordCount=count;$('styleScope').value=scope;timelineSelection.clear();updateHistory();renderTemplates();saveRecovery();}
 return results;
}
