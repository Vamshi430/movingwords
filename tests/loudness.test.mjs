import test from 'node:test';
import assert from 'node:assert/strict';
import '../editor/loudness-meter.js';
const tone=Float32Array.from({length:48000*3},(_,i)=>.1*Math.sin(2*Math.PI*1000*i/48000));
test('BS1770 mono/stereo reference tones and silence',()=>{
 const mono=measureLoudness48([tone]),stereo=measureLoudness48([tone,tone]);
 assert.ok(Math.abs(mono.lufs-(-23))<.1,mono.lufs);
 assert.ok(Math.abs(stereo.lufs-mono.lufs-3.0103)<.001);
 assert.equal(measureLoudness48([new Float32Array(48000)]).lufs,null);
 assert.ok(Math.abs(mono.peak-.1)<.000001);
});
test('gating excludes long trailing silence and gain follows dB',()=>{
 const extended=new Float32Array(48000*12);extended.set(tone);
 assert.ok(Math.abs(measureLoudness48([extended]).lufs-measureLoudness48([tone]).lufs)<.3);
 const quieter=tone.map(v=>v*.5);
 assert.ok(Math.abs(measureLoudness48([quieter]).lufs-measureLoudness48([tone]).lufs+6.0206)<.01);
});
