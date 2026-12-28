async () => {
 const before={language:settings.sttLanguage,mode:settings.sttMode};
 const results={};
 try{
  const codes=[...$('sttLanguage').options].map(option=>option.value);
  const sarvam=['hi-IN','bn-IN','kn-IN','ml-IN','mr-IN','od-IN','pa-IN','ta-IN','te-IN','en-IN','gu-IN','as-IN','ur-IN','ne-IN','kok-IN','ks-IN','sd-IN','sa-IN','sat-IN','mni-IN','brx-IN','mai-IN','doi-IN'];
  results.autoFirst=codes[0]==='unknown';
  results.everySarvamLanguage=sarvam.every(code=>codes.includes(code))&&codes.length===sarvam.length+1;
  results.noDuplicates=new Set(codes).size===codes.length;
  const label=code=>{settings.sttLanguage=code;$('sttLanguage').value=code;updateTranscriptionLabels();return $('sttMode').querySelector('[value="translit"]').textContent;};
  results.knownBlendName=label('kn-IN')==='Kanglish';
  results.otherLanguagesSayRoman=label('od-IN')==='Roman Odia'&&label('sat-IN')==='Roman Santali';
  results.autoSaysRomanized=label('unknown')==='Romanized';
 }finally{
  settings.sttLanguage=before.language;settings.sttMode=before.mode;$('sttLanguage').value=before.language;updateTranscriptionLabels();
 }
 return results;
}
