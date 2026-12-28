'use strict';
const MAX_AUDIO_GAIN=10**(12/20);
function dbToGain(db){return Number(db)<=-60?0:10**(Math.max(-60,Math.min(12,Number(db)||0))/20);}
function gainToDb(gain){return gain>0?Math.max(-59,Math.min(12,20*Math.log10(gain))):-60;}
function dbLabel(db){return Number(db)<=-60?'−∞ dB':(Number(db)>0?'+':'')+Number(db).toFixed(1)+' dB';}

function effectiveSourceGain(){return (settings.volume??1)*(globalThis.getSourceBalanceGain?.()??1);}
