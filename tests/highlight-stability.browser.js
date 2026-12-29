async () => {
 const saved=studioSnapshot(),id=studioId,at=time,oldPanel=currentPanel;studioId=null;
 const check=(v,m)=>{if(!v)throw Error(m)};
 try{
 await setPlaying(false);captions=split('one two three four five six',0,4);settings.captionDelay=.2;selected=0;time=.9;renderCaptions();setPanel('captions');
 const c=captions[0],words=JSON.stringify(c.words.map(w=>w.text)),timings=JSON.stringify(c.words.map(w=>[w.start,w.end]));const chip=$('captions').firstElementChild.querySelectorAll('.word')[2];
 const specs=referenceCatalogue.templates,context=document.createElement('canvas').getContext('2d');
 const layouts=specs.map(spec=>{const style={...settings,...templateDefaults(spec)};return {spec,style,layout:refLayout(context,720,1280,c,spec,style,time-captionDelay(),false)};});
 await toggleWordHighlight(c,2,chip);check(time===.9,'Highlight moved playhead');check(c.words[2].highlight,'Highlight not set');check(captions.find(v=>time-captionDelay()>=v.start&&time-captionDelay()<v.end)===c,'Visible group changed');check($('captions').firstElementChild.querySelectorAll('.word')[2]===chip,'Caption editor rebuilt');
 let checked=0,reflowed=0;for(const {spec,style,layout} of layouts){const after=refLayout(context,720,1280,c,spec,style,time-captionDelay(),false);
 // One-word styles have a single slot, the word at the playhead: highlighting another word must not change it.
 if(spec.onlyActive){check(after.items.length===1&&after.items[0].i===layout.items[0].i,'One-word slot changed: '+spec.name);checked++;continue;}
 check(after.items.map(v=>v.i).join()===layout.items.map(v=>v.i).join(),'Word slots changed: '+spec.name);
 const donor=layout.items.reduce((best,item)=>!best||item.size>best.size+.001||(Math.abs(item.size-best.size)<.001&&item.highlight&&!best.highlight)?item:best,null);
 check(after.items.find(v=>v.i===2).size===donor.size,'Emphasis size not transferred: '+spec.name);
 for(const item of after.items){check([item.x,item.y,item.width,item.height,item.size].every(Number.isFinite),'Invalid geometry: '+spec.name);check(item.start===c.words[item.i].start&&item.end===c.words[item.i].end,'Timing changed: '+spec.name);
 const old=layout.items.find(v=>v.i===item.i);if(Math.abs(old.x-item.x)>.001||Math.abs(old.y-item.y)>.001)reflowed++;
 }
 for(const row of new Set(after.items.map(v=>v.row))){const items=after.items.filter(v=>v.row===row);for(let i=1;i<items.length;i++)check(items[i].x-items[i].width/2>=items[i-1].x+items[i-1].width/2-.001,'Words overlap: '+spec.name);}
 checked++;}
 check(reflowed>0,'No styles reflowed');
 check(JSON.stringify(c.words.map(w=>w.text))===words&&JSON.stringify(c.words.map(w=>[w.start,w.end]))===timings,'Words changed');
 await toggleWordHighlight(c,2,chip);check(!c.words[2].highlight&&time===.9,'Second click');
 return {playheadPreserved:true,sameCaption:true,noEditorRebuild:true,wordTimingsUnchanged:true,templateLayoutsChecked:checked,reflowedWords:reflowed};
 }finally{restoreSnapshot(saved);studioId=id;seek(at);setPanel(oldPanel);saveRecovery();}
}
