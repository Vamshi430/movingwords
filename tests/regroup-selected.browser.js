async () => {
 const saved=studioSnapshot(),id=studioId,back=historyBack.slice(),forward=historyForward.slice(),at=time;studioId=null;
 const check=(v,m)=>{if(!v)throw Error(m)};
 try{
 settings.wordCount=3;settings.captionDelay=0;captions=split('one two three four five six seven eight nine',0,9);const outside=captions[2],outsideSnapshot=JSON.stringify(outside),originalWords=JSON.stringify(captions.flatMap(c=>c.words));timelineSelection=new Set(captions.slice(0,2));selected=0;time=1;renderCaptions();
 const click=id=>{const el=$(id);el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0}));el.click();};
 click('fewerWords');check(selectedTimelineCaptions().length===3&&selectedTimelineCaptions().every(c=>c.words.length===2),'3 to 2');
 click('moreWords');check(selectedTimelineCaptions().length===2&&selectedTimelineCaptions().every(c=>c.words.length===3),'2 to 3');
 click('fewerWords');click('fewerWords');check(selectedTimelineCaptions().length===6&&selectedTimelineCaptions().every(c=>c.words.length===1),'3 to 1');
 click('moreWords');click('moreWords');check(selectedTimelineCaptions().length===2&&selectedTimelineCaptions().every(c=>c.words.length===3),'1 to 3');
 check(captions[2]===outside&&JSON.stringify(outside)===outsideSnapshot,'Unselected modified');check(JSON.stringify(captions.flatMap(c=>c.words))===originalWords,'Timings/highlights lost');
 const c=captions[0],chip=$('captions').firstElementChild.querySelectorAll('.word')[2];await toggleWordHighlight(c,2,chip);check(c.words.map(w=>w.highlight).join()==='false,false,true','Highlight did not move');
 await toggleWordHighlight(c,0,$('captions').firstElementChild.querySelectorAll('.word')[0],{ctrlKey:true});check(c.words[0].highlight&&c.words[2].highlight,'Add highlight');
 return {threeToTwoToThree:true,threeToOneToThree:true,selectionRetained:true,unselectedUntouched:true,timingsPreserved:true,highlightMoves:true,multipleHighlights:true};
 }finally{restoreSnapshot(saved);studioId=id;historyBack=back;historyForward=forward;updateHistory();timelineSelection.clear();seek(at);saveRecovery();}
}
