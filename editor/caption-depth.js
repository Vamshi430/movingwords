'use strict';
function paintCaptionDepth(){
 for(const [index,card] of [...$('captions').children].entries()){
  const caption=captions[index];if(!caption)continue;
  let button=card.querySelector('.caption-depth');
  if(!button){button=create('button',{className:'caption-depth',textContent:'Behind',title:'Put this caption behind the person'});button.onclick=()=>{
   if(exporting)return;checkpoint();caption.style={...caption.style,behindSubject:!captionBehindSubject(caption)};
   resetVision();setSubjectStatus(visionEnabled()?'Loading…':'Off');paintCaptionDepth();updateInspector();draw();scheduleWorkspaceSave();
  };card.querySelector('.words').after(button);}
  const behind=captionBehindSubject(caption);button.classList.toggle('on',behind);button.setAttribute('aria-pressed',String(behind));button.setAttribute('aria-label',`Caption ${index+1} behind the person`);
 }
}
const beforeDepthTemplates=renderTemplates;renderTemplates=function(){beforeDepthTemplates();paintCaptionDepth();};
paintCaptionDepth();
