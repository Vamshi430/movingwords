async () => {
 // Your video's own audio lives in the Video step: the volume shows dB, plays boosts through the same soft
 // limiter the export uses, mutes at the bottom of the range, and each change is one undo step.
 const saved=studioSnapshot(),id=studioId,back=[...historyBack],forward=[...historyForward];
 const check=(v,m)=>{if(!v)throw Error(m)};
 const setVolume=db=>{const el=$('volume');el.value=db;el.dispatchEvent(new Event('input'));el.dispatchEvent(new Event('change'));};
 try{
  studioId=null;showEditor();setPanel('media');settings.volume=1;settings.muteAudio=false;updateInspector();syncAudio();
  for(const id of ['volume','muteAudio','sourceAutoBalance'])check($(id).closest('#panel-media'),id+' is not in the Video step');
  check($('volume').value==='0'&&$('sourceDbValue').textContent==='0.0 dB','Unity not shown as 0 dB: '+$('sourceDbValue').textContent);
  check(dbToGain(-60)===0&&dbToGain(0)===1&&Math.abs(dbToGain(6)-1.995262)<.00001,'Invalid dB conversion');
  const before=historyBack.length;setVolume(6);
  check(Math.abs(settings.volume-dbToGain(6))<.000001&&$('sourceDbValue').textContent==='+6.0 dB','Source boost not stored or shown');
  check(studioGain&&sourceLimiter&&Math.abs(studioGain.gain.value-effectiveSourceGain())<1e-3,'Boost does not play through the limiter');
  check(historyBack.length===before+1,'Volume change is not one undo step');
  check(audioLimit(.5)===.5&&audioLimit(3)<1&&audioLimit(-3)>-1,'Limiter changes normal levels or lets peaks through');
  setVolume(-60);check(settings.volume===0&&$('sourceDbValue').textContent==='−∞ dB','Bottom of the range is not silent');
  $('undo').click();check(Math.abs(settings.volume-dbToGain(6))<.000001,'Undo did not restore the volume');
  const muteBefore=historyBack.length;$('muteAudio').click();
  check(settings.muteAudio===true&&historyBack.length===muteBefore+1,'Mute is not one undo step');
  check(!document.querySelector('[data-panel="sfx"]')&&!$('sfxTrack')&&typeof loadSfx==='undefined','Sound effects are still in the editor');
  return {inVideoStep:true,unityZeroDb:true,sourceBoostLimited:true,silentAtBottom:true,undo:true,noSoundEffects:true};
 }finally{restoreSnapshot(saved);studioId=id;historyBack=back;historyForward=forward;updateInspector();syncAudio();updateHistory();saveRecovery();}
}
