async () => {
 // Primary colour must reach normal words and the highlight colour must reach highlighted words in every
 // catalogue style; the spoken-word colour (secondary) must reach the word being spoken where a style marks it.
 const original=studioSnapshot();
 const W=300,H=200,caption={start:0,end:2,manualHighlights:true,words:[{text:'make',start:0,end:.4},{text:'every',start:.4,end:.8,highlight:true},{text:'word',start:.8,end:1.2},{text:'matter',start:1.2,end:1.6}]};
 const render=(style,at)=>{const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='#404040';x.fillRect(0,0,W,H);paintCaption(x,W,H,caption,style,at,true);return x.getImageData(0,0,W,H).data;};
 const diff=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>40)n++;return n;};
 const flip=v=>v==='#ff00aa'?'#00ffaa':'#ff00aa';
 const highlightIgnored=[],primaryIgnored=[],secondaryIgnored=[];
 // These show the spoken word by revealing letters or with a dark box, not with a colour.
 const noSpokenColour=new Set(['characters_snap_color','pill_pop']);
 for(const spec of referenceCatalogue.templates.filter(s=>!s.variantOf)){
  await ensureTemplateFonts(spec);
  const base={...settings,...templateDefaults(spec),size:52,textX:50,position:50,animation:'template'};
  const ref=render(base,1.9),hlAt=spec.onlyActive?.6:1.9;// one-word styles: while the highlighted word is on screen
  if(diff(render(base,hlAt),render({...base,accent:flip(base.accent)},hlAt))<30)highlightIgnored.push(spec.name);
  if(diff(ref,render({...base,textColor:flip(base.textColor)},1.9))<30)primaryIgnored.push(spec.name);
  const marksSpoken=spec.wordFill||(spec.active&&(spec.active.color||spec.active.background||spec.active.backgroundImage));
  if(marksSpoken&&!noSpokenColour.has(spec.id)){const mid=render(base,1.0);if(diff(mid,render({...base,secondary:flip(base.secondary)},1.0))<30&&diff(ref,render({...base,secondary:flip(base.secondary)},1.9))<30)secondaryIgnored.push(spec.name);}
 }
 // Projects saved before the colour roles keep their old rendering until a style is applied again.
 const oldProject=JSON.parse(studioSnapshot());delete oldProject.settings.colorModel;restoreSnapshot(JSON.stringify(oldProject));
 const legacyProjectKeepsModel1=settings.colorModel===1;
 restoreSnapshot(original);
 if(highlightIgnored.length)throw Error('Highlight colour ignored: '+highlightIgnored.join(', '));
 if(primaryIgnored.length)throw Error('Primary colour ignored: '+primaryIgnored.join(', '));
 if(secondaryIgnored.length)throw Error('Spoken-word colour ignored: '+secondaryIgnored.join(', '));
 return {styles:referenceCatalogue.templates.filter(s=>!s.variantOf).length,highlightEverywhere:true,primaryEverywhere:true,spokenWordColour:true,legacyProjectKeepsModel1,newProjectsUseColourRoles:studioDefaults.colorModel>=2};
}
