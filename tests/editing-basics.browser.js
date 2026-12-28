async () => {
 const saved=studioSnapshot(),id=studioId,at=time,back=[...historyBack],forward=[...historyForward],zoom=$('timelineZoom').value;
 const check=(v,m)=>{if(!v)throw Error(m)};
 try{
 studioId=null;showEditor();settings.captionDelay=0;cutRanges=[];trimRange={start:0,end:10};
 const words=[{text:'One',start:0,end:.2},{text:'important',start:.3,end:1.5},{text:'word',start:1.6,end:2}];
 // Sound data from an earlier build is kept; a split must not copy it onto the second half.
 captions=[{start:0,end:2,words:structuredClone(words),sfx:{id:'test:split',input:.2,out:1.8,sync:.4,offset:1,gain:.5}}];selected=0;timelineSelection=new Set(captions);time=.7;renderCaptions();
 splitCaptionAtPlayhead();check(captions.length===2&&captions[1].start===.3,'Split ignored word timing');check(JSON.stringify(captions.flatMap(c=>c.words))===JSON.stringify(words),'Split redistributed word timestamps');
 check(captions[0].sfx?.id==='test:split'&&!captions[1].sfx,'Split duplicated or lost saved sound data');
 $('undo').click();check(captions.length===1,'Split undo');$('redo').click();check(captions.length===2,'Split redo');
 captions=[{start:0,end:600,words:[{text:'long'}]}];renderTimeline();$('fitTimeline').click();
 check($('timelineContent').clientWidth<=$('timelineScroll').clientWidth+60,'Fit timeline failed');
 const ticks=[...$('ruler').children].map(e=>parseFloat(e.style.left));check(ticks.length<2||ticks[1]-ticks[0]>=59,'Overlapping ruler labels');
 $('ruler').onpointermove=()=>{};$('ruler').onpointercancel();check(!$('ruler').onpointermove,'Ruler cancel stuck');
 return {pass:true,checks:['timed caption split','saved sound data not duplicated','undo/redo','fit 10-minute timeline','ruler spacing','scrub cancel']};
 }finally{restoreSnapshot(saved);studioId=id;time=at;historyBack=back;historyForward=forward;$('timelineZoom').value=zoom;renderCaptions();}
}
