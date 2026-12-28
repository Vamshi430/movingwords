'use strict';
const exportChoice={resolution:1080,fps:30,quality:'medium',chroma:'#00ff00'};
let exportRenderOptions=null,preparingExport=false;
function getExportMime(){
 if(!window.MediaRecorder)return null;
 const choice=$('exportContainer').value,mp4=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4'],webm=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];
 return (choice==='mp4'?mp4:choice==='webm'?webm:[...mp4,...webm]).find(m=>MediaRecorder.isTypeSupported(m))||null;
}
function exportSize(){
 const ratio=settings.aspect==='original'&&video.videoWidth?video.videoWidth/video.videoHeight:({portrait:9/16,landscape:16/9,square:1,feed:4/5}[settings.aspect]||9/16);
 const edge=exportChoice.resolution,even=n=>Math.round(n/2)*2;
 return ratio>=1?{width:even(edge*ratio),height:edge}:{width:edge,height:even(edge/ratio)};
}
function chooseButtons(selector,attribute,value){
 document.querySelectorAll(selector).forEach(button=>{const chosen=button.getAttribute(attribute)===String(value);button.classList.toggle('active',chosen);button.setAttribute('aria-pressed',String(chosen));});
}
function updateExportOptions(){
 const kind=$('exportFormat').value,isVideo=kind==='video'||kind==='captions',size=exportSize(),mime=getExportMime();
 $('videoExportOptions').hidden=!isVideo;$('chromaOptions').hidden=kind!=='captions';
 $('exportSummary').textContent=outputDuration().toFixed(1)+'s · '+(isVideo?(mime?.includes('mp4')?'MP4':mime?'WebM':'Unsupported'):'SRT');
 $('exportDimensions').textContent=isVideo?size.width+' × '+size.height+' / '+exportChoice.fps:'';
 $('startExport').textContent=isVideo?'Export '+(exportChoice.resolution===2160?'4K':exportChoice.resolution===1440?'2K':exportChoice.resolution+'p'):'Export SRT';
 $('startExport').disabled=isVideo&&!mime;
 $('exportStatus').textContent=isVideo&&!mime?'Format unavailable in this browser':'';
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
const exportDraw=draw;
draw=function(){
 if(!exportRenderOptions){exportDraw();return;}
 const visible=settings.mediaVisible,background=settings.background;
 try{
  if(exportRenderOptions.captionsOnly){settings.mediaVisible=false;settings.background=exportRenderOptions.chroma;}
  exportDraw();
 }finally{settings.mediaVisible=visible;settings.background=background;}
};
const configuredExportVideo=exportVideo;
exportVideo=async function(){
 if(exporting||preparingExport)return;
 preparingExport=true;
 const controls=[...document.querySelectorAll('button,input,select,textarea')].map(el=>[el,el.disabled]);controls.forEach(([el])=>el.disabled=true);$('exportStatus').textContent='Preparing…';
 const size=exportSize(),previous={width:canvas.width,height:canvas.height};
 exportRenderOptions={...exportChoice,captionsOnly:$('exportFormat').value==='captions',bitrate:Math.round(size.width*size.height*exportChoice.fps*({low:.055,medium:.10,high:.18}[exportChoice.quality]))};
 canvas.width=size.width;canvas.height=size.height;
 try{await configuredExportVideo();}
 finally{exportRenderOptions=null;preparingExport=false;canvas.width=previous.width;canvas.height=previous.height;controls.forEach(([el,disabled])=>el.disabled=disabled);updateWordCount();updateHistory();draw();}
};
