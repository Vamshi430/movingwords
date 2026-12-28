'use strict';
const captionHighlightContext=document.createElement('canvas').getContext('2d');
function visibleCaptionHighlights(caption){
 const explicit=caption.words.map((w,i)=>w.highlight?i:-1).filter(i=>i>=0);
 if(caption.manualHighlights)return new Set(explicit);
 const style={...settings,...caption.style},spec=referenceSpec(style);
 if(!spec)return new Set(explicit);
 const layout=refLayout(captionHighlightContext,720,1280,caption,spec,style,caption.start,false);
 const indices=new Set(layout.items.filter(item=>item.highlight).map(item=>item.i));
 // Some lockups emphasize a word through its size instead of a highlight flag.
 const sizes=layout.items.map(item=>item.size),largest=Math.max(...sizes),smallest=Math.min(...sizes);
 if(largest>smallest+.001)for(const item of layout.items)if(Math.abs(item.size-largest)<.001)indices.add(item.i);
 return indices;
}
function paintCaptionHighlights(){
 for(const [index,card] of [...$('captions').children].entries()){
  const caption=captions[index];if(!caption)continue;
  const highlighted=visibleCaptionHighlights(caption);
  for(const [i,chip] of [...card.querySelectorAll('.word')].entries()){
   const on=highlighted.has(i);chip.classList.toggle('on',on);chip.setAttribute('aria-pressed',String(on));
   chip.title=on?'Highlighted · Click to change':'Highlight · Ctrl/Shift-click to add';
  }
 }
}
const beforeHighlightGallery=renderTemplates;renderTemplates=function(){beforeHighlightGallery();paintCaptionHighlights();};
const beforeHighlightToggle=toggleWordHighlight;toggleWordHighlight=async function(...args){await beforeHighlightToggle(...args);paintCaptionHighlights();};
paintCaptionHighlights();
