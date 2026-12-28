'use strict';
const workspaceSessionKey='wordroom:workspace:v1';
let restoringWorkspace=true,workspaceSaveTimer;
function workspaceView(){return {selection:[...timelineSelection].map(c=>captions.indexOf(c)).filter(i=>i>=0),page:$('editor').hidden?'library':'editor',id:studioId,time,selected,panel:currentPanel,inspector:currentInspector,scope:$('styleScope').value,zoom:$('timelineZoom').value,scroll:$('timelineScroll').scrollLeft,previewTarget};}
function saveRecovery(){
 if(restoringWorkspace)return false;
 try{
  const view=workspaceView();
  // Media/font blobs live in IndexedDB; the synchronous draft only covers edits.
  const recoverable=studioId===persistedProjectId&&sourceFile===persistedMedia&&localFontFile===persistedFont;
  sessionStorage.setItem(workspaceSessionKey,JSON.stringify({...view,state:studioId?JSON.parse(studioSnapshot()):null,recoverable}));
  return recoverable;
 }catch{return false;}
}
function scheduleWorkspaceSave(){
 if(restoringWorkspace)return;
 saveRecovery();clearTimeout(workspaceSaveTimer);
 workspaceSaveTimer=setTimeout(()=>{if(studioId&&!exporting&&(studioSnapshot()!==saveSignature||sourceFile!==persistedMedia||localFontFile!==persistedFont))persistProject();},250);
}
for(const event of ['input','change','click','pointerup','pointercancel','keyup'])document.addEventListener(event,()=>queueMicrotask(scheduleWorkspaceSave));
document.addEventListener('visibilitychange',()=>{if(document.hidden){saveRecovery();if(!restoringWorkspace)persistProject();}});
window.addEventListener('pagehide',saveRecovery);
window.addEventListener('beforeunload',saveRecovery);
const sessionShowEditor=showEditor;showEditor=function(){sessionShowEditor();scheduleWorkspaceSave();};
const sessionShowLibrary=showLibrary;showLibrary=async function(){await sessionShowLibrary();saveRecovery();};$('home').onclick=showLibrary;
// Save the prior project before opening another from the library.
const sessionLoadProject=loadProject;loadProject=async function(record){
 const previous=restoringWorkspace;restoringWorkspace=true;
 try{if(studioId&&studioId!==record.id)await persistProject();await sessionLoadProject(record);}
 finally{restoringWorkspace=previous;}scheduleWorkspaceSave();
};
async function restoreWorkspace(){
 let saved;try{saved=JSON.parse(sessionStorage.getItem(workspaceSessionKey)||'null');}catch{}
 try{
  if(saved?.page==='editor'&&saved.id){
   const record=await dbOperation('readonly',s=>s.get(saved.id));
   if(record){
    if(saved.recoverable&&saved.state){record.state=saved.state;record.title=saved.state.title;}
    await loadProject(record);
    if(['media','captions','cuts'].includes(saved.panel))setPanel(saved.panel);
    if(['templates','text','transform'].includes(saved.inspector))setInspector(saved.inspector);
    $('styleScope').value=saved.scope==='selected'?'selected':'all';selected=Math.max(0,Math.min(captions.length-1,Number(saved.selected)||0));
    timelineSelection=new Set((Array.isArray(saved.selection)?saved.selection:[]).filter(i=>Number.isInteger(i)&&captions[i]).map(i=>captions[i]));
    $('timelineZoom').value=Math.max(.01,Math.min(300,Number(saved.zoom)||85));previewTarget=['auto','text','video'].includes(saved.previewTarget)?saved.previewTarget:'auto';
    for(const button of targetTools.children)button.setAttribute('aria-pressed',String(button.textContent.toLowerCase()===previewTarget));
    seek(Math.max(0,Math.min(sourceDuration(),Number(saved.time)||0)));renderCaptions();updateInspector();
    requestAnimationFrame(()=>{$('timelineScroll').scrollLeft=Number(saved.scroll)||0;fitPreviewToPlayground();});
    // Persist a draft recovered from an immediate refresh into IndexedDB too.
    await persistProject();return;
   }
  }
  await showLibrary();
 }catch{await showLibrary();status('Could not restore the editor. Open your saved project.');}
 finally{restoringWorkspace=false;saveRecovery();requestAnimationFrame(()=>{if(!$('editor').hidden){fitPreviewToPlayground();draw();}document.documentElement.classList.remove('restoring-editor');});}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',restoreWorkspace,{once:true});else restoreWorkspace();
