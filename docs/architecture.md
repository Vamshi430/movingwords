# How Moving Words works

This is a map of the code for people who want to change it.
For setup and features, see the [README](../README.md); for the workflow of a contribution, see [CONTRIBUTING.md](../CONTRIBUTING.md).

## The big picture

Moving Words is a website and an editor served by one small Node server.

- **The website** (`site/`: `index.html`, `styles.html`, `docs.html`, `404.html`) is static HTML with one stylesheet and one script.
- **The editor** (`editor/`, with `editor/app.html` served at `/app`) does all the work in the browser: preview, face detection, rendering and export. Your video never leaves the device.
- **The server** (`server/server.mjs`) serves the pages and files, and forwards the two AI features to Sarvam: transcription and AI caption placement.

There is no bundler and no build step.
Editor files below live in `editor/` and server files in `server/`; the names are given without the folder.

## How the editor's scripts fit together

`app.html` loads plain scripts in a fixed order, and they share globals.
A later script adds behaviour by wrapping an earlier function:

```js
const baseSetPanel = setPanel;
setPanel = function (panel) { baseSetPanel(panel); /* extra behaviour */ };
```

So the order of the `<script>` tags matters.
`app.js` and `studio.js` define the core; feature files extend it; `editor-redesign.js` loads last and only moves and labels existing controls.

## The project data

A project is a plain object, saved in IndexedDB on every change.

- `settings` holds the frame, the style defaults, colours, the source volume and AI drafts. Sound data from an earlier build (`captions[].sfx`, `settings.sfxClips`) is kept untouched, and the editor ignores it.
- `captions` is a list of captions, each with `start`, `end`, `words` (each word has its own text, timing and highlight) and an optional `style` that overrides `settings` for that caption.
- `cutRanges` and `trimRange` describe what is kept from the source.

Projects can be downloaded and opened as JSON files.
That file holds the edit only; source media and uploaded fonts stay in the browser that made them.
`studioSnapshot()` serialises the editable state, and undo and redo keep a stack of snapshots.
Small settings (the Sarvam key, theme, panel sizes, folds) live in `localStorage` under keys that start with `wordroom:`, the project's name before it became Moving Words. They keep that prefix on purpose: renaming them would lose everyone's saved settings and keys.

## Drawing a frame

Preview, style thumbnails and export all draw through the same functions, so what you see is what you export.

