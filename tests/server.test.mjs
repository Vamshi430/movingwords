import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import http from 'node:http';
import {fileURLToPath} from 'node:url';

// Starts the real server without a Sarvam key and checks pages, file rules and key handling.
// Nothing here reaches Sarvam: every request that would is refused before the network.
const root=fileURLToPath(new URL('..',import.meta.url));
const port=4395;
const base=`http://127.0.0.1:${port}`;
let server;

test.before(async()=>{
 server=spawn(process.execPath,['server/server.mjs'],{cwd:root,env:{...process.env,PORT:String(port),HOST:'127.0.0.1',SARVAM_API_KEY:'',MOVINGWORDS_PUBLIC_HOSTS:'movingwords.example.com',TRUST_PROXY:''},stdio:['ignore','ignore','inherit']});
 const end=Date.now()+10_000;
 while(Date.now()<end){try{if((await fetch(base+'/api/status')).ok)return;}catch{}await new Promise(r=>setTimeout(r,100));}
 throw Error('server did not start');
});
test.after(()=>server?.kill());

const get=(path,headers={})=>fetch(base+path,{headers,redirect:'manual'});

test('pages have clean addresses',async()=>{
 for(const [path,marker] of [['/','Add captions to'],['/app','id="editor"'],['/docs','Your Sarvam API key'],['/styles','id="styleGrid"']]){
  const response=await get(path);
  assert.equal(response.status,200,path);
  assert.match(response.headers.get('content-type'),/text\/html/);
  assert.equal(response.headers.get('x-frame-options'),'DENY');
  assert.ok((await response.text()).includes(marker),path);
 }
 for(const [from,to] of [['/app/','/app'],['/app.html','/app'],['/index.html','/'],['/docs.html','/docs'],['/docs/','/docs'],['/styles.html','/styles'],['/styles/','/styles'],['/editor/app.html','/app'],['/site/index.html','/'],['/site/docs.html','/docs'],['/site/styles.html','/styles']]){
  const response=await get(from);
  assert.equal(response.status,301,from);
  assert.equal(response.headers.get('location'),to);
 }
});

test('unknown pages get the 404 page; server files, tests and tools are never served',async()=>{
 const page=await get('/no-such-page',{accept:'text/html'});
 assert.equal(page.status,404);
 assert.ok((await page.text()).includes('Page not found'));
 for(const path of ['/server/server.mjs','/server/request-guard.mjs','/server/ai-route.mjs','/server/caption-placement-server.mjs','/server.mjs','/package.json','/.env','/tests/server.test.mjs','/tools/render-site-media.mjs','/docs/engineering-notes.md','/node_modules/sarvamai/package.json']){
  const response=await get(path);
  assert.equal(response.status,404,path);
 }
 assert.equal((await get('/site/site.css')).status,200);
 assert.equal((await get('/editor/app.js')).status,200);
 assert.equal((await get('/editor/template-specs.json')).status,200);
 assert.match(await (await get('/robots.txt')).text(),/User-agent/i);
 assert.equal((await get('/site/media/sarvam-key.mp4')).headers.get('content-type'),'video/mp4');
 assert.equal((await get('/site/vamshi.jpg')).status,200);
});

// fetch() always sends the real Host header, so this uses node:http to set it.
const statusFor=(host)=>new Promise((resolve,reject)=>{http.get({host:'127.0.0.1',port,path:'/',headers:{host}},(res)=>{res.resume();resolve(res.statusCode);}).on('error',reject);});
test('requests for other hosts are refused; configured public hosts are served',async()=>{
 assert.equal(await statusFor('evil.test'),403);
 assert.equal(await statusFor('movingwords.example.com'),200);
});

test('status reports no server key and that visitor keys are accepted',async()=>{
 assert.deepEqual(await (await get('/api/status')).json(),{serverKey:false,ownKey:true});
});

const wav=()=>{const b=Buffer.alloc(44+3200);b.write('RIFF',0);b.writeUInt32LE(36+3200,4);b.write('WAVE',8);b.write('fmt ',12);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(16000,24);b.writeUInt32LE(32000,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(3200,40);return b;};
const transcribe=(headers)=>fetch(base+'/api/transcribe?language=te-IN&mode=translit',{method:'POST',headers:{'content-type':'audio/wav','x-moving-words-request':'1',...headers},body:wav()});

test('transcription without a key asks for one; malformed keys and foreign origins are refused',async()=>{
 let response=await transcribe({});
 assert.equal(response.status,401);assert.equal((await response.json()).code,'KEY_REQUIRED');
 response=await transcribe({'x-sarvam-key':'nope'});
 assert.equal(response.status,400);assert.equal((await response.json()).code,'KEY_INVALID');
 response=await transcribe({origin:'http://evil.test'});
 assert.equal(response.status,403);
 response=await fetch(base+'/api/transcribe',{method:'POST',headers:{'content-type':'audio/wav'},body:wav()});
 assert.equal(response.status,403);
});

test('AI placement without a key asks for one',async()=>{
 const words=[{id:'w0',text:'nenu',start:0,end:1},{id:'w1',text:'try',start:1,end:2},{id:'w2',text:'chesa',start:2,end:3}];
 for(const path of ['/api/caption-placement']){
  const response=await fetch(base+path,{method:'POST',headers:{'content-type':'application/json','x-moving-words-request':'1'},body:JSON.stringify({duration:3,words})});
  assert.equal(response.status,401,path);
  assert.equal((await response.json()).code,'KEY_REQUIRED');
 }
});

test('static files revalidate with Last-Modified, so updates reach browsers at once',async()=>{
 const first=await get('/site/site.css');
 const modified=first.headers.get('last-modified');
 assert.ok(modified);assert.equal(first.headers.get('cache-control'),'no-cache');
 const again=await get('/site/site.css',{'if-modified-since':modified});
 assert.equal(again.status,304);
 const stale=await get('/site/site.css',{'if-modified-since':new Date(Date.parse(modified)-60_000).toUTCString()});
 assert.equal(stale.status,200);
});
