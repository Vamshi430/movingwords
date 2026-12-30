'use strict';
(()=>{
// The Animation and Shadow groups in Text. The hidden selects hold the values, so undo, saved projects and
// "Selected caption" work like every other control; the buttons only press them.
const textPanel=$('inspector-text'),field=id=>$(id).closest('label');
const scopeStyle=()=>$('styleScope').value==='selected'?activeStyle():settings;
// One button may set several controls. Calling their handlers directly, without input events, keeps it one undo step.
const press=(id,value)=>{$(id).value=value;$(id).oninput();};
const positionHead=[...textPanel.querySelectorAll('.group-head')].find(h=>h.textContent==='Position');
function group(title,select){
 const section=create('section',{className:'text-effect'}),head=create('div',{className:'effect-head'}),grid=create('div',{className:'effect-grid'}),label=field(select);
 const name=create('h3',{className:'group-head',id:select+'Heading',textContent:title});
 head.append(name);label.hidden=true;grid.setAttribute('role','group');grid.setAttribute('aria-labelledby',name.id);
 // Into the page straight away: the lookups by id below only find attached elements.
 positionHead.before(section);section.append(head,label,grid);return {section,head,grid};
}
const chip=(grid,name,choose)=>{const button=create('button',{type:'button',className:'effect-chip',textContent:name});button.onclick=()=>{checkpoint();choose();updateInspector();};grid.append(button);return button;};

const motion=group('Animation','animation');
const play=create('button',{type:'button',className:'text-button effect-play',textContent:'▶ Play',title:'Play this caption’s animation'});play.onclick=tryTextMotion;motion.head.append(play);
const motionChips=[...$('animation').options].map(option=>[option.value,chip(motion.grid,option.textContent,()=>{
 // Each animation starts at the speed that suits it; the Seconds slider changes it from there.
 if(TEXT_MOTIONS[option.value])press('animationTime',TEXT_MOTIONS[option.value].time);
 press('animation',option.value);tryTextMotion();
})]);
const arrives=create('div',{className:'pair'});arrives.append(field('animationUnit'),field('animationEase'));
motion.section.append(arrives,field('animationOut'),field('animationTime'));
for(const id of ['animationUnit','animationEase','animationOut','animationTime'])$(id).addEventListener('change',tryTextMotion);

const SHADOW_LOOKS={
 Soft:{shadowStrength:90,shadowBlur:45,shadowDistance:6,shadowAngle:90},
 Drop:{shadowStrength:70,shadowBlur:14,shadowDistance:10,shadowAngle:90},
 Hard:{shadowStrength:100,shadowBlur:0,shadowDistance:8,shadowAngle:45},
 Glow:{shadowStrength:130,shadowBlur:60,shadowDistance:0,shadowAngle:90}
};
const shade=group('Shadow','shadow');
const shadowOwn=chip(shade.grid,'Style’s own',()=>press('shadow','template')),shadowNone=chip(shade.grid,'None',()=>press('shadow','none'));
const shadowChips=Object.entries(SHADOW_LOOKS).map(([name,look])=>[name,chip(shade.grid,name,()=>{
 // A glow starts in the highlight colour; going back to a shadow makes it dark again.
 const from=lookOf(scopeStyle());
 if(name==='Glow')press('shadowColor',scopeStyle().accent);else if(from==='Glow')press('shadowColor','#000000');
 for(const [key,value] of Object.entries(look))press(key,value);press('shadow','custom');
})]);
const lookOf=style=>style.shadow!=='custom'?'':Object.keys(SHADOW_LOOKS).find(name=>Object.entries(SHADOW_LOOKS[name]).every(([key,value])=>Number(style[key])===value))||'';
const shadowFields=['shadowColor','shadowStrength','shadowBlur','shadowDistance','shadowAngle'].map(field);
shade.section.append(...shadowFields);

function refresh(){
 const style=scopeStyle(),chosen=!!TEXT_MOTIONS[style.animation],look=lookOf(style);
 for(const [value,button] of motionChips)button.setAttribute('aria-pressed',String(value===style.animation));
 arrives.hidden=!chosen&&!TEXT_EXITS[style.animationOut];field('animationUnit').hidden=!chosen;field('animationTime').hidden=arrives.hidden;
 shadowOwn.setAttribute('aria-pressed',String(ownShadow(style)));shadowNone.setAttribute('aria-pressed',String(style.shadow==='none'));
 for(const [name,button] of shadowChips)button.setAttribute('aria-pressed',String(name===look));
 for(const label of shadowFields)label.hidden=style.shadow!=='custom';
}
for(const id of ['animationOut','shadowStrength','shadowBlur','shadowDistance','shadowAngle'])$(id).addEventListener('input',refresh);
const effectsUpdateInspector=updateInspector;updateInspector=function(){effectsUpdateInspector.apply(this,arguments);refresh();};
updateInspector();
})();
