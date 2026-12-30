# Changelog

All notable changes to Moving Words (called Wordroom up to 0.1.0) are listed here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- An Animation section in Text, for every style: Fade in, Slide up, down, left and right, Blur in, Blur up, Pop and Shrink in. Words come in one by one or together, with a choice of easing (out, in and out, in, bounce, steady) and speed, and captions can fade, slide, blur or shrink away at the end. Picking one plays it over the paused picture.
- A Shadow section in Text, for every style: keep the style's own shadow, remove it, or start from Soft, Drop, Hard or Glow and set the colour, strength, softness, distance and direction. A word's shadow never falls on the letters beside it.
- The 30-second video on getting a free Sarvam key now shows wherever a key is needed: beside the steps in the key window, and as a "How to get a free key" line in Transcribe and AI placement.
- Best styles, the list the editor now opens on: every Moving Words original with 12 of the strongest catalogue styles mixed in between (Three Up, Halo, Cover Line, Stacked, Night Script, Capsule, All In, Inkwell, Staircase, Glide Glow, Sing Along and Knockout). The rest stay under All styles and More styles.
- 28 new Moving Words original styles, made from Vamshi's own reel typography, listed first with the ten built-in styles.
  Behind You puts one big word over the speaker's head so the head covers its lower edge, and cuts the person out by itself. Small Big Small and Side Block sit in the space beside the face, alternating sides, or at chest height when a 9:16 crop leaves no room.
  Struck Out, Red Loop and Ruled draw a red line through, a hand-drawn ring around or a thick bar under the highlighted word; Marker swipes a highlighter behind it; Echo stacks outline copies above it; Redacted starts every word under a white bar that wipes away as it is said.
  Also Packed, Quiet Line, One Line, Chest Line, Word Mix, Slim, Tall Caps, Note and Print, Chat Bubble, Blue Label, Memoir, Big Number (a number in the line becomes huge), One at a Time, Light and Heavy, Poster Block (every row the same width), Tape, Two Voices, Desi Bold and Name Tag.
- A how-to video on the Docs page shows the whole flow in about 80 seconds, from dropping in a video to the exported MP4, recorded in the real editor. Chapter buttons under it jump to each step, and the home page's How it works section links to it.
- `npm run build:static` writes a static copy to `dist/` for any static host, and `npm run deploy` publishes it to Cloudflare Pages (free `pages.dev` address).
- A light theme for the editor. It follows your system setting until you pick one with the new sun and moon button, and it shares that choice with the website.
- The project library opens with a card that explains the Sarvam key and plays the how-to video, until a key is saved.
- The big wordmark at the bottom of the home and Styles pages waves gently, and wiggles more under the cursor.
- One font control: the list opens under the button with a search box at the top, and every name is shown in its own font (Indian fonts show a sample in their script). Searching a language, like Telugu, also finds its fonts. It replaces the browser dropdown, the separate font search and the sample box.

### Changed

- Word pop, Word fade and Slide up in the built-in styles now ease to a stop over a slightly longer time, the same as in the other styles.
- The website's Styles page shows only Moving Words' own styles for now: 33 clips, each a real export on Vamshi's own video, grouped as Around you, Marked words, Big and bold and Clean lines. Names sit under the clips instead of over them, the home page leads with the new styles, and the copy says what the styles do.
- Every catalogue style is restyled: each keeps its layout, sizes, spacing, motion and name, and only its fonts and colours change. Fonts are close cousins mixed across styles (League Gothic, Bebas Neue, Reddit Sans, Plus Jakarta Sans, Figtree, Outfit, Archivo, Playfair Display, Allura, Kaushan Script and others), picked so no style's words overlap more than before; neon greens and yellows move to our amber, coral and blue, and white glows take a blue tint. Projects keep their styles and open with the new look.
- Wordroom is now called Moving Words, with a new logo and the address movingwords.pages.dev. Projects, settings and Sarvam keys saved in your browser carry over. Self-hosted servers read `MOVINGWORDS_PUBLIC_HOSTS`, and still accept the old `WORDROOM_PUBLIC_HOSTS`.
- The editor sends your Sarvam key straight from the browser to Sarvam. No Moving Words server sees it, so Moving Words can be hosted as plain files. A self-hosted server with its own key is still used by visitors who have no key, and it uses the same requests (`editor/sarvam-api.mjs`); the `sarvamai` package is no longer needed.
- The Current word colour works in the 10 built-in styles too: the word being spoken takes that colour. It starts the same as the Words colour, so nothing looks different until you pick one, and older projects keep their look.
- The Sarvam key video is now light, to match Sarvam's dashboard, and has music and sound effects made for Moving Words. Its opening card says in one clear line that new accounts get 100 free credits, enough for 200 minutes of video.
- The free credit is stated the same way everywhere: new Sarvam accounts get 100 free credits, about 200 minutes of transcription.
- Export has one way to render: every frame is drawn at its exact time and encoded in the browser. The Rendering choice and the old live-recording export are gone, so nothing depends on playback speed or the tab staying in front.
- The editor's panels are frames with small gaps between them, like Premiere Pro and After Effects, so no lines are needed between or inside them. The panel you're working in gets a faint outline, and the resize handles sit in the gaps.
- The Captions page lists captions as rows: each line shows its start time and its words, with highlighted words in colour. Only the selected row opens, with its text, word chips, Behind, its times as "1.26 → 2.52" and its buttons. Transcribe is a plain section, and the transcript folds into "Paste a transcript".
- Face and background detection runs on the computer's graphics chip when it has one, so the processor stays free. Browsers with only software graphics keep the processor path, which is faster there.
- The HEVC message says where HEVC plays: Safari, and Chrome or Edge on most Macs, Windows PCs and phones.
- The Video and Cut pages have far fewer lines: space separates the sections, and buttons and rows are filled instead of outlined. The Video page's title now says Video, like its step.
- The home page's Framing panel shows one real clip exported from Moving Words in 9:16, 1:1 and 16:9, with face tracking and safe captions on, instead of grey head shapes with boxed captions. The three play in step.

