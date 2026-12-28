async () => {
 const saved=structuredClone(settings),oldLatest=visionState.latest;
 try{
 const bootDone=!document.documentElement.classList.contains('restoring-editor')&&!$('editor').hidden;
 document.documentElement.classList.add('restoring-editor');const homeHidden=getComputedStyle($('library')).display==='none';document.documentElement.classList.remove('restoring-editor');
 Object.assign(settings,{faceTracking:true,textTracking:false,behindSubject:false});resetVision();
 const bitmap=await createImageBitmap(await (await fetch('tests/fixtures/portrait.jpg')).blob());
 await analyzeSubject(bitmap,0,{fresh:true});let changes=0;const observer=new MutationObserver(records=>changes+=records.length);observer.observe($('subjectStatus'),{childList:true,characterData:true,subtree:true});
 const before=$('faceTracking').getBoundingClientRect().x;await analyzeSubject(bitmap,.12);await analyzeSubject(bitmap,.24);await new Promise(r=>setTimeout(r,0));observer.disconnect();bitmap.close();
 const ready=$('subjectStatus').textContent,after=$('faceTracking').getBoundingClientRect().x;
 if(!bootDone||!homeHidden||ready!=='Ready'||changes!==0||before!==after)throw Error(JSON.stringify({bootDone,homeHidden,ready,changes,before,after}));
 return {passed:true,homeHiddenDuringRestore:homeHidden,statusChangesAcrossFrames:changes,controlMovement:after-before};
 }finally{Object.assign(settings,saved);resetVision();setSubjectStatus(visionEnabled()?'Ready':'Off');updateInspector();draw();saveRecovery();}
}
