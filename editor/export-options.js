'use strict';
const exportChoice={resolution:1080,fps:30,quality:'medium',chroma:'#00ff00'};
let preparingExport=false;
function exportSize(){
 const ratio=settings.aspect==='original'&&video.videoWidth?video.videoWidth/video.videoHeight:({portrait:9/16,landscape:16/9,square:1,feed:4/5}[settings.aspect]||9/16);
 const edge=exportChoice.resolution,even=n=>Math.round(n/2)*2;
 return ratio>=1?{width:even(edge*ratio),height:edge}:{width:edge,height:even(edge/ratio)};
}
function chooseButtons(selector,attribute,value){
 document.querySelectorAll(selector).forEach(button=>{const chosen=button.getAttribute(attribute)===String(value);button.classList.toggle('active',chosen);button.setAttribute('aria-pressed',String(chosen));});
}
function updateExportOptions(){
 const kind=$('exportFormat').value,isVideo=kind==='video'||kind==='captions',size=exportSize();
 $('videoExportOptions').hidden=!isVideo;$('chromaOptions').hidden=kind!=='captions';
 $('exportSummary').textContent=outputDuration().toFixed(1)+'s · '+(isVideo?'Checking…':'SRT');
 $('exportDimensions').textContent=isVideo?size.width+' × '+size.height+' / '+exportChoice.fps:'';
 $('startExport').textContent=isVideo?'Export '+(exportChoice.resolution===2160?'4K':exportChoice.resolution===1440?'2K':exportChoice.resolution+'p'):'Export SRT';
 $('startExport').disabled=false;
 $('exportStatus').textContent='';
}
for(const button of document.querySelectorAll('[data-export-kind]'))button.onclick=()=>{$('exportFormat').value=button.dataset.exportKind;chooseButtons('[data-export-kind]','data-export-kind',button.dataset.exportKind);updateExportOptions();};
for(const [attribute,key] of [['resolution','resolution'],['fps','fps'],['quality','quality'],['chroma','chroma']]){
 for(const button of document.querySelectorAll('[data-'+attribute+']'))button.onclick=()=>{exportChoice[key]=['resolution','fps'].includes(key)?Number(button.dataset[attribute]):button.dataset[attribute];chooseButtons('[data-'+attribute+']','data-'+attribute,exportChoice[key]);updateExportOptions();};
}
$('exportContainer').onchange=updateExportOptions;
$('export').onclick=()=>{
 if(exporting||preparingExport)return;
 $('exportStatus').textContent='';$('exportProgress').hidden=true;updateExportOptions();$('exportDialog').showModal();
};
