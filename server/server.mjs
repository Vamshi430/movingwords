import http from 'node:http';
import {captionPlacementRoute} from './caption-placement-server.mjs';
import {createGuard,createLimiter,limiterClientId,parseHosts,requestKey} from './request-guard.mjs';
import {stat,realpath} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {SarvamAIClient} from 'sarvamai';
const root=fileURLToPath(new URL('..',import.meta.url));
try{process.loadEnvFile(path.join(root,'.env'));}catch(error){if(error.code!=='ENOENT')throw error;}
// PORT and HOST: where to listen. 127.0.0.1 keeps Wordroom private to this machine.
// WORDROOM_PUBLIC_HOSTS: domain names this server answers for when hosted, comma separated.
// TRUST_PROXY=1: read the visitor's address from X-Forwarded-For (only behind your own reverse proxy).
// SARVAM_API_KEY: optional key for this server. Requests that carry their own key (X-Sarvam-Key) use theirs.
// WORDROOM_SERVE_TESTS=1: serve tests/ (the browser test runner needs its fixtures). Never set it in production.
const serveTests=process.env.WORDROOM_SERVE_TESTS==='1';
const port=Number(process.env.PORT)||4318,bind=process.env.HOST||'127.0.0.1',serverKey=process.env.SARVAM_API_KEY?.trim()||'';
const guard=createGuard({port,publicHosts:parseHosts(process.env.WORDROOM_PUBLIC_HOSTS),trustProxy:process.env.TRUST_PROXY==='1'});
const handlePlacement=captionPlacementRoute({key:serverKey,guard});
const transcribeByKey=createLimiter({perMinute:60,totalConcurrent:8}),transcribeByAddress=createLimiter({perMinute:120,oneAtATime:false});
setInterval(()=>{transcribeByKey.sweep();transcribeByAddress.sweep();},300000).unref();
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json','.wasm':'application/wasm','.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf','.otf':'font/otf','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.ico':'image/x-icon','.webmanifest':'application/manifest+json','.txt':'text/plain; charset=utf-8','.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg','.webm':'video/webm','.mp4':'video/mp4','.vtt':'text/vtt; charset=utf-8','.task':'application/octet-stream','.tflite':'application/octet-stream'};
// Clean page addresses. The website lives in site/ and the editor in editor/, served at /app so the home page can introduce it.
// Pages keep these addresses, so the relative paths inside them (site/..., editor/..., assets/...) resolve from the top.
const pages={'/':'/site/index.html','/app':'/editor/app.html','/docs':'/site/docs.html','/styles':'/site/styles.html','/robots.txt':'/site/robots.txt'};
const redirects={'/index.html':'/','/app.html':'/app','/app/':'/app','/docs.html':'/docs','/docs/':'/docs','/styles.html':'/styles','/styles/':'/styles',
 '/site/index.html':'/','/editor/app.html':'/app','/site/docs.html':'/docs','/site/styles.html':'/styles'};