- `scene-renderer.js` (`renderStudioFrame`) draws one output frame: the source frame with its transform, then the captions.
- `template-renderer.js` lays out and animates a caption on a Canvas from a declarative style in `movingwords-styles.json` (Moving Words' own styles, listed first) or `template-specs.json` (the catalogue).
  The style list opens on Best styles: the originals with `BEST_CATALOGUE_STYLES` (`template-library.js`) mixed in between.
  Highlight marks (`highlightFx`: strike, loop, bar, marker, echo) and redaction (`wordFx`) are drawn here; `besideFace` and `overHead` styles are placed from the face box in `scene-renderer.js`, and `behindSubject` styles go behind the person by default (`captionBehindSubject`).
  `refColorRoles` maps the three colour controls onto every style: Words, Highlighted words and Current word.
- `studio.js` (`paintCaption`) draws the ten Moving Words original styles.
- `text-effects.js` holds the animations, easing, exits and shadows that every style shares; `text-effects-panel.js` is their controls in Text.
- `caption-safety.js` measures the space a caption actually covers, across its animation, and moves it inside the frame and off the detected face.

## Face tracking and masks

`vision-effects.js` runs Google's MediaPipe face landmarker and selfie segmenter from `assets/models/` in a web worker (`vision-worker.js`).
They power face reframing, captions that follow a face, words behind the person and safe placement.
Nothing is sent to a server, and export waits for each frame's analysis.
The worker runs both on the graphics chip when the browser has a real one, and on the processor when it only has software graphics (SwiftShader or llvmpipe, where the graphics path is about three times slower) or when the graphics path fails.

## Transcription

`transcription.js` decodes the source audio in the browser, sends 16 kHz mono chunks of up to 25 seconds to the server, and the server calls Sarvam's `saaras:v4` model.
While it runs, the Transcribe button shows a running clock and a bar under it eases toward the end of the current chunk, so a slow reply never looks frozen; once one chunk is back, the remaining time is estimated from the average chunk time.
Sarvam returns phrase timings; the browser spreads the words across each phrase by measuring audio energy every 10 ms and weighting words by length.
These timings are estimates, which is why every caption stays editable.

## Audio

- `source-audio.js` holds your video's own audio controls in the Video step: volume in decibels, mute, and Even out the volume. That last one measures the source once with `loudness-meter.js` (BS.1770) and corrects it toward -16 LUFS, keeping 3 dB of peak headroom.
- Above 0 dB, playback runs through a gain and a soft limiter that keeps peaks below -1 dBFS; the export applies the same limiter, so the file matches what you heard.
- `timeline-select-all.js` routes timeline pointer input: box selection across every row, video pieces (the media clip split at `settings.mediaSplits`, minus cuts) and one delete that removes captions and turns video pieces into cut ranges.
- Sound effects are planned for a later release.

## Export

`frame-export.js` exports frame by frame with [Mediabunny](https://mediabunny.dev) and WebCodecs: decode a source frame, draw it with `renderStudioFrame`, encode it with an exact timestamp, and write the source audio in blocks through the same gain and limiter used for playback.
Decoding and encoding use the browser's default, which picks the computer's hardware video engine first and falls back to the browser's own software codec only when there is none. A video the browser can't decode at all (most often HEVC on Linux, or on PCs without HEVC hardware) is named at import instead of importing as a black picture; Moving Words bundles no software HEVC decoder.
SRT export retimes captions onto the kept timeline.
Export choices live in `export-options.js`.

## Sarvam requests

`sarvam-api.mjs` holds the two Sarvam requests (speech to text with `saaras:v4`, and AI placement with `sarvam-105b`), the checks on what goes in and comes back, and what each failure means.
The editor calls it straight from the browser with the visitor's own key; Sarvam accepts requests from any website, so no Moving Words server is involved and Moving Words can be hosted as static files.
Visitors with no key of their own go through the Node server when it has a key in `.env`, and the server uses the same module.

## Static hosting

`tools/build-static.mjs` writes `dist/`: the pages at the top (`index.html`, `app.html`, `docs.html`, `styles.html`, `404.html`), the site, editor and models, the three browser libraries in `vendor/`, and `_headers` and `_redirects` for Cloudflare Pages. `npm run deploy` publishes `dist/` to the Cloudflare Pages project `movingwords`.
The library folders drop the `@` of scoped packages (`vendor/mediapipe-tasks-vision/`), because Cloudflare answers a path with `@` with a redirect to its `%40` spelling first.
The editor copy is marked static, so it never asks for `/api/status`.

## The server

The Node server is optional: it serves the same files locally (`npm start`) and lends its own Sarvam key to visitors who have none.

- `server.mjs` maps `/`, `/app`, `/docs` and `/styles` to their pages, serves static files (never its own source files or `.env`), and exposes the API routes.
- `request-guard.mjs` checks the `Host` and `Origin` headers, picks the Sarvam key (a visitor's `X-Sarvam-Key` from older pages first, then the server's own), and rate limits each key and visitor.
- By default the server only answers on `127.0.0.1`. `MOVINGWORDS_PUBLIC_HOSTS` and `TRUST_PROXY` open it up behind a reverse proxy.

## The website's media

- `tools/render-site-media.mjs` renders the demo clips with the editor itself in headless Chrome.
- `tools/build-style-pages.mjs` writes the style tiles into the home page and the Styles page from `site/media/styles/styles.json`.
- `tools/subset-site-fonts.py` cuts the Indian-script fonts down to the letters the pages use.

## Tests

- `npm test` runs the offline Node tests in `tests/*.test.mjs`: server routes, key handling, request limits, AI placement and loudness.
- `npm run test:browser` runs every `tests/*.browser.js` inside the real editor in headless Chrome, against its own server on port 4391.

## Known limits

- One source video or audio file per project.
- Word timings are estimates, not forced alignment.
- Face tracking follows one face; masks may include more than one person.
- HDR sources export as SDR, and long 4K exports can run out of memory on small devices.
- Browser storage can be cleared by the browser, so keep your original media.
