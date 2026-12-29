# Third-party notices

The GNU AGPL-3.0 in [LICENSE](LICENSE) covers this project's own source code.
The files listed here come from other people and keep their own terms.
They are not relicensed under the AGPL.

If you own the rights to anything listed here and want it credited differently or removed, please open an issue.

## Bundled in this repository

### Vision models

- `assets/models/face_landmarker.task`
- `assets/models/selfie_segmenter.tflite`

Published by Google as part of MediaPipe Solutions and downloaded unmodified from Google's public model storage.
Google's MediaPipe model cards reference the Apache License 2.0.
Download links and model documentation are in [assets/models/README.md](assets/models/README.md).

### Font

- `assets/fonts/fraunces-supersoft-latin.woff2`
- `assets/fonts/fraunces-supersoft-latin-ext.woff2`

Fraunces, copyright 2018 The Fraunces Project Authors, licensed under the SIL Open Font License 1.1.
The full licence is in [assets/fonts/OFL-Fraunces.txt](assets/fonts/OFL-Fraunces.txt).

### Website fonts

- `site/fonts/dm-sans-latin.woff2`, `site/fonts/dm-sans-latin-ext.woff2`: DM Sans, copyright 2014 The DM Sans Project Authors. Licence: [site/fonts/OFL-DM-Sans.txt](site/fonts/OFL-DM-Sans.txt).
- `site/fonts/playfair-italic-latin.woff2`, `site/fonts/playfair-italic-latin-ext.woff2`: Playfair Display Italic, copyright 2005–2023 The Playfair Project Authors. Licence: [site/fonts/OFL-Playfair.txt](site/fonts/OFL-Playfair.txt).
- `site/fonts/noto-*.woff2`: Noto Sans Devanagari, Bengali, Gurmukhi, Gujarati, Oriya, Tamil, Telugu, Kannada, Malayalam, Ol Chiki and Meetei Mayek, Noto Naskh Arabic and Noto Nastaliq Urdu, copyright 2022–2025 The Noto Project Authors. Licence: [site/fonts/OFL-Noto.txt](site/fonts/OFL-Noto.txt).

All of them are licensed under the SIL Open Font License 1.1 and come from Google Fonts.
DM Sans and Playfair Display are unmodified.
The Noto fonts are cut down to the letters the website uses, by `tools/subset-site-fonts.py`.

### Website demo media

- `site/media/` (the home page's demo clips and their posters, and the Sarvam key video)
- `docs/demo.webp` (the editor demo at the top of the README)
- `site/vamshi.jpg` (the author's photo)

The talking-head footage in `site/media/hero-*.mp4`, `site/media/hero-poster.jpg`, `site/media/sarvam-key.mp4`, `site/media/styles/`, `site/media/framing-*` and `docs/demo.webp`, and the photo in `site/vamshi.jpg`, are the author's own, copyright Bellam Vamshi Krishna.
They are not covered by this project's licence and may not be reused outside this project.
`site/media/sarvam-key.mp4` also shows screens of Sarvam's dashboard, to explain how to get a key; those screens are Sarvam's.
Its music and sound effects were synthesized for Moving Words by the author, with no samples from other works.
The captions in every clip, and the style tiles in `site/media/styles/`, were rendered by Moving Words with `tools/render-site-media.mjs`.
The style tiles in `site/media/styles/` show only Moving Words' own styles (`mw-*` from `editor/movingwords-styles.json`, `wr-*` the built-in styles), on the author's own footage, which the paragraph above covers. The hero's default Bare clip and the Framing clips show a style from the caption style catalogue described below, so the same terms apply to them; the hero's Impact stack and Script overlap clips use the built-in styles.

### Caption style catalogue

- `editor/template-specs.json`

The layouts of the styles in this file (how the words of a caption are arranged into rows, their relative sizes and alignment) were first derived from the caption-style catalogue publicly served by [Fluxocut](https://fluxocut.com), fetched on 2026-10-15.
Those original layouts belong to their owners and are not covered by this project's licence.
Since 2026-12-29 every style uses Moving Words' own fonts and colours, and is shown under its own name.
Moving Words is an independent project and is not affiliated with or endorsed by Fluxocut.
The Canvas renderer that draws these styles (`editor/template-renderer.js`) is this project's own code.

The styles in `editor/movingwords-styles.json` (Behind You, Small Big Small and the other Moving Words originals) are not from that catalogue.
They were made for Moving Words from the author's own reel typography and are covered by this project's licence.

### Test fixture

- `tests/fixtures/portrait.jpg`

MediaPipe's demonstration image, from `https://storage.googleapis.com/mediapipe-assets/portrait.jpg`.
It is used only by the local face-detection tests.

## Installed by npm, not committed

| Package | Licence | How Moving Words uses it |
|---|---|---|
| [mediabunny](https://github.com/Vanilagy/mediabunny) | MPL-2.0 | Served unmodified from `node_modules` for decoding, encoding and muxing in the browser |
| [@mediabunny/aac-encoder](https://github.com/Vanilagy/mediabunny) | MPL-2.0 | Served unmodified from `node_modules` as the AAC fallback encoder |
| [@mediapipe/tasks-vision](https://github.com/google-ai-edge/mediapipe) | Apache-2.0 | Face landmarks and person segmentation in a browser worker |

## Loaded at runtime

Most caption fonts load on demand from Google Fonts.
Each family is published under its own licence, most often the SIL Open Font License 1.1.
Transcription and the AI features call the [Sarvam AI](https://www.sarvam.ai) API with your own key and are subject to Sarvam's terms.
