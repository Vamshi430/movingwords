async () => {
 // Wordroom's own styles used to keep word spacing at 0, so words in Editorial and Colour pop nearly touched.
 const saved=studioSnapshot(),scope=$('styleScope').value,results={};
 try{
  $('styleScope').value='all';settings.wordSpacing=0;
  applyOriginalTemplate('editorial');
  results.listAppliesNaturalGap=settings.template==='editorial'&&settings.wordSpacing===ORIGINAL_WORD_SPACING&&ORIGINAL_WORD_SPACING>0;
  const c=document.createElement('canvas');c.width=720;c.height=1280;const ctx=c.getContext('2d');
  const caption={start:0,end:1,words:[{text:'words',start:0,end:.3},{text:'that',start:.3,end:.6},{text:'move',start:.6,end:1}]};
  const style={...settings,template:'editorial',size:88,textX:50,position:50,animation:'none'};
  const base=Number(style.size)*720/720,gap=base*(.08+Number(style.wordSpacing)/13);
  ctx.font=textFont(style,base,false);const space=ctx.measureText(' ').width;
  results.gapAtLeastASpace=gap>=space*.9;
  captions[0].style={...(captions[0].style||{}),wordSpacing:0};
  results.dropAppliesNaturalGap=applyDroppedTemplate('pop',0)&&captions[0].style.wordSpacing===ORIGINAL_WORD_SPACING;
 }finally{$('styleScope').value=scope;restoreSnapshot(saved);seek(0);}
 return results;
}
