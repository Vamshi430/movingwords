async () => {
 const saved=studioSnapshot(),id=studioId,scope=$('styleScope').value,back=[...historyBack],forward=[...historyForward];studioId=null;
 const paint=paintMediaImage,foreground=foregroundImage,captionPaint=paintCaption,active=mediaActive;
 const check=(v,m)=>{if(!v)throw Error(m)};
 try{
 await setPlaying(false);settings.captionDelay=0;settings.behindSubject=false;settings.wordCount=3;captions=split('one two three four five six',0,6);selected=0;renderCaptions();
 $('captions').children[0].querySelector('.caption-depth').click();check(captions[0].style.behindSubject===true&&!captionBehindSubject(captions[1]),'Individual scope failed');check(needsSubjectMask(),'Mask request missing');
 const first=(captions[0].start+captions[0].end)/2,second=(captions[1].start+captions[1].end)/2;
 check(behindSubjectAt(first)&&!behindSubjectAt(second),'Time lookup incorrect');
 let paints=0;paintMediaImage=()=>paints++;foregroundImage=image=>image;paintCaption=()=>{};mediaActive=()=>true;settings.mediaVisible=true;
 const image=document.createElement('canvas');image.width=100;image.height=100;const ctx=image.getContext('2d');
 renderStudioFrame(ctx,100,100,image,first,{mask:{}});check(paints===2,'Behind did not composite');paints=0;
 renderStudioFrame(ctx,100,100,image,second,{mask:{}});check(paints===1,'Front caption masked');
 const snapshot=studioSnapshot();restoreSnapshot(snapshot);check(captionBehindSubject(captions[0])&&!captionBehindSubject(captions[1]),'Restore lost overrides');
 $('styleScope').value='selected';selected=1;timelineSelection=new Set([captions[1]]);$('behindSubject').checked=true;$('behindSubject').dispatchEvent(new Event('input',{bubbles:true}));check(captionBehindSubject(captions[1]),'Selected playground control failed');
 $('styleScope').value='all';$('behindSubject').checked=false;$('behindSubject').dispatchEvent(new Event('input',{bubbles:true}));check(!captions.some(captionBehindSubject),'All reset failed');
 return {individual:true,selected:true,all:true,frontBehindRendering:true,snapshotRestore:true};
 }finally{paintMediaImage=paint;foregroundImage=foreground;paintCaption=captionPaint;mediaActive=active;restoreSnapshot(saved);studioId=id;historyBack=back;historyForward=forward;$('styleScope').value=scope;timelineSelection.clear();updateHistory();updateInspector();saveRecovery();}
}
