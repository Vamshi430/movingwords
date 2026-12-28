import test from 'node:test';
import assert from 'node:assert/strict';
import {generatePlacement,validatePlacement} from '../server/caption-placement-server.mjs';
const input={words:Array.from({length:20},(_,i)=>({id:'w'+i,text:'word'+i,start:i,end:i+1})),duration:20};
test('only known, sparse, distinct keyword anchors are accepted',()=>{
 assert.deepEqual(validatePlacement({keywords:['w4','w8']},input),{keywords:['w4','w8']});
 for(const keywords of [['invented'],['w1','w1'],['w0','w1','w2','w3','w4']])assert.throws(()=>validatePlacement({keywords},input));
 assert.deepEqual(validatePlacement({keywords:[]},input),{keywords:[]});
});
test('dedicated keyword inference uses no audio or catalogue and validates completion',async()=>{
 let request;
 const result=await generatePlacement(input,'fake',{fetchImpl:async(url,init)=>{request=JSON.parse(init.body);return {ok:true,json:async()=>({choices:[{finish_reason:'stop',message:{content:'{"keywords":["w3"]}'}}]})};}});
 assert.deepEqual(result.keywords,['w3']);assert.equal(request.reasoning_effort,null);assert.equal(JSON.parse(request.messages[1].content).words.length,20);
 await assert.rejects(generatePlacement(input,'fake',{fetchImpl:async()=>({ok:true,json:async()=>({choices:[{finish_reason:'length'}]})})}),e=>e.failureCode==='OUTPUT_LIMIT');
});
