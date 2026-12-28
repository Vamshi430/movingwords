'use strict';
// Move existing controls, preserving their listeners and project state.
const contextualInspector=document.querySelector('.inspector');
const captionInspector=create('div',{id:'captionInspector'});
while(contextualInspector.firstChild)captionInspector.append(contextualInspector.firstChild);
contextualInspector.append(captionInspector);
// Each page edits one thing: Captions moves and styles captions only, Media frames the video only.
// The Auto / Text / Video drag choice stays for the other pages.
const mediaInspectorTab=document.querySelector('[data-inspector="transform"]');
const previewTargetTools=document.querySelector('.preview-targets');
let chosenPreviewTarget=previewTarget;
previewTargetTools?.addEventListener('click',()=>{chosenPreviewTarget=previewTarget;});
function usePreviewTarget(value){previewTarget=value;if(previewTargetTools)for(const button of previewTargetTools.children)button.setAttribute('aria-pressed',String(button.textContent.toLowerCase()===value));}
function syncContextInspector(){
 const captionsPage=currentPanel==='captions',mediaPage=currentPanel==='media';
 captionInspector.hidden=!(captionsPage||mediaPage);
 // Media keeps its own transform controls, without the caption navigation.
 captionInspector.querySelector('.inspector-tabs').hidden=!captionsPage;
 if(mediaPage){for(const name of ['templates','text','transform'])$('inspector-'+name).hidden=name!=='transform';}
 if(!captionsPage)$('styleScope').closest('.apply-row').hidden=true;
 if(mediaInspectorTab)mediaInspectorTab.hidden=captionsPage;
 if(captionsPage&&currentInspector==='transform')contextualSetInspector('templates');
 if(previewTargetTools)previewTargetTools.hidden=captionsPage||mediaPage;
 if(captionsPage||mediaPage)usePreviewTarget(captionsPage?'text':'video');else if(previewTarget!==chosenPreviewTarget)usePreviewTarget(chosenPreviewTarget);
 contextualInspector.hidden=!(captionsPage||mediaPage);
 $('editor').classList.toggle('no-inspector',contextualInspector.hidden);
 $('editor').dataset.inspectorContext=captionsPage?'captions':mediaPage?'media':'none';
 requestAnimationFrame(()=>{if(!$('editor').hidden){fitPreviewToPlayground();positionPanelDividers();}});
}
const contextualSetPanel=setPanel;setPanel=function(panel){contextualSetPanel(panel);syncContextInspector();};
const contextualSetInspector=setInspector;setInspector=function(panel){contextualSetInspector(panel);syncContextInspector();};
const contextualSyncWorkspace=syncWorkspace;syncWorkspace=function(){contextualSyncWorkspace();syncContextInspector();};
syncContextInspector();
