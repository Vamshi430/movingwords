'use strict';
// Fonts are loaded on demand; editing and video rendering remain local.
const fontGroups={
 Sans:'Inter|DM Sans|Montserrat|Poppins|Roboto|Open Sans|Lato|Nunito|Nunito Sans|Raleway|Work Sans|Source Sans 3|Rubik|Manrope|Outfit|Plus Jakarta Sans|Figtree|Sora|Urbanist|Lexend|Jost|Mulish|Quicksand|Karla|Barlow|Barlow Condensed|Archivo|Archivo Narrow|Asap|Assistant|Cabin|Catamaran|Chivo|Dosis|Exo 2|Fira Sans|Heebo|Hind|IBM Plex Sans|Josefin Sans|Kanit|Maven Pro|Merriweather Sans|Noto Sans|Overpass|Oxygen|Prompt|Public Sans|Questrial|Red Hat Display|Signika|Space Grotesk|Titillium Web|Ubuntu|Varela Round|Yantramanav|Geist',
 Display:'Anton|Bebas Neue|Oswald|Alfa Slab One|Abril Fatface|Bangers|Black Ops One|Bungee|Carter One|Cinzel Decorative|Fjalla One|Fredoka|Knewave|Lilita One|Lobster|Luckiest Guy|Monoton|Patua One|Permanent Marker|Righteous|Russo One|Staatliches|Teko|Titan One|Sofia Sans Extra Condensed|Unbounded',
 Serif:'Playfair Display|Merriweather|Lora|Libre Baskerville|Cormorant Garamond|Crimson Text|EB Garamond|Bitter|Bree Serif|Cardo|Cinzel|DM Serif Display|DM Serif Text|Domine|Fraunces|Instrument Serif|Libre Caslon Text|Noto Serif|Prata|PT Serif|Roboto Slab|Source Serif 4|Spectral|Vollkorn|Zilla Slab',
 Script:'Allura|Amatic SC|Caveat|Cookie|Courgette|Dancing Script|Great Vibes|Handlee|Imperial Script|Indie Flower|Kaushan Script|Marck Script|Mea Culpa|Pacifico|Parisienne|Patrick Hand|Sacramento|Satisfy|Shadows Into Light|Yellowtail',
 Mono:'JetBrains Mono|Fira Code|IBM Plex Mono|Inconsolata|Roboto Mono|Source Code Pro|Space Mono|Ubuntu Mono',
 Indian:'Noto Sans Telugu|Noto Serif Telugu|Ramabhadra|Mallanna|Gurajada|Mandali|NTR|Peddana|Timmana|Noto Sans Devanagari|Noto Serif Devanagari|Mukta|Tiro Devanagari Hindi|Noto Sans Tamil|Noto Serif Tamil|Noto Sans Kannada|Noto Serif Kannada|Noto Sans Malayalam|Noto Serif Malayalam|Noto Sans Bengali|Noto Sans Gujarati|Noto Sans Gurmukhi'
};
const availableFonts=Object.entries(fontGroups).flatMap(([group,names])=>names.split('|').map(name=>({name,group,value:`"${name}", ${group==='Mono'?'monospace':group==='Serif'?'serif':group==='Script'?'cursive':'sans-serif'}`})));
function populateFonts(){
 const current=$('font').value||activeStyle().font,query=$('fontSearch').value.trim().toLowerCase(),select=$('font');
 const custom=[...select.options].filter(o=>!availableFonts.some(f=>f.value===o.value)).map(o=>({value:o.value,name:o.textContent,id:o.id}));
 select.replaceChildren();
 const add=(parent,value,name,id)=>{const option=create('option',{value,textContent:name});if(id)option.id=id;parent.append(option);};
 for(const f of custom)add(select,f.value,f.name,f.id);
 for(const group of Object.keys(fontGroups)){const matches=availableFonts.filter(f=>f.group===group&&(!query||(f.name+' '+f.group).toLowerCase().includes(query)||f.value===current));if(!matches.length)continue;const optgroup=create('optgroup',{label:group});for(const f of matches)add(optgroup,f.value,f.name);select.append(optgroup);}
 select.value=current;
}
function refreshOptions(){
 const style=$('styleScope').value==='selected'?activeStyle():settings;
 $('lineSpacingValue').value=Number(style.lineSpacing||1.3).toFixed(2);
 $('wordSpacingValue').value=Number(style.wordSpacing??4).toFixed(1);
 $('fontSample').style.fontFamily=refFamily(style.font);
 $('captionDelayValue').value=(captionDelay()>0?'+':'')+captionDelay().toFixed(2)+' s';
 $('captionDelay').value=captionDelay();
 if(style.fontOverride&&style.font!=='CustomCaptionFont')ensureTemplateFonts({fontFamily:style.font}).then(()=>draw());
}
$('fontSearch').oninput=populateFonts;
$('font').oninput=async()=>{
 checkpoint();setStyle('font',$('font').value);setStyle('fontOverride',true);refreshOptions();
 await ensureTemplateFonts({fontFamily:$('font').value});draw();
};
$('resetTemplateFont').onclick=()=>{
 checkpoint();const style=$('styleScope').value==='selected'?activeStyle():settings,spec=referenceSpec(style);
 setStyle('font',spec?.fontFamily||'sans-serif');setStyle('fontOverride',false);updateInspector();draw();
};
const optionsUploadFont=$('fontFile').onchange;
$('fontFile').onchange=async()=>{await optionsUploadFont();if(activeStyle().font==='CustomCaptionFont'){setStyle('fontOverride',true);refreshOptions();}};
$('captionDelay').oninput=()=>{
 if(exporting)return;checkpoint();settings.captionDelay=Number($('captionDelay').value);refreshOptions();renderTimeline();draw();
};
$('resetCaptionDelay').onclick=()=>{checkpoint();settings.captionDelay=0;refreshOptions();renderTimeline();draw();};
const optionsUpdateInspector=updateInspector;
updateInspector=function(){optionsUpdateInspector();refreshOptions();};
const optionsExportVideo=exportVideo;
exportVideo=async function(){
 for(const c of captions){const style={...settings,...c.style};if(style.fontOverride&&style.font!=='CustomCaptionFont')await ensureTemplateFonts({fontFamily:style.font});}
 return optionsExportVideo();
};
populateFonts();refreshOptions();

