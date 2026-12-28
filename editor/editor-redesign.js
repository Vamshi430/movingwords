'use strict';
// Editor redesign from the December 2026 beginner / intermediate / pro review.
// Every control keeps its id, its listeners and its project state; this file only moves and labels them:
// four numbered steps, a Project menu, a Smart framing menu, a quieter captions panel, an All | Selected
// switch, grouped text controls with numbers beside the sliders, and a typed time box.
(()=>{
const uiKey=key=>'wordroom:ui:'+key;
const recall=(key,fallback)=>{try{return localStorage.getItem(uiKey(key))??fallback;}catch{return fallback;}};
const keep=(key,value)=>{try{localStorage.setItem(uiKey(key),value);}catch{}};
const rememberOpen=(details,key)=>{details.open=recall(key,'0')==='1';details.addEventListener('toggle',()=>keep(key,details.open?'1':'0'));};
const leadingText=label=>[...label.childNodes].find(node=>node.nodeType===3&&node.textContent.trim());
function rename(label,text){const node=leadingText(label);if(node)node.textContent=text;else label.prepend(text);}

// 1. Three steps in working order. The Audio page's volume and mute live in the Video step (source-audio.js),
// and its quiet-section finder feeds the Cut page, so it moves there and Audio leaves the rail.
const rail=document.querySelector('.rail');
const steps=[['media','Video'],['captions','Captions'],['cuts','Cut']];
steps.forEach(([panel,name],i)=>{const button=rail.querySelector(`[data-panel="${panel}"]`);if(!button)return;button.innerHTML=`<span class="step-no">${i+1}</span><span class="step-name">${name}</span><span class="step-done" aria-hidden="true"></span>`;button.title=name;rail.append(button);});
const audioStep=rail.querySelector('[data-panel="audio"]');if(audioStep){audioStep.hidden=true;rail.append(audioStep);}
function stepDone(panel){
 if(panel==='media')return !!sourceFile;
 if(panel==='captions')return captions.length>0&&!!sourceFile;
 if(panel==='cuts')return cutRanges.length>0;
 return false;
}
function syncSteps(){for(const [panel] of steps){const button=rail.querySelector(`[data-panel="${panel}"]`);if(button)button.classList.toggle('done',stepDone(panel));}}

const quietFinder=create('details',{className:'quiet-finder'});
quietFinder.innerHTML='<summary>Find silent parts</summary><p class="hint">Listens to your video and suggests pauses to skip.</p>';
for(const el of [$('silenceThreshold')?.closest('label'),$('silenceLength')?.closest('label'),$('analyzeAudio'),$('audioAnalysisStatus')])if(el)quietFinder.append(el);
$('analyzeAudio')?.classList.remove('primary');
const audioPanel=$('panel-audio');
for(const el of audioPanel?[...audioPanel.querySelectorAll('h3,.separator')]:[])if(!quietFinder.contains(el))el.remove();
$('suggestGaps')?.after(quietFinder);

// 2. Header: one primary action (Export); project files go into a Project menu.
const actions=document.querySelector('.header-actions');
const projectMenu=create('details',{className:'project-menu'});
projectMenu.innerHTML='<summary>Project</summary><div class="menu-list" role="menu"></div>';
const saveButton=$('save'),openLabel=$('save')?.parentElement?.querySelector('label.button');
if(saveButton){saveButton.textContent='Download project file';saveButton.title='Save a copy of this project to your computer';}
if(openLabel){rename(openLabel,'Open project file');openLabel.title='Open a project file you downloaded earlier';}
projectMenu.querySelector('.menu-list').append(...[saveButton,openLabel].filter(Boolean));
actions.insertBefore(projectMenu,$('export'));
projectMenu.querySelector('.menu-list').addEventListener('click',e=>{if(e.target.closest('button'))projectMenu.open=false;});
projectMenu.querySelector('input[type=file]')?.addEventListener('change',()=>{projectMenu.open=false;});
const mac=/Mac|iPhone|iPad/.test(navigator.platform),mod=mac?'\u2318':'Ctrl+';
$('undo').title=`Undo (${mod}Z)`;$('redo').title=`Redo (${mod}Shift+Z)`;

// 3. Captions page: transcribe first, then the text and its captions; finer options wait in one closed section.
const captionsPanel=$('panel-captions');
const captionsTitle=captionsPanel.querySelector('.panel-title h2');if(captionsTitle)captionsTitle.textContent='Captions';
const listHead=captionsPanel.querySelector(':scope > .sectionhead h3');if(listHead)listHead.textContent='Caption lines';
const moreCaptionOptions=create('details',{className:'more-options'});
moreCaptionOptions.innerHTML='<summary>More caption options</summary>';
moreCaptionOptions.append(...[$('wordCount')?.closest('.field'),captionsPanel.querySelector('.caption-sync'),captionsPanel.querySelector('.ai-caption-placement')].filter(Boolean));
$('generate').after(moreCaptionOptions);
rememberOpen(moreCaptionOptions,'moreCaptionOptions');
$('generate').textContent='Make captions from text';
const wordsLabel=$('wordCount')?.closest('.field')?.querySelector('span');if(wordsLabel&&leadingText(wordsLabel))leadingText(wordsLabel).textContent='Words per caption ';
// Only the selected caption shows its timing and text box; a click anywhere else on a card selects it.
$('captions').addEventListener('click',e=>{const card=e.target.closest('.caption');if(!card||e.target.closest('button,input,select,label'))return;const index=[...$('captions').children].indexOf(card);if(index>=0&&index!==selected)selectLine(index);});

// 4. Smart framing: the four subject switches live in one menu under the preview.
const subject=document.querySelector('.subject-controls');
const smartFraming=create('details',{className:'smart-framing'});
smartFraming.innerHTML='<summary><span class="sf-name">Smart framing</span><span class="sf-state"></span></summary><div class="sf-panel"></div>';
const notes={safeCaptions:'Keeps captions inside the frame and off the face.',faceTracking:'Reframes the video to keep the face in view.',textTracking:'Captions follow the face as it moves.',behindSubject:'Puts words behind the person.'};
if(subject){
 for(const [id,note] of Object.entries(notes)){const label=$(id)?.closest('label');if(label&&!label.querySelector('.check-note'))label.append(create('small',{className:'check-note',textContent:note}));}
 smartFraming.querySelector('.sf-panel').append(subject);
 document.querySelector('.preview-footer')?.prepend(smartFraming);
}
function syncSmartFraming(){const on=['safeCaptions','faceTracking','textTracking','behindSubject'].filter(id=>$(id)?.checked).length;smartFraming.querySelector('.sf-state').textContent=on?`${on} on`:'Off';}
for(const id of Object.keys(notes))$(id)?.addEventListener('input',syncSmartFraming);
document.addEventListener('pointerdown',e=>{for(const menu of [smartFraming,projectMenu])if(menu.open&&!menu.contains(e.target))menu.open=false;});
document.addEventListener('keydown',e=>{if(e.key==='Escape')for(const menu of [smartFraming,projectMenu])if(menu.open){menu.open=false;menu.querySelector('summary').focus();}});

// 5. Styles: All captions | Selected switch, always visible.
const scope=$('styleScope'),applyRow=scope.closest('.apply-row');
const scopeSwitch=create('div',{className:'scope-switch'});
scopeSwitch.setAttribute('role','group');scopeSwitch.setAttribute('aria-label','Apply styling to');
const scopeAll=create('button',{type:'button',textContent:'All captions'}),scopeSelected=create('button',{type:'button',textContent:'Selected'});
scopeAll.dataset.scope='all';scopeSelected.dataset.scope='selected';
scopeSwitch.append(scopeAll,scopeSelected);applyRow.append(scopeSwitch);
for(const button of [scopeAll,scopeSelected])button.onclick=()=>{if(scope.value===button.dataset.scope)return;scope.value=button.dataset.scope;scope.dispatchEvent(new Event('change'));syncScope();};
function syncScope(){
 const count=typeof stylingTargets==='function'?stylingTargets().length:1;
 scopeSelected.textContent=count>1?`Selected (${count})`:'Selected';
 for(const button of [scopeAll,scopeSelected])button.setAttribute('aria-pressed',String(scope.value===button.dataset.scope));
}
scope.addEventListener('change',syncScope);

// 6. Text: three groups (Colours, Font and size, Position), spacing and motion in one closed section,
// plain names for the colours, and a number beside every slider.
const textPanel=$('inspector-text');
const field=id=>$(id)?.closest('label');
const head=text=>create('h3',{className:'group-head',textContent:text});
const colourRow=create('div',{className:'colour-row'});
for(const [id,name] of [['textColor','Words'],['accent','Highlighted words'],['secondary','Current word']]){const label=field(id);if(!label)continue;rename(label,name);label.classList.add('colour-field');colourRow.append(label);}
const spacing=create('details',{className:'more-options text-more'});
spacing.innerHTML='<summary>Spacing and motion</summary>';
spacing.append(...['lineSpacing','letterSpacing','wordSpacing','animation'].map(field).filter(Boolean));
rememberOpen(spacing,'textSpacingOpen');
const fontGroup=[field('fontSearch'),field('font'),$('fontSample'),$('resetTemplateFont'),$('fontFile')?.closest('label'),field('size'),field('outline')].filter(Boolean);
const positionGroup=['textX','position','textRotation'].map(field).filter(Boolean);
textPanel.prepend(head('Colours'),colourRow,head('Font and size'),...fontGroup,head('Position'),...positionGroup,spacing);
const animationLabel=field('animation');if(animationLabel)rename(animationLabel,'Animation');
const sliderNumbers=[];
for(const range of textPanel.querySelectorAll('input[type=range]')){
 const label=range.closest('label');if(!label||label.classList.contains('slider-field'))continue;
 label.classList.add('slider-field');
 const named=label.querySelector('.spacing-label');
 if(!named){const node=leadingText(label);const name=create('span',{className:'field-name',textContent:node?node.textContent.trim():''});if(node)node.remove();label.prepend(name);}
 else named.classList.add('field-name');
 const number=create('input',{type:'number',className:'slider-number',min:range.min,max:range.max,step:range.step||'1'});
 number.setAttribute('aria-label',(label.querySelector('.field-name')?.firstChild?.textContent||range.id).trim());
 const decimals=(String(range.step||'1').split('.')[1]||'').length;
 const show=()=>{const value=Number(range.value);if(document.activeElement!==number)number.value=Number.isFinite(value)?value.toFixed(decimals):'';};
 range.addEventListener('input',show);range.addEventListener('change',show);
 number.addEventListener('change',()=>{const value=Number(number.value);if(!Number.isFinite(value)||number.value===''){show();return;}range.value=String(Math.min(Number(range.max),Math.max(Number(range.min),value)));range.dispatchEvent(new Event('input',{bubbles:true}));range.dispatchEvent(new Event('change',{bubbles:true}));show();});
 number.addEventListener('blur',show);
 range.after(number);label.insertBefore(number,range);
 sliderNumbers.push(show);
}
function syncNumbers(){for(const show of sliderNumbers)show();}

// 7. Timeline: captions with their own style carry a dot, and the time box accepts a typed time.
function markOwnStyles(){const clips=document.querySelectorAll('#captionTrack .caption-clip');clips.forEach((clip,i)=>{const style=captions[i]?.style;clip.classList.toggle('own-style',!!style&&Object.keys(style).some(key=>key!=='template'||style[key]!==settings.template));});}
const clock=$('clock');
if(clock){
 clock.title='Click to type a time (for example 1:05.5)';clock.tabIndex=0;clock.setAttribute('role','button');
 const timeInput=create('input',{type:'text',className:'clock-input',hidden:true});timeInput.setAttribute('aria-label','Go to time');clock.after(timeInput);
 const parse=text=>{const parts=String(text).trim().split(':').map(Number);if(!parts.length||parts.some(n=>!Number.isFinite(n)))return null;return parts.reduce((total,n)=>total*60+n,0);};
 const openTime=()=>{timeInput.value=Number(time).toFixed(2);clock.hidden=true;timeInput.hidden=false;timeInput.focus();timeInput.select();};
 const closeTime=go=>{if(timeInput.hidden)return;if(go){const at=parse(timeInput.value);if(at!==null)seek(Math.max(0,Math.min(sourceDuration(),at)));}timeInput.hidden=true;clock.hidden=false;};
 clock.addEventListener('click',openTime);clock.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openTime();}});
 timeInput.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){closeTime(true);clock.focus();}if(e.key==='Escape'){closeTime(false);clock.focus();}});
 timeInput.addEventListener('blur',()=>closeTime(true));
}

// Keep the new controls in step with every path that changes state.
const layoutRenderTimeline=renderTimeline;renderTimeline=function(){layoutRenderTimeline.apply(this,arguments);markOwnStyles();syncSteps();syncScope();};
const layoutUpdateInspector=updateInspector;updateInspector=function(){layoutUpdateInspector.apply(this,arguments);syncNumbers();syncScope();syncSmartFraming();};
const layoutSetInspector=setInspector;setInspector=function(panel){layoutSetInspector(panel);if(panel==='text')syncNumbers();};
const layoutSetPanel=setPanel;setPanel=function(panel){layoutSetPanel(panel);syncSteps();for(const menu of [smartFraming,projectMenu])menu.open=false;};
const layoutSyncWorkspace=syncWorkspace;syncWorkspace=function(){layoutSyncWorkspace.apply(this,arguments);syncSteps();syncNumbers();syncScope();syncSmartFraming();markOwnStyles();};
syncSteps();syncNumbers();syncScope();syncSmartFraming();markOwnStyles();
})();
