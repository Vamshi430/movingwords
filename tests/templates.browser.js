async () => {
  if (!referenceCatalogue.ready) throw Error('Catalogue is not ready');
  await Promise.all(referenceCatalogue.templates.map(ensureTemplateFonts));
  const failures=[], check=(condition,message)=>{if(!condition)failures.push(message);};
  const surface=document.createElement('canvas');surface.width=720;surface.height=1280;
  const ctx=surface.getContext('2d',{willReadFrequently:true});
  const cue={start:0,end:2,manualHighlights:true,words:['Make','every','word','matter'].map((text,i)=>({text,start:i*.5,end:(i+1)*.5,highlight:i===1}))};
  for(const spec of referenceCatalogue.templates){
    for(const [at,animate] of [[.2,true],[.8,true],[1.6,true],[2,false]]){
      ctx.clearRect(0,0,720,1280);
      try {
        paintCaption(ctx,720,1280,cue,{...settings,...templateDefaults(spec)},at,animate);
        check(ctx.getImageData(0,0,720,1280).data.some((v,i)=>i%4===3&&v>0),spec.id+' empty at '+at);
      } catch(e){failures.push(spec.id+': '+e.message);}
    }
  }
  const item={i:2,start:1,end:1.5,captionStart:.1},style={animation:'template'};
  check(refEntrance({},item,0,true,style,60).alpha===1,'No entrance must show future words');
  check(refEntrance({entrance:{kind:'cut'}},item,0,true,style,60).alpha===0,'Cut must hide future words');
  check(refEntrance({entrance:{kind:'fade'}},item,0,true,{animation:'none'},60).alpha===1,'None must disable entrance');
  check(refEntrance({charReveal:'color',entrance:{kind:'cut'}},item,0,true,style,60).alpha===1,'Color reveal must retain base words');
  check(refEntrance({wordFill:true},item,0,true,style,60).alpha===1,'Word fill must retain base words');
  check(refEntrance({entrance:{kind:'fade',unit:'line'}},item,.5,true,style,60).alpha>0,'Line entrance must use cue start');
  check(refEntrance({entrance:{kind:'fade',staggerMs:50}},item,.5,true,style,60).alpha>0,'Stagger must override word timestamps');
  check(refFamily('var(--font-jetbrains-mono)').includes('JetBrains Mono'),'Mono font must resolve');
  const plain=structuredClone(cue);plain.words.forEach(w=>w.highlight=false);
  const spec=referenceCatalogue.templates.find(s=>s.autoHighlightLongest);
  if(spec)check(refLayout(ctx,720,1280,plain,spec,templateDefaults(spec),.2,true).items.every(i=>!i.highlight),'Manual deselection must suppress automatic emphasis');
  return {baseStyles:referenceCatalogue.bases.length,definitions:referenceCatalogue.templates.length,renderedFrames:referenceCatalogue.templates.length*4,loadedFontFamilies:templateFontLoads.size,failures};
}
