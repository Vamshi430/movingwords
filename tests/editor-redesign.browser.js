async () => {
 // The December 2026 layout: three steps, menus, an All | Selected switch, numbers beside sliders,
 // a typed time box and quiet caption cards. Every moved control must still drive the same state.
 const panel=currentPanel,inspector=currentInspector,saved=studioSnapshot(),scope=$('styleScope').value,at=time;
 const check=(v,m)=>{if(!v)throw Error(m)},visible=el=>!!el&&!!el.getClientRects().length&&getComputedStyle(el).display!=='none';
 try{
  showEditor();
  const steps=[...document.querySelectorAll('.rail [data-panel]')].filter(visible);
  check(steps.map(b=>b.querySelector('.step-name')?.textContent).join(',')==='Video,Captions,Cut','Steps are not Video, Captions, Cut');
  check(steps.map(b=>b.dataset.panel).join(',')==='media,captions,cuts','Steps point at the wrong pages');
  setPanel('audio');check(currentPanel==='audio'&&!$('panel-audio').hidden,'The Audio page no longer opens from code');
  check($('analyzeAudio').closest('#panel-cuts')&&$('silenceThreshold').closest('#panel-cuts'),'Quiet-section finder is not on the Cut page');
  check($('volume').closest('#panel-media')&&$('muteAudio').closest('#panel-media'),'Source volume and mute missing from the Video step');
  // Project files sit in the Project menu, Export stays the one primary header action.
  const menu=document.querySelector('.project-menu');
  check(menu&&menu.contains($('save'))&&menu.querySelector('input[type=file]'),'Project menu lacks the project file actions');
  check(document.querySelectorAll('header .primary').length===1&&$('export').classList.contains('primary'),'Header has more than one primary action');
  // Smart framing holds the subject switches and reports how many are on.
  const framing=document.querySelector('.smart-framing');
  check(framing&&['safeCaptions','faceTracking','textTracking','behindSubject'].every(id=>framing.contains($(id))),'Smart framing lacks a switch');
  const safe=$('safeCaptions').checked;$('safeCaptions').checked=!safe;$('safeCaptions').dispatchEvent(new Event('input',{bubbles:true}));
  const onCount=['safeCaptions','faceTracking','textTracking','behindSubject'].filter(id=>$(id).checked).length;
  check(framing.querySelector('.sf-state').textContent===(onCount?onCount+' on':'Off'),'Smart framing count is stale');
  $('safeCaptions').checked=safe;$('safeCaptions').dispatchEvent(new Event('input',{bubbles:true}));
  // Captions page: finer options wait in one closed section; only the selected card shows timing.
  setPanel('captions');
  check($('wordCount').closest('.more-options')&&$('captionDelay').closest('.more-options'),'Caption options are not grouped');
  check(captions.length>1,'Need two captions');selectLine(0);
  const cards=[...$('captions').children];
  check(visible(cards[0].querySelector('.times input'))&&!visible(cards[1].querySelector('.times input')),'Timing shows on unselected cards');
  cards[1].querySelector('.words').dispatchEvent(new MouseEvent('click',{bubbles:true}));
  check(selected===1,'Clicking a card does not select it');
  // All | Selected drives the same scope select, both ways.
  setInspector('templates');
  const all=document.querySelector('.scope-switch [data-scope="all"]'),one=document.querySelector('.scope-switch [data-scope="selected"]');
  one.click();check($('styleScope').value==='selected'&&one.getAttribute('aria-pressed')==='true','Selected switch did not apply');
  all.click();check($('styleScope').value==='all'&&all.getAttribute('aria-pressed')==='true','All switch did not apply');
  $('styleScope').value='selected';updateInspector();check(one.getAttribute('aria-pressed')==='true','Switch ignores the scope set elsewhere');
  // A typed number beside a slider changes the same setting as the slider.
  $('styleScope').value='all';updateInspector();setInspector('text');
  const size=$('size'),number=size.closest('label').querySelector('.slider-number');
  check(number&&visible(number),'No number beside the size slider');
  number.value='121';number.dispatchEvent(new Event('change',{bubbles:true}));
  check(Number(size.value)===121&&Number(settings.size)===121,'Typed size did not apply');
  settings.size=96;updateInspector();check(number.value==='96','Number does not follow the setting');
  check(['Words','Highlighted words','Current word'].every((name,i)=>$(['textColor','accent','secondary'][i]).closest('label').textContent.includes(name)),'Colour names are not plain');
  // Captions with their own style carry a dot on the timeline.
  captions[1].style={...(captions[1].style||{}),size:140};renderTimeline();
  check(document.querySelectorAll('#captionTrack .caption-clip')[1].classList.contains('own-style'),'No dot on a caption with its own style');
  // The time box takes a typed time.
  $('clock').click();const input=document.querySelector('.clock-input');check(visible(input),'Time box did not open');
  input.value='0:01.5';input.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
  check(Math.abs(time-1.5)<.05&&!visible(input),'Typed time did not seek');
  return {steps:3,audioPageStillWorks:true,projectMenu:true,smartFraming:true,quietCaptionCards:true,scopeSwitch:true,sliderNumbers:true,ownStyleDot:true,typedTime:true};
 }finally{restoreSnapshot(saved);$('styleScope').value=scope;setPanel(panel);setInspector(inspector);seek(at);updateInspector();}
}
