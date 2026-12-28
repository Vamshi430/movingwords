async () => {
 // The New project preview box is the media picker: + Pick media, the picked video with a Change chip, or the audio's name.
 const dialog=$('setupDialog'),results={};
 const pick=(file)=>{const transfer=new DataTransfer();transfer.items.add(file);$('setupFile').files=transfer.files;$('setupFile').dispatchEvent(new Event('change'));};
 try{
  openSetup();
  results.emptyAsksToPick=dialog.open&&$('setupPreview').tagName==='LABEL'&&$('setupPreview').htmlFor==='setupFile'&&!$('setupPlaceholder').hidden
   &&$('setupPickTitle').textContent==='Pick media'&&!!$('setupPickIcon').querySelector('svg')&&$('setupVideo').hidden&&$('setupChange').hidden;
  results.oldButtonGone=![...dialog.querySelectorAll('label.button')].some(label=>label.textContent.includes('Choose video or audio'));
  pick(new File([new Uint8Array(64)],'voice note.mp3',{type:'audio/mpeg'}));
  results.audioShowsName=$('setupPickTitle').textContent==='voice note.mp3'&&$('setupPickHint').textContent.includes('Audio ready')&&$('setupFileName').textContent===''&&$('setupName').value==='voice note';
  pick(new File([new Uint8Array(64)],'take one.mp4',{type:'video/mp4'}));
  results.videoShowsChange=!$('setupVideo').hidden&&$('setupPlaceholder').hidden&&!$('setupChange').hidden&&$('setupPreview').classList.contains('has-media')&&$('setupFileName').textContent==='take one.mp4';
  dialog.close();openSetup();
  const transfer=new DataTransfer();transfer.items.add(new File([new Uint8Array(64)],'dropped.mp4',{type:'video/mp4'}));
  $('setupPreview').dispatchEvent(new DragEvent('drop',{dataTransfer:transfer,bubbles:true,cancelable:true}));
  results.dropPicks=$('setupFileName').textContent==='dropped.mp4'&&!$('setupChange').hidden;
  $('setupBackground').value='#ff8800';$('setupBackground').dispatchEvent(new Event('input'));
  results.colourShowsHex=$('setupBackgroundHex').textContent==='#FF8800';
  dialog.close();openSetup(true);
  results.editOffersReplace=$('setupPickTitle').textContent==='Replace media'&&$('setupPickHint').textContent.startsWith('Optional');
 }finally{if(dialog.open)dialog.close();}
 return results;
}
