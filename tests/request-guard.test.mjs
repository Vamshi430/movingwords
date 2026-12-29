import test from 'node:test';
import assert from 'node:assert/strict';
import {createGuard,createLimiter,keyFingerprint,parseHosts,requestKey} from '../server/request-guard.mjs';

const req=(headers={},remoteAddress='10.0.0.1')=>({headers,socket:{remoteAddress}});

test('local hosts are always allowed; public hosts only when configured',()=>{
 const guard=createGuard({port:4318,publicHosts:parseHosts(' MovingWords.Example.com, www.movingwords.example.com ')});
 assert.equal(guard.hostAllowed('127.0.0.1:4318'),true);
 assert.equal(guard.hostAllowed('localhost:4318'),true);
 assert.equal(guard.hostAllowed('movingwords.example.com'),true);
 assert.equal(guard.hostAllowed('MOVINGWORDS.EXAMPLE.COM'),true);
 assert.equal(guard.hostAllowed('evil.test'),false);
 assert.equal(guard.hostAllowed('127.0.0.1:9999'),false);
 assert.equal(createGuard({port:4318}).hostAllowed('movingwords.example.com'),false);
});

test('origin must match the host; https is accepted only for public hosts',()=>{
 const guard=createGuard({port:4318,publicHosts:['movingwords.example.com']});
 assert.equal(guard.originAllowed(req(),'127.0.0.1:4318'),true);
 assert.equal(guard.originAllowed(req({origin:'http://127.0.0.1:4318'}),'127.0.0.1:4318'),true);
 assert.equal(guard.originAllowed(req({origin:'https://127.0.0.1:4318'}),'127.0.0.1:4318'),false);
 assert.equal(guard.originAllowed(req({origin:'https://movingwords.example.com'}),'movingwords.example.com'),true);
 assert.equal(guard.originAllowed(req({origin:'https://evil.test'}),'movingwords.example.com'),false);
});

test('client address comes from X-Forwarded-For only behind a trusted proxy',()=>{
 const headers={'x-forwarded-for':'203.0.113.9, 10.0.0.2'};
 assert.equal(createGuard({port:1}).clientIp(req(headers)),'10.0.0.1');
 assert.equal(createGuard({port:1,trustProxy:true}).clientIp(req(headers)),'203.0.113.9');
});

test('a visitor key wins over the server key; malformed keys are refused',()=>{
 assert.deepEqual(requestKey(req({'x-sarvam-key':' sk_live_abcdefghijklmnop '}),'server-key-123456789'),{key:'sk_live_abcdefghijklmnop',own:true});
 assert.deepEqual(requestKey(req(),'server-key-123456789'),{key:'server-key-123456789',own:false});
 assert.deepEqual(requestKey(req(),''),{error:'missing'});
 for(const bad of ['short','has spaces in it here','x'.repeat(300),'quote"injection-attempt-12345'])assert.deepEqual(requestKey(req({'x-sarvam-key':bad}),'server-key-123456789'),{error:'invalid'});
});

test('key fingerprints are stable, short and do not contain the key',()=>{
 const key='sk_live_abcdefghijklmnop';
 assert.equal(keyFingerprint(key),keyFingerprint(key));
 assert.equal(keyFingerprint(key).length,16);
 assert.ok(!keyFingerprint(key).includes('abcdef'));
 assert.notEqual(keyFingerprint(key),keyFingerprint(key+'x'));
});

test('limiter: one call at a time per client, a per-minute window and a server-wide cap',()=>{
 const limiter=createLimiter({perMinute:2,totalConcurrent:2});
 const a=limiter.acquire('a',0);assert.ok(a.release);
 assert.equal(limiter.acquire('a',1).reason,'busy');
 const b=limiter.acquire('b',1);assert.ok(b.release);
 assert.equal(limiter.acquire('c',2).reason,'server');
 a.release();a.release();
 assert.equal(limiter.running,1);
 const a2=limiter.acquire('a',3);assert.ok(a2.release);a2.release();
 assert.equal(limiter.acquire('a',4).reason,'rate');
 assert.ok(limiter.acquire('a',60_001).release);
});

test('limiter without one-at-a-time lets a shared address run calls in parallel',()=>{
 const limiter=createLimiter({perMinute:3,oneAtATime:false});
 const calls=[limiter.acquire('ip',0),limiter.acquire('ip',1),limiter.acquire('ip',2)];
 assert.ok(calls.every((call)=>call.release));
 assert.equal(limiter.acquire('ip',3).reason,'rate');
 calls.forEach((call)=>call.release());
 limiter.sweep(120_000);
 assert.ok(limiter.acquire('ip',120_001).release);
});
