# Contributing to Moving Words

Thanks for helping.
Bug reports, fixes and new caption styles are all welcome.

- Found a bug? [Open a bug report](https://github.com/Vamshi430/movingwords/issues/new?template=bug_report.yml).
- Have an idea? [Suggest a feature](https://github.com/Vamshi430/movingwords/issues/new?template=feature_request.yml) before building something large, so we can agree on the approach.
- Found a security problem? Report it privately, as [SECURITY.md](SECURITY.md) explains.

Everyone taking part agrees to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Setup

```sh
npm ci
cp .env.example .env
npm start
```

Open http://127.0.0.1:4318 for the home page and http://127.0.0.1:4318/app for the editor.
A Sarvam key is only needed for transcription and the AI features: paste one in the editor, or put it in `.env`.

## How the code is organised

[docs/architecture.md](docs/architecture.md) explains how the editor, renderer, audio and server fit together.
There is no bundler or build step.
The editor page, `editor/app.html`, loads plain browser scripts in order, and later scripts extend earlier ones by wrapping their functions.
Keep that order in mind when you add a file.

The code lives in three folders, and the files keep their names inside them.

| Folder | What is in it |
|---|---|
| `editor/` | The editor: `app.html`, its scripts, its stylesheets and `template-specs.json` |
| `server/` | The optional local server: serves the files and lends its Sarvam key to visitors without one |
| `site/` | The website: home, Styles, Docs and 404 pages, with their stylesheet, script, fonts and media |
| `assets/` | Fonts and face-tracking models used by the editor |
| `tests/` | Offline tests (`*.test.mjs`) and browser tests (`*.browser.js`) |
| `tools/` | Scripts that regenerate site media, style pages and fonts |

| Area | Files |
|---|---|
| Editor shell, captions and project storage | `editor/app.js`, `editor/studio.js`, `editor/workspace-session.js` |
| Caption styles and rendering | `editor/template-specs.json`, `editor/template-library.js`, `editor/template-renderer.js`, `editor/scene-renderer.js` |
| Timeline and editing | `editor/media-timeline.js`, `editor/timeline-*.js`, `editor/editing-basics.js`, `editor/editor-interactions.js` |
| Your video's audio (volume, mute, even loudness) | `editor/source-audio.js`, `editor/loudness-meter.js`, `editor/audio-levels.js` |
| Face tracking and safe captions | `editor/vision-*.js`, `editor/caption-safety.js`, `editor/ai-caption-placement.js`, `assets/models/` |
| Export | `editor/export-options.js`, `editor/frame-export.js` |
| Sarvam key in the browser, and calls to Sarvam | `editor/sarvam-key.js`, `editor/sarvam-api.mjs` (shared with the server) |
| Captions page rows, panel frames, font picker | `editor/caption-rows.js`, `editor/panel-frames.js`, `editor/font-picker.js` |
| Optional local server | `server/server.mjs`, `server/request-guard.mjs`, `server/ai-route.mjs`, `server/caption-placement-server.mjs` |
| Editor styles | `editor/style.css`, `editor/identity.css`, `editor/dark.css`, `editor/app-polish.css` |
| Light and dark themes | `editor/theme.js`, `editor/theme-light.css` (light values for the colour tokens in `editor/dark.css`; a new fixed colour in the dark styles needs a light one here, and `tests/theme.browser.js` checks every visible label is readable in both themes) |
| Website | `site/index.html`, `site/styles.html`, `site/docs.html`, `site/404.html`, `site/site.css`, `site/site.js`, `site/fonts/`, `site/media/` |
| Tools | `tools/build-static.mjs` (static copy for Cloudflare Pages and other static hosts), `tools/render-site-media.mjs`, `tools/render-og-image.mjs` (the link preview `site/og.jpg`, from `tools/og-image.html`), `tools/build-style-pages.mjs`, `tools/subset-site-fonts.py` |

The pages keep their addresses (`/`, `/app`, `/docs`, `/styles`), so paths inside them such as `editor/studio.js` or `assets/models/...` resolve from the top of the repository.
A script that loads a file relative to itself, like `editor/vision-worker.js` or a dynamic `import()`, uses `../` to reach the top.

## Tests

```sh
npm test               # offline Node tests, no network or key needed
npm run test:browser   # every tests/*.browser.js in headless Chrome
npm run test:browser -- timeline export   # only tests whose file name contains "timeline" or "export"
```

The browser runner starts its own server on port 4391 without a Sarvam key, opens the demo project at `/app` in a fresh Chrome profile, and runs each test function inside the editor page.
It sets `MOVINGWORDS_SERVE_TESTS=1` so the server serves `tests/fixtures`, and stores a placeholder Sarvam key in the browser so AI features reach their (stubbed) requests.
It looks for Chrome in the usual places; set `CHROME_PATH` if yours lives elsewhere, and `CHROME_FLAGS` to pass extra Chrome flags (for example `--disable-gpu` to test without a GPU).

A browser test is a single `async () => { ... }` function in `tests/<name>.browser.js`.
It may change editor state, but it must restore the project in a `finally` block and throw an `Error` on failure.
Tests that need AI responses replace `window.fetch` with a stub; never let a test call the real API.

## The website

The home page, docs and 404 page are plain HTML with one stylesheet and one script in `site/`.
They follow the system light or dark theme, with a toggle, and load nothing from third parties.
Check a change at desktop and phone widths, in both themes.

The demo clips in `site/media/` are rendered by the editor itself:

```sh
node tools/render-site-media.mjs path/to/config.json
```

The config format is described at the top of the script.
Compress the exports for the web with FFmpeg before committing them, and keep the whole folder small.

The style tiles on the home page and the Styles page (`site/styles.html`) come from `site/media/styles/styles.json`.
After adding or removing a tile there, run `node tools/build-style-pages.mjs` to rewrite both pages.

## Pull requests

- Keep each pull request to one change, and describe what a user will notice.
- Run `npm test` and the browser tests that cover the code you touched.
- For visual changes, include a before and after screenshot.
- Keep the editor dependency-light: discuss a new npm dependency in an issue first.

## Adding fonts or other assets

Only add files you have the right to redistribute.

- **Fonts.** Use fonts under the SIL Open Font License, and include the licence file.
- **Anything else from another source** needs its source and licence in `THIRD_PARTY_NOTICES.md`.

Never add sounds, footage or images whose source or licence you do not know.

## Licence and contributor agreement

Moving Words is released under the [GNU AGPL-3.0](LICENSE), and is also offered under a commercial licence.
So that both stay possible, contributions are accepted under the [Contributor License Agreement](CLA.md).
You keep the copyright to your work; the agreement lets the project distribute it under the AGPL and under commercial terms.
Ticking the agreement box in the pull request template means you accept it.
