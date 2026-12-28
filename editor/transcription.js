'use strict';
Object.assign(studioDefaults,{sttLanguage:'te-IN',sttMode:'translit'});Object.assign(settings,{sttLanguage:'te-IN',sttMode:'translit'});
const transcriptionPanel=create('section',{className:'transcription-controls'});
transcriptionPanel.innerHTML='<div class="sectionhead"><h3>Transcribe</h3><button id="sttKey" type="button" class="service-tag key-chip" title="Transcription sends this clip’s audio to Sarvam with your key">Add Sarvam key</button></div><div class="pair"><label class="field">Language<select id="sttLanguage"><option value="unknown">Auto</option><option value="te-IN">Telugu</option><option value="en-IN">English</option><option value="hi-IN">Hindi</option><option value="ta-IN">Tamil</option><option value="kn-IN">Kannada</option><option value="ml-IN">Malayalam</option><option value="bn-IN">Bengali</option><option value="mr-IN">Marathi</option><option value="gu-IN">Gujarati</option><option value="pa-IN">Punjabi</option><option value="ur-IN">Urdu</option><optgroup label="More languages"><option value="as-IN">Assamese</option><option value="brx-IN">Bodo</option><option value="doi-IN">Dogri</option><option value="ks-IN">Kashmiri</option><option value="kok-IN">Konkani</option><option value="mai-IN">Maithili</option><option value="mni-IN">Manipuri</option><option value="ne-IN">Nepali</option><option value="od-IN">Odia</option><option value="sa-IN">Sanskrit</option><option value="sat-IN">Santali</option><option value="sd-IN">Sindhi</option></optgroup></select></label><label class="field">Output<select id="sttMode"><option value="translit">Tenglish</option><option value="transcribe">Native</option><option value="translate">English</option><option value="codemix">Mixed</option></select></label></div><button id="transcribe" class="primary wide" title="Send this clip’s audio to Sarvam and replace captions">Transcribe</button><div id="transcriptionProgress" class="stt-progress" hidden><div class="stt-bar" role="progressbar" aria-label="Transcription progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i id="transcriptionBar"></i></div><div class="stt-progress-text"><span id="transcriptionStep"></span><span id="transcriptionLeft"></span></div></div><button id="cancelTranscription" class="wide" hidden>Cancel</button><output id="transcriptionStatus" role="status"></output>';
$('panel-captions').insertBefore(transcriptionPanel,$('panel-captions').querySelector('.field'));
$('sttKey').onclick=()=>openSarvamKeyDialog();updateSarvamKeyUI();
let transcriptionAbort=null;
for(const key of ['sttLanguage','sttMode'])$(key).oninput=()=>{checkpoint();settings[key]=$(key).value;updateTranscriptionLabels();};
function wavBytes(samples){
 const bytes=new ArrayBuffer(44+samples.length*2),v=new DataView(bytes),text=(at,s)=>{for(let i=0;i<s.length;i++)v.setUint8(at+i,s.charCodeAt(i));};
 text(0,'RIFF');v.setUint32(4,36+samples.length*2,true);text(8,'WAVE');text(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);text(36,'data');v.setUint32(40,samples.length*2,true);
 for(let i=0;i<samples.length;i++)v.setInt16(44+i*2,Math.round(Math.max(-1,Math.min(1,samples[i]))*(samples[i]<0?32768:32767)),true);
 return new Blob([bytes],{type:'audio/wav'});
}
async function extractSpeechChunk(M,track,start,end,signal){
 const sink=new M.AudioBufferSink(track),samples=new Float32Array(Math.ceil((end-start)*16000));
 for await(const wrapped of sink.buffers(start,end)){
  signal.throwIfAborted();const b=wrapped.buffer,from=Math.max(0,Math.ceil((wrapped.timestamp-start)*16000)),to=Math.min(samples.length,Math.ceil((wrapped.timestamp+b.duration-start)*16000));
  for(let i=from;i<to;i++){
   const source=(start+i/16000-wrapped.timestamp)*b.sampleRate,index=Math.max(0,Math.min(b.length-1,Math.floor(source))),next=Math.min(b.length-1,index+1),fraction=Math.max(0,source-index);let value=0;
   for(let channel=0;channel<b.numberOfChannels;channel++){const input=b.getChannelData(channel);value+=input[index]*(1-fraction)+input[next]*fraction;}samples[i]=value/b.numberOfChannels;
  }
 }
 return wavBytes(samples);
}
function transcriptionCaptions(response,offset,duration,samples=new Float32Array()){
 const ts=response.timestamps;
 const segments=response.segments?.length?response.segments:Array.isArray(ts?.words)?ts.words.map((text,i)=>({text,start:ts.start_time_seconds[i],end:ts.end_time_seconds[i]})):[{text:response.transcript||'',start:0,end:duration}];
 const result=[];
 for(const segment of segments){
  const start=Math.max(0,Number(segment.start)),end=Math.min(duration,Number(segment.end));if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start)continue;
  const words=estimateAudioWords(segment.text,start,end,samples);
  for(let i=0;i<words.length;i+=settings.wordCount){const group=words.slice(i,i+settings.wordCount).map(w=>({...w,start:w.start+offset,end:w.end+offset}));result.push({start:group[0].start,end:group.at(-1).end,words:group,manualHighlights:true,timingSource:group.every(w=>w.timingSource==='waveform-estimated')?'waveform-estimated':'estimated'});}
 }
 return result;
}
$('cancelTranscription').onclick=()=>transcriptionAbort?.abort();
// While transcribing, the button shows a spinner and a running clock, and the bar under it keeps moving,
// so a slow Sarvam reply never looks frozen. Inside a part the bar eases toward that part's end and only
// jumps ahead when the part really comes back.
const sttProgress={start:0,partStart:0,done:0,count:0,step:'',partTimes:[],timer:0};
function sttClock(seconds){const s=Math.max(0,Math.floor(seconds));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}
function sttStep(step,partStarted=false){sttProgress.step=step;if(partStarted)sttProgress.partStart=performance.now();renderSttProgress();}
function renderSttProgress(){
 const p=sttProgress,now=performance.now(),elapsed=(now-p.start)/1000,inPart=(now-p.partStart)/1000;
 const average=p.partTimes.length?p.partTimes.reduce((a,b)=>a+b,0)/p.partTimes.length:0;
 const ease=p.count&&p.done<p.count?Math.min(.9,1-Math.exp(-inPart/Math.max(3,average?average/2:8))):0;
 const fraction=p.count?Math.max(.02,(p.done+ease)/p.count):.02;
 $('transcriptionBar').style.width=(fraction*100).toFixed(1)+'%';
 $('transcriptionProgress').querySelector('.stt-bar').setAttribute('aria-valuenow',String(Math.round(fraction*100)));
 $('transcribe').querySelector('.stt-clock').textContent=sttClock(elapsed);
 $('transcriptionStep').textContent=p.step+(p.count>1&&p.done<p.count?` · part ${p.done+1} of ${p.count}`:'');
 const left=average&&p.done<p.count?average*(p.count-p.done)-inPart:0;
 $('transcriptionLeft').textContent=!average||p.done>=p.count?'':left>90?'about '+Math.round(left/60)+' min left':left>5?'about '+Math.ceil(left/5)*5+' s left':'almost done';
}
function showSttProgress(on){
 const button=$('transcribe');clearInterval(sttProgress.timer);
 button.classList.toggle('working',on);button.setAttribute('aria-busy',String(on));$('transcriptionProgress').hidden=!on;
 if(on){Object.assign(sttProgress,{start:performance.now(),partStart:performance.now(),done:0,count:0,step:'Getting the audio ready',partTimes:[]});button.innerHTML='Transcribing… <span class="stt-clock">0:00</span>';$('transcriptionStatus').textContent='';$('transcriptionStatus').removeAttribute('title');renderSttProgress();sttProgress.timer=setInterval(renderSttProgress,250);}
 else button.textContent='Transcribe';
}
$('transcribe').onclick=async()=>{
 if(exporting||transcriptionAbort)return;
 if(!sourceFile){$('transcriptionStatus').textContent='Add audio or video';return;}
 await setPlaying(false);const controls=[...document.querySelectorAll('button,input,select,textarea')].map(el=>[el,el.disabled]);
 controls.forEach(([el])=>el.disabled=true);$('cancelTranscription').hidden=false;$('cancelTranscription').disabled=false;
 transcriptionAbort=new AbortController();const signal=transcriptionAbort.signal;exporting=true;let input;
 try{
  if(!await ensureSarvamKey('Add your Sarvam API key to transcribe.'))throw Error('Add your Sarvam key to transcribe');
  showSttProgress(true);
  const M=await mediaTools();input=new M.Input({formats:M.ALL_FORMATS,source:new M.BlobSource(sourceFile)});const track=await input.getPrimaryAudioTrack();if(!track)throw Error('No speech track');if(!await track.canDecode())throw Error('Audio codec unavailable');
  const mr=mediaRange(),generated=[];sttProgress.count=Math.ceil((mr.out-mr.input)/25);
  for(let from=mr.input;from<mr.out-.001;from+=25){
   const end=Math.min(mr.out,from+25);sttStep('Reading the audio',true);
   const wav=await extractSpeechChunk(M,track,from,end,signal);
   const pcm=new Int16Array((await wav.arrayBuffer()).slice(44)),samples=Float32Array.from(pcm,v=>v/32768);
   sttStep('Sarvam is transcribing');
   const params=new URLSearchParams({language:settings.sttLanguage,mode:settings.sttMode});
   const response=await fetch('/api/transcribe?'+params,{method:'POST',headers:{'Content-Type':'audio/wav','X-Wordroom-Request':'1',...sarvamKeyHeaders()},body:wav,signal});const data=await response.json().catch(()=>({}));
   if(!response.ok){handleSarvamKeyError(data);throw Error(data.error||'Transcription failed');}
   generated.push(...transcriptionCaptions(data,mr.start+from-mr.input,end-from,samples));
   sttProgress.partTimes.push((performance.now()-sttProgress.partStart)/1000);sttProgress.done++;
  }
  signal.throwIfAborted();if(!generated.length)throw Error('No speech detected');
  sttStep('Making captions');
  exporting=false;checkpoint();captions=generated;selected=0;$('transcript').value=generated.flatMap(c=>c.words.map(w=>w.text)).join(' ');renderCaptions();seek(Math.max(0,captions[0].start+captionDelay()));
  $('transcriptionStatus').textContent=`Done · ${generated.length} caption${generated.length===1?'':'s'} in ${sttClock((performance.now()-sttProgress.start)/1000)}`;$('transcriptionStatus').title='Word timings estimated from audio energy and pauses';await persistProject();
 }catch(error){$('transcriptionStatus').textContent=error.name==='AbortError'?'Cancelled':error.message;}
 finally{showSttProgress(false);input?.dispose();exporting=false;transcriptionAbort=null;controls.forEach(([el,disabled])=>el.disabled=disabled);$('cancelTranscription').hidden=true;updateInspector();updateHistory();draw();}
};

function updateTranscriptionLabels(){
 const labels={'te-IN':'Tenglish','hi-IN':'Hinglish','ta-IN':'Tanglish','kn-IN':'Kanglish','ml-IN':'Manglish','bn-IN':'Banglish','en-IN':'English','unknown':'Romanized'};
 const language=$('sttLanguage').querySelector(`option[value="${settings.sttLanguage}"]`)?.textContent;
 const option=$('sttMode').querySelector('[value="translit"]');option.textContent=labels[settings.sttLanguage]||(language?'Roman '+language:'Romanized');option.title='Spoken language written in Latin letters';
}
const transcriptionUpdateInspector=updateInspector;updateInspector=function(){transcriptionUpdateInspector();updateTranscriptionLabels();};
updateTranscriptionLabels();
