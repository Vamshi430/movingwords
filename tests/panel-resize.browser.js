async () => {
 const original=structuredClone(panelSizes),view=reelViewEnabled;const wait=()=>new Promise(r=>setTimeout(r,100));const check=(v,m)=>{if(!v)throw Error(m)};
 try{
 reelViewEnabled=true;applyEditorLayout();await wait();const initial=panelGrid();const divider=panelDividers[0];
 updatePanelResize(capturePanelResize(divider),80);await wait();check(Math.abs(panelGrid().cols[0]-initial.cols[0]-80)<1,'Width resize');
 updatePanelResize(capturePanelResize(divider),-9999);await wait();check(Math.abs(panelGrid().cols[0]-220)<1,'Minimum width');
 const handle=panelDividers.find(e=>e.dataset.kind==='timeline');updatePanelResize(capturePanelResize(handle),-100);await wait();check(panelGrid().rows.at(-1)>=initial.rows.at(-1)+99,'Timeline expansion');
 const saved=panelGrid();savePanelSizes();applyPanelSizes();await wait();check(Math.abs(panelGrid().cols[0]-saved.cols[0])<1&&Math.abs(panelGrid().rows.at(-1)-saved.rows.at(-1))<1,'Restore dimensions');
 const before=panelGrid();divider.setPointerCapture=()=>{};divider.releasePointerCapture=()=>{};startPanelResize({button:0,clientX:200,pointerId:77,preventDefault(){},stopPropagation(){}},divider);divider.onpointermove({clientX:250});panelResizeDrag.end(true);await wait();check(Math.abs(panelGrid().cols[0]-before.cols[0])<1,'Cancel');
 divider.ondblclick();await wait();check(Math.abs(panelGrid().cols[0]-initial.cols[0])<1,'Reset width');
 reelViewEnabled=false;applyEditorLayout();await wait();check(!resizeEditor.classList.contains('reel-view'),'Standard layout');
 return {widthResize:true,minimum:true,timelineExpansion:true,restore:true,cancel:true,doubleClickReset:true,layoutSwitch:true};
 }finally{panelSizes=original;reelViewEnabled=view;savePanelSizes();applyEditorLayout();}
}
