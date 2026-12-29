// Renders the website's demo clips with Moving Words itself: the real editor, styles and exporter,
// driven in headless Chrome. Every caption on the home page comes from this script.
//
// Usage: node tools/render-site-media.mjs <config.json> [only-output-name ...]
//
// Config:
// {
//   "renders": [
//     {"out": "out/hero-stack.mp4", "source": "/path/clip.mp4", "aspect": "portrait", "style": "stack",
//      "resolution": 1080, "settings": {"position": 70}, "captions": [{"start": 0.1, "end": 0.9,
//      "words": [{"text": "Tier", "start": 0.1, "end": 0.3, "highlight": false}]}]}
//   ]
// }
// "style" is a Moving Words original (stack, duo, glow, editorial, pop) or a catalogue id from editor/template-specs.json.
// Set "original": true for Moving Words originals: "editorial" is also a catalogue id.
// Outputs are the editor's own MP4 exports; compress them for the web separately.
import {spawn} from 'node:child_process';
import {mkdtemp, readFile, writeFile, mkdir, rm} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const [configPath, ...only] = process.argv.slice(2);
if (!configPath) throw Error('Usage: node tools/render-site-media.mjs <config.json> [only ...]');
const config = JSON.parse(await readFile(configPath, 'utf8'));
const configDir = path.dirname(path.resolve(configPath));
const port = Number(process.env.MOVINGWORDS_RENDER_PORT) || 4393;
const base = `http://127.0.0.1:${port}/`;

function findChrome() {
  const candidates = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
  const found = candidates.find((candidate) => existsSync(candidate));
  if (!found) throw Error('Chrome not found. Set CHROME_PATH.');
  return found;
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function waitFor(check, label, timeoutMs = 30_000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    try { const value = await check(); if (value) return value; } catch {}
    await sleep(150);
  }
  throw Error(`Timed out waiting for ${label}`);
}
class Page {
  constructor(socket) {
    this.socket = socket; this.nextId = 1; this.pending = new Map();
    socket.addEventListener('message', ({data}) => {
      const message = JSON.parse(data); const waiter = this.pending.get(message.id);
      if (!waiter) return; this.pending.delete(message.id);
      message.error ? waiter.reject(Error(message.error.message)) : waiter.resolve(message.result);
    });
  }
  static async connect(url) {
    const socket = new WebSocket(url);
    await new Promise((resolve, reject) => { socket.addEventListener('open', resolve, {once: true}); socket.addEventListener('error', reject, {once: true}); });
    return new Page(socket);
  }
  send(method, params = {}) {
    const id = this.nextId++; this.socket.send(JSON.stringify({id, method, params}));
    return new Promise((resolve, reject) => this.pending.set(id, {resolve, reject}));
  }
  async evaluate(expression, timeoutMs = 600_000) {
    const result = await this.send('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true, timeout: timeoutMs});
    if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
  }
}

const server = spawn(process.execPath, ['server/server.mjs'], {cwd: root, env: {...process.env, PORT: String(port), SARVAM_API_KEY: ''}, stdio: ['ignore', 'ignore', 'inherit']});
const profile = await mkdtemp(path.join(tmpdir(), 'movingwords-render-'));
const chrome = spawn(findChrome(), ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--autoplay-policy=no-user-gesture-required', 'about:blank'], {stdio: 'ignore'});
try {
  await waitFor(async () => (await fetch(base + 'api/status')).ok, 'Moving Words server');
  const devtoolsPort = await waitFor(async () => (await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0], 'Chrome DevTools port');
  const targets = await waitFor(async () => (await fetch(`http://127.0.0.1:${devtoolsPort}/json/list`)).json(), 'Chrome tab');
  const page = await Page.connect(targets.find((target) => target.type === 'page').webSocketDebuggerUrl);
  await page.send('Page.enable');
  await page.send('Emulation.setFocusEmulationEnabled', {enabled: true});
  await page.send('Emulation.setDeviceMetricsOverride', {width: 1440, height: 900, deviceScaleFactor: 1, mobile: false});
  await page.send('Page.navigate', {url: base + 'app'});
  await waitFor(() => page.evaluate("document.readyState === 'complete' && !!document.querySelector('#demo')", 3_000), 'editor');
  await page.evaluate("document.querySelector('#demo').click()");
  await waitFor(() => page.evaluate("typeof captions !== 'undefined' && captions.length > 0 && !!studioId && referenceCatalogue.ready", 3_000), 'demo project');
  await page.evaluate('document.fonts.ready.then(() => true)', 60_000);

  for (const render of config.renders) {
    const name = path.basename(render.out);
    if (only.length && !only.some((filter) => render.out.includes(filter))) continue;
    const started = Date.now();
    const source = render.source ? (await readFile(path.resolve(configDir, render.source))).toString('base64') : '';
    const job = {...render, source: undefined};
    const result = await page.evaluate(`(async () => {
      const job = ${JSON.stringify(job)};
      const b64 = ${JSON.stringify(source)};
      if (b64) {
        const bin = atob(b64), bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        await loadMedia(new File([bytes], 'source.mp4', {type: 'video/mp4'}));
      } else await loadMedia(null);
      $('styleScope').value = 'all';
      Object.assign(settings, studioDefaults, {aspect: job.aspect || 'portrait'});
      captions = job.captions.map((c) => ({...c, manualHighlights: true, words: c.words.map((w) => ({...w}))}));
      // "original": true forces a Moving Words original when a catalogue style has the same id (editorial).
      const spec = job.original ? null : referenceCatalogue.byId.get(job.style);
      if (spec) applyReferenceTemplate(spec);
      else { applyOriginalTemplate(job.style); if (job.animation) setStyle('animation', job.animation); }
      if (job.variant) settings.templateVariant = job.variant;
      Object.assign(settings, job.settings || {});
      cutRanges = [];
      trimRange = {start: 0, end: job.duration || sourceDuration()};
      syncWorkspace(); renderCaptions(); seek(0);
      await document.fonts.ready;
      exportChoice.resolution = job.resolution || 1080; exportChoice.fps = job.fps || 30; exportChoice.quality = 'high';
      $('exportContainer').value = 'mp4'; $('exportFormat').value = 'video';
      let blob; const previous = download; download = (b) => { blob = b; };
      try { await exportVideo(); } finally { download = previous; }
      if (!blob) throw Error('Export failed: ' + $('exportStatus').textContent);
      const buffer = new Uint8Array(await blob.arrayBuffer());
      let out = ''; for (let i = 0; i < buffer.length; i += 0x8000) out += String.fromCharCode(...buffer.subarray(i, i + 0x8000));
      return {type: blob.type, data: btoa(out)};
    })()`);
    const outPath = path.resolve(configDir, render.out);
    await mkdir(path.dirname(outPath), {recursive: true});
    await writeFile(outPath, Buffer.from(result.data, 'base64'));
    console.log(`${name}: ${result.type}, ${((Date.now() - started) / 1000).toFixed(1)} s`);
  }
} finally {
  chrome.kill();
  server.kill();
  await sleep(300);
  await rm(profile, {recursive: true, force: true});
}
