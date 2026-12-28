'use strict';
const reelViewButton=create('button',{id:'reelView',textContent:'Reel view',title:'Preview on the right · Editing panels on the left'});reelViewButton.setAttribute('aria-pressed','false');document.querySelector('.stagehead>div').prepend(reelViewButton);
let reelViewEnabled=false;try{reelViewEnabled=localStorage.getItem('wordroom:reel-view')==='true';}catch{}
function applyEditorLayout(){
 $('editor').classList.toggle('reel-view',reelViewEnabled);reelViewButton.setAttribute('aria-pressed',String(reelViewEnabled));
 requestAnimationFrame(()=>{if(!$('editor').hidden){fitPreviewToPlayground();renderTimeline();draw();}});
}
reelViewButton.onclick=()=>{reelViewEnabled=!reelViewEnabled;try{localStorage.setItem('wordroom:reel-view',String(reelViewEnabled));}catch{}applyEditorLayout();};
applyEditorLayout();
