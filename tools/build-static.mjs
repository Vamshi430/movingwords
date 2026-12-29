// Builds a static copy of Moving Words in dist/, for hosts that serve files only (Cloudflare, Netlify, GitHub Pages).
// Usage: npm run build:static        Deploy: npm run deploy (Cloudflare Pages, after `npx wrangler login`)
//
// A static copy needs no server: the editor sends each visitor's own Sarvam key straight to Sarvam from the browser.
// The pages sit at the top (index.html, app.html, docs.html, styles.html, 404.html), so their relative paths
// (site/..., editor/..., assets/...) resolve as they do on the Node server, and hosts that serve /app for app.html
// keep the clean addresses. The three browser libraries are copied from node_modules into vendor/ (some hosts,
// like Cloudflare Pages, skip node_modules folders on upload), with their licences. The editor is marked static so it never asks for /api/status.
import {cp, mkdir, readFile, readdir, rm, stat, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = path.join(root, 'dist');
const from = (...p) => path.join(root, ...p), to = (...p) => path.join(out, ...p);

await rm(out, {recursive: true, force: true});
await mkdir(out, {recursive: true});

// Site assets (not its pages, which move to the top), the editor, and the face models.
await cp(from('site'), to('site'), {recursive: true, filter: (src) => !/\.html$/.test(src) && !src.endsWith('robots.txt')});
await cp(from('editor'), to('editor'), {recursive: true, filter: (src) => !/app\.html$/.test(src)});
await cp(from('assets'), to('assets'), {recursive: true, filter: (src) => !/README\.md$/.test(src)});

// Browser libraries: only the files the editor loads, plus each package's licence. Scoped names become scope-name
// (vendor/mediapipe-tasks-vision/...), because Cloudflare redirects every path with an @ to its %40 spelling first.
const vendor = [
  ['mediabunny', ['dist/bundles/mediabunny.min.mjs', 'LICENSE']],
  ['@mediabunny/aac-encoder', ['dist/bundles/mediabunny-aac-encoder.mjs', 'LICENSE']],
  ['@mediapipe/tasks-vision', ['vision_bundle.js', 'wasm', 'LICENSE', 'package.json']],
];
for (const [name, files] of vendor) {
  for (const file of files) {
    const src = from('node_modules', name, file);
    try { await stat(src); } catch { continue; }
    await cp(src, to('vendor', name.replace(/^@([^/]+)\//, '$1-'), file), {recursive: true});
  }
}

// Pages at the top. Editor paths that point into node_modules point into vendor/ instead.
const vendorPaths = (text) => text.replace(/node_modules\/@([^/]+)\//g, 'vendor/$1-').replaceAll('node_modules/', 'vendor/');
const pages = [['site/index.html', 'index.html'], ['site/docs.html', 'docs.html'], ['site/styles.html', 'styles.html'], ['site/404.html', '404.html'], ['site/robots.txt', 'robots.txt'], ['editor/app.html', 'app.html']];
for (const [src, dest] of pages) {
  let text = await readFile(from(src), 'utf8');
  if (dest === 'app.html') text = vendorPaths(text).replace('<meta charset="utf-8">', '<meta charset="utf-8"><meta name="movingwords-hosting" content="static">');
  await writeFile(to(dest), text);
}
for (const name of await readdir(to('editor'))) {
  if (!/\.m?js$/.test(name)) continue;
  const file = to('editor', name), text = await readFile(file, 'utf8');
  if (text.includes('node_modules/')) await writeFile(file, vendorPaths(text));
}
for (const name of ['LICENSE', 'THIRD_PARTY_NOTICES.md']) await cp(from(name), to(name));

// Old addresses go to the clean ones; the same security headers the Node server sends.
await writeFile(to('_redirects'), [
  '/site/index.html / 301', '/site/docs.html /docs 301', '/site/styles.html /styles 301', '/editor/app.html /app 301', '/app/ /app 301', '/docs/ /docs 301', '/styles/ /styles 301',
].join('\n') + '\n');
const pageHeaders = ['  X-Frame-Options: DENY', '  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()', '  Cross-Origin-Opener-Policy: same-origin'];
await writeFile(to('_headers'), [
  '/*', '  X-Content-Type-Options: nosniff', '  Referrer-Policy: same-origin',
  ...['/', '/app', '/docs', '/styles'].flatMap((p) => [p, ...pageHeaders]),
  '/assets/models/*', '  Cache-Control: public, max-age=86400',
  '/vendor/*', '  Cache-Control: public, max-age=604800',
].join('\n') + '\n');

// A quick summary, and a check that nothing is over Cloudflare's 25 MiB file limit.
let files = 0, bytes = 0; const big = [];
async function walk(dir) { for (const entry of await readdir(dir, {withFileTypes: true})) { const p = path.join(dir, entry.name); if (entry.isDirectory()) await walk(p); else { const size = (await stat(p)).size; files++; bytes += size; if (size > 25 * 1024 * 1024) big.push(path.relative(out, p)); } } }
await walk(out);
console.log(`dist/: ${files} files, ${(bytes / 1048576).toFixed(1)} MB`);
if (big.length) { console.error('Over 25 MiB (Cloudflare will refuse these): ' + big.join(', ')); process.exitCode = 1; }
