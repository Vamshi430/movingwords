import test from 'node:test';
import assert from 'node:assert/strict';
import {transcribeWithSarvam,generatePlacement,sarvamFailure,validateTranscriptInput} from '../editor/sarvam-api.mjs';

// The Sarvam requests the browser sends straight to Sarvam (and a self-hosted server sends for keyless visitors).
// Nothing here reaches Sarvam: every request goes to a stub.
const reply = (status, body) => async () => ({ok: status < 300, status, json: async () => body});

test('speech to text sends the WAV with the model, language, mode and timestamps, and reads the word times', async () => {
  let seen;
  const fetchImpl = async (url, init) => { seen = {url, init}; return reply(200, {transcript: 'one two', language_code: 'te-IN', timestamps: {words: ['one', 'two'], start_time_seconds: [0.1, 0.6], end_time_seconds: [0.5, 1.0]}})(); };
  const result = await transcribeWithSarvam(new Blob([new Uint8Array(44)], {type: 'audio/wav'}), {key: 'sk_test_1234567890abcdef', language: 'te-IN', mode: 'translit', duration: 1, fetchImpl});
  assert.equal(seen.url, 'https://api.sarvam.ai/speech-to-text');
  assert.equal(seen.init.headers['api-subscription-key'], 'sk_test_1234567890abcdef');
  const form = seen.init.body;
  assert.equal(form.get('model'), 'saaras:v4'); assert.equal(form.get('language_code'), 'te-IN'); assert.equal(form.get('mode'), 'translit'); assert.equal(form.get('with_timestamps'), 'true');
  assert.ok(form.get('file') instanceof Blob);
  assert.deepEqual(result.segments, [{text: 'one', start: 0.1, end: 0.5}, {text: 'two', start: 0.6, end: 1.0}]);
});

test('a reply without word times becomes one segment for the part', async () => {
  const result = await transcribeWithSarvam(new Blob([]), {key: 'k', duration: 2.5, fetchImpl: reply(200, {transcript: 'hello there'})});
  assert.deepEqual(result.segments, [{text: 'hello there', start: 0, end: 2.5}]);
});

test('Sarvam failures carry the codes the key dialog understands', async () => {
  for (const [status, code] of [[401, 'KEY_REJECTED'], [403, 'KEY_REJECTED'], [402, 'NO_CREDITS'], [429, 'RATE_LIMIT'], [500, 'PROVIDER_500']]) {
    await assert.rejects(transcribeWithSarvam(new Blob([]), {key: 'k', fetchImpl: reply(status, {})}), (e) => e.code === code && e.message === sarvamFailure(status).error);
  }
  await assert.rejects(transcribeWithSarvam(new Blob([]), {key: 'k', fetchImpl: async () => { throw TypeError('Failed to fetch'); }}), (e) => e.code === 'CONNECTION');
  await assert.rejects(transcribeWithSarvam(new Blob([]), {key: 'k', language: 'xx-YY', fetchImpl: reply(200, {})}), /Invalid language/);
});

test('AI placement asks the chat model and accepts only supplied word ids', async () => {
  const input = validateTranscriptInput({duration: 3, words: [{id: 'w0', text: 'a', start: 0, end: 1}, {id: 'w1', text: 'b', start: 1, end: 2}, {id: 'w2', text: 'c', start: 2, end: 3}]});
  let body;
  const ok = async (url, init) => { body = JSON.parse(init.body); return reply(200, {choices: [{finish_reason: 'stop', message: {content: '{"keywords":["w1"]}'}}]})(); };
  assert.deepEqual((await generatePlacement(input, 'k', {fetchImpl: ok})).keywords, ['w1']);
  assert.equal(body.model, 'sarvam-105b'); assert.deepEqual(body.messages[1], {role: 'user', content: JSON.stringify({words: input.words})});
  await assert.rejects(generatePlacement(input, 'k', {fetchImpl: reply(200, {choices: [{message: {content: '{"keywords":["w9"]}'}}]})}), (e) => e.code === 'INVALID_PLAN');
  await assert.rejects(generatePlacement(input, 'k', {fetchImpl: reply(401, {})}), (e) => e.code === 'KEY_REJECTED' && e.providerFailure);
});
