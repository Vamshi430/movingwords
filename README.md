<div align="center">

<img src="docs/demo.webp" width="100%" alt="The Moving Words editor playing a reel while it switches between caption styles">

# Moving Words

**Word-timed captions and animated styles for reels and shorts.**
Free and open source. It runs in your browser, so your video never leaves your device.

Made by **Vamshi** · follow along on Instagram for new styles and features.

[![Instagram @bellam_vamshi](https://img.shields.io/badge/Instagram-@bellam__vamshi-E4405F?logo=instagram&logoColor=white)](https://www.instagram.com/bellam_vamshi/)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Vamshi-0A66C2?logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI%2BPHBhdGggZmlsbD0iI2ZmZiIgZD0iTTIwLjQ1IDIwLjQ1aC0zLjU2di01LjU3YzAtMS4zMy0uMDItMy4wNC0xLjg1LTMuMDQtMS44NSAwLTIuMTQgMS40NS0yLjE0IDIuOTR2NS42N0g5LjM1VjloMy40MXYxLjU2aC4wNWMuNDgtLjkgMS42NC0xLjg1IDMuMzctMS44NSAzLjYgMCA0LjI3IDIuMzcgNC4yNyA1LjQ2djYuMjh6TTUuMzQgNy40M2EyLjA2IDIuMDYgMCAxIDEgMC00LjEzIDIuMDYgMi4wNiAwIDAgMSAwIDQuMTN6TTcuMTIgMjAuNDVIMy41NlY5aDMuNTZ2MTEuNDV6TTIyLjIyIDBIMS43N0MuNzkgMCAwIC43NyAwIDEuNzN2MjAuNTRDMCAyMy4yMy43OSAyNCAxLjc3IDI0aDIwLjQ1Yy45OCAwIDEuNzgtLjc3IDEuNzgtMS43M1YxLjczQzI0IC43NyAyMy4yIDAgMjIuMjIgMHoiLz48L3N2Zz4%3D)](https://www.linkedin.com/in/vamshi3/)
[![Tests](https://github.com/Vamshi430/movingwords/actions/workflows/test.yml/badge.svg)](https://github.com/Vamshi430/movingwords/actions/workflows/test.yml)
[![Licence: AGPL-3.0](https://img.shields.io/badge/licence-AGPL--3.0-blue.svg)](LICENSE)
[![Node 22+](https://img.shields.io/badge/node-22%2B-3c873a.svg)](https://nodejs.org)

[Quick start](#quick-start) · [Features](#features) · [How it works](docs/architecture.md) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md) · [Made by](#made-by)

</div>

## Features

- **Captions in your language.** Transcribe with Sarvam in 22 Indian languages and English, or let it detect the language. Get native script, Roman letters like Tenglish or Hinglish, an English translation, or a natural mix. You can also import an SRT or paste a transcript.
- **Caption styles.** 104 animated caption styles, 38 of them Moving Words' own (a big word behind you, words beside your face, a red line through a highlighted word), plus 38 extra motion variants, 158 fonts loaded on demand, and your own font files. Highlight any word, and set colour, size, position, rotation, outline and spacing for every caption or just the selected ones.
- **Framing.** Portrait, original, square, 4:5 and landscape. Face tracking on your device can reframe the video, make captions follow a face, or put words behind the person.
- **Safe captions.** Captions stay inside the frame and move off the speaker's face on their own.
- **Timeline.** Video, caption and audio tracks. Split the video at the playhead, box-select or click video pieces and captions and delete them in one step, with trimming, silence detection, undo, redo and keyboard shortcuts.
- **Export.** MP4 or WebM up to 4K at 30 or 60 fps, green or blue screen caption overlays, and SRT. No watermark.
- **Projects.** Saved in your browser as you work, with project files you can download and open again.

## Quick start

You need [Node.js](https://nodejs.org) 22 or newer and a desktop Chromium browser such as Chrome or Edge.

```sh
git clone https://github.com/Vamshi430/movingwords.git
cd movingwords
npm ci
cp .env.example .env
npm start
```

Open http://127.0.0.1:4318 for the home page, or http://127.0.0.1:4318/app for the editor.
Click **Demo** in the editor to try a ready-made project.

### Sarvam key (optional)

Two features use [Sarvam AI](https://www.sarvam.ai), a speech and language service built for Indian languages: **Transcribe** and **AI placement**.
Everything else works without a key.

- **In the browser:** click **Add Sarvam key** in the editor and paste your key. It is saved in that browser only.
- **On the server:** put the key in `.env` as `SARVAM_API_KEY` and restart. A key added in the browser still takes priority.

To get a key, sign up on the [Sarvam dashboard](https://indus.sarvam.ai/key-management) and create one under **API Keys**; new accounts get 100 free credits, about 200 minutes of transcription.
Each feature runs only when you click its button.
The docs page (`/docs` on your running copy) walks through it step by step, and [this 30-second video](site/media/sarvam-key.mp4) shows the whole thing.

### Hosting it for others

Moving Words can be hosted as plain files, with no server: the editor sends each visitor's own Sarvam key straight to Sarvam from the browser.
Cloudflare Pages hosts it free on a `pages.dev` address, no domain needed:

```sh
npm ci
npx wrangler login
npx wrangler pages project create movingwords --production-branch main --force   # once
npm run deploy
```

The project name is the address (`movingwords.pages.dev`): pick a free one and change it in `package.json` too. `--force` keeps the new project on Cloudflare Pages; without it, Wrangler now makes a Cloudflare Workers site on a `workers.dev` address instead.
`npm run build:static` on its own writes the site to `dist/` for any other static host (Netlify, GitHub Pages).

To run the Node server for others instead, for example to share one Sarvam key with your team, put it behind your own HTTPS reverse proxy and set `MOVINGWORDS_PUBLIC_HOSTS` to your domain and `TRUST_PROXY=1`.
Requests that use the server's key are rate limited per key and visitor address.
All settings are listed in [`.env.example`](.env.example).

## Privacy

- Preview, face detection and export run in the browser. Your video is never uploaded.
- Transcription sends 16 kHz mono audio straight from the browser to Sarvam; the AI placement feature sends caption text and timings only.
- A key added in the browser goes straight to Sarvam with each AI request; no Moving Words server sees it. A key in `.env` never reaches the browser.
- The website and editor load nothing from third parties, except the caption fonts you pick, which come from Google Fonts.
- No accounts, no analytics, no cookies.

## Limitations

- One source video or audio file per project; this is not a multitrack editor.
- Word timings from transcription are estimates, so check and adjust them.
- Projects live in browser storage, which the browser can clear. Keep your original media.
- HDR sources export as SDR.
- Built and tested in desktop Chrome. The layout adapts to phones, but real phones are not yet tested.

## Development

```sh
npm test               # offline Node tests
npm run test:browser   # tests inside the real editor, in headless Chrome
```

[docs/architecture.md](docs/architecture.md) explains how the code fits together, and [CONTRIBUTING.md](CONTRIBUTING.md) covers the workflow, tests and pull requests.
Bug reports and ideas are welcome in the [issues](https://github.com/Vamshi430/movingwords/issues).

## Made by

<a href="https://www.instagram.com/bellam_vamshi/"><img src="site/vamshi.jpg" width="96" height="96" align="left" alt="Bellam Vamshi Krishna"></a>

I'm **Bellam Vamshi Krishna**, an engineer from Hyderabad, and I make reels.
I built Moving Words to caption my own videos, then made it free for everyone.

Follow along on Instagram, [@bellam_vamshi](https://www.instagram.com/bellam_vamshi/), for new styles and features, or connect on [LinkedIn](https://www.linkedin.com/in/vamshi3/).

<br clear="left">

## Licence

Copyright (C) 2026 Bellam Vamshi Krishna.

Moving Words is free software under the [GNU Affero General Public License v3.0](LICENSE) (AGPL-3.0-only).

- Use it for anything, including client work and monetised channels. The videos you make are yours.
- If you change Moving Words and share it, or run a changed copy as a service for other people, you must publish your changes under the same licence.

### Commercial licence

To build Moving Words into a closed-source or paid product or service without publishing your code, you need a commercial licence.
Email [bellamvamshi3@gmail.com](mailto:bellamvamshi3@gmail.com) to ask for one.

### Credits

- Transcription and AI features by [Sarvam AI](https://www.sarvam.ai).
- Video encoding with [Mediabunny](https://mediabunny.dev), face tracking with Google's [MediaPipe](https://ai.google.dev/edge/mediapipe/solutions/guide).
- Fonts from [Google Fonts](https://fonts.google.com), including the Noto family.
- Many caption styles started from the layouts in the public catalogue of [Fluxocut](https://fluxocut.com); their fonts and colours are Moving Words' own. Moving Words is not affiliated with Fluxocut.

Bundled third-party files keep their own terms; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
