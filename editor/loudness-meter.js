'use strict';
// Mono/stereo BS.1770 K weighting at 48 kHz, 400 ms blocks / 100 ms hops.
// Coefficients: ITU-R BS.1770-4 Annex 1 tables 1 and 2.
globalThis.measureLoudness48=function(channels){
 if(!channels.length||channels.length>2)throw Error('Mono or stereo audio required');
 const length=channels[0].length,bins=new Float64Array(Math.ceil(length/4800));let peak=0;
 for(const input of channels){
  let x1=0,x2=0,y1=0,y2=0,hx1=0,hx2=0,hy1=0,hy2=0;
  for(let i=0;i<input.length;i++){
   const x=input[i];peak=Math.max(peak,Math.abs(x));
   const y=1.53512485958697*x-2.69169618940638*x1+1.19839281085285*x2+1.69065929318241*y1-.73248077421585*y2;
   x2=x1;x1=x;y2=y1;y1=y;
   const z=y-2*hx1+hx2+1.99004745483398*hy1-.99007225036621*hy2;
   hx2=hx1;hx1=y;hy2=hy1;hy1=z;bins[Math.floor(i/4800)]+=z*z;
  }
 }
 const blocks=[];for(let i=0;(i+4)*4800<=length;i++)blocks.push((bins[i]+bins[i+1]+bins[i+2]+bins[i+3])/19200);
 const absolute=blocks.filter(e=>e>10**((-70+.691)/10));
 if(!absolute.length)return {lufs:null,peak};
 const mean=a=>a.reduce((s,v)=>s+v,0)/a.length,relative=mean(absolute)/10,gated=absolute.filter(e=>e>=relative);
 return {lufs:-.691+10*Math.log10(mean(gated)),peak};
};
