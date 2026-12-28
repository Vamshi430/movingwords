async () => {
 const records=await dbOperation('readonly',s=>s.getAll());await loadProject(records[0]);
 const saved=studioSnapshot(),id=studioId,oldDownload=download;studioId=null;
 const results={fonts:availableFonts.length,dark:getComputedStyle(document.documentElement).colorScheme};
 try{
 captions=[{start:1,end:3,words:[{text:'Hello',start:1,end:2,highlight:false},{text:'world',start:2,end:3,highlight:true}]}];trimRange={start:0,end:3};cutRanges=[];
 $('captionDelay').value='0.5';$('captionDelay').oninput();
 results.delay=captionDelay()===.5&&shiftedCaption(captions[0]).words[0].start===1.5;
 let seen;const originalPaint=paintCaption;paintCaption=(...args)=>{seen=args[5];};time=1.8;draw();paintCaption=originalPaint;
 results.preview=Math.abs(seen-1.3)<.001;
 let srtBlob;download=b=>{srtBlob=b;};exportSrt();results.srt=await srtBlob.text();
 results.srt=results.srt.includes('00:00:01,500 --> 00:00:03,000');
 results.timeline=Math.abs(parseFloat($('captionTrack').firstChild.style.left)-1.5*pixelsPerSecond())<1;
 time=2; $('splitCaption').onclick();results.split=captions[0].end===2&&captions[1].start===2;
 timelineSelection=new Set([captions[0]]);selected=0;$('styleScope').value='selected';await applyReferenceTemplate(referenceCatalogue.byId.get('ink_flow'));
 const font=availableFonts.find(f=>f.name==='Lora');$('font').value=font.value;await $('font').oninput();
 const style=activeStyle(),layout=refLayout(ctx,720,1280,captions[0],referenceSpec(style),style,2,true);
 results.fontScope=captions[0].style.fontOverride&&settings.font!==font.value;
 results.fontOverride=layout.items.every(i=>i.css.fontFamily===font.value);
 $('lineSpacing').value='2';$('lineSpacing').oninput();$('wordSpacing').value='12';$('wordSpacing').oninput();
 results.spacing=activeStyle().lineSpacing===2&&activeStyle().wordSpacing===12&&$('lineSpacingValue').value==='2.00';
 $('fontSearch').value='Telugu';populateFonts();results.fontSearch=[...$('font').options].some(o=>o.textContent==='Noto Sans Telugu');
 const snap=studioSnapshot();settings.captionDelay=0;restoreSnapshot(snap);results.savedDelay=captionDelay()===.5;
 }finally{download=oldDownload;restoreSnapshot(saved);studioId=id;saveSignature=saved;$('styleScope').value='all';$('fontSearch').value='';populateFonts();updateInspector();setPanel('captions');setInspector('text');}
 return results;
}
