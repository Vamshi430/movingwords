// Renders the link preview image (site/og.jpg, 1200x630) from tools/og-image.html in headless Chrome.
// Usage: node tools/render-og-image.mjs        (needs Chrome; set CHROME_PATH if it is not found, and ffmpeg)
import {spawn, execFileSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const chromePath = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean).find((candidate) => existsSync(candidate));
if (!chromePath) throw Error('Chrome not found. Set CHROME_PATH.');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function waitFor(check, label, timeoutMs = 20_000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) { try { const value = await check(); if (value) return value; } catch {} await sleep(100); }
  throw Error('Timed out waiting for ' + label);
}

const profile = await mkdtemp(path.join(tmpdir(), 'movingwords-og-'));
// The page loads its fonts and photo from the repo by file URL.
const chrome = spawn(chromePath, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--allow-file-access-from-files', '--hide-scrollbars', 'about:blank'], {stdio: 'ignore'});
try {
  const port = await waitFor(async () => (await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0], 'Chrome');
  const target = await waitFor(async () => (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page'), 'tab');
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let nextId = 0; const pending = new Map();
  socket.onmessage = ({data}) => { const message = JSON.parse(data); pending.get(message.id)?.(message); };
  const send = (method, params = {}) => new Promise((resolve) => { const id = ++nextId; pending.set(id, resolve); socket.send(JSON.stringify({id, method, params})); });
  await send('Emulation.setDeviceMetricsOverride', {width: 1200, height: 630, deviceScaleFactor: 1, mobile: false});
  await send('Page.navigate', {url: pathToFileURL(path.join(root, 'tools/og-image.html')).href});
  await waitFor(async () => (await send('Runtime.evaluate', {expression: "document.readyState==='complete'&&document.fonts.status==='loaded'&&document.querySelector('img').complete", returnByValue: true})).result?.result?.value, 'page');
  await sleep(300);
  const shot = await send('Page.captureScreenshot', {format: 'png', clip: {x: 0, y: 0, width: 1200, height: 630, scale: 1}});
  const png = path.join(profile, 'og.png');
  await writeFile(png, Buffer.from(shot.result.data, 'base64'));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', png, '-q:v', '3', path.join(root, 'site/og.jpg')]);
  console.log('site/og.jpg written');
  socket.close();
} finally {
  chrome.kill();
  await sleep(300);
  await rm(profile, {recursive: true, force: true});
}
