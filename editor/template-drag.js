'use strict';
// Drag a style tile onto a caption. Dropping on a caption that is part of a multi-selection styles every selected
// caption; dropping anywhere else styles only that caption. Independent of the All/Selected switch.
const templateDragType='application/x-movingwords-template';
let draggedTemplate=null,templateDropTargets=[];
function clearTemplateDrop(){for(const element of templateDropTargets)element.classList.remove('template-drop-target');templateDropTargets=[];}
function captionDropTarget(node){
 const element=node?.closest?.('#captions > .caption, #captionTrack > .caption-clip');
 if(!element)return null;
 const index=[...element.parentElement.children].indexOf(element);
 return captions[index]?{element,index,caption:captions[index]}:null;
}
// The captions a drop on captions[index] styles: the whole selection when the target is one of several selected.
function templateDropCaptions(index){
 const caption=captions[index];if(!caption)return [];
 return timelineSelection.size>1&&timelineSelection.has(caption)?captions.filter(c=>timelineSelection.has(c)):[caption];
}
function captionElements(caption){const i=captions.indexOf(caption);return [$('captions').children[i],$('captionTrack').children[i]].filter(Boolean);}
function applyDroppedTemplate(id,index){
 if(exporting||!captions[index])return false;
 const spec=id.startsWith('ref:')?referenceCatalogue.byId.get(id.slice(4)):null;
 const legacy=!spec&&legacyTemplateList.find(p=>p[0]===id);
 if(!spec&&!legacy)return false;
 const targets=templateDropCaptions(index);
 checkpoint();
 for(const caption of targets){
  const values=spec?templateDefaults(spec):originalStyleValues(id,activeStyleForDrop(caption).animation,activeStyleForDrop(caption).textColor);
  caption.style={...caption.style,...values};
 }
 selected=index;if(targets.length===1){selectionAnchor=index;timelineSelection=new Set(targets);}
 $('styleScope').value='selected';
 updateInspector();renderTemplates();paintTimelineSelection();draw();saveRecovery();
 if(spec)ensureTemplateFonts(spec).then(()=>draw());
 status((spec?.name||legacy[1])+' applied'+(targets.length>1?` to ${targets.length} captions`:''));return true;
}
function activeStyleForDrop(caption){return {...settings,...caption.style};}

// The dragged tile follows the cursor and shrinks as it leaves the gallery, then sits small beside the cursor
// with a label that says what a drop will do. The browser's own fixed-size drag image is hidden.
const templateGhost=create('div',{className:'template-drag-ghost',hidden:true,ariaHidden:'true'});
templateGhost.innerHTML='<div class="tdg-card"></div><span class="tdg-badge" hidden></span>';
const blankDragImage=new Image(1,1);blankDragImage.src='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
($('editor')||document.body).append(templateGhost);
const templateGhostState={start:{x:0,y:0},grab:{x:0,y:0},width:0,height:0};
function startTemplateGhost(card,e){
 const r=card.getBoundingClientRect(),copy=card.cloneNode(true),box=templateGhost.querySelector('.tdg-card');
 copy.removeAttribute('id');copy.classList.remove('active');
 // Draw the style's settled frame: the tile itself may be mid-animation (blank) when the drag starts.
 const id=card.dataset.templateId,spec=id.startsWith('ref:')?referenceCatalogue.byId.get(id.slice(4)):null,legacy=!spec&&legacyTemplateList.find(p=>p[0]===id),canvas=copy.querySelector('canvas');
 if(canvas&&(spec||legacy)){const tile={canvas,spec,legacy};drawTemplateTile(tile);if(spec)ensureTemplateFonts(spec).then(()=>{if(canvas.isConnected)drawTemplateTile(tile);});}
 box.replaceChildren(copy);Object.assign(box.style,{width:r.width+'px',height:r.height+'px'});
 Object.assign(templateGhostState,{start:{x:e.clientX,y:e.clientY},grab:{x:e.clientX-r.left,y:e.clientY-r.top},width:r.width,height:r.height});
 templateGhost.hidden=false;moveTemplateGhost(e.clientX,e.clientY,null);
}
function moveTemplateGhost(x,y,targets){
 if(templateGhost.hidden||(!x&&!y))return;
 const g=templateGhostState,distance=Math.hypot(x-g.start.x,y-g.start.y),small=.42;
 const scale=targets?small:Math.max(small,1-distance/280),t=(1-scale)/(1-small);
 // Full size: the grab point stays under the cursor. Small: the tile sits above and left of the cursor.
 const left=-g.grab.x*(1-t)+(-g.width*scale-10)*t,top=-g.grab.y*(1-t)+(-g.height*scale-10)*t;
 templateGhost.style.transform=`translate(${x}px,${y}px)`;
 templateGhost.querySelector('.tdg-card').style.transform=`translate(${left}px,${top}px) scale(${scale})`;
 const badge=templateGhost.querySelector('.tdg-badge');
 badge.textContent=targets?(targets.length>1?`Apply to ${targets.length} captions`:'Apply to this caption'):'Drop on a caption';
 badge.hidden=!targets&&distance<60;badge.classList.toggle('ready',!!targets);
}
function endTemplateGhost(){templateGhost.hidden=true;templateGhost.querySelector('.tdg-card').replaceChildren();}

$('templates').addEventListener('dragstart',e=>{
 const card=e.target.closest('[data-template-id]');if(!card||exporting||!e.dataTransfer){e.preventDefault();return;}
 draggedTemplate=card.dataset.templateId;e.dataTransfer.setData(templateDragType,draggedTemplate);e.dataTransfer.effectAllowed='copy';
 e.dataTransfer.setDragImage?.(blankDragImage,0,0);startTemplateGhost(card,e);
});
// Entering a caption and hovering it both update the highlight and the label, so feedback shows at once.
function templateDragOver(e){
 if(!draggedTemplate||exporting)return;
 if(templateGhost.querySelector('.tdg-card').firstChild)templateGhost.hidden=false;
 const target=captionDropTarget(e.target),targets=target?templateDropCaptions(target.index):null;clearTemplateDrop();
 moveTemplateGhost(e.clientX,e.clientY,targets);
 if(!target)return;
 e.preventDefault();e.dataTransfer.dropEffect='copy';
 templateDropTargets=[...new Set([target.element,...targets.flatMap(captionElements)])];
 for(const element of templateDropTargets)element.classList.add('template-drop-target');
}
document.addEventListener('dragenter',templateDragOver);
document.addEventListener('dragover',templateDragOver);
document.addEventListener('dragleave',e=>{
 if(!draggedTemplate)return;
 if(!e.relatedTarget)templateGhost.hidden=true;
 if(templateDropTargets.length&&!templateDropTargets.some(element=>element.contains(e.relatedTarget)))clearTemplateDrop();
});
document.addEventListener('drop',e=>{
 if(!draggedTemplate)return;
 const target=captionDropTarget(e.target),id=draggedTemplate;
 draggedTemplate=null;clearTemplateDrop();endTemplateGhost();
 if(!target)return;e.preventDefault();e.stopPropagation();applyDroppedTemplate(id,target.index);
});
document.addEventListener('dragend',()=>{draggedTemplate=null;clearTemplateDrop();endTemplateGhost();});
