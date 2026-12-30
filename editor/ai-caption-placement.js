'use strict';
// Keyword inference is paid only on Generate; layout, masking and edits run locally.
let captionPlacementBusy=false,captionPlacementDraft=null;
const placementBox=create('div',{className:'ai-caption-placement'});
placementBox.innerHTML='<div class="sectionhead"><h3>AI placement</h3></div><button id="generatePlacement" class="wide" title="Sends caption text and timing to Sarvam">Generate · uses credits</button><button id="applyPlacement" class="wide" hidden>Apply placement</button><span id="placementStatus" role="status" aria-live="polite"></span>';
placementBox.querySelector('.sectionhead').after(sarvamKeyHelp());updateSarvamKeyUI();
$('panel-captions').insertBefore(placementBox,$('panel-captions').querySelector('.caption-sync'));
function captionPlacementSignature(){return JSON.stringify([studioId,sourceFile?.name,sourceDuration(),captions]);}
function captionPlacementInput(){
 const words=[],refs=[];const duration=sourceDuration();
 captions.forEach((c,ci)=>c.words.forEach((w,wi)=>{
  const start=Math.max(0,c.start,Number.isFinite(w.start)?w.start:c.start+(c.end-c.start)*wi/c.words.length),end=Math.min(duration,c.end,Number.isFinite(w.end)?w.end:c.start+(c.end-c.start)*(wi+1)/c.words.length);
  if(end<=start||!w.text?.trim())return;
  const id='w'+words.length;words.push({id,text:w.text,start,end});refs.push({id,ci,wi});
 }));words.sort((a,b)=>a.start-b.start);return {words,refs,duration};
}
function splitPlacementCaptions(original,refs,keywords){
 const chosen=new Set(keywords),byCaption=new Map();
 for(const ref of refs)if(chosen.has(ref.id)){if(!byCaption.has(ref.ci))byCaption.set(ref.ci,new Set());byCaption.get(ref.ci).add(ref.wi);}
 return original.flatMap((source,ci)=>{
  const hits=byCaption.get(ci),c=structuredClone(source);
  if(c.aiPlacement&&!c.aiPlacement.manual&&c.aiPlacement.baseStyle)c.style={...c.aiPlacement.baseStyle};
  if(!hits?.size){c.aiPlacement={keyword:false,manual:!!c.aiPlacement?.manual};return [c];}
  const groups=[];let group=[];
  c.words.forEach((word,i)=>{const w={...word,start:Number.isFinite(word.start)?word.start:c.start+(c.end-c.start)*i/c.words.length,end:Number.isFinite(word.end)?word.end:c.start+(c.end-c.start)*(i+1)/c.words.length};
   if(hits.has(i)){if(group.length)groups.push({words:group,keyword:false});group=[];groups.push({words:[w],keyword:true});}else group.push(w);
  });if(group.length)groups.push({words:group,keyword:false});
  return groups.map((g,i)=>{
   const next={...c,words:g.words,start:i===0?c.start:Math.max(c.start,g.words[0].start),end:i===groups.length-1?c.end:Math.max(c.start,groups[i+1].words[0].start)};
   // Keep an attached sound at its original anchor exactly once.
   if(i)delete next.sfx;
   next.aiPlacement={keyword:g.keyword,manual:false,baseStyle:{...c.style}};
   next.style={...c.style,behindSubject:g.keyword};
   if(g.keyword)Object.assign(next.style,{textX:50,position:30,textScale:1.8,textRotation:0});
   return next;
  });
 });
}
async function generateCaptionPlacement(){
 if(captionPlacementBusy||exporting)return;
 const signature=captionPlacementSignature(),input=captionPlacementInput();
 if(input.words.length<3){$('placementStatus').textContent='Add at least three caption words.';return;}
 captionPlacementBusy=true;$('generatePlacement').disabled=true;$('generatePlacement').textContent='Analyzing…';$('placementStatus').classList.add('working');$('placementStatus').textContent='Finding keywords…';$('applyPlacement').hidden=true;
 try{
  if(!await ensureSarvamKey('AI placement needs a Sarvam key. Watch the video to get one for free, then paste it here.'))throw Error('Add your Sarvam key to use AI placement.');
  let result;try{result=await sarvamPlacement(input.words,input.duration);}catch(error){throw Error((error.message||'Placement failed.')+' Existing captions are unchanged.');}
  const ids=new Set(input.words.map(w=>w.id));
  if(!Array.isArray(result.keywords)||result.keywords.length>Math.ceil(input.words.length*.2)||result.keywords.some(id=>!ids.has(id)))throw Error('Invalid keyword plan. Existing captions are unchanged.');
  if(exporting||signature!==captionPlacementSignature())throw Error('Captions changed. Generate again.');
  captionPlacementDraft={signature,refs:input.refs,keywords:result.keywords};$('applyPlacement').hidden=false;$('placementStatus').textContent=result.keywords.length+' keywords ready';
 }catch(error){$('placementStatus').textContent=error.message;}
 finally{captionPlacementBusy=false;$('generatePlacement').disabled=false;$('generatePlacement').textContent='Generate · uses credits';$('placementStatus').classList.remove('working');}
}
function applyCaptionPlacement(){
 const draft=captionPlacementDraft;if(exporting||!draft)return;
 if(draft.signature!==captionPlacementSignature()){$('placementStatus').textContent='Captions changed. Generate again.';$('applyPlacement').hidden=true;return;}
 checkpoint();captions=splitPlacementCaptions(captions,draft.refs,draft.keywords);settings.safeCaptions=true;selected=0;clearTimelineSelection();$('styleScope').value='selected';
 resetVision();renderCaptions();updateInspector();draw();saveRecovery();scheduleWorkspaceSave();$('applyPlacement').hidden=true;$('placementStatus').textContent='Applied · drag any caption to move';captionPlacementDraft=null;
}
$('generatePlacement').onclick=generateCaptionPlacement;$('applyPlacement').onclick=applyCaptionPlacement;
// Shared by preview, hit testing, dragging and exported frames.
function aiCaptionPlacementStyle(W,H,caption,style,face,p){
 if(!caption.aiPlacement?.keyword||caption.aiPlacement.manual||!style.behindSubject||!face||!p)return style;
 const f=transformedFaceBox(face,p);
 return {...style,textX:(f.left+f.right)/2/W*100,position:(f.top+(f.bottom-f.top)*.1)/H*100};
}
function captionRenderPlacement(W,H,caption,style,face,p){
 const placed=aiCaptionPlacementStyle(W,H,caption,style,face,p);
 // Styles made to sit behind the person (Behind You) overlap the head on purpose, and styles placed beside the face
 // (Small Big Small, Side Block) are already placed from it, so neither is moved off the face again; both stay in frame.
 const spec=typeof referenceSpec==='function'?referenceSpec(style):null,placedFromFace=(spec?.behindSubject&&captionBehindSubject(caption))||(spec?.besideFace&&!caption.aiPlacement);
 return safeCaptionPlacement(W,H,caption,placed,(caption.aiPlacement?.keyword&&style.behindSubject)||placedFromFace?null:face,p);
}
const placementSetStyle=setStyle;
setStyle=function(key,value){
 if(captions[selected]?.aiPlacement&&['textX','position','textScale','textRotation'].includes(key)){
  const c=captions[selected];
  if(!c.aiPlacement.manual){
   const image=videoURL&&video.readyState>=2?video:null,subject=previewSubjectResult(),p=image?mediaPlacement(canvas.width,canvas.height,image,subject?.box):null;
   const current=captionRenderPlacement(canvas.width,canvas.height,c,{...settings,...c.style},subject?.box,p).style;
   c.style={...c.style,textX:current.textX,position:current.position};
  }
  c.aiPlacement.manual=true;c.style={...c.style,[key]:value};renderTemplates();return;
 }
 return placementSetStyle(key,value);
};

function paintPlacementCards(){
 for(const [i,card] of [...$('captions').children].entries()){
  const c=captions[i];if(!c?.aiPlacement)continue;
  let button=card.querySelector('.placement-reset');
  if(!button){button=create('button',{className:'placement-reset text-button'});card.append(button);
   button.onclick=()=>{if(exporting)return;checkpoint();selected=i;c.aiPlacement.manual=false;c.style={...c.style,textX:50,position:c.aiPlacement.keyword?30:settings.position};resetVision();renderCaptions();draw();scheduleWorkspaceSave();};
  }
  button.textContent=c.aiPlacement.manual?'Auto position':c.aiPlacement.keyword?'AI · Keyword':'AI · Safe position';button.title='Restore automatic placement for this caption';
 }
}
const placementRenderTemplates=renderTemplates;renderTemplates=function(){placementRenderTemplates();paintPlacementCards();};
