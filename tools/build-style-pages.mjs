// Writes the style tiles listed in site/media/styles/styles.json into the home page preview
// (site/index.html) and the full Styles page (site/styles.html), between <!-- styles:...:start/end --> markers.
// Usage: node tools/build-style-pages.mjs
import {readFile, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const {styles} = JSON.parse(await readFile(path.join(root, 'site/media/styles/styles.json'), 'utf8'));
const groups = [
  ['all', 'All'],
  ['around', 'Around you'],
  ['marked', 'Marked words'],
  ['bold', 'Big and bold'],
  ['clean', 'Clean lines'],
];
// The home page shows a short mix; the Styles page shows every Moving Words style.
const preview = ['mw-behind', 'mw-struck', 'mw-small-big-small', 'mw-packed', 'mw-redacted', 'mw-word-mix', 'mw-loop', 'mw-big-number'];

const escape = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Every style shown is Moving Words' own; the small label under the name is its group.
const label = (style) => (groups.find(([group]) => group === style.group) || [])[1] || '';
function card(style, {eager}) {
  const src = `/site/media/styles/${style.file}`;
  const small = label(style) ? ` <small>${label(style)}</small>` : '';
  const media = eager
    ? `<video src="${src}.mp4" poster="${src}.jpg" muted loop playsinline preload="none" aria-label="${escape(style.name)} caption style"></video>`
    : `<video data-src="${src}.mp4" data-poster="${src}.jpg" muted loop playsinline preload="none" aria-label="${escape(style.name)} caption style"></video>`;
  return `<li class="reveal" data-group="${style.group}" data-name="${escape(style.name.toLowerCase())}"><figure class="style-card">${media}<figcaption>${escape(style.name)}${small}</figcaption></figure></li>`;
}
function replaceBlock(html, name, content) {
  const start = `<!-- styles:${name}:start -->`, end = `<!-- styles:${name}:end -->`;
  const from = html.indexOf(start), to = html.indexOf(end);
  if (from < 0 || to < 0) throw Error(`Missing ${start} … ${end}`);
  return html.slice(0, from + start.length) + '\n' + content + '\n' + html.slice(to);
}

const byFile = new Map(styles.map((style) => [style.file, style]));
const previewCards = preview.map((file) => {
  const style = byFile.get(file);
  if (!style) throw Error(`Preview style ${file} is not in styles.json`);
  return '   ' + card(style, {eager: true});
}).join('\n');
const count = (group) => group === 'all' ? styles.length : styles.filter((style) => style.group === group).length;

let home = await readFile(path.join(root, 'site/index.html'), 'utf8');
home = replaceBlock(home, 'preview', previewCards);
home = home.replace(/See all \d+ styles/g, `See all ${styles.length} styles`);
await writeFile(path.join(root, 'site/index.html'), home);

let page = await readFile(path.join(root, 'site/styles.html'), 'utf8');
page = replaceBlock(page, 'filters', groups.map(([group, name], index) =>
  `    <button type="button" data-filter="${group}" aria-pressed="${index === 0}">${name} <span>${count(group)}</span></button>`).join('\n'));
page = replaceBlock(page, 'grid', styles.map((style, index) => '   ' + card(style, {eager: index < 8})).join('\n'));
page = page.replace(/\b\d+ caption styles of our own/g, `${styles.length} caption styles of our own`);
await writeFile(path.join(root, 'site/styles.html'), page);
console.log(`Wrote ${preview.length} preview tiles and ${styles.length} styles.`);