### Fixed

- Shared links to the website now show the Moving Words picture in WhatsApp and other apps. The picture's address in the page was a short path, which link previews ignore; it is now the full address, and the Styles, Docs and editor pages have their own title, description and picture too.
- A highlighted word stays readable in every style. Outlined styles (Heavy Pop, Shout, Poster, Hammer) gave the outline the highlight colour too, so the word turned into a solid blob; Keys took its shared dark box as the highlight colour, so the word was dark on dark; and Feed Bold's spoken word took the colour of its own box. Filled words now keep their outline, a shared box stays a box, and letters never match their box.
- Caption fonts load in the weights and italics a style uses. Before, most Google fonts came in their regular face only, so bold and italic words were drawn with a faked weight or slant.
- On phones, the key button in the project library header no longer spills its text over the buttons beside it.
- Exported MP4 sound is no longer 21 ms behind the picture when the browser has no AAC encoder of its own (the bundled encoder's start-up delay is now trimmed in the file).
- A video the browser can't play, such as HEVC from an iPhone, is named straight away in New project, the Video page and the export dialog, with how to fix it, instead of importing as a black picture and failing at export. Captions-only export still works for it.
- The source frame rate is read exactly for WebM files (a 25 fps file was read as 25.2), and exports end on a whole frame.
- Face reframing no longer leaves an empty strip at the edge of the frame when the face sits high or near the side of the shot: the picture moves toward the face only as far as it still fills the frame.
- Telugu, Hindi and other non-Latin captions are drawn in the font you picked from the first exported frame. Before, a project exported straight after opening could show its first captions in another font, or as empty boxes on computers without that script's fonts, because only the font's Latin letters had been loaded.

## [0.1.0] - 2026-12-28

First public release.

### Added

- A browser-based caption editor for reels and shorts, with a home page, a Styles page and docs served by a small Node server.
- Transcription through Sarvam in 22 Indian languages and English, as native script, Roman letters, an English translation or a natural mix, plus SRT import and pasted transcripts. While it runs, Transcribe shows a running clock, a moving progress bar, the part being sent and a time-left estimate.
- 76 animated caption styles with 38 extra motion variants, 158 fonts loaded on demand and your own font files. Drag a style onto a caption, or onto one of several selected captions to style them all.
- Colour controls for words, highlighted words and the current word that apply in every style.
- Face tracking, captions that follow a face, text behind the person and safe caption placement, all on the device.
- A timeline with trimming, cuts, quiet-section detection, undo and redo. Split the video at the playhead, click or box-select video pieces and captions, and delete them in one undo step; deleted video pieces become cuts you can restore.
- Your video's own audio in the Video step: volume in decibels, mute, and Even out the volume (-16 LUFS).
- MP4 and WebM export up to 4K at 30 or 60 fps, green or blue screen caption overlays, and SRT.
- Projects saved in the browser, with portable project files.
- Visitors can bring their own Sarvam key, so a hosted copy needs no key of its own. A 30-second video shows how to get one.
- An animated editor demo at the top of the README, and a "Made by" section with the author's Instagram and LinkedIn.

[Unreleased]: https://github.com/Vamshi430/movingwords/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/Vamshi430/movingwords/releases/tag/v0.1.0
