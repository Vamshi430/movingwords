import {requestKey,createLimiter,limiterClientId} from './request-guard.mjs';
// Shared handling for AI requests that read the caption transcript (today: AI placement).
// No inference happens until an explicit POST; keys, transcripts and provider replies are never logged.
const fail=message=>{throw Object.assign(Error(message),{statusCode:400});};
export function validateTranscriptInput(body){
 if(!body||!Array.isArray(body.words)||body.words.length<3||body.words.length>1200)fail('Use a transcript of 3–1,200 words');
 if(!Number.isFinite(body.duration)||body.duration<=0||body.duration>600)fail('AI features support reels up to 10 minutes');
 const ids=new Set();let previous=-1,total=0;
 const words=body.words.map(w=>{
  if(!w||typeof w.id!=='string'||!/^w\d+$/.test(w.id)||ids.has(w.id)||typeof w.text!=='string'||!w.text.trim()||w.text.length>120||!Number.isFinite(w.start)||!Number.isFinite(w.end)||w.start<0||w.end<=w.start||w.end>body.duration+.001||w.start<previous)fail('Invalid caption words or timing');
  ids.add(w.id);previous=w.start;total+=w.text.length;
  return {id:w.id,text:w.text,start:w.start,end:w.end};
 });
 if(total>18000)fail('Transcript is too long');
 return {words,duration:body.duration};
}
// key: the server's own Sarvam key, if it has one. A request may carry the visitor's own key instead
// (X-Sarvam-Key), which always wins. Limits apply per key (or per address when the server key is used).
export function aiRoute({key,generate,name,guard=null,limiter=createLimiter({perMinute:4,totalConcurrent:6})}){
 const originAllowed=guard?guard.originAllowed:(req,host)=>!req.headers.origin||req.headers.origin==='http://'+host;
 const messages={OUTPUT_LIMIT:`Sarvam reached the output limit before completing the ${name}.`,INVALID_JSON:`Sarvam returned an unreadable ${name}.`,INVALID_PLAN:'Sarvam returned a plan with invalid keyword anchors.',TIMEOUT:'Sarvam did not finish within 90 seconds.',CONNECTION:'Could not connect to Sarvam.'};
 return async(req,res,host)=>{
  const send=(code,data)=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
  if(req.method!=='POST'||req.headers['x-wordroom-request']!=='1'||!originAllowed(req,host))return send(403,{error:'Request rejected'});
  if(!req.headers['content-type']?.startsWith('application/json'))return send(415,{error:'JSON required'});
  const resolved=requestKey(req,key);
  if(resolved.error==='invalid')return send(400,{error:'That does not look like a Sarvam API key. Check your Sarvam key.',code:'KEY_INVALID'});
  let slot=null;
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),90000);req.on('aborted',()=>controller.abort());res.on('close',()=>{if(!res.writableEnded)controller.abort();});
  try{
   let size=0;const chunks=[];for await(const chunk of req){size+=chunk.length;if(size>200000)return send(413,{error:'Transcript too large'});chunks.push(chunk);}
   let body;try{body=JSON.parse(Buffer.concat(chunks).toString());}catch{return send(400,{error:'Invalid JSON'});}
   const input=validateTranscriptInput(body);
   if(resolved.error)return send(401,{error:'Add your Sarvam API key to use this feature.',code:'KEY_REQUIRED'});
   slot=limiter.acquire(limiterClientId(req,resolved,guard));
   if(!slot.release){const reason=slot.reason;slot=null;return send(429,{error:reason==='server'?'The server is busy. Try again in a minute.':'Please wait before generating again',code:'RATE_LIMIT'});}
   const result=await generate(input,resolved.key,{signal:controller.signal});
   if(!res.destroyed)send(200,result);
  }catch(error){if(!res.destroyed){const code=error.statusCode;
   const failureCode=controller.signal.aborted?'TIMEOUT':error.failureCode||(error.providerFailure?'PROVIDER_'+code:code===400?'INVALID_INPUT':'CONNECTION');
   const message=code===400&&!error.providerFailure?error.message:code===429?'Sarvam is busy or rate-limited.':code===401||code===403?'Sarvam rejected this API key. Check your Sarvam key.':messages[failureCode]||(error.providerFailure?'Sarvam rejected the request (HTTP '+code+').':`${name[0].toUpperCase()+name.slice(1)} failed.`);
   console.warn(`[${name}]`,failureCode,error.validationReason||'');
   const detailedMessage=failureCode==='INVALID_PLAN'&&error.validationReason?'Sarvam returned an invalid plan: '+error.validationReason+'.':message;
   send(code===400&&!error.providerFailure?400:code===429?429:code===401||code===403?401:502,{error:detailedMessage+' Existing edits are unchanged. No automatic retry.',code:failureCode});
  }}finally{clearTimeout(timer);slot?.release?.();}
 };
}
