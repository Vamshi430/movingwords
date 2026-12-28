'use strict';
// Pause-aware estimates, not acoustic word recognition. Works on 16 kHz mono PCM.
function estimateAudioWords(text,start,end,samples,sampleRate=16000){
 const words=text.trim().split(/\s+/).filter(Boolean);if(!words.length||end<=start)return [];
 const step=.01,energy=[];
 for(let t=start;t<end;t+=step){let sum=0,n=0;for(let i=Math.floor(t*sampleRate);i<Math.min(samples.length,Math.floor((t+step)*sampleRate));i++){sum+=samples[i]*samples[i];n++;}energy.push(n?Math.sqrt(sum/n):0);}
 const peak=Math.max(0,...energy),threshold=Math.max(.003,peak*.08),active=energy.map(v=>v>threshold);
 // Bridge short gaps within syllables; leave meaningful pauses unallocated.
 for(let i=1;i<active.length;i++)if(!active[i]&&active[i-1]){let j=i;while(j<active.length&&!active[j])j++;if(j-i<=4&&j<active.length)active.fill(true,i,j);}
 const bins=active.flatMap((on,i)=>on?[i]:[]),weights=words.map(w=>Math.max(1,Math.sqrt(w.replace(/[^\p{L}\p{N}]/gu,'').length))),total=weights.reduce((a,b)=>a+b,0);let weight=0;
 const usable=peak>.003&&bins.length>=words.length*2;
 return words.map((text,i)=>{const a=weight/total;weight+=weights[i];const b=weight/total;return {text,start:usable?start+bins[Math.min(bins.length-1,Math.floor(a*bins.length))]*step:start+a*(end-start),end:usable?Math.min(end,start+(bins[Math.max(0,Math.ceil(b*bins.length)-1)]+1)*step):start+b*(end-start),highlight:false,timingSource:usable?'waveform-estimated':'estimated'};});
}
if(typeof module!=='undefined')module.exports={estimateAudioWords};
