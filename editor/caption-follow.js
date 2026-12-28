'use strict';
let followedCaption=null,followedCard=null;
function revealCaptionCard(index){
 if(currentPanel!=='captions'||index<0)return;const card=$('captions').children[index],panel=document.querySelector('.source-panel');if(!card)return;
 const r=card.getBoundingClientRect(),box=panel.getBoundingClientRect(),padding=12;
 if(r.top<box.top+padding)panel.scrollTop+=r.top-box.top-padding;
 else if(r.bottom>box.bottom-padding)panel.scrollTop+=r.height>box.height-2*padding?r.top-box.top-padding:r.bottom-box.bottom+padding;
}
function revealCaptionClip(index){const clip=$('captionTrack').children[index],scroll=$('timelineScroll');if(!clip)return;const left=clip.offsetLeft,right=left+clip.offsetWidth;if(left<scroll.scrollLeft)scroll.scrollLeft=Math.max(0,left-12);else if(right>scroll.scrollLeft+scroll.clientWidth)scroll.scrollLeft=clip.offsetWidth>scroll.clientWidth?left:Math.max(0,right-scroll.clientWidth+12);const top=$('captionTrack').offsetTop,bottom=top+$('captionTrack').offsetHeight;if(top<scroll.scrollTop+$('ruler').offsetHeight)scroll.scrollTop=Math.max(0,top-$('ruler').offsetHeight-4);else if(bottom>scroll.scrollTop+scroll.clientHeight)scroll.scrollTop=bottom-scroll.clientHeight+4;}
function paintCaptionCards(){const group=selectedTimelineCaptions();for(const [index,card] of [...$('captions').children].entries())card.classList.toggle('selected',group.length?group.includes(captions[index]):index===selected);}
const beforeCaptionSyncPaint=paintTimelineSelection;paintTimelineSelection=function(){beforeCaptionSyncPaint();paintCaptionCards();};
// Select without rebuilding the inputs under the user's pointer or moving the caret.
$('captions').addEventListener('pointerdown',e=>{
 const card=e.target.closest('.caption');if(!card||exporting)return;const index=[...$('captions').children].indexOf(card);if(index<0)return;
 const input=/INPUT|TEXTAREA/.test(e.target.tagName);
 if(!input&&(e.ctrlKey||e.metaKey)&&!e.target.closest('.word')){if(timelineSelection.has(captions[index]))timelineSelection.delete(captions[index]);else timelineSelection.add(captions[index]);}
 else if(!input&&e.shiftKey&&!e.target.closest('.word')){const lo=Math.min(selectionAnchor,index),hi=Math.max(selectionAnchor,index);timelineSelection=new Set(captions.slice(lo,hi+1));}
 else timelineSelection=new Set([captions[index]]);
 selected=index;selectionAnchor=index;paintTimelineSelection();revealCaptionClip(index);
 if(!e.target.closest('.word')){setPlaying(false);const captionTime=time-captionDelay(),c=captions[index];if(captionTime<c.start||captionTime>=c.end)seek(c.start+captionDelay()+Math.min(.001,(c.end-c.start)/2));draw();}
},true);
const beforeCaptionFollowDrag=startCaptionDrag;startCaptionDrag=function(e,index,...rest){beforeCaptionFollowDrag(e,index,...rest);paintCaptionCards();revealCaptionCard(index);};
const beforeCaptionFollowSelect=selectLine;selectLine=function(index){beforeCaptionFollowSelect(index);paintTimelineSelection();revealCaptionClip(index);};
function followPlaybackCaption(){
 const captionTime=time-captionDelay(),index=captions.findIndex(c=>captionTime>=c.start&&captionTime<c.end),active=playing?captions[index]:null;
 const activeCard=playing?$('captions').children[index]:null,activeClip=playing?$('captionTrack').children[index]:null;
 for(const card of $('captions').querySelectorAll('.playing'))if(card!==activeCard){card.classList.remove('playing');card.removeAttribute('aria-current');}
 for(const clip of $('captionTrack').querySelectorAll('.playing'))if(clip!==activeClip)clip.classList.remove('playing');
 if(activeCard){activeCard.classList.add('playing');activeCard.setAttribute('aria-current','true');}if(activeClip)activeClip.classList.add('playing');
 if(!active||currentPanel!=='captions'){followedCaption=null;followedCard=null;return;}
 const card=$('captions').children[index];if(active!==followedCaption||card!==followedCard){followedCaption=active;followedCard=card;revealCaptionCard(index);}
}
const beforeFollowTransport=updateTransport;updateTransport=function(){beforeFollowTransport();followPlaybackCaption();};
const beforeFollowPanel=setPanel;setPanel=function(panel){beforeFollowPanel(panel);if(panel==='captions'){paintCaptionCards();followedCaption=null;followPlaybackCaption();}};
