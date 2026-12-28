() => {
 const oldSettings=structuredClone(settings),oldTime=time,oldLatest=visionState.latest;
 try{
 settings.textTracking=true;settings.trackingSmooth=.65;
 const box={x:.2,y:.2,width:.2,height:.3},previous={box,at:0,generation:visionState.generation};
 const missed=stabilizeSubject({box:null},previous,.1);if(JSON.stringify(missed.box)!==JSON.stringify(box)||!missed.heldFace)throw Error('Missed face moved anchor');
 const updated=stabilizeSubject({box:{...box,x:.6}},previous,.1);if(updated.box.x<=.2||updated.box.x>=.6)throw Error('No smoothing');
 const fresh=stabilizeSubject({box:null},previous,.1,true);if(fresh.box)throw Error('Fresh frame retained old face');
 time=.5;visionState.latest={...previous,at:sourceTime(time)-.4};if(!previewSubjectResult()?.box)throw Error('Slow result lost face');
 const generation=visionState.generation;seek(1);if(visionState.latest||visionState.generation===generation)throw Error('Seek did not reset');
 return {passed:['missed face holds anchor','new detection smoothed','fresh frame resets','slow worker retains anchor','seek clears tracking']};
 }finally{Object.assign(settings,oldSettings);time=oldTime;resetVision();updateInspector();draw();saveRecovery();}
}
