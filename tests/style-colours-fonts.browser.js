async () => {
 // The three colours (Words, Highlighted words, Current word) reach the caption in every style: all catalogue styles
 // and their motion variants, and the built-in styles; in the style's own font and in fonts picked from each font
 // group, including Telugu text in a Telugu font. color-roles.browser.js covers the base styles in their own fonts.
 const original=studioSnapshot();
 const W=300,H=200,latin=[{text:'make',start:0,end:.4},{text:'every',start:.4,end:.8,highlight:true},{text:'word',start:.8,end:1.2},{text:'matter',start:1.2,end:1.6}];
 const telugu=[{text:'ప్రతి',start:0,end:.4},{text:'మాట',start:.4,end:.8,highlight:true},{text:'ముఖ్యం',start:.8,end:1.2},{text:'కదా',start:1.2,end:1.6}];
 const render=(style,words,at)=>{const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='#404040';x.fillRect(0,0,W,H);paintCaption(x,W,H,{start:0,end:2,manualHighlights:true,words},style,at,true);return x.getImageData(0,0,W,H).data;};
 const diff=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>40)n++;return n;};
 const flip=v=>v==='#ff00aa'?'#00ffaa':'#ff00aa';
 // These show the spoken word by revealing letters or with a dark box, not with a colour.
 const noSpokenColour=new Set(['characters_snap_color','pill_pop']);
 const fonts=[null,'"Anton", sans-serif','"Playfair Display", serif','"Dancing Script", cursive','"JetBrains Mono", monospace','"Inter", sans-serif'];
 for(const f of fonts.filter(Boolean))await ensureTemplateFonts({fontFamily:f});
 await ensureTemplateFonts({fontFamily:'"Noto Sans Telugu", sans-serif'},telugu.map(w=>w.text).join(' '));await document.fonts.ready;
 const styles=[];
 for(const spec of referenceCatalogue.templates){await ensureTemplateFonts(referenceCatalogue.byId.get(spec.variantOf)||spec);await ensureTemplateFonts(spec);
  const marks=spec.wordFill||(spec.active&&(spec.active.color||spec.active.background||spec.active.backgroundImage));
  styles.push({name:spec.name+(spec.variantOf?' ('+spec.id+')':''),style:{...settings,...templateDefaults(spec),size:52,textX:50,position:50},spoken:!!marks&&!noSpokenColour.has(spec.variantOf||spec.id)&&!noSpokenColour.has(spec.id),oneWord:!!spec.onlyActive});}
 // The built-in styles colour the word being spoken (colour version 3). Applied fresh, Current word equals Words,
 // so they look exactly as before until another colour is picked; projects saved on version 2 keep their old look.
 const unchangedByDefault=[],oldProjectsUnchanged=[];
 for(const [id,name] of legacyTemplateList){
  const fresh={...settings,...originalStyleValues(id,'pop','#ffffff'),font:'sans-serif',fontOverride:false,textColor:'#ffffff',accent:'#22c55e',size:52,textX:50,position:50};
  const before={...fresh,colorModel:2};
  if(diff(render(fresh,latin,1.0),render(before,latin,1.0))>0)unchangedByDefault.push(name);
  if(diff(render({...before,secondary:'#ff00aa'},latin,1.0),render(before,latin,1.0))>0)oldProjectsUnchanged.push(name);
  styles.push({name:'Moving Words '+name,style:{...fresh,secondary:'#ff875d'},spoken:true});
 }
 if(unchangedByDefault.length)throw Error('Looks different by default: '+unchangedByDefault.join(', '));
 if(oldProjectsUnchanged.length)throw Error('Old projects change: '+oldProjectsUnchanged.join(', '));
 const missed={words:[],highlight:[],spoken:[]};let checks=0;
 // One-word styles show only the word being spoken, so their highlight is checked while the highlighted word is on screen.
 const check=(label,style,words,spoken,oneWord)=>{
  const ref=render(style,words,1.9),hlAt=oneWord?.6:1.9,hlRef=oneWord?render(style,words,hlAt):ref;
  if(diff(hlRef,render({...style,accent:flip(style.accent)},words,hlAt))<30)missed.highlight.push(label);
  if(diff(ref,render({...style,textColor:flip(style.textColor)},words,1.9))<30)missed.words.push(label);
  if(spoken){const mid=render(style,words,1.0);if(diff(mid,render({...style,secondary:flip(style.secondary)},words,1.0))<30&&diff(ref,render({...style,secondary:flip(style.secondary)},words,1.9))<30)missed.spoken.push(label);}
  checks++;
 };
 try{
  for(const s of styles){
   for(const font of fonts)check(s.name+' · '+(font?font.split(',')[0].replace(/"/g,''):'own font'),font?{...s.style,font,fontOverride:true}:s.style,latin,s.spoken,s.oneWord);
   check(s.name+' · Telugu',{...s.style,font:'"Noto Sans Telugu", sans-serif',fontOverride:true},telugu,s.spoken,s.oneWord);
  }
 }finally{restoreSnapshot(original);}
 const report=Object.entries(missed).filter(([,v])=>v.length).map(([k,v])=>k+' colour ignored in '+v.length+': '+v.slice(0,12).join(', ')+(v.length>12?' …':''));
 if(report.length)throw Error(report.join(' | '));
 return {styles:styles.length,fontsPerStyle:fonts.length+1,checks,wordsEverywhere:true,highlightEverywhere:true,currentWordEverywhere:true,builtInStylesUnchangedByDefault:true,oldProjectsUnchanged:true};
}
