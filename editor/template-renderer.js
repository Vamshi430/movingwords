'use strict';
// Independent Canvas implementation of the catalogue's declarative typography rules.
const refClamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function refHash(text){let h=2166136261;for(const c of String(text)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
function refUnit(value,size){if(typeof value==='number')return value;const s=String(value||0),n=parseFloat(s)||0;return s.includes('em')?n*size:s.includes('px')?n*size/13:n;}
function refFade(color,alpha){const hex=String(color||'').trim().replace('#','');if(!/^[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/.test(hex))return color;const full=hex.length===3?[...hex].map(c=>c+c).join(''):hex;const n=parseInt(full,16);return `rgba(${n>>16&255},${n>>8&255},${n&255},${alpha})`;}
function refTokens(value,style){return String(value??'').replace(/\{(text|accent|secondary)@([\d.]+)\}/g,(m,role,alpha)=>refFade(role==='text'?style.textColor:role==='accent'?style.accent:(style.secondary||'#38bdf8'),alpha)).replaceAll('{text}',style.textColor).replaceAll('{accent}',style.accent).replaceAll('{secondary}',style.secondary||'#38bdf8');}
function refFamily(family){return String(family||'sans-serif').replace('var(--font-instrument-serif)',"'Instrument Serif'").replace("var(--font-jetbrains-mono)","'JetBrains Mono'").replace(/var\(--[^)]+\)/g,"'Geist'").replace("'FX Paper Tag'","'Moving Words Paper'");}
function refCase(text,css,spec){const transform=css.textTransform||(spec.uppercase?'uppercase':'');return transform==='uppercase'?text.toUpperCase():transform==='lowercase'?text.toLowerCase():transform==='capitalize'?text.replace(/^\p{L}/u,c=>c.toUpperCase()):text;}
function refFont(item){return `${item.css.fontStyle||'normal'} ${item.css.fontWeight||600} ${item.size}px ${refFamily(item.css.fontFamily)}`;}
function refEase(t,kind){t=refClamp(t,0,1);if(kind==='spring'||kind==='bounce'){const overshoot=kind==='bounce'?2.6:1.7;return 1+(overshoot+1)*(t-1)**3+overshoot*(t-1)**2;}return 1-(1-t)**3;}
function refPadding(css,size){const vals=String(css.padding||'0').split(/\s+/).map(v=>refUnit(v,size));return [vals[0]||0,vals[1]??vals[0]??0,vals[2]??vals[0]??0,vals[3]??vals[1]??vals[0]??0];}
function refShadows(value,size,style){const text=refTokens(value,style);return text.split(/,(?![^()]*\))/).map(shadow=>{const match=shadow.trim().match(/^(-?[\d.]+(?:px|em)?)\s+(-?[\d.]+(?:px|em)?)\s+(-?[\d.]+(?:px|em)?)\s+(.+)$/);return match?{x:refUnit(match[1],size),y:refUnit(match[2],size),blur:refUnit(match[3],size),color:match[4]}:null;}).filter(Boolean);}
function refGradient(context,css,item,style){const value=refTokens(css.backgroundImage,style);if(!value.includes('gradient'))return null;const vertical=/180deg|to bottom/.test(value),gradient=context.createLinearGradient(vertical?0:-item.width/2,vertical?-item.size*.6:0,vertical?0:item.width/2,vertical?item.size*.6:0);const stops=[...value.matchAll(/(#[\da-fA-F]{3,8}|rgba?\([^)]*\))(?:\s+([\d.]+)%)?/g)];if(stops.length<2)return null;stops.forEach((match,i)=>gradient.addColorStop(match[2]?Number(match[2])/100:i/(stops.length-1),match[1]));return gradient;}
function refGlyphs(context,item,text,draw,fxTime=0,spec={}){if(!item.tracking&&spec.highlightFx!=='wiggle'){draw(text,-item.width/2);return;}let x=-item.width/2;for(const [i,char] of [...text].entries()){context.save();if(spec.highlightFx==='wiggle'&&item.highlight){const seed=refHash(item.text+i),phase=fxTime*10+seed%30;context.translate(0,Math.sin(phase)*item.size*.025);context.rotate(Math.sin(phase*.7)*.025);}draw(char,x);context.restore();x+=context.measureText(char).width+item.tracking;}}
function refPaper(context,item,spec,at,style){const pad=refPadding(item.css,item.size),w=item.width+pad[1]+pad[3],h=item.size+pad[0]+pad[2];context.save();const seed=refHash(item.text+item.i),boil=Math.floor(at*1000/(spec.paperTag.boilMs||140));context.rotate(((seed%200/100-1)*(spec.paperTag.tiltDeg||1.8)+Math.sin(boil+seed)*(spec.paperTag.boilDeg||0))*Math.PI/180);context.translate((seed%7-3)*item.size*(spec.paperTag.nudgeEm||.07)*.15,0);if(ownShadow(style)){context.shadowColor='rgba(25,15,5,.35)';context.shadowBlur=item.size*.15;context.shadowOffsetY=item.size*.08;}context.fillStyle=refTokens(item.css.background||'{accent}',style);context.beginPath();const left=-w/2,top=-h/2;context.moveTo(left,top);for(let i=1;i<=10;i++)context.lineTo(left+w*i/10,top+((seed>>(i%12))%3-1)*item.size*.012);context.lineTo(w/2,h/2);for(let i=9;i>=0;i--)context.lineTo(left+w*i/10,h/2+((seed>>(i%12))%3-1)*item.size*.012);context.closePath();context.fill();context.shadowBlur=0;context.globalAlpha=.07;context.fillStyle='#fff';for(let i=0;i<24;i++){const n=refHash(seed+':'+i);context.fillRect(left+n%1000/1000*w,top+(n>>>10)%1000/1000*h,1.2,1.2);}context.restore();}
function refPocket(context,main,width,bottom){
 if(!main||width>=main.width*1.3)return 0;
 context.save();context.font=refFont(main);
 const chars=[...main.text],obstacles=bottom?/[A-Zgjpqyf]/:/[A-Z0-9bdfhklt?!|()[\]{}'"/\\]/;
 const min=-.15*main.width,max=1.15*main.width,pad=.08*main.size,spans=[];
 let prefix='';
 for(let i=0;i<chars.length;i++){const left=context.measureText(prefix).width+i*main.tracking;prefix+=chars[i];const right=context.measureText(prefix).width+(i+1)*main.tracking;if(obstacles.test(chars[i]))spans.push([Math.max(min,left-pad),Math.min(max,right+pad)]);}
 context.restore();let cursor=min,best=main.width/2,distance=Infinity;
 const consider=(a,b)=>{if(b-a<width)return;const candidate=refClamp(main.width/2,a+width/2,b-width/2),d=Math.abs(candidate-main.width/2);if(d<distance){distance=d;best=candidate;}};
 for(const [a,b] of spans){consider(cursor,a);cursor=Math.max(cursor,b);}consider(cursor,max);
 return best-main.width/2;
}
function refLayoutUnanchored(context,W,H,caption,spec,style,at,animate,appearances=null){const words=caption.words;if(!words.length)return {items:[],bounds:{width:1,height:1}};const base=Number(style.size||60)*W/720,manual=words.findIndex(w=>w.highlight);let focal=manual;if(focal<0&&spec.defaultHighlightRule==='number'){const n=words.findIndex(w=>/\d/.test(w.text));if(n>=0)focal=n;}if(focal<0){if(spec.autoHighlightLast)focal=words.length-1;else if(spec.lockupOrder==='spoken'||spec.defaultHighlightRule==='middle')focal=Math.min(1,words.length-1);else if(spec.lockupOrder==='overlay')focal=0;else{const limit=spec.defaultHighlightRule==='longest3'?Math.min(3,words.length):words.length;focal=words.slice(0,limit).reduce((best,w,i)=>w.text.length>words[best].text.length?i:best,0);}}const seed=refHash(words.map(w=>w.text).join(' '));if(spec.lineVariants?.length)spec={...spec,...spec.lineVariants[seed%spec.lineVariants.length]};const active=words.findIndex((w,i)=>at>=(w.start??caption.start+(caption.end-caption.start)*i/words.length)&&at<(w.end??caption.start+(caption.end-caption.start)*(i+1)/words.length));const box=W*(spec.defaultBoxWidthPct||92)/100;let groups=[];
 // One word at a time: only the word at this moment (the last one started, between words), in playback and when paused;
 // before the first word starts, the focal word.
 if(spec.onlyActive){const started=words.reduce((last,w,i)=>(w.start??caption.start+(caption.end-caption.start)*i/words.length)<=at?i:last,-1),shown=active>=0?active:started>=0?started:focal;groups=[{indices:[shown],mul:1,align:'center'}];
 }else if(spec.lockupLongestMiddle){let top=[],bottom=[],middle=[focal],top2=[];const rest=words.map((_,i)=>i).filter(i=>i!==focal);if(spec.lockupFourRows){const first=rest.filter(i=>i<3).sort((a,b)=>words[a].text.length-words[b].text.length);top=first.slice(0,1);top2=first.slice(1);bottom=rest.filter(i=>i>=3);}else if(spec.lockupOrder==='around'){top=rest.filter(i=>i<focal);bottom=rest.filter(i=>i>focal);}else if(spec.lockupOrder==='overlay'){bottom=rest;}else if(spec.lockupOrder==='above'){top=rest;}else if(spec.lockupOrder==='spoken'){top=rest.slice(0,1);bottom=rest.slice(1);}else{top=rest.slice(0,Math.ceil(rest.length/2));bottom=rest.slice(Math.ceil(rest.length/2));}const mult=spec.lockupRowSizeMul||[1,1.8,1];groups=spec.lockupFourRows?[{indices:top,role:'top',mul:mult[0]},{indices:top2,role:'top2',mul:mult[1]},{indices:middle,role:'middle',mul:mult[2]},{indices:bottom,role:'bottom',mul:mult[3]}]:[{indices:top,role:'top',mul:mult[0]},{indices:middle,role:'middle',mul:mult[1]},{indices:bottom,role:'bottom',mul:mult[2]}];for(const group of groups)group.align=spec.lockupRowAlign?.[({middle:'mid',bottom:'bot'})[group.role]||group.role]||'center';
 }else if(spec.layout==='stack'){groups=[{indices:words.map((_,i)=>i).filter(i=>i<focal),role:'top',mul:.72,align:'left'},{indices:[focal],role:'middle',mul:1.6,align:'center'},{indices:words.map((_,i)=>i).filter(i=>i>focal),role:'bottom',mul:.72,align:'right'}];
 }else if(spec.layout==='scatter'){groups=words.map((_,i)=>({indices:[i],mul:i===focal?(spec.highlightSizeMul||2.6):1,align:['left','center','right'][(seed+i*7)%3]}));
 }else if(spec.oneWordPerLine){groups=words.map((_,i)=>({indices:[i],mul:spec.perWordSizeMul?.[i%spec.perWordSizeMul.length]||1,align:spec.perWordAlign?.[i%spec.perWordAlign.length]||'center',indent:i*(spec.staircaseIndentEm||0)*base}));
 }else if(spec.splitTwoLines&&words.length>1){let split=spec.splitTopFixed|| (spec.splitBottomCount?words.length-spec.splitBottomCount:Math.ceil(words.length/2));split=refClamp(split,1,words.length-1);const counts=[words.slice(0,split).reduce((n,w)=>n+w.text.length,0),words.slice(split).reduce((n,w)=>n+w.text.length,0)];groups=[{indices:words.map((_,i)=>i).slice(0,split),role:'top',mul:spec.splitRowSizeMul?.[0]||1,align:spec.splitRowAlign?.[0]||spec.wordAlign||'center'},{indices:words.map((_,i)=>i).slice(split),role:'bottom',mul:spec.splitRowSizeMul?.[1]||1,align:spec.splitRowAlign?.[1]||spec.wordAlign||'center',indent:(spec.splitBottomIndentEm||0)*base}];if(spec.sizeByLineLength)groups.forEach((g,i)=>g.mul=2*counts[1-i]/(counts[0]+counts[1]));
 }else groups=[{indices:words.map((_,i)=>i),mul:1,align:spec.wordAlign||'center'}];
 groups=groups.filter(g=>g.indices.length);const allItems=[];
 function buildItem(i,group,groupIndex){const word=words[i],start=word.start??caption.start+(caption.end-caption.start)*i/words.length,end=word.end??caption.start+(caption.end-caption.start)*(i+1)/words.length;const highlighted=word.highlight||(!caption.manualHighlights&&manual<0&&(spec.autoHighlightLongest||spec.autoHighlightLast)&&i===focal),isActive=animate&&i===active,isPast=animate&&at>=end;let css={...spec.base,...(isPast?spec.past:{}),...(highlighted?spec.highlight:{}),...(isActive?spec.active:{})};if(style.font)css.fontFamily=style.font;else css.fontFamily=spec.fontFamily;css={...css,...(spec.perWordCss?.[i%spec.perWordCss.length]||{})};if(spec.splitTwoLines){css={...css,...spec.splitRowCss?.[group.role]};if(groupIndex===0)css={...css,...spec.splitRowCss?.[group.role+'First']};}if(spec.lockupLongestMiddle)css={...css,...spec.lockupRowCss?.[group.role]};if(highlighted&&spec.highlightFontFamily)css.fontFamily=spec.highlightFontFamily;if(style.fontOverride)css.fontFamily=style.font;if((style.colorModel||1)>=2)css=refColorRoles(css,spec,highlighted,isActive);const mul=(group.mul||1)*(highlighted&&spec.highlightSizeMul&&!spec.layout?spec.highlightSizeMul:1);const size=base*mul,text=refCase(word.text,css,spec);const defaultTracking=spec.defaultLetterSpacing??(parseFloat(spec.base?.letterSpacing)||0);let tracking=refUnit(css.letterSpacing,size)+((Number(style.letterSpacing)||0)-defaultTracking)*size;if(spec.lineTrackEm&&animate)tracking+=Math.min(spec.lineTrackEm,(at-caption.start)*(spec.lineTrackRate||.06))*size;const item={i,text,start,end,captionStart:words[0].start??caption.start,highlight:highlighted,isActive,isPast,css,size,tracking,role:group.role};if(appearances?.has(i)){const appearance=appearances.get(i);Object.assign(item,{css:appearance.css,size:appearance.size,tracking:appearance.tracking,highlight:appearance.highlight});item.text=refCase(word.text,item.css,spec);}context.font=refFont(item);const metrics=context.measureText(item.text);item.width=metrics.width+Math.max(0,[...item.text].length-1)*item.tracking;item.ascent=metrics.actualBoundingBoxAscent||item.size*.75;item.descent=metrics.actualBoundingBoxDescent||item.size*.2;item.height=(item.ascent+item.descent)*(Number(item.css['--fx-scale-y'])||1);return item;}
 for(const group of groups){group.items=group.indices.map((i,j)=>buildItem(i,group,j));if(spec.growFromCenter&&animate)group.items=group.items.filter(item=>item.start<=at);group.gap=(Number(style.wordSpacing??spec.defaultWordSpacing??4))*base/13+base*.08;group.width=group.items.reduce((sum,item)=>sum+item.width,0)+Math.max(0,group.items.length-1)*group.gap;group.height=Math.max(base*.5,...group.items.map(item=>item.height));if(appearances&&group.items.length)group.mul=Math.max(...group.items.map(item=>item.size))/base;}
 // Poster rows: every row is scaled to the widest row, within limits, so the block reads as one justified shape.
 if(spec.justifyRows&&groups.length>1){const target=Math.max(...groups.map(g=>g.width));for(const group of groups){if(!group.items.length)continue;const f=refClamp(target/Math.max(1,group.width),.5,spec.justifyMax||2.6);if(Math.abs(f-1)<.01)continue;group.mul=(group.mul||1)*f;group.items=group.indices.map((i,j)=>buildItem(i,group,j));group.width=group.items.reduce((sum,item)=>sum+item.width,0)+Math.max(0,group.items.length-1)*group.gap;group.height=Math.max(base*.5,...group.items.map(item=>item.height));}}
 if(groups.length===1&&!spec.oneWordPerLine&&!spec.lockupLongestMiddle&&!spec.splitTwoLines&&!spec.layout){const source=groups[0],wrapped=[];let group={...source,items:[],width:0};for(const item of source.items){const force=spec.forceBreakOnHighlight&&item.highlight;if(group.items.length&&(group.width+item.width+source.gap>box||force)){wrapped.push(group);group={...source,items:[],width:0};}group.width+=(group.items.length?source.gap:0)+item.width;group.items.push(item);if(force){wrapped.push(group);group={...source,items:[],width:0};}}if(group.items.length)wrapped.push(group);groups=wrapped;for(const g of groups)g.height=Math.max(...g.items.map(item=>item.height));}
 const maxWidth=Math.max(base,...groups.map(g=>g.width+Math.abs(g.indent||0))),lineSpacing=Number(style.lineSpacing)||spec.defaultLineSpacing||1.3;let y=0;for(const [row,g] of groups.entries()){g.y=y+g.height/2;y+=g.height*Math.max(.4,lineSpacing);if(row&&g.role==='bottom'&&spec.splitBottomPullEm)g.y-=base*spec.splitBottomPullEm;}
 if(spec.lockupLongestMiddle){
  const main=groups.find(g=>g.role==='middle'),M=base*(main?.mul||1),C=spec.lockupSpacingBase||spec.defaultLineSpacing||1.3,S=lineSpacing/C;
  let previous=null;
  for(const g of groups){
   const R=g.mul||1,ascent=Math.max(...g.items.map(i=>i.ascent)),descent=Math.max(...g.items.map(i=>i.descent));
   g.nominalHeight=base*R*(g.role==='middle'?Math.max(lineSpacing,1.05):lineSpacing);
   if(spec.lockupMetricPack)g.nominalHeight=(ascent-.35*base*(R-1))/.72;
   let pull=0;
   if(previous){
    if(spec.lockupMetricPack){const desired=.02*M+(lineSpacing-C)*base+(g.role==='bottom'?.07*M:0);pull=previous.nominalHeight-(previous.ascent+previous.descent+desired);}
    else if(g.role==='middle')pull=Math.max(0,.28*previous.nominalHeight+.72*g.nominalHeight-(spec.lockupNestEm??.55)*M*S);
    else if(g.role==='top2')pull=Math.max(0,.28*previous.nominalHeight+.72*g.nominalHeight-.78*base*R*S);
    else if(g.role==='bottom')pull=spec.lockupBotNestEm!==undefined?.28*previous.nominalHeight+.72*g.nominalHeight-(spec.lockupBotNestEm*M+(lineSpacing-C)*base):-.2*M*S;
   }
   g.rowTop=previous?previous.rowTop+previous.nominalHeight-pull:0;
   g.ascent=ascent;g.descent=descent;g.y=g.rowTop+.72*g.nominalHeight+.35*base*(R-1)-(ascent-descent)/2;previous=g;
  }
 }

 for(const [row,g] of groups.entries()){let gap=g.gap;if(g.align==='justify'&&g.items.length>1)gap=Math.max(g.gap,(maxWidth-g.items.reduce((s,i)=>s+i.width,0))/(g.items.length-1));const actualWidth=g.items.reduce((s,i)=>s+i.width,0)+gap*Math.max(0,g.items.length-1);let x=g.align==='left'?-maxWidth/2:g.align==='right'?maxWidth/2-actualWidth:-actualWidth/2;x+=g.indent||0;if(spec.lockupTopIndentPct&&(g.role==='top'||g.role==='top2'))x+=(g.align==='right'?-1:1)*maxWidth*spec.lockupTopIndentPct/100;if(spec.lockupRowOffsetEm&&g.role!=='middle'){const key=g.role==='bottom'?'bot':'top',main=groups.find(r=>r.role==='middle'),mainSize=base*(main?.mul||1),mainWidth=main?.width||maxWidth;x=g.role==='bottom'?mainWidth/2+(spec.lockupRowOffsetEm[key]||0)*mainSize-actualWidth:-mainWidth/2+(spec.lockupRowOffsetEm[key]||0)*mainSize;}if((spec.lockupPocketShift&&g.role==='top')||(spec.lockupPocketShiftBottom&&g.role==='bottom')){const main=groups.find(r=>r.role==='middle');if(main?.items.length===1)x+=refPocket(context,main.items[0],actualWidth,g.role==='bottom');}for(const item of g.items){item.x=x+item.width/2;item.y=g.y;item.row=row;allItems.push(item);x+=item.width+gap;}}
 const left=Math.min(0,...allItems.map(i=>i.x-i.width/2-base*.15)),right=Math.max(0,...allItems.map(i=>i.x+i.width/2+base*.15)),top=Math.min(0,...allItems.map(i=>i.y-i.height/2-base*.15)),bottom=Math.max(0,...allItems.map(i=>i.y+i.height/2+base*.15));return {items:allItems,bounds:{left,right,top,bottom,width:right-left,height:bottom-top},base,spec,seed};}
// Keep template word roles/order; remeasure transferred appearances before layout.
function refLayout(context,W,H,caption,spec,style,at,animate){
 if(!caption.highlightLayout)return refLayoutUnanchored(context,W,H,caption,spec,style,at,animate);
 const anchorCaption={...caption,highlightLayout:null,manualHighlights:caption.highlightLayout.manual,words:caption.words.map((w,i)=>({...w,highlight:!!caption.highlightLayout.flags[i]}))};
 const anchor=refLayoutUnanchored(context,W,H,anchorCaption,spec,style,at,animate);
 const appearance=refLayoutUnanchored(context,W,H,anchorCaption,spec,style,at,false);
 const byIndex=new Map(appearance.items.map(item=>[item.i,item]));
 // Transfer the standout appearance without moving words into different template slots.
 const emphasis=appearance.items.reduce((best,item)=>!best||item.size>best.size+.001||(Math.abs(item.size-best.size)<.001&&item.highlight&&!best.highlight)?item:best,null);
 const selectedNormal=appearance.items.find(item=>caption.words[item.i].highlight&&item.i!==emphasis?.i);
 const neutral=selectedNormal||appearance.items.find(item=>item.i!==emphasis?.i&&!item.highlight)||emphasis;
 anchor.items=anchor.items.map(original=>{
  const highlighted=!!caption.words[original.i].highlight,own=byIndex.get(original.i);
  const donor=highlighted?emphasis:(original.i===emphasis?.i||own.highlight)?neutral:own;
  if(!donor)return original;
  const css={...donor.css,...(original.isPast?spec.past:{}),...(original.isActive?spec.active:{})};
  const item={...original,css,size:donor.size,tracking:donor.tracking,highlight:highlighted};
  item.text=refCase(caption.words[item.i].text,css,spec);context.font=refFont(item);const metrics=context.measureText(item.text);
  item.width=metrics.width+Math.max(0,[...item.text].length-1)*item.tracking;item.ascent=metrics.actualBoundingBoxAscent||item.size*.75;item.descent=metrics.actualBoundingBoxDescent||item.size*.2;item.height=(item.ascent+item.descent)*(Number(css['--fx-scale-y'])||1);
  return item;
 });
 return refLayoutUnanchored(context,W,H,anchorCaption,spec,style,at,animate,new Map(anchor.items.map(item=>[item.i,item])));
}

// Marks drawn on the highlighted word in the highlight colour, while its letters keep the words colour:
// strike (a hand-drawn line through it), loop (a hand-drawn ring around it), bar (a thick bar under it, wiped on)
// and echo (outline copies stacked above it). Each starts a moment after the word does and draws itself on.
const REF_FX_ACCENT=new Set(['strike','loop','bar','echo']);
function refFxProgress(spec,item,at,animate,delay,duration){return animate?refClamp((at-item.start-(spec.fxDelayMs??delay)/1000)/((spec.fxDurationMs||duration)/1000),0,1):1;}
function refStrokePart(context,points,e){if(e<=0||points.length<2)return;const total=points.length-1,end=total*e,whole=Math.floor(end);context.beginPath();context.moveTo(points[0][0],points[0][1]);for(let i=1;i<=whole;i++)context.lineTo(points[i][0],points[i][1]);if(whole<total){const f=end-whole,a=points[whole],b=points[whole+1];context.lineTo(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f);}context.stroke();}
function refMark(context,item,spec,at,animate,style){
 const kind=spec.highlightFx,s=item.size,w=item.width,top=-item.ascent,bottom=item.descent,seed=refHash(item.text+item.i),wob=n=>((refHash(seed+':'+n)%1000)/1000-.5);
 const p=refFxProgress(spec,item,at,animate,kind==='bar'?60:180,kind==='loop'?520:kind==='bar'?260:340);if(p<=0)return;const e=refEase(p,'out');
 context.save();context.strokeStyle=context.fillStyle=refTokens('{accent}',style);context.lineCap='round';context.lineJoin='round';context.shadowColor='rgba(0,0,0,.35)';context.shadowBlur=s*.08;
 if(kind==='bar'){context.shadowBlur=0;context.fillRect(-w/2-s*.04,bottom+s*.07,(w+s*.08)*e,s*.13);}
 else if(kind==='strike'){
  const y=-item.ascent*.4,x0=-w/2-s*.12,len=w+s*.24,line=[];for(let i=0;i<=24;i++){const t=i/24;line.push([x0+len*t,y+s*(.035-.07*t)+Math.sin(t*Math.PI)*s*.025*wob(1)]);}
  context.lineWidth=s*.085;refStrokePart(context,line,refClamp(e/.75,0,1));
  const e2=refClamp((p-.62)/.38,0,1);if(e2>0){const back=[];for(let i=0;i<=16;i++){const t=i/16;back.push([x0+len*(1-t*.94),y+s*(.06+.05*t)]);}context.lineWidth=s*.05;refStrokePart(context,back,e2);}
 }else if(kind==='loop'){
  const cx=s*.03*wob(2),cy=(bottom+top)/2,rx=w/2+s*.3,ry=(bottom-top)/2+s*.24,a0=Math.PI*(.95+.1*wob(3)),turn=Math.PI*2*1.1,ring=[];
  for(let i=0;i<=72;i++){const t=i/72,a=a0+turn*t,grow=1+.07*t+.03*Math.sin(a*3+seed%7);ring.push([cx+Math.cos(a)*rx*grow,cy+Math.sin(a)*ry*grow*(1-.06*t)]);}
  context.rotate(-.04);context.lineWidth=s*.075;refStrokePart(context,ring,e);
 }
 context.restore();
}
function refEcho(context,item,at,animate,style,text){
 const e=refEase(refClamp(animate?(at-item.start)/.38:1,0,1),'out');if(e<=0)return;const alpha=context.globalAlpha;
 context.save();context.strokeStyle=refTokens('{accent}',style);context.lineWidth=Math.max(1,item.size*.03);context.lineJoin='round';
 for(let k=3;k>=1;k--){context.globalAlpha=alpha*(.95-k*.22);const dy=-item.size*.32*k*e;refGlyphs(context,item,text,(value,x)=>context.strokeText(value,x,dy));}
 context.restore();
}
// Highlighted word as a marker swipe: a slightly skewed, rough-edged block wiped on from the left.
function refMarker(context,item,padding,at,animate){
 const e=refEase(refClamp(animate?(at-item.start)/.24:1,0,1),'out');if(e<=0)return;const seed=refHash(item.text+item.i),j=n=>((refHash(seed+':m'+n)%1000)/1000-.5)*item.size*.05;
 const left=-item.width/2-padding[3],top=-item.ascent-padding[0],width=(item.width+padding[1]+padding[3])*e,height=item.ascent+item.descent+padding[0]+padding[2],skew=item.size*.06;
 context.beginPath();context.moveTo(left+j(1),top+height*.1+j(2));context.lineTo(left+width+skew,top+j(3));context.lineTo(left+width+j(4),top+height+j(5));context.lineTo(left-skew,top+height*.94+j(6));context.closePath();context.fill();
}
// Redaction: every word starts under a paper-white bar (it reads on dark and light footage) that wipes away as the word is said.
function refRedact(context,item,padding,at,animate){
 const e=refEase(refClamp(animate?(at-item.start)/.24:1,0,1),'out');if(e>=1)return;const pad=item.size*.08;
 const left=-item.width/2-pad,width=item.width+pad*2,top=-item.ascent-pad,height=item.ascent+item.descent+pad*2;
 context.save();context.shadowColor='rgba(0,0,0,.3)';context.shadowBlur=item.size*.12;context.fillStyle='#f2efe8';context.fillRect(left+width*e,top,width*(1-e),height);context.restore();
}
function refEntrance(spec,item,at,animate,style,base){const full={alpha:1,scale:1,x:0,y:0,rotate:0,blur:0,elapsed:at-item.start,progress:1};if(!animate||style.animation==='none')return full;const chosen=textEntrance(spec.onlyActive?{...style,animationUnit:'word'}:style,at,item.start,item.captionStart,base);if(chosen)return chosen;if(style.animation==='template'&&(spec.charReveal||spec.wordFill||!spec.entrance))return full;let entrance={...(spec.entrance||{kind:'cut'})};if(spec.perWordEntranceKind?.length)entrance.kind=spec.perWordEntranceKind[item.i%spec.perWordEntranceKind.length];if(spec.lockupRowEntranceKind?.[item.role])entrance.kind=spec.lockupRowEntranceKind[item.role];const start=entrance.unit==='line'?item.captionStart:entrance.staggerMs!==undefined?item.captionStart+item.i*entrance.staggerMs/1000:item.start;const elapsed=at-start,t=refClamp(elapsed/(Math.max(60,entrance.durationMs||240)/1000),0,1),ease=refEase(t,entrance.easing),distance=(entrance.distanceEm??.45)*base;return {alpha:elapsed<0?0:entrance.kind==='cut'?1:refClamp(ease,0,1),scale:1-(1-(entrance.scaleFrom??1))*(1-ease),x:entrance.kind==='slide-right'?-distance*(1-ease):entrance.kind==='slide-left'?distance*(1-ease):0,y:entrance.kind==='slide-up'?distance*(1-ease):entrance.kind==='slide-down'?-distance*(1-ease):0,rotate:(entrance.rotateFrom||0)*(1-ease),blur:entrance.blur?(1-t)*base*.12:0,elapsed,progress:t};}
function refPaintItem(context,item,layout,style,caption,at,animate,pass='text'){const {spec,base,seed}=layout,fx=withTextExit(refEntrance(spec,item,at,animate,style,base),style,at,caption,base,animate),blur=fx.blur*canvasScale(context);if(fx.alpha<=0)return;context.save();context.translate(item.x+fx.x,item.y+fx.y);context.rotate(fx.rotate*Math.PI/180);const pulse=item.isActive?(spec.activeScale||1):1;context.scale(fx.scale*pulse,fx.scale*pulse*(Number(item.css['--fx-scale-y'])||1));context.globalAlpha=fx.alpha*Number(item.css.opacity??1);if(blur>.1)context.filter=`blur(${blur}px)`;context.font=refFont(item);context.textBaseline='alphabetic';context.textAlign='left';const baseline=(item.ascent-item.descent)/2;context.translate(0,baseline);const css=item.css,padding=refPadding(css,item.size),background=refTokens(css.background,style),box=()=>{context.beginPath();context.roundRect(-item.width/2-padding[3],-item.ascent-padding[0],item.width+padding[1]+padding[3],item.ascent+item.descent+padding[0]+padding[2],Math.max(0,refUnit(css.borderRadius,item.size)));context.fill();};
 // A boxed word casts the shadow of its box; other words cast the shadow of their letters (below).
 const hasBox=spec.paperTag||(background&&!/^(transparent|none)$/i.test(background.trim()));
 if(pass==='shadow'&&hasBox){paintTextShadow(context,style,base,blur,()=>{context.fillStyle='#000';if(spec.highlightFx==='marker'&&item.highlight)refMarker(context,item,padding,at,animate);else box();});context.restore();return;}
 if(pass==='shadow'){}else if(spec.paperTag){context.translate(0,-baseline);refPaper(context,item,spec,at,style);context.translate(0,baseline);}else if(background&&spec.highlightFx==='marker'&&item.highlight){context.fillStyle=background;refMarker(context,item,padding,at,animate);}else if(background){context.fillStyle=background;box();}
 let fill=refTokens(css.color||'{text}',style),gradient=refGradient(context,css,item,style);const roles=(style.colorModel||1)>=2;if(spec.wordFill&&animate&&!item.isPast&&!(roles&&item.highlight))fill=refTokens(roles?refBaseRole(spec):spec.base?.color||'{text}',style);if(gradient)fill=gradient;const shadowValue=css.textShadow||String(css.filter||'').replace(/^drop-shadow\((.*)\)$/,'$1');const shadows=ownShadow(style)?refShadows(shadowValue,item.size,style):[];if(item.highlight&&spec.randomGlowColors){const color=roles?refTokens('{accent}',style):spec.randomGlowColors[seed%spec.randomGlowColors.length];fill=color;if(ownShadow(style))shadows.push({x:0,y:0,blur:item.size*.25,color});}
 // A chosen animation replaces the style's letter-by-letter entrance; colour reveals are not entrances and stay.
 const charMode=style.animation==='none'||TEXT_MOTIONS[style.animation]&&spec.charReveal!=='color'?null:spec.charReveal;let text=item.text;if(charMode==='snap'&&animate)text=[...text].slice(0,Math.ceil(Math.max(0,fx.elapsed)/.03)).join('');const stroke=String(css.WebkitTextStroke||'').match(/^([\d.]+(?:px|em)?)\s+(.+)$/);context.lineJoin='round';const hasStroke=!!Number(style.outline)||!!stroke&&refUnit(stroke[1],item.size)>0;context.lineWidth=Number(style.outline)|| (stroke?refUnit(stroke[1],item.size):0);context.strokeStyle=Number(style.outline)?'#101218':stroke?refTokens(stroke[2],style):'transparent';
 const paintText=(color,strokePass=false)=>{context.fillStyle=color;if(charMode&&animate&&['fade','color','slide'].includes(charMode)){let x=-item.width/2;[...item.text].forEach((char,i)=>{const progress=refClamp((fx.elapsed-i*.03)/.16,0,1);context.save();if(charMode==='fade'||charMode==='slide')context.globalAlpha*=progress;if(charMode==='slide')context.translate((1-refEase(progress,'out'))*item.size*.5,0);if(charMode==='color')context.fillStyle=roles?(item.highlight?refTokens(progress>.5?'{accent}':'{accent@0.35}',style):refTokens(progress>.5?(String(spec.active?.color||'').includes('{')?spec.active.color:'{text}'):refBaseRole(spec),style)):progress>.5?refTokens(spec.active?.color||css.color||'{text}',style):refTokens(spec.base.color||'{text}',style);if(strokePass)context.strokeText(char,x,0);else context.fillText(char,x,0);context.restore();x+=context.measureText(char).width+item.tracking;});}else refGlyphs(context,item,text,(value,x)=>strokePass?context.strokeText(value,x,0):context.fillText(value,x,0),at,spec);};
 if(pass==='shadow'){const hollow=fill==='transparent';paintTextShadow(context,style,base,blur,()=>{context.strokeStyle='#000';if(context.lineWidth>0&&hasStroke)paintText('#000',true);if(!hollow)paintText('#000');});context.restore();return;}
 if(spec.highlightFx==='echo'&&item.highlight)refEcho(context,item,at,animate,style,text);
 for(const shadow of shadows){context.shadowColor=shadow.color;context.shadowBlur=Math.max(0,shadow.blur);context.shadowOffsetX=shadow.x;context.shadowOffsetY=shadow.y;paintText(fill);}context.shadowColor='transparent';context.shadowBlur=0;context.shadowOffsetX=0;context.shadowOffsetY=0;if(context.lineWidth>0)paintText(fill,true);paintText(fill);
 if(spec.wordFill&&animate&&item.isActive){context.save();context.beginPath();const progress=refClamp((at-item.start)/Math.max(.01,item.end-item.start),0,1);context.rect(-item.width/2-item.size*.1,-item.ascent-item.size*.2,(item.width+item.size*.2)*progress,item.size*1.6);context.clip();paintText(refTokens(roles?(item.highlight?'{accent}':'{secondary}'):spec.active?.color||'{accent}',style));context.restore();}
 if(spec.wordFx==='redact')refRedact(context,item,padding,at,animate);
 if(item.highlight&&REF_FX_ACCENT.has(spec.highlightFx)&&spec.highlightFx!=='echo')refMark(context,item,spec,at,animate,style);
 if(css.textDecoration==='underline'||spec.highlightFx==='underline'&&item.highlight){const progress=animate?refClamp((at-item.start-.12)/.56,0,1):1;context.strokeStyle=refTokens(spec.highlight?.color||'{accent}',style);context.lineWidth=Math.max(1,item.size*.045);context.lineCap='round';context.beginPath();context.moveTo(-item.width/2,item.descent+item.size*.08);context.quadraticCurveTo(0,item.descent+item.size*.13,-item.width/2+item.width*progress,item.descent+item.size*.06);context.stroke();}context.restore();}
// Colour roles (colour model 2): the three colour controls mean the same thing in every style.
// Primary (textColor) = normal words. Highlight (accent) = words the user highlighted, always.
// Secondary = the word being spoken, in styles that mark it. Boxed words keep the style's
// text colour for contrast; their box takes the role colour instead.
const REF_LITERAL_COLOR=/^(#[0-9a-fA-F]{3,8}|rgba?\([^)]*\))$/;
function refIsBoxed(css,spec){const bg=String(css.background||'').trim();return !!spec.paperTag||(!!bg&&!/^(transparent|none)$/i.test(bg));}
function refSwapAccent(value){return typeof value==='string'?value.replaceAll('{accent}','{secondary}'):value;}
function refFirstStop(gradient){const m=String(gradient||'').match(/(#[0-9a-fA-F]{3,8}|rgba?\([^)]*\)|\{(?:text|accent|secondary)\})/);return m?m[1]:null;}
function refBaseRole(spec){const base=String(spec.base?.color||'').trim(),dim=base.match(/^rgba\(\s*255\s*,\s*255\s*,\s*255\s*,\s*([\d.]+)\s*\)$/);return /^#[0-9a-fA-F]{3,8}$/.test(base)?'{text}':dim?'{text@'+dim[1]+'}':base||'{text}';}
function refColorRoles(css,spec,highlighted,isActive){
 css={...css};const boxed=refIsBoxed(css,spec);
 // The box every word sits on (Keys) is not a highlight box: there the highlight colours the letters.
 const sharedBox=boxed&&!spec.paperTag&&css.background===spec.base?.background;
 if(highlighted){
  if(boxed&&!sharedBox){
   css.background='{accent}';
   // Letters never take the colour of their own box (Feed Bold's spoken word did).
   if(String(css.color||'').includes('{accent}'))css.color=spec.highlight?.color&&!String(spec.highlight.color).includes('{accent}')?spec.highlight.color:'{text}';
   return css;
  }
  if(String(css.backgroundImage||'').includes('{accent}'))return css;
  // The strike, loop, bar or echo carries the highlight colour; the letters stay readable in the words colour.
  if(REF_FX_ACCENT.has(spec.highlightFx))return css;
  const outline=css.color==='transparent';
  css.color='{accent}';delete css.backgroundImage;delete css.WebkitBackgroundClip;delete css.backgroundClip;
  // Only outline-only styles (Hollow) colour the outline; filled words keep their dark outline, or the letters and a
  // thick outline in one colour merge into a blob (Heavy Pop, Shout, Poster).
  if(outline&&css.WebkitTextStroke&&!/^0/.test(String(css.WebkitTextStroke)))css.WebkitTextStroke=String(css.WebkitTextStroke).replace(/(#[0-9a-fA-F]{3,8}|rgba?\([^)]*\)|\{\w+\})\s*$/,'{accent}');
  return css;
 }
 if(!spec.defaults?.secondary)for(const key of ['color','background','backgroundImage','textShadow','filter','WebkitTextStroke'])css[key]=refSwapAccent(css[key]);
 if(isActive&&spec.active){
  for(const key of ['color','background','backgroundImage','WebkitTextStroke'])css[key]=refSwapAccent(css[key]);
  if(!boxed&&REF_LITERAL_COLOR.test(String(spec.active.color||'').trim())&&css.color===spec.active.color)css.color='{secondary}';
  if(!boxed&&spec.active.backgroundImage&&css.backgroundImage===spec.active.backgroundImage&&!String(spec.active.backgroundImage).includes('{'))css.backgroundImage=String(css.backgroundImage).replace(/#[0-9a-fA-F]{3,8}|rgba?\([^)]*\)/g,'{secondary}');
  return css;
 }
 const baseColor=String(spec.base?.color||'').trim(),pastColor=String(spec.past?.color||'').trim();
 // Read-along styles: words already spoken are the primary colour, words still to come are a faded primary.
 if(/^#[0-9a-fA-F]{3,8}$/.test(pastColor)){if(css.color===spec.past.color)css.color='{text}';else if(css.color===spec.base?.color&&/^#[0-9a-fA-F]{3,8}$/.test(baseColor))css.color='{text@0.5}';return css;}
 if(/^#[0-9a-fA-F]{3,8}$/.test(baseColor)&&css.color===spec.base.color)css.color='{text}';
 const dim=baseColor.match(/^rgba\(\s*255\s*,\s*255\s*,\s*255\s*,\s*([\d.]+)\s*\)$/);if(dim&&css.color===spec.base.color)css.color='{text@'+dim[1]+'}';
 if(css.color==='transparent'&&css.WebkitTextStroke&&!/^0/.test(String(css.WebkitTextStroke))&&!String(css.WebkitTextStroke).includes('{'))css.WebkitTextStroke=String(css.WebkitTextStroke).replace(/(#[0-9a-fA-F]{3,8}|rgba?\([^)]*\))\s*$/,'{text}');
 if(css.backgroundImage&&(css.backgroundImage===spec.base?.backgroundImage||css.backgroundImage===refSwapAccent(spec.base?.backgroundImage))){const first=refFirstStop(css.backgroundImage);if(first&&first!=='{text}')css.backgroundImage=String(css.backgroundImage).split(first).join('{text}');}
 return css;
}
// Starting colours under colour model 2, read from the style's old rendering, so every style looks
// exactly as before until a colour is changed: highlight = what its highlighted word showed, secondary =
// what its other accent uses (a row, a glow, the spoken word) showed.
const refRoleDefaultCache=new Map();
function refRoleDefaults(spec){
 if(refRoleDefaultCache.has(spec.id))return refRoleDefaultCache.get(spec.id);
 const d=spec.defaults||{},old={textColor:d.text||'#ffffff',accent:d.accent||d.highlight||'#22c55e',secondary:d.secondary||'#ff875d'};
 const literal=v=>{const t=String(v||'').trim();return REF_LITERAL_COLOR.test(t)?t:null;};
 const resolve=v=>{if(!v)return null;const t=String(v).trim();if(t==='{accent}')return old.accent;if(t==='{secondary}')return old.secondary;if(t==='{text}')return old.textColor;return literal(t);};
 const colourOf=item=>{if(!item)return null;const css=item.css||{};if(refIsBoxed(css,spec)&&(spec.paperTag||css.background!==spec.base?.background))return resolve(css.background);if(/gradient/.test(String(css.backgroundImage||'')))return String(css.backgroundImage).includes('{accent}')?old.accent:resolve(refFirstStop(css.backgroundImage));if(css.color==='transparent'&&css.WebkitTextStroke){const m=String(css.WebkitTextStroke).match(/(#[0-9a-fA-F]{3,8}|rgba?\([^)]*\)|\{\w+\})\s*$/);return resolve(m&&m[1]);}return resolve(css.color||'{text}');};
 let hlColour=null;
 try{const context=document.createElement('canvas').getContext('2d'),words=['make','every','word','matter'].map((text,i)=>({text,start:i*.4,end:(i+1)*.4,highlight:i===1}));
  const layout=refLayoutUnanchored(context,360,240,{start:0,end:2,manualHighlights:true,words},spec,{...settings,...old,colorModel:1,size:56,textX:50,position:50,animation:'template',template:'ref:'+(spec.variantOf||spec.id),templateVariant:spec.id},1.9,true);
  hlColour=colourOf(layout.items.find(item=>item.highlight));}catch{}
 const text=d.text||literal(spec.past?.color)||literal(spec.base?.color)||(spec.base?.backgroundImage?resolve(refFirstStop(spec.base.backgroundImage)):null)||'#ffffff';
 // A style with its own secondary colour shares {accent} between its rows and highlighted words, so it keeps its accent.
 const accent=spec.defaults?.secondary||REF_FX_ACCENT.has(spec.highlightFx)?old.accent:(spec.randomGlowColors&&spec.randomGlowColors[0])||hlColour||old.accent;
 const active=spec.active||{},activeLiteral=!refIsBoxed(active,spec)&&literal(active.color);
 const usesAccent=['color','background','backgroundImage','WebkitTextStroke'].some(k=>String(active[k]||'').includes('{accent}'));
 const secondary=d.secondary||(activeLiteral&&!usesAccent?activeLiteral:old.accent);
 const result={textColor:text,accent,secondary,colorModel:2};refRoleDefaultCache.set(spec.id,result);return result;
}
function paintReferenceCaption(context,W,H,caption,style,at,animate){let spec=referenceSpec(style);if(!spec)return originalPaintCaption(context,W,H,caption,style,at,animate);const layout=refLayout(context,W,H,caption,spec,style,at,animate),bounds=layout.bounds;if(!layout.items.length)return;const fit=Math.min(style.preview?10:1,W*(Number(style.fitWidthPct)||92)/100/Math.max(1,bounds.width),H*.72/Math.max(1,bounds.height));context.save();context.translate(W*refClamp(Number(style.textX)||50,5,95)/100,H*refClamp(Number(style.position)||50,5,95)/100);context.rotate((Number(style.textRotation)||0)*Math.PI/180);let zoom=1;if(spec.lineZoom&&animate)zoom=1+(spec.lineZoom.to-1)*refClamp((at-caption.start)/Math.max(.01,caption.end-caption.start),0,1);context.scale(fit*zoom*(style.textScale||1),fit*zoom*(style.textScale||1));context.translate(-(bounds.left+bounds.right)/2,-(bounds.top+bounds.bottom)/2);if(spec.line?.background){const css=spec.line,pad=refPadding(css,layout.base),panel=()=>{context.beginPath();context.roundRect(bounds.left-pad[3],bounds.top-pad[0],bounds.width+pad[1]+pad[3],bounds.height+pad[0]+pad[2],refUnit(css.borderRadius,layout.base));context.fill();};
 // The panel behind the whole line enters and leaves with it.
 const fx=withTextExit(animate&&style.animationUnit==='caption'&&textEntrance(style,at,caption.start,caption.start,layout.base)||textStill(),style,at,caption,layout.base,animate),blur=fx.blur*canvasScale(context),cx=(bounds.left+bounds.right)/2,cy=(bounds.top+bounds.bottom)/2;
 context.save();context.translate(cx+fx.x,cy+fx.y);context.scale(fx.scale,fx.scale);context.translate(-cx,-cy);context.globalAlpha=fx.alpha;if(blur>.1)context.filter=`blur(${blur}px)`;if(customShadow(style))paintTextShadow(context,style,layout.base,blur,()=>{context.fillStyle='#000';panel();});context.fillStyle=refTokens(css.background,style);panel();context.restore();}
 else if(customShadow(style))for(const item of layout.items)refPaintItem(context,item,layout,style,caption,at,animate,'shadow');
 for(const item of layout.items)refPaintItem(context,item,layout,style,caption,at,animate);context.restore();}
paintCaption=paintReferenceCaption;
