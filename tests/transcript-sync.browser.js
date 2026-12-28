() => {
 const saved=studioSnapshot(),draft=$('transcript').value;
 const check=(v,m)=>{if(!v)throw Error(m)};
 try{
 captions=[{start:0,end:2,words:[{text:'Actual'},{text:'transcription'}]}];
 $('transcript').value='Make every word matter with beautiful typography that moves with you';
 syncWorkspace();check($('transcript').value==='Actual transcription','Restore kept demo text');
 $('transcript').value='My unsent draft';renderCaptions();check($('transcript').value==='My unsent draft','Selection erased draft');
 captions[0].words[1].text='edited';renderCaptions();check($('transcript').value==='Actual edited','Caption edit not synced');
 const snapshot=studioSnapshot();captions=[];syncWorkspace();check($('transcript').value==='','New project kept prior transcript');
 restoreSnapshot(snapshot);check($('transcript').value==='Actual edited','Undo failed transcript sync');
 return {pass:true,checks:['restore','draft preservation','caption edits','empty project','undo']};
 }finally{restoreSnapshot(saved);$('transcript').value=draft;}
}