for(const key of ['lineSpacing','wordSpacing']){const original=$(key).oninput;$(key).oninput=()=>{original();refreshOptions();draw();};}

const transformNumbers=[
 {key:'mediaScale',label:'Scale',factor:100,unit:'%',home:1,snap:.025},
 {key:'mediaWidth',label:'Width',factor:100,unit:'%',home:1,snap:.02},
 {key:'mediaHeight',label:'Height',factor:100,unit:'%',home:1,snap:.02},
 {key:'mediaX',label:'X',factor:1,unit:'%',home:0,snap:2},
 {key:'mediaY',label:'Y',factor:1,unit:'%',home:0,snap:2},
 {key:'mediaRotation',label:'Rotation',factor:1,unit:'°',home:0,snap:3},
 {key:'mediaOpacity',label:'Opacity',factor:100,unit:'%',home:1,snap:.02}
];
function refreshTransformNumbers(){
 for(const config of transformNumbers){
  const input=$(config.key+'Number');if(document.activeElement!==input)input.value=Number((settings[config.key]*config.factor).toFixed(2));
  $(config.key).closest('.transform-control').classList.toggle('at-default',Math.abs(settings[config.key]-config.home)<.00001);
 }
}
for(const config of transformNumbers){
 const slider=$(config.key),oldLabel=slider.parentElement,field=create('div',{className:'field transform-control'}),head=create('div',{className:'transform-head'});
 const label=create('label',{htmlFor:config.key,textContent:config.label}),number=create('input',{id:config.key+'Number',type:'number',min:Number(slider.min)*config.factor,max:Number(slider.max)*config.factor,step:Number(slider.step||1)*config.factor,ariaLabel:config.label+' value'}),entry=create('div',{className:'transform-number'});
 const reset=create('button',{className:'snap-reset',textContent:'↺',title:'Reset '+config.label,ariaLabel:'Reset '+config.label});
 entry.append(number,create('span',{textContent:config.unit}),reset);head.append(label,entry);oldLabel.replaceWith(field);field.append(head,slider);
 // Native range markers make the snap point visible without another label.
 const stops=create('datalist',{id:config.key+'Defaults'});stops.append(create('option',{value:config.home}));slider.setAttribute('list',stops.id);field.append(stops);
 const prior=slider.oninput;
 slider.oninput=()=>{
  if(exporting)return;checkpoint();const value=Number(slider.value);
  if(Math.abs(value-config.home)<=config.snap+1e-8)slider.value=config.home;
  prior();refreshTransformNumbers();draw();
 };
 number.onchange=()=>{
  if(exporting)return;
  if(number.value===''||!Number.isFinite(Number(number.value))){number.value=settings[config.key]*config.factor;return;}
  checkpoint();const value=Math.max(Number(slider.min),Math.min(Number(slider.max),Number(number.value)/config.factor));
  settings[config.key]=value;slider.value=value;number.value=Number((value*config.factor).toFixed(2));refreshTransformNumbers();draw();
 };
 reset.onclick=()=>{checkpoint();settings[config.key]=config.home;slider.value=config.home;number.value=config.home*config.factor;refreshTransformNumbers();draw();};
}
const numericUpdateInspector=updateInspector;
updateInspector=function(){numericUpdateInspector();refreshTransformNumbers();};
refreshTransformNumbers();

// Use the actual free space after the preview toolbars, preserving frame aspect.
function fitPreviewToPlayground(){
 const wrap=document.querySelector('.canvaswrap'),frame=$('canvasFrame'),style=getComputedStyle(wrap);
 const availableWidth=wrap.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);
 const availableHeight=wrap.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom);
 if(availableWidth<=0||availableHeight<=0)return;
 const ratio=canvas.width/canvas.height,width=Math.min(availableWidth,availableHeight*ratio);
 frame.style.width=width+'px';frame.style.height=width/ratio+'px';
}
const previewSizeObserver=new ResizeObserver(fitPreviewToPlayground);
previewSizeObserver.observe(document.querySelector('.canvaswrap'));
new MutationObserver(fitPreviewToPlayground).observe(canvas,{attributes:true,attributeFilter:['width','height']});
