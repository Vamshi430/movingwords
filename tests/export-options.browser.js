async () => {
 const record=(await dbOperation('readonly',s=>s.getAll()))[0];if(record)await loadProject(record);const originalMedia=sourceFile;
 const saved=studioSnapshot(),id=studioId,oldDownload=download,choice={...exportChoice};studioId=null;
 const result={};
 try{
 captions=[{start:0,end:1,words:[{text:'Hello',start:0,end:.5},{text:'world',start:.5,end:1,highlight:true}]}];
 Object.assign(settings,{clipOffset:0,clipIn:0,clipOut:0,captionDelay:0,aspect:'portrait'});trimRange={start:0,end:1};cutRanges=[];syncWorkspace();
 const oldSize=[canvas.width,canvas.height];
 exportChoice.resolution=2160;result.fourK=exportSize().width===2160&&exportSize().height===3840;
 settings.aspect='landscape';result.landscape=exportSize().width===3840&&exportSize().height===2160;settings.aspect='portrait';
 exportChoice.resolution=720;exportChoice.fps=30;
 // The exporter picks MP4 (H.264 + AAC) when it can and WebM (VP9 + Opus) otherwise; WebM can be forced.
 result.formats={auto:(await previewFrameFormat()).container};$('exportContainer').value='webm';result.formats.webm=(await previewFrameFormat()).container;
 result.noRenderingChoice=!document.getElementById('exportEngine')&&![...document.querySelectorAll('#exportDialog label')].some(l=>/Rendering/.test(l.textContent));
 for(const color of ['#00ff00','#0000ff']){
  $('exportFormat').value='captions';exportChoice.chroma=color;let blob,name;
  download=(b,n)=>{blob=b;name=n;};await exportVideo();if(!blob)throw Error($('exportStatus').textContent);
  const v=document.createElement('video'),url=URL.createObjectURL(blob);v.src=url;
  await new Promise((resolve,reject)=>{v.onloadeddata=resolve;v.onerror=reject;});
  await new Promise(resolve=>{v.onseeked=resolve;v.currentTime=.3;});
  const capture=document.createElement('canvas');capture.width=v.videoWidth;capture.height=v.videoHeight;const c=capture.getContext('2d');c.drawImage(v,0,0);
  const pixel=[...c.getImageData(10,10,1,1).data];
  const mark=c.getImageData(capture.width-220,capture.height-70,210,60).data;
  let white=0;for(let i=0;i<mark.length;i+=4)if(mark[i]>200&&mark[i+1]>200&&mark[i+2]>200)white++;
  if(white)throw Error('Export corner has '+white+' watermark-like pixels');
  result[color]={bytes:blob.size,name,width:v.videoWidth,height:v.videoHeight,background:pixel,cleanCorner:white===0,restoredCanvas:canvas.width===oldSize[0]&&canvas.height===oldSize[1]};
  URL.revokeObjectURL(url);
 }
 $('exportContainer').value='mp4';result.formats.mp4=await previewFrameFormat().then(f=>f.container,()=>null);
 if(result.formats.mp4){
  $('exportFormat').value='video';exportChoice.fps=60;let blob,name;download=(b,n)=>{blob=b;name=n;};await exportVideo();
  if(!blob)throw Error($('exportStatus').textContent);
  const v=document.createElement('video'),url=URL.createObjectURL(blob);v.src=url;await new Promise((resolve,reject)=>{v.onloadeddata=resolve;v.onerror=reject;});
  result.mp4={bytes:blob.size,name,width:v.videoWidth,height:v.videoHeight};URL.revokeObjectURL(url);
 }
 }finally{download=oldDownload;Object.assign(exportChoice,choice);restoreSnapshot(saved);studioId=id;saveSignature=saved;seek(0);$('exportFormat').value='video';$('exportContainer').value='auto';updateExportOptions();}
 $('export').click();return result;
}
