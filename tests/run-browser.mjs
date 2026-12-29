// Runs every tests/*.browser.js function inside a headless Chrome against a fresh local server.
// Usage: npm run test:browser [-- name-filter ...]
// Needs Google Chrome or Chromium. Set CHROME_PATH if it is not found automatically.
// The server is started without a Sarvam key, so no test can spend credits.
import {spawn} from 'node:child_process';
import {mkdtemp, readFile, readdir, rm} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const testsDir = path.join(root, 'tests');
const filters = process.argv.slice(2);
const port = Number(process.env.MOVINGWORDS_TEST_PORT) || 4391;
const base = `http://127.0.0.1:${port}/`;
const testTimeoutMs = Number(process.env.MOVINGWORDS_TEST_TIMEOUT_MS) || 180_000;

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  ].filter(Boolean);
  const found = candidates.find((candidate) => existsSync(candidate));
  if (!found) throw Error('Chrome not found. Set CHROME_PATH to your Chrome or Chromium binary.');
  return found;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitFor(check, label, timeoutMs = 20_000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    try {
      const value = await check();
      if (value) return value;
    } catch {}
    await sleep(100);
  }
  throw Error(`Timed out waiting for ${label}`);
}

class Page {
  constructor(socket) {
    this.socket = socket;
    this.nextId = 1;
    this.pending = new Map();
    socket.addEventListener('message', ({data}) => {
      const message = JSON.parse(data);
      const waiter = this.pending.get(message.id);
      if (!waiter) return;
      this.pending.delete(message.id);
      if (message.error) waiter.reject(Error(message.error.message));
      else waiter.resolve(message.result);
    });
  }

  static async connect(url) {
    const socket = new WebSocket(url);
    await new Promise((resolve, reject) => {
      socket.addEventListener('open', resolve, {once: true});
      socket.addEventListener('error', reject, {once: true});
    });
    return new Page(socket);
  }

  send(method, params = {}) {
    const id = this.nextId++;
    this.socket.send(JSON.stringify({id, method, params}));
    return new Promise((resolve, reject) => this.pending.set(id, {resolve, reject}));
  }

  async evaluate(expression, timeoutMs = testTimeoutMs) {
    const result = await this.send('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true, timeout: timeoutMs});
    if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
  }
}

async function openDemo(page) {
  await page.send('Page.navigate', {url: base + 'app'});
  await waitFor(() => page.evaluate("document.readyState === 'complete' && !!document.querySelector('#demo')", 2_000), 'editor page');
  // AI features need a Sarvam key in the browser. Tests stub fetch, so this placeholder never reaches Sarvam.
  await page.evaluate("localStorage.setItem('wordroom:sarvam-key', 'browser-test-placeholder-key')");
  await page.evaluate("document.querySelector('#demo').click()");
  await waitFor(() => page.evaluate("typeof captions !== 'undefined' && captions.length > 0 && !!studioId", 2_000), 'demo project');
  // The demo keeps restoring workspace state and loading fonts after it opens.
  // Start the test only once the project snapshot has stopped changing.
  await page.evaluate(`(async () => {
    await document.fonts.ready;
    let last = studioSnapshot(), stableSince = performance.now();
    while (performance.now() - stableSince < 750) {
      await new Promise((resolve) => setTimeout(resolve, 50));
      const next = studioSnapshot();
      if (next !== last) { last = next; stableSince = performance.now(); }
    }
  })()`, 20_000);
}

const server = spawn(process.execPath, ['server/server.mjs'], {
  cwd: root,
  env: {...process.env, PORT: String(port), SARVAM_API_KEY: '', MOVINGWORDS_SERVE_TESTS: '1'},
  stdio: ['ignore', 'ignore', 'inherit'],
});
const profile = await mkdtemp(path.join(tmpdir(), 'movingwords-chrome-'));
const chrome = spawn(findChrome(), [
  '--headless=new',
  '--remote-debugging-port=0',
  `--user-data-dir=${profile}`,
  '--no-first-run',
  '--no-default-browser-check',
  '--autoplay-policy=no-user-gesture-required',
  // GitHub's Ubuntu runners block Chrome's sandbox and have no GPU. Face tracking needs WebGL,
  // so CI allows Chrome's software renderer. Both stay at Chrome's defaults everywhere else.
  ...(process.env.CI ? ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'] : []),
  // Extra flags for reproducing a setup, e.g. CHROME_FLAGS='--disable-gpu'.
  ...(process.env.CHROME_FLAGS || '').split(' ').filter(Boolean),
  'about:blank',
], {stdio: 'ignore'});

let failures = 0;
try {
  await waitFor(async () => (await fetch(base + 'api/status')).ok, 'Moving Words server');
  const devtoolsPort = await waitFor(async () => (await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0], 'Chrome DevTools port');
  const targets = await waitFor(async () => (await fetch(`http://127.0.0.1:${devtoolsPort}/json/list`)).json(), 'Chrome tab');
  const page = await Page.connect(targets.find((target) => target.type === 'page').webSocketDebuggerUrl);
  await page.send('Page.enable');
  // Headless pages are unfocused, so element.focus() would not fire focus events that the editor relies on.
  await page.send('Emulation.setFocusEmulationEnabled', {enabled: true});
  await page.send('Emulation.setDeviceMetricsOverride', {width: 1440, height: 900, deviceScaleFactor: 1, mobile: false});

  const files = (await readdir(testsDir))
    .filter((file) => file.endsWith('.browser.js'))
    .filter((file) => !filters.length || filters.some((filter) => file.includes(filter)))
    .sort();
  for (const file of files) {
    const name = file.replace('.browser.js', '');
    const started = Date.now();
    try {
      await openDemo(page);
      const body = await readFile(path.join(testsDir, file), 'utf8');
      const value = await page.evaluate(`(${body.trim()})()`);
      // Some tests report checks as boolean fields instead of throwing.
      const failed = value && typeof value === 'object' ? Object.entries(value).filter(([, result]) => result === false).map(([key]) => key) : [];
      if (failed.length) throw Error(`Checks returned false: ${failed.join(', ')}`);
      console.log(`ok   ${name} (${((Date.now() - started) / 1000).toFixed(1)}s) ${JSON.stringify(value ?? null).slice(0, 160)}`);
    } catch (error) {
      failures++;
      console.log(`FAIL ${name} (${((Date.now() - started) / 1000).toFixed(1)}s) ${error.message.split('\n')[0]}`);
    }
  }
  console.log(`\n${files.length - failures} passed, ${failures} failed`);
} finally {
  chrome.kill();
  server.kill();
  await sleep(300);
  await rm(profile, {recursive: true, force: true});
}
process.exitCode = failures ? 1 : 0;
