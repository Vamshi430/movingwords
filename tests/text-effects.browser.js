async () => {
 const results={},before=studioSnapshot(),W=360,H=640;
 const words=['Make','every','word','matter'].map((text,i)=>({text,start:i*.5,end:(i+1)*.5,highlight:i===1})),cue={start:0,end:2.4,manualHighlights:true,words};
 const surface=document.createElement('canvas');surface.width=W;surface.height=H;const c=surface.getContext('2d',{willReadFrequently:true});
 // Ink: how much is drawn, and the middle of it.
 const paint=(style,at,animate=true,caption=cue)=>{c.clearRect(0,0,W,H);paintCaption(c,W,H,caption,style,at,animate);const p=c.getImageData(0,0,W,H).data;let ink=0,x=0,y=0,dark=0,touched=0;for(let i=0;i<p.length;i+=4){const a=p[i+3];if(!a)continue;ink+=a;x+=a*(i/4%W);y+=a*Math.floor(i/4/W);if(p[i]+p[i+1]+p[i+2]<90)dark+=a;touched++;}return {ink,x:x/ink,y:y/ink,dark,touched};};
 try{
  if(!referenceCatalogue.ready)throw Error('Catalogue is not ready');
  const refSpec=referenceCatalogue.byId.get('minimal_clean')||referenceCatalogue.bases.find(s=>!s.line?.background&&!s.paperTag);await ensureTemplateFonts(refSpec);
  const looks={builtIn:{...settings,...originalStyleValues('editorial','pop','#ffffff'),size:70,textX:50,position:50},catalogue:{...settings,...templateDefaults(refSpec),size:70,textX:50,position:50}};
  const failures=[],check=(ok,message)=>{if(!ok)failures.push(message);};
  for(const [name,base] of Object.entries(looks)){
   const style=(extra)=>({...base,shadow:'none',animationUnit:'caption',animationEase:'out',animationTime:.4,animationOut:'none',...extra});
   const rest=paint(style({animation:'none'}),1.2);
   for(const animation of Object.keys(TEXT_MOTIONS)){
    const early=paint(style({animation}),.04),late=paint(style({animation}),1.2);
    check(early.ink<rest.ink*.98,`${name} ${animation} does not start faded`);
    check(Math.abs(late.ink-rest.ink)<rest.ink*.02,`${name} ${animation} does not settle`);
    check(Math.abs(paint(style({animation}),.04,false).ink-paint(style({animation:'none'}),.04,false).ink)<rest.ink*.02,`${name} ${animation} hides a paused caption`);
   }
   // Compared at the same moment, because a style can change its own layout over time.
   const at=(animation,t=.05)=>paint(style({animation,animationEase:'linear'}),t),still=paint(style({animation:'none'}),.05);
   check(at('slide').y>still.y+5,name+' slide up must start below');check(at('slide-down').y<still.y-5,name+' slide down must start above');
   check(at('slide-left').x>still.x+5,name+' slide left must start right');check(at('slide-right').x<still.x-5,name+' slide right must start left');
   check(at('blur',.2).touched>at('fade',.2).touched*1.1,name+' blur must soften the letters');
   // Leaving: gone at the end, untouched before, and in the named direction.
   for(const animationOut of Object.keys(TEXT_EXITS)){const s=style({animation:'none',animationOut,animationEase:'linear'});check(paint(s,2.39).ink<rest.ink*.2,`${name} ${animationOut} must leave`);check(Math.abs(paint(s,1.2).ink-rest.ink)<rest.ink*.02,`${name} ${animationOut} must wait for the end`);}
   check(paint(style({animation:'none',animationOut:'slide',animationEase:'linear'}),2.3).y<rest.y-3,name+' slide up must leave upwards');
   // Word by word follows the speech; all together does not.
   check(paint(style({animation:'fade',animationUnit:'word'}),.4).ink<rest.ink*.6,name+' word by word must wait for each word');
   // Shadow: none has no dark pixels, custom does, in the chosen direction, and further strength is darker.
   const shade=extra=>paint({...style({animation:'none'}),shadow:'custom',shadowColor:'#000000',shadowStrength:100,shadowBlur:0,shadowDistance:40,shadowAngle:90,...extra},1.2);
   check(rest.dark<rest.ink*.02,name+' none must remove the shadow');check(shade().dark>rest.ink*.2,name+' custom shadow must show');
   check(shade().y>rest.y+3,name+' direction 90 must fall down');check(shade({shadowAngle:0}).x>rest.x+3,name+' direction 0 must fall right');
   check(shade({shadowBlur:60,shadowStrength:200}).ink>shade({shadowBlur:60,shadowStrength:80}).ink,name+' strength must darken');
   check(shade({shadowStrength:0}).ink===rest.ink,name+' zero strength must draw nothing');
   // The letters themselves stay clean: no shadow falls on them.
   const bright=s=>{paint(s,1.2);const p=c.getImageData(0,0,W,H).data;let n=0;for(let i=0;i<p.length;i+=4)if(p[i+3]>250&&p[i]>250&&p[i+1]>250&&p[i+2]>250)n++;return n;};
   check(bright({...style({animation:'none'}),shadow:'custom',shadowStrength:200,shadowBlur:100,shadowDistance:30})>=bright(style({animation:'none'}))*.98,name+' shadow falls on letters');
  }
  // Every style accepts them without an error and still draws.
  await Promise.all(referenceCatalogue.bases.map(spec=>ensureTemplateFonts(spec)));
  for(const spec of referenceCatalogue.bases)try{const p=paint({...settings,...templateDefaults(spec),animation:'blur-up',animationOut:'slide-down',shadow:'custom'},1.2);check(p.ink>0,spec.id+' is empty');}catch(e){failures.push(spec.id+': '+e.message);}
  for(const [kind,t] of [['out',.3],['in',.3],['in-out',.2]]){const e=textEase(t,kind);check(kind==='out'?e>t:e<t,'easing '+kind);}
  check(textEase(0,'in-out')===0&&textEase(1,'bounce')===1,'easing ends');
  results.failures=failures;results.drawing=failures.length===0;
  // The controls: one click, one undo step, saved with the project, and per caption.
  setPanel('captions');setInspector('text');$('styleScope').value='all';$('styleScope').dispatchEvent(new Event('change'));
  const chip=(id,name)=>[...$(id).closest('.text-effect').querySelectorAll('.effect-chip')].find(b=>b.textContent===name),old=settings.animation,back=historyBack.length;
  chip('animation','Slide down').click();
  results.chipSets=settings.animation==='slide-down'&&settings.animationTime===.3&&chip('animation','Slide down').getAttribute('aria-pressed')==='true';
  results.chipPlays=!!textMotionTrial();
  results.oneUndo=historyBack.length===back+1;$('undo').click();results.undoRestores=settings.animation===old;
  chip('shadow','Drop').click();
  results.shadowControlsOpen=settings.shadow==='custom'&&!$('shadowBlur').closest('label').hidden&&settings.shadowDistance===10;
  $('shadowDistance').value='33';$('shadowDistance').dispatchEvent(new Event('input',{bubbles:true}));
  results.sliderChangesShadow=settings.shadowDistance===33&&chip('shadow','Drop').getAttribute('aria-pressed')==='false';
  chip('shadow','Glow').click();results.glowTakesHighlight=settings.shadowColor===settings.accent;
  chip('shadow','Hard').click();results.shadowDarkAgain=settings.shadowColor==='#000000';
  chip('shadow','None').click();results.noneHidesControls=$('shadowBlur').closest('label').hidden;
  selected=0;$('styleScope').value='selected';$('styleScope').dispatchEvent(new Event('change'));chip('animation','Blur in').click();
  results.onlySelected=captions[0].style.animation==='blur'&&settings.animation!=='blur'&&!captions[1]?.style?.animation;
 }finally{textTrial=null;$('styleScope').value='all';$('styleScope').dispatchEvent(new Event('change'));restoreSnapshot(before);}
 if(results.failures?.length)throw Error(results.failures.length+": "+results.failures.slice(0,12).join(' | '));
 return results;
}
