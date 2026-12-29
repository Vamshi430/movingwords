async () => {
 // Captions in Telugu or Hindi are drawn in the font picked for them from the first exported frame. Google Fonts
 // splits each font by script, and the browser fetches only the parts the given text needs, so export must load
 // the parts for the captions' own words, not only the Latin letters. Without a Telugu font on the computer the
 // early frames showed empty boxes; with one they showed that other font.
 const original=studioSnapshot();
 const cases=[['Noto Sans Telugu','ప్రతి మాట ముఖ్యం'],['Mukta','हर शब्द मायने रखता है']];
 const W=480,H=120;
 const draw=(family,text)=>{const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,W,H);x.fillStyle='#fff';x.font=`40px "${family}", sans-serif`;x.fillText(text,10,70);return x.getImageData(0,0,W,H).data;};
 const wrong=[];
 try{
  for(const [family,text] of cases){
   // The playhead sits before the first caption, as when a project is opened and exported straight away, so the
   // preview has not drawn these words yet.
   captions=[{start:3,end:5,words:text.split(' ').map((word,i)=>({text:word,start:3+i*.5,end:3.5+i*.5})),style:{font:`"${family}", sans-serif`,fontOverride:true}}];seek(0);
   await loadCaptionFonts();
   const first=draw(family,text);
   await document.fonts.load(`40px "${family}"`,text);await document.fonts.ready;
   const loaded=draw(family,text);
   let changed=0;for(let i=0;i<first.length;i+=4)if(Math.abs(first[i]-loaded[i])>40)changed++;
   if(changed>20)wrong.push(`${family} (${changed} px differ)`);
  }
 }finally{restoreSnapshot(original);}
 if(wrong.length)throw Error('First frame drawn before the font for the captions\' script had loaded: '+wrong.join(', '));
 return {fonts:cases.length,firstFrameInPickedFont:true};
}