const hidden=new Set(['/package.json','/package-lock.json']);
const pageHeaders={'X-Frame-Options':'DENY','Permissions-Policy':'camera=(), microphone=(), geolocation=(), payment=()','Cross-Origin-Opener-Policy':'same-origin'};
function json(res,code,value){res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(value));}
async function sendFile(req,res,name,code=200){
 const ext=path.extname(name);if(!types[ext])return false;
 let filename;try{filename=await realpath(path.resolve(root,'.'+name));}catch{return false;}
 if(!filename.startsWith(root)||path.basename(filename).startsWith('.'))return false;
 const info=await stat(filename);if(!info.isFile())return false;
 // Models are large and rarely change; everything else is revalidated with Last-Modified, so updates show at once.
 const modified=new Date(Math.floor(info.mtimeMs/1000)*1000),since=Date.parse(req.headers['if-modified-since']||'');
 const headers={'Content-Type':types[ext],'Cache-Control':name.startsWith('/assets/models/')?'public, max-age=86400':'no-cache','Last-Modified':modified.toUTCString(),...(ext==='.html'?pageHeaders:{})};
 if(code===200&&Number.isFinite(since)&&modified.getTime()<=since){res.writeHead(304,headers);res.end();return true;}
 res.writeHead(code,{...headers,'Content-Length':info.size});
 if(req.method==='HEAD')res.end();else createReadStream(filename).on('error',()=>res.destroy()).pipe(res);
 return true;
}
const languages=new Set(['unknown','hi-IN','bn-IN','kn-IN','ml-IN','mr-IN','od-IN','pa-IN','ta-IN','te-IN','en-IN','gu-IN','as-IN','ur-IN','ne-IN','kok-IN','ks-IN','sd-IN','sa-IN','sat-IN','mni-IN','brx-IN','mai-IN','doi-IN']);
const modes=new Set(['transcribe','translit','translate','codemix','verbatim']);
async function transcribe(req,res,url,host){
 if(req.method!=='POST'||req.headers['x-wordroom-request']!=='1'||!guard.originAllowed(req,host))return json(res,403,{error:'Request rejected'});
 const resolved=requestKey(req,serverKey);
 if(resolved.error==='invalid')return json(res,400,{error:'That does not look like a Sarvam API key. Check your Sarvam key.',code:'KEY_INVALID'});
 if(resolved.error)return json(res,401,{error:'Add your Sarvam API key to transcribe.',code:'KEY_REQUIRED'});
 const language=url.searchParams.get('language')||'unknown',mode=url.searchParams.get('mode')||'translit';
 if(!languages.has(language)||!modes.has(mode))return json(res,400,{error:'Invalid language or mode'});
 if(req.headers['content-type']!=='audio/wav')return json(res,415,{error:'WAV required'});
 const address=transcribeByAddress.acquire(guard.clientIp(req));
 if(!address.release)return json(res,429,{error:'Too many requests · try again in a minute',code:'RATE_LIMIT'});
 const slot=transcribeByKey.acquire(limiterClientId(req,resolved,guard));
 if(!slot.release){address.release();return json(res,429,{error:slot.reason==='server'?'The server is busy · try again in a minute':'Busy · try again shortly',code:'RATE_LIMIT'});}
 const controller=new AbortController();req.on('aborted',()=>controller.abort());res.on('close',()=>{if(!res.writableEnded)controller.abort();});
 try{
  const chunks=[];let length=0;for await(const chunk of req){length+=chunk.length;if(length>1000000){json(res,413,{error:'Audio chunk too large'});return;}chunks.push(chunk);}
  const wav=Buffer.concat(chunks);
  if(wav.length<44||wav.toString('ascii',0,4)!=='RIFF'||wav.toString('ascii',8,12)!=='WAVE'||wav.toString('ascii',12,16)!=='fmt '||wav.readUInt32LE(16)!==16||wav.readUInt16LE(20)!==1||wav.readUInt16LE(22)!==1||wav.readUInt32LE(24)!==16000||wav.readUInt16LE(34)!==16||wav.toString('ascii',36,40)!=='data'||wav.readUInt32LE(40)!==wav.length-44||wav.length-44>16000*2*30)return json(res,400,{error:'Invalid 16 kHz mono WAV'});
  const client=new SarvamAIClient({apiSubscriptionKey:resolved.key});
  const response=await client.speechToText.transcribe({file:new File([wav],'audio.wav',{type:'audio/wav'}),model:'saaras:v4',mode,language_code:language,with_timestamps:true},{maxRetries:0,timeoutInSeconds:120,abortSignal:controller.signal});
  const duration=(wav.length-44)/32000,ts=response.timestamps;
  const segments=Array.isArray(ts?.words)?ts.words.map((text,i)=>({text,start:Number(ts.start_time_seconds?.[i]),end:Number(ts.end_time_seconds?.[i])})).filter(s=>s.text&&Number.isFinite(s.start)&&Number.isFinite(s.end)&&s.end>s.start):[{text:response.transcript||'',start:0,end:duration}];
  json(res,200,{transcript:response.transcript||'',language:response.language_code,timestamps:response.timestamps||null,segments,timing:'estimated'});
 }catch(error){if(!res.writableEnded){const status=Number(error.statusCode)||502;json(res,status===403||status===401?401:status===429?429:status===402?402:502,{error:status===403||status===401?'Sarvam rejected this API key. Check your Sarvam key.':status===429?'Sarvam rate limit · try later':status===402?'Your Sarvam credits have run out. Add credits in the Sarvam dashboard.':'Transcription failed · try again',code:status===403||status===401?'KEY_REJECTED':status===402?'NO_CREDITS':undefined});}}
 finally{slot.release();address.release();}
}
const server=http.createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','same-origin');
 const host=req.headers.host;if(!guard.hostAllowed(host))return json(res,403,{error:'Host rejected'});
 try{
  const url=new URL(req.url,'http://'+host);
  if(url.pathname==='/api/status'&&req.method==='GET')return json(res,200,{serverKey:!!serverKey,ownKey:true});
  if(url.pathname==='/api/caption-placement')return await handlePlacement(req,res,host);
  if(url.pathname==='/api/transcribe')return await transcribe(req,res,url,host);
  if(url.pathname.startsWith('/api/'))return json(res,404,{error:'Not found'});
  if(req.method!=='GET'&&req.method!=='HEAD')return json(res,405,{error:'Method not allowed'});
  if(redirects[url.pathname]){res.writeHead(301,{Location:redirects[url.pathname]+url.search});return res.end();}
  let name=decodeURIComponent(url.pathname);name=pages[name]||name;
  const blocked=name.split('/').some(part=>part.startsWith('.'))||hidden.has(name)||name.startsWith('/server/')||name.startsWith('/tests/')&&!serveTests||name.startsWith('/tools/')||name.startsWith('/docs/')&&name!=='/docs/screenshot.png'||name.startsWith('/node_modules/')&&!name.startsWith('/node_modules/mediabunny/dist/')&&!name.startsWith('/node_modules/@mediabunny/aac-encoder/dist/')&&!name.startsWith('/node_modules/@mediapipe/tasks-vision/');
  if(!blocked&&await sendFile(req,res,name))return;
  // A page that does not exist gets the 404 page; a missing file gets plain JSON.
  if(!path.extname(name)&&String(req.headers.accept||'').includes('text/html')&&await sendFile(req,res,'/site/404.html',404))return;
  json(res,404,{error:'Not found'});
 }catch{if(!res.headersSent)json(res,404,{error:'Not found'});else res.destroy();}
});
server.listen(port,bind,()=>console.log('Wordroom: http://'+(bind==='0.0.0.0'?'127.0.0.1':bind)+':'+port));
