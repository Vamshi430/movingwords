async () => {
 // Moving Words' own styles (editor/movingwords-styles.json) and the renderer features they use.
 const original=studioSnapshot();
 const check=(v,m)=>{if(!v)throw Error(m);};
 const own=referenceCatalogue.bases.filter(s=>s.collection==='movingwords');
 const words=(list,step=.4)=>list.map((text,i)=>({text,start:i*step,end:(i+1)*step}));
 const ctx2d=()=>document.createElement('canvas').getContext('2d');
 try{
  // Listed first, in their own group, and the editor opens on them with the best catalogue styles mixed in.
  check(own.length>=25,'Expected at least 25 own styles, got '+own.length);
  check(referenceCatalogue.bases.slice(0,own.length).every(s=>s.collection==='movingwords'),'Own styles are not listed first');
  check(own.every(s=>referenceGroup(s)==='original'),'Own styles are not in the originals group');
  check(new Set(own.map(s=>s.id)).size===own.length&&own.every(s=>s.id.startsWith('mw_')),'Own style ids must be unique and start with mw_');
  check($('templateCollection').value==='best'&&templateLibraryFilter==='best','The style list does not open on Best styles');
  const shown=()=>[...$('templates').querySelectorAll('.template')].map(b=>b.dataset.templateId);
  gallerySignature='';renderTemplates();const best=shown(),picks=BEST_CATALOGUE_STYLES.map(id=>'ref:'+id);
  check(picks.every(id=>referenceCatalogue.byId.has(id.slice(4))),'A best style is not in the catalogue');
  check(best.length===own.length+legacyTemplateList.length+picks.length&&new Set(best).size===best.length,'Best styles has missing or repeated cards: '+best.length);
  check(best[0]==='ref:'+own[0].id&&best[2]===picks[0]&&best[5]===picks[1],'Catalogue picks are not mixed in between: '+best.slice(0,6).join(', '));
  check(own.every(s=>best.includes('ref:'+s.id))&&picks.every(id=>best.includes(id)),'Best styles left a style out');
  $('templateSearch').value='halo';$('templateSearch').oninput();check(shown().join()==='ref:flux_glow','Search in Best styles found '+shown().join());
  $('templateSearch').value='';$('templateCollection').value='originals';$('templateCollection').onchange();const names=[...$('templates').querySelectorAll('.template b')].map(b=>b.textContent);
  check(names[0]===own[0].name&&names.includes('Impact stack')&&!names.includes('Stacked'),'Originals list shows the wrong styles: '+names.slice(0,4).join(', '));
  for(const spec of own){const fonts=fontFamiliesFor(spec);check(fonts.every(f=>f==='Moving Words Paper'||TEMPLATE_FONT_AXES[f]||f==='League Gothic'),'Font without weights listed in '+spec.name+': '+fonts.join(', '));}

  // Number words become the highlight.
  {const spec=referenceCatalogue.byId.get('mw_big_number');const L=refLayout(ctx2d(),720,1280,{start:0,end:1.2,words:words(['only','5','left'])},spec,{...settings,...templateDefaults(spec)},1,false);
   check(L.items.find(i=>i.highlight)?.text==='5','Big Number did not pick the number');}

  // One at a Time shows only the word at that moment, playing or paused.
  {const spec=referenceCatalogue.byId.get('mw_one_word'),style={...settings,...templateDefaults(spec)},cap={start:0,end:2,words:words(['one','word','at','a','time'])};
   for(const [at,expect] of [[.5,'word'],[1.3,'a'],[1.95,'time']])for(const animate of [true,false]){const L=refLayout(ctx2d(),720,1280,cap,spec,style,at,animate);check(L.items.length===1&&L.items[0].text===expect,`One at a Time at ${at}s showed ${L.items.map(i=>i.text)}`);}}

  // Poster Block: every row as wide as the widest, unless the short word hit its size limit.
  {const spec=referenceCatalogue.byId.get('mw_poster');const L=refLayout(ctx2d(),720,1280,{start:0,end:1.6,words:words(['make','it','look','easy'])},spec,{...settings,...templateDefaults(spec)},1.9,false);
   const widest=Math.max(...L.items.map(i=>i.width));for(const item of L.items)if(item.text!=='IT')check(Math.abs(item.width-widest)/widest<.02,'Poster row not justified: '+item.text);
   const rows=[...L.items].sort((a,b)=>a.y-b.y);for(let i=1;i<rows.length;i++)check(rows[i].y-rows[i].height/2>=rows[i-1].y+rows[i-1].height/2-.5,'Poster rows overlap: '+rows[i-1].text+'/'+rows[i].text);}

  // Redacted: a word is under a light bar until it is said, then the bar is gone.
  {const spec=referenceCatalogue.byId.get('mw_redacted');await ensureTemplateFonts(spec);const W=360,H=240;
   const paint=at=>{const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,W,H);paintCaption(x,W,H,{start:0,end:2,manualHighlights:true,words:words(['never','again'],.6)},{...settings,...templateDefaults(spec),size:52,textX:50,position:50,animation:'template'},at,true);return x.getImageData(0,0,W,H).data;};
   const bright=d=>{let n=0;for(let i=0;i<d.length;i+=4)if(d[i]>200&&d[i+1]>200&&d[i+2]>190)n++;return n;};
   const covered=bright(paint(.3)),revealed=bright(paint(1.5));check(covered>revealed*1.5,`Redaction bar not drawn (${covered} vs ${revealed} light pixels)`);}

  // Behind You sits behind the person by itself; a caption's own Behind setting still wins.
  {const spec=referenceCatalogue.byId.get('mw_behind');captions=[{start:0,end:1,words:words(['this','changed'])},{start:1,end:2,words:words(['every','thing'])}];
   Object.assign(settings,templateDefaults(spec),{behindSubject:false});
   check(captionBehindSubject(captions[0])&&needsSubjectMask(),'Behind You is not behind the person');
   captions[1].style={behindSubject:false};check(!captionBehindSubject(captions[1]),'Caption Behind off is ignored');
   Object.assign(settings,templateDefaults(referenceCatalogue.byId.get('mw_chest')));check(!captionBehindSubject(captions[0]),'Another style stayed behind the person');}

  // Beside the face: into the clear side, alternating when both sides have room, narrowed to the space.
  {const spec=referenceCatalogue.byId.get('mw_small_big_small'),style={...settings,...templateDefaults(spec)},p={width:720,height:1280,dx:0,dy:0,x:360,y:640,angle:0};
   captions=[{start:0,end:1,words:words(['a','b'])},{start:1,end:2,words:words(['c','d'])}];
   const left=besideFacePlacement(720,1280,captions[0],style,spec,{x:.05,y:.3,width:.3,height:.2},p);check(left.textX>50,'Face on the left, block not on the right: '+left.textX);
   const a=besideFacePlacement(720,1280,captions[0],style,spec,{x:.4,y:.3,width:.2,height:.2},p),b=besideFacePlacement(720,1280,captions[1],style,spec,{x:.4,y:.3,width:.2,height:.2},p);
   check(a.textX<40&&b.textX>60,'Sides do not alternate: '+a.textX+', '+b.textX);check(a.fitWidthPct<40,'Block not narrowed to the side: '+a.fitWidthPct);
   check(Math.abs(a.position-40)<8,'Block not at face height: '+a.position);
   const none=besideFacePlacement(720,1280,captions[1],style,spec,null,null);check(none.textX===72,'No face: expected the right swing, got '+none.textX);}

  return {ownStyles:own.length,bestStylesMixedIn:true,listedFirst:true,numberHighlight:true,oneWordAtATime:true,posterRowsJustified:true,redaction:true,behindByStyle:true,besideFace:true};
 }finally{$('templateSearch').value='';$('templateCollection').value=templateLibraryFilter='best';gallerySignature='';restoreSnapshot(original);renderTemplates();}
}
