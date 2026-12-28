async () => {
 // Light and dark themes: shared choice with the website, toggles in both headers, light tokens, the waveform repaint,
 // and readable text (WCAG contrast) on every visible label of the editor in both themes.
 const KEY='wordroom:theme',before=localStorage.getItem(KEY),root=document.documentElement,results={};
 const toggles=[...document.querySelectorAll('.theme-toggle')];
 const token=(name)=>getComputedStyle(root).getPropertyValue(name).trim();
 const setTheme=(theme)=>{if(root.dataset.theme!==theme)toggles[0].click();};
 const lum=(c)=>{const m=c.match(/[\d.]+/g);if(!m)return null;const [r,g,b,a=1]=m.map(Number);const f=(v)=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);};return {L:.2126*f(r)+.7152*f(g)+.0722*f(b),a};};
 const backdrop=(el)=>{for(let e=el;e;e=e.parentElement){const cs=getComputedStyle(e);if(cs.backgroundImage!=='none')return null;const b=lum(cs.backgroundColor);if(b&&b.a>.85)return b;}return lum(getComputedStyle(document.body).backgroundColor);};
 function unreadable(){
  const bad=[];
  for(const el of document.querySelectorAll('body *')){
   if(el.closest('canvas,#canvasFrame,video,.type-poster .poster-words,[aria-hidden=true],.template'))continue;
   if(![...el.childNodes].some((n)=>n.nodeType===3&&n.textContent.trim()))continue;
   const r=el.getBoundingClientRect();if(!r.width||!r.height||r.bottom<0||r.top>innerHeight||el.disabled)continue;
   // Skips what nobody can see, including the inside of closed <details> (Chrome does not update its styles until it opens).
   if(!el.checkVisibility({opacityProperty:true,visibilityProperty:true,contentVisibilityAuto:true}))continue;
   let shown=true;for(let e=el;e;e=e.parentElement){const s=getComputedStyle(e);if(+s.opacity<.05){shown=false;break;}}if(!shown)continue;
   const cs=getComputedStyle(el),fg=lum(cs.color),bg=backdrop(el);if(!fg||!bg)continue;
   const ratio=(Math.max(fg.L,bg.L)+.05)/(Math.min(fg.L,bg.L)+.05),large=parseFloat(cs.fontSize)>=18||(parseFloat(cs.fontSize)>=14&&+cs.fontWeight>=700);
   if(ratio<(large?3:4.5))bad.push(`${el.id||el.className||el.tagName} "${el.textContent.trim().slice(0,24)}" ${ratio.toFixed(2)}`);
  }
  return bad;
 }
 // Buttons fade their colours, so checks wait for the fade to finish after a theme change.
 const frame=()=>new Promise((r)=>setTimeout(()=>requestAnimationFrame(()=>requestAnimationFrame(r)),450));
 try{
  results.themeSetBeforePaint=['light','dark'].includes(root.dataset.theme);
  results.togglesInBothHeaders=!!document.querySelector('.header-actions .theme-toggle')&&!!document.querySelector('.site-links .theme-toggle');
  const start=root.dataset.theme,flipped=start==='dark'?'light':'dark';
  toggles[0].click();
  results.toggleSwitchesAndSaves=root.dataset.theme===flipped&&localStorage.getItem(KEY)===flipped;
  results.togglesStayInStep=toggles.every((b)=>b.getAttribute('aria-label')===(flipped==='dark'?'Switch to light theme':'Switch to dark theme'));
  setTheme('light');await frame();
  results.lightTokens=token('--surface-panel')==='#ffffff'&&token('--accent-fill')==='#100dd8'&&getComputedStyle(document.querySelector('header')).backgroundColor==='rgb(255, 255, 255)';
  const wave=$('waveform'),px=()=>[...wave.getContext('2d').getImageData(Math.floor(wave.width/2),1,1,1).data].slice(0,3).join(',');
  results.waveformRepaintsLight=px()==='211,233,226';
  const lightBad=unreadable();results.lightTextReadable=lightBad.length===0;
  openSarvamKeyDialog();await frame();
  const lightDialogBad=unreadable();results.lightKeyDialogReadable=lightDialogBad.length===0;
  $('sarvamKeyDialog').close();
  setTheme('dark');await frame();
  results.darkTokens=token('--surface-panel')==='#1b1d22'&&token('--wave-bg')==='#28443f';
  results.waveformRepaintsDark=px()==='40,68,63';
  const darkBad=unreadable();results.darkTextReadable=darkBad.length===0;
  // Another tab (or the website) changing the theme updates this one.
  localStorage.setItem(KEY,'light');window.dispatchEvent(new StorageEvent('storage',{key:KEY}));
  results.followsOtherTabs=root.dataset.theme==='light';
  // The runner reports only the names of failed checks, so unreadable labels are listed here.
  const unreadableAll=[...lightBad.map((b)=>'light: '+b),...lightDialogBad.map((b)=>'light dialog: '+b),...darkBad.map((b)=>'dark: '+b)];
  if(unreadableAll.length)throw Error('Unreadable text: '+unreadableAll.join(' | '));
 }finally{
  if($('sarvamKeyDialog').open)$('sarvamKeyDialog').close();
  if(before===null)localStorage.removeItem(KEY);else localStorage.setItem(KEY,before);
  window.dispatchEvent(new StorageEvent('storage',{key:KEY}));
 }
 return results;
}
