async () => {
 const panel=currentPanel,inspector=currentInspector,reel=reelViewEnabled;
 const check=(v,m)=>{if(!v)throw Error(m)},visible=el=>!!el.getClientRects().length&&getComputedStyle(el).display!=='none';
 try{
 showEditor();setPanel('captions');setInspector('text');
 check(visible(document.querySelector('.inspector-tabs'))&&visible($('inspector-text')),'Caption controls missing');
 check(!$('sfxInspector')&&!document.querySelector('[data-panel="sfx"]'),'Sound effect controls are still in the editor');
 setPanel('media');check(visible($('inspector-transform'))&&!visible(document.querySelector('.inspector-tabs'))&&!visible($('templates')),'Media shows caption controls');
 check(visible($('volume'))&&visible($('muteAudio')),'Video step lost its audio controls');
 for(const mode of ['cuts','audio']){setPanel(mode);check(!visible(document.querySelector('.inspector')),'Unrelated inspector on '+mode);}
 setPanel('captions');check(visible($('templates'))&&visible(document.querySelector('.apply-row')),'Caption controls not restored');
 // Captions edits captions only: no Media tab, no Video drag target; Media drags the video only.
 check(!visible(document.querySelector('[data-inspector="transform"]'))&&!visible(document.querySelector('.preview-targets'))&&previewTarget==='text','Captions page still offers media controls');
 setPanel('media');check(previewTarget==='video','Media page does not drag the video');
 setPanel('cuts');check(visible(document.querySelector('.preview-targets'))||!visible(document.querySelector('.preview-footer')),'Drag choice missing on other pages');
 setPanel('captions');
 reelViewEnabled=true;applyEditorLayout();setPanel('captions');check(visible($('captionInspector')),'Reel view route failed');
 check(document.querySelectorAll('#styleScope').length===1&&document.querySelectorAll('#volume').length===1,'Duplicated controls');
 return {captionsPageCaptionsOnly:true,captionOnlyStyleTabs:true,noSoundEffects:true,mediaTransformsAndAudio:true,otherPagesHidden:true,reelView:true,paidCalls:0};
 }finally{reelViewEnabled=reel;applyEditorLayout();setPanel(panel);setInspector(inspector);}
}
