import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, stat} from 'node:fs/promises';

// Link previews (WhatsApp, LinkedIn, Facebook, X) read these tags as written and do not resolve
// relative addresses, so every address here must be a full https URL on the live site.
const SITE = 'https://movingwords.pages.dev';
const pages = [
 ['site/index.html', '/'],
 ['site/styles.html', '/styles'],
 ['site/docs.html', '/docs'],
 ['editor/app.html', '/app'],
];

const tags = (html) => {
 const out = {};
 for (const [, attr, name, content] of html.matchAll(/<meta (property|name)="([^"]+)" content="([^"]*)"/g)) out[name] = content;
 out.canonical = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
 return out;
};

for (const [file, path] of pages) {
 test(`${file} has a full share card for link previews`, async () => {
  const meta = tags(await readFile(new URL(`../${file}`, import.meta.url), 'utf8'));
  for (const key of ['og:type', 'og:site_name', 'og:title', 'og:description', 'og:image:alt']) assert.ok(meta[key], `${key} is missing`);
  assert.equal(meta['og:site_name'], 'Moving Words');
  assert.equal(meta['og:url'], SITE + path);
  assert.equal(meta.canonical, SITE + path);
  assert.equal(meta['og:image'], `${SITE}/site/og.jpg`);
  assert.equal(meta['og:image:type'], 'image/jpeg');
  assert.equal(meta['og:image:width'], '1200');
  assert.equal(meta['og:image:height'], '630');
  assert.equal(meta['twitter:card'], 'summary_large_image');
  assert.ok(meta['og:description'].length <= 200, 'og:description is too long for a preview');
 });
}

test('the share image exists and is small enough for WhatsApp', async () => {
 const {size} = await stat(new URL('../site/og.jpg', import.meta.url));
 assert.ok(size < 300 * 1024, `site/og.jpg is ${size} bytes; WhatsApp drops images over about 300 KB`);
});
