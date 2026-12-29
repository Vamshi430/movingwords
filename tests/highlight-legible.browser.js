async () => {
 // A highlighted word stays readable in every style, with the colours a style starts with: its letters keep a
 // different colour from the box behind them, and a filled word keeps its dark outline. Before, outlined styles
 // (Heavy Pop, Shout, Poster) gave the outline the highlight colour too, so the word became a solid blob, and boxed
 // styles (Keys) took their shared dark box as the highlight colour, so the word was dark text on a dark box.
 const parse=v=>{const s=String(v||'').trim();let m=s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})([0-9a-f]{2})?$/i);
  if(m){const h=m[1].length===3?m[1].split('').map(c=>c+c).join(''):m[1];return {r:parseInt(h.slice(0,2),16),g:parseInt(h.slice(2,4),16),b:parseInt(h.slice(4,6),16),a:m[2]?parseInt(m[2],16)/255:1};}
  m=s.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i);return m?{r:+m[1],g:+m[2],b:+m[3],a:m[4]===undefined?1:+m[4]}:null;};
 // Colours over the dark footage a caption usually sits on, as the eye sees them.
 const over=(c,bg={r:24,g:24,b:28})=>c&&{r:c.r*c.a+bg.r*(1-c.a),g:c.g*c.a+bg.g*(1-c.a),b:c.b*c.a+bg.b*(1-c.a)};
 const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c.r)+.7152*f(c.g)+.0722*f(c.b);};
 const contrast=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
 const words=['make','every','word','matter'].map((text,i)=>({text,start:i*.4,end:(i+1)*.4,highlight:i===1}));
 const unreadable=[];let checked=0;
 for(const spec of referenceCatalogue.bases){
  const style={...settings,...templateDefaults(spec),size:56,textX:50,position:50};
  const roles={'{text}':style.textColor,'{accent}':style.accent,'{secondary}':style.secondary};
  const resolve=v=>{const s=String(v||'').trim();return parse(roles[s]||s.replace(/\{text@([\d.]+)\}/,(_,a)=>{const c=parse(style.textColor);return c?`rgba(${c.r},${c.g},${c.b},${a})`:s}));};
  const context=document.createElement('canvas').getContext('2d');
  for(const at of [.6,1.9]){
   const layout=refLayoutUnanchored(context,360,240,{start:0,end:2,manualHighlights:true,words},spec,style,at,true);
   const item=layout.items.find(i=>i.highlight);if(!item)continue;
   const css=item.css,fill=resolve(css.color);if(!fill||css.color==='transparent')continue;checked++;
   if(refIsBoxed(css,spec)){const box=resolve(css.background);if(box&&contrast(over(fill),over(box,over(fill)))<2)unreadable.push(`${spec.name}: letters on their box ${contrast(over(fill),over(box)).toFixed(2)}:1`);}
   const stroke=String(css.WebkitTextStroke||'').match(/(#[0-9a-fA-F]{3,8}|rgba?\([^)]*\)|\{\w+\})\s*$/),width=parseFloat(css.WebkitTextStroke)||0;
   if(stroke&&width>=1.5){const s=resolve(stroke[1]),sc=s&&contrast(over(fill),over(s));if(sc!==null&&sc<1.5)unreadable.push(`${spec.name}: outline ${sc.toFixed(2)}:1 against its letters`);}
  }
 }
 if(unreadable.length)throw Error('Highlighted word unreadable in '+[...new Set(unreadable)].join('; '));
 return {styles:referenceCatalogue.bases.length,checked,readable:true};
}
