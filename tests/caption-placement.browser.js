async () => {
 const saved=studioSnapshot(),oldId=studioId,realFetch=window.fetch;
 const check=(v,m)=>{if(!v)throw Error(m)};
 try{
 studioId=null;sourceSeconds=10;trimRange={start:0,end:10};cutRanges=[];
 captions=[{start:0,end:5,words:['Build','your','beautiful','resume','today'].map((text,i)=>({text,start:i,end:i+1})),sfx:{id:'test',offset:.1}},{start:5,end:10,words:['Then','share','it','with','everyone'].map((text,i)=>({text,start:i+5,end:i+6}))}];
 const before=JSON.stringify(captions),input=captionPlacementInput();
 const split=splitPlacementCaptions(captions,input.refs,['w3']);
 check(JSON.stringify(captions)===before,'Pure split mutated original');
 check(split.length===4&&split[1].words[0].text==='resume'&&split[1].words.length===1,'Keyword not isolated');
 check(split[1].start===3&&split[1].end===4,'Keyword timing drift');
 check(split.filter(c=>c.sfx).length===1,'Attached sound duplicated');
 check(split.flatMap(c=>c.words).map(w=>w.text).join(' ')===captions.flatMap(c=>c.words).map(w=>w.text).join(' '),'Words lost');
 // With the visitor's key, AI placement asks Sarvam's chat model straight from the browser.
 window.fetch=async(url,...args)=>String(url)==='https://api.sarvam.ai/v1/chat/completions'?{ok:true,json:async()=>({choices:[{finish_reason:'stop',message:{content:JSON.stringify({keywords:['w3']})}}]})}:realFetch(url,...args);
 await generateCaptionPlacement();check(!$('applyPlacement').hidden,'No apply action');
 const history=historyBack.length;applyCaptionPlacement();check(historyBack.length===history+1,'Not one undo checkpoint');
 check(captions[1].aiPlacement.keyword&&captions[1].style.behindSubject,'Behind subject not set');
 const keyword=captions[1],style={...settings,...keyword.style},face={x:.3,y:.3,width:.4,height:.3},p={x:180,y:320,width:360,height:640,dx:0,dy:0,angle:0};
 const placed=captionRenderPlacement(360,640,keyword,style,face,p);check(!placed.faceAvoided,'Keyword incorrectly avoids face');check(placed.bounds.left>=0&&placed.bounds.right<=360,'Keyword outside frame');
 selected=1;$('styleScope').value='all';const other=JSON.stringify(captions[0]);setStyle('textX',65);setStyle('position',40);
 check(captions[1].aiPlacement.manual&&captions[1].style.textX===65&&JSON.stringify(captions[0])===other,'Individual move altered other captions');
 check(aiCaptionPlacementStyle(360,640,keyword,{...settings,...keyword.style},face,p).textX===65,'Face tracking overrides manual move');
 const image=await createImageBitmap(await(realFetch('tests/fixtures/portrait.jpg')).then(r=>r.blob()));
 resetVision();const subject=await analyzeSubject(image,3.5,{fresh:true});check(subject.mask&&subject.box,'No local subject mask/face');
 const out=document.createElement('canvas');out.width=360;out.height=640;
 renderStudioFrame(out.getContext('2d'),360,640,image,3.5,subject,{animate:false});image.close();
 return {pass:true,checks:['one-word split','timings','sound preserved','mocked Generate/Apply','undo checkpoint','frame bounds','individual movement','local face and mask rendering']};
 }finally{window.fetch=realFetch;restoreSnapshot(saved);studioId=oldId;resetVision();renderCaptions();draw();}
}
