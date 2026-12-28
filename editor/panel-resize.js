'use strict';
const panelSizeKey='wordroom:panel-sizes:v1';let panelSizes={},panelResizeDrag=null,panelResizeFrame=0;
try{panelSizes=JSON.parse(localStorage.getItem(panelSizeKey)||'{}')||{};}catch{}
const resizeEditor=$('editor');
function panelResizeMode(){return innerWidth<=620?'mobile':innerWidth<1000?(reelViewEnabled&&innerWidth>=760?'reel-tablet':'standard-tablet'):(reelViewEnabled?'reel':'standard');}
function resizeColumns(values,total,mins){const free=Math.max(0,total-mins.reduce((a,b)=>a+b,0)),weights=values.map((n,i)=>Math.max(0,n-mins[i])),sum=weights.reduce((a,b)=>a+b,0);return mins.map((min,i)=>min+free*(sum?weights[i]/sum:1/mins.length));}
function panelColumnMins(){return panelResizeMode()==='reel-tablet'?[260,260]:panelResizeMode()==='reel'?[220,240,260]:[220,260,240];}
function panelGrid(){const style=getComputedStyle(resizeEditor);return {cols:style.gridTemplateColumns.split(' ').map(parseFloat),rows:style.gridTemplateRows.split(' ').map(parseFloat)};}
// The editor's padding and the gaps between panels (panels are frames with space around them): sizes are shared out
// over what is left, and a handle sits in the middle of its gap.
function editorBox(){const s=getComputedStyle(resizeEditor),n=v=>parseFloat(v)||0;return {padL:n(s.paddingLeft),padX:n(s.paddingLeft)+n(s.paddingRight),padY:n(s.paddingTop)+n(s.paddingBottom),colGap:n(s.columnGap),rowGap:n(s.rowGap)};}
function panelInnerWidth(count){const b=editorBox();return resizeEditor.clientWidth-b.padX-b.colGap*Math.max(0,count-1);}
function panelInnerHeight(count){const b=editorBox();return resizeEditor.clientHeight-b.padY-b.rowGap*Math.max(0,count-1);}
function refreshResizedPreview(){cancelAnimationFrame(panelResizeFrame);panelResizeFrame=requestAnimationFrame(()=>{fitPreviewToPlayground();renderTimeline();positionPanelDividers();});}
function applyPanelSizes(){
 if(panelResizeDrag||resizeEditor.hidden)return;resizeEditor.style.gridTemplateColumns='';resizeEditor.style.gridTemplateRows='';
 const mode=panelResizeMode(),saved=panelSizes[mode]||{},grid=panelGrid(),width=panelInnerWidth(grid.cols.length);
 if(mode==='standard-tablet'){positionPanelDividers();return;}
 if(mode==='mobile'){
  const preview=Math.max(260,Math.min(innerHeight*1.2,Number(saved.preview)||innerHeight-105)),timeline=Math.max(160,Math.min(500,Number(saved.timeline)||235));
  resizeEditor.style.gridTemplateRows=`43px ${preview}px auto ${timeline}px auto`;
 }else{
  if(Array.isArray(saved.cols)&&saved.cols.length===grid.cols.length&&saved.cols.every(n=>Number.isFinite(n)&&n>0))resizeEditor.style.gridTemplateColumns=resizeColumns(saved.cols.map(n=>n*width),width,panelColumnMins()).map(n=>n+'px').join(' ');
  const rail=grid.rows[0]||45,available=panelInnerHeight(mode==='reel-tablet'?4:3)-rail,minUpper=mode==='reel-tablet'?280:200;
  const height=Math.max(160,Math.min(Math.max(160,available-minUpper),Number(saved.timeline)|| (mode==='reel-tablet'?220:242)));
  if(mode==='reel-tablet'){const upper=Math.max(0,available-height),ratio=Math.max(.25,Math.min(.75,Number(saved.split)||.5));resizeEditor.style.gridTemplateRows=`${rail}px ${upper*ratio}px ${upper*(1-ratio)}px ${height}px`;}
  else resizeEditor.style.gridTemplateRows=`${rail}px minmax(0,1fr) ${height}px`;
 }
 refreshResizedPreview();positionPanelDividers();
}
const panelDividers=[];
function makePanelDivider(name,axis,kind,index=0){const el=create('div',{className:'panel-divider '+axis,tabIndex:0,title:name+' · Drag to resize · Double-click to reset'});el.setAttribute('role','separator');el.setAttribute('aria-label',name);el.setAttribute('aria-orientation',axis==='x'?'vertical':'horizontal');el.dataset.kind=kind;el.dataset.index=index;el.onpointerdown=e=>startPanelResize(e,el);el.ondblclick=()=>{const mode=panelResizeMode();if(kind==='columns')delete (panelSizes[mode]||{}).cols;else if(kind==='split')delete (panelSizes[mode]||{}).split;else delete (panelSizes[mode]||{})[kind];savePanelSizes();applyPanelSizes();};el.onkeydown=e=>{const keys=axis==='x'?['ArrowLeft','ArrowRight']:['ArrowUp','ArrowDown'];if(!keys.includes(e.key))return;e.preventDefault();const state=capturePanelResize(el);updatePanelResize(state,(e.key===keys[0]?-1:1)*(e.shiftKey?40:10));savePanelSizes();};resizeEditor.append(el);panelDividers.push(el);return el;}
makePanelDivider('Media panel width','x','columns',0);makePanelDivider('Preview panel width','x','columns',1);makePanelDivider('Timeline height','y','timeline');makePanelDivider('Preview height','y','preview');makePanelDivider('Editing panel heights','y','split');
function positionPanelDividers(){
 const mode=panelResizeMode(),editorRect=resizeEditor.getBoundingClientRect(),rail=document.querySelector('.rail').getBoundingClientRect(),stage=document.querySelector('.stage').getBoundingClientRect(),timelineRect=timeline.getBoundingClientRect(),source=document.querySelector('.source-panel').getBoundingClientRect(),grid=panelGrid();
 for(const el of panelDividers){el.hidden=true;if(resizeEditor.hidden||mode==='standard-tablet')continue;const kind=el.dataset.kind,index=Number(el.dataset.index);let left,top,width,height;
  const box=editorBox();
  if(kind==='columns'&&mode!=='mobile'&&(mode!=='reel-tablet'||index===0)){left=box.padL+grid.cols.slice(0,index+1).reduce((a,b)=>a+b,0)+box.colGap*index+box.colGap/2-4;top=rail.bottom-editorRect.top;width=8;height=((mode==='reel'&&index===1)||mode==='reel-tablet'?editorRect.bottom:timelineRect.top)-rail.bottom;el.setAttribute('aria-valuenow',String(Math.round(grid.cols[index])));}
  else if(kind==='timeline'){left=timelineRect.left-editorRect.left;top=timelineRect.top-editorRect.top-box.rowGap/2-4;width=timelineRect.width;height=8;el.setAttribute('aria-valuenow',String(Math.round(timelineRect.height)));}
  else if(kind==='preview'&&mode==='mobile'){left=0;top=stage.bottom-editorRect.top+box.rowGap/2-4;width=stage.width;height=8;el.setAttribute('aria-valuenow',String(Math.round(stage.height)));}
  else if(kind==='split'&&mode==='reel-tablet'){left=0;top=source.bottom-editorRect.top+box.rowGap/2-4;width=source.width;height=8;el.setAttribute('aria-valuenow',String(Math.round(source.height)));}
  else continue;
  el.hidden=false;Object.assign(el.style,{left:left+'px',top:top+'px',width:width+'px',height:Math.max(8,height)+'px'});
 }
}
function capturePanelResize(el){const grid=panelGrid();return {el,kind:el.dataset.kind,index:Number(el.dataset.index),mode:panelResizeMode(),grid,prefs:structuredClone(panelSizes),width:panelInnerWidth(grid.cols.length)};}
function updatePanelResize(state,delta){const {kind,index,mode,grid,width}=state;const prefs=panelSizes[mode]||={};
 if(kind==='columns'){const cols=grid.cols.slice(),mins=panelColumnMins(),pair=cols[index]+cols[index+1];cols[index]=Math.max(mins[index],Math.min(pair-mins[index+1],cols[index]+delta));cols[index+1]=pair-cols[index];resizeEditor.style.gridTemplateColumns=cols.map(n=>n+'px').join(' ');prefs.cols=cols.map(n=>n/width);}
 else if(mode==='mobile'){if(kind==='preview')prefs.preview=Math.max(260,Math.min(innerHeight*1.2,grid.rows[1]+delta));else prefs.timeline=Math.max(160,Math.min(500,grid.rows[3]-delta));resizeEditor.style.gridTemplateRows=`43px ${prefs.preview||grid.rows[1]}px auto ${prefs.timeline||grid.rows[3]}px auto`;}
 else{const available=panelInnerHeight(grid.rows.length)-grid.rows[0];if(kind==='timeline')prefs.timeline=Math.max(160,Math.min(available-(mode==='reel-tablet'?280:200),grid.rows.at(-1)-delta));if(mode==='reel-tablet'){const upper=available-(prefs.timeline||grid.rows.at(-1));if(kind==='split')prefs.split=Math.max(.25,Math.min(.75,(grid.rows[1]+delta)/upper));const ratio=prefs.split||grid.rows[1]/(grid.rows[1]+grid.rows[2]);resizeEditor.style.gridTemplateRows=`${grid.rows[0]}px ${upper*ratio}px ${upper*(1-ratio)}px ${prefs.timeline||grid.rows.at(-1)}px`;}else resizeEditor.style.gridTemplateRows=`${grid.rows[0]}px minmax(0,1fr) ${prefs.timeline}px`;}
 refreshResizedPreview();
}
function savePanelSizes(){try{localStorage.setItem(panelSizeKey,JSON.stringify(panelSizes));}catch{}}
function startPanelResize(e,el){if(e.button!==0||exporting)return;e.preventDefault();e.stopPropagation();const state=capturePanelResize(el),origin=el.classList.contains('x')?e.clientX:e.clientY;el.setPointerCapture(e.pointerId);el.focus({preventScroll:true});document.body.classList.add(el.classList.contains('x')?'resizing-columns':'resizing-rows');
 const end=cancel=>{if(!panelResizeDrag)return;panelResizeDrag=null;el.onpointermove=null;el.onpointerup=null;el.onpointercancel=null;el.onlostpointercapture=null;try{el.releasePointerCapture(e.pointerId);}catch{}document.body.classList.remove('resizing-columns','resizing-rows');if(cancel){panelSizes=state.prefs;applyPanelSizes();}else savePanelSizes();};
 panelResizeDrag={end};el.onpointermove=event=>updatePanelResize(state,(el.classList.contains('x')?event.clientX:event.clientY)-origin);el.onpointerup=()=>end(false);el.onpointercancel=()=>end(true);el.onlostpointercapture=()=>end(false);
}
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&panelResizeDrag){e.preventDefault();e.stopImmediatePropagation();panelResizeDrag.end(true);}},true);
window.addEventListener('blur',()=>panelResizeDrag?.end(false));window.addEventListener('resize',()=>{panelResizeDrag?.end(false);applyPanelSizes();});
const layoutBeforeResize=applyEditorLayout;applyEditorLayout=function(){panelResizeDrag?.end(false);layoutBeforeResize();applyPanelSizes();};
const panelLayoutObserver=new ResizeObserver(positionPanelDividers);for(const el of [resizeEditor,document.querySelector('.stage'),timeline])panelLayoutObserver.observe(el);
applyPanelSizes();

const showBeforePanelResize=showEditor;showEditor=function(){showBeforePanelResize();applyPanelSizes();};
