'use strict';
(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Theme: follows the system until the visitor picks one.
  $$('.theme-toggle').forEach((button) => {
    button.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem('wordroom:theme', next); } catch {}
    });
  });

  // The footer wordmark waves only while it is on screen.
  const wordmark = $('.wordmark');
  if (wordmark && 'IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => wordmark.classList.toggle('in-view', entry.isIntersecting)).observe(wordmark);
  } else if (wordmark) wordmark.classList.add('in-view');

  // Header border once the page scrolls.
  const header = $('.site-header');
  if (header) {
    const onScroll = () => header.classList.toggle('scrolled', scrollY > 8);
    addEventListener('scroll', onScroll, {passive: true});
    onScroll();
  }

  // Mobile menu.
  const menuButton = $('.menu-btn');
  const menu = $('#mobileMenu');
  if (menuButton && menu) {
    const setMenu = (open) => {
      menu.classList.toggle('open', open);
      menuButton.setAttribute('aria-expanded', String(open));
      menuButton.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      document.body.style.overflow = open ? 'hidden' : '';
    };
    menuButton.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
    $$('a', menu).forEach((link) => link.addEventListener('click', () => setMenu(false)));
    addEventListener('keydown', (event) => { if (event.key === 'Escape') setMenu(false); });
    matchMedia('(min-width: 901px)').addEventListener('change', (query) => { if (query.matches) setMenu(false); });
  }

  // Copy buttons.
  $$('[data-copy]').forEach((button) => {
    button.addEventListener('click', async () => {
      const label = $('span', button);
      try {
        await navigator.clipboard.writeText(button.dataset.copy);
        if (label) label.textContent = 'Copied';
      } catch {
        if (label) label.textContent = 'Press Ctrl+C';
      }
      setTimeout(() => { if (label) label.textContent = 'Copy'; }, 1800);
    });
  });
  $$('.prose pre').forEach((pre) => {
    const code = $('code', pre);
    if (!code) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'copy';
    button.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg><span>Copy</span>';
    button.addEventListener('click', async () => {
      const label = $('span', button);
      try { await navigator.clipboard.writeText(code.innerText.replace(/^\$ /gm, '')); label.textContent = 'Copied'; }
      catch { label.textContent = 'Press Ctrl+C'; }
      setTimeout(() => { label.textContent = 'Copy'; }, 1800);
    });
    pre.append(button);
  });

  // Reveal sections as they scroll into view.
  const revealed = $$('.reveal');
  if (!reduceMotion && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) { entry.target.classList.add('in'); observer.unobserve(entry.target); }
    }, {rootMargin: '0px 0px -8% 0px', threshold: 0.08});
    revealed.forEach((element) => observer.observe(element));
  } else {
    revealed.forEach((element) => element.classList.add('in'));
  }

  // Hero: three reels play together while on screen; one can have sound at a time.
  const trio = $('.trio');
  if (trio) {
    const cards = $$('.phone-card', trio);
    const videos = cards.map((card) => $('video', card));
    const pauseButton = $('.trio-pause');
    let paused = reduceMotion;
    let onScreen = false;
    const sync = () => {
      videos.forEach((video) => { if (onScreen && !paused) video.play().catch(() => {}); else video.pause(); });
      pauseButton.textContent = paused ? 'Play videos' : 'Pause videos';
      pauseButton.setAttribute('aria-pressed', String(paused));
    };
    cards.forEach((card) => {
      const video = $('video', card);
      const button = $('.phone-sound', card);
      button.addEventListener('click', () => {
        const on = video.muted;
        cards.forEach((other) => {
          const otherVideo = $('video', other), otherButton = $('.phone-sound', other);
          otherVideo.muted = true;
          otherButton.setAttribute('aria-pressed', 'false');
          otherButton.setAttribute('aria-label', 'Turn sound on');
        });
        video.muted = !on;
        button.setAttribute('aria-pressed', String(on));
        button.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on');
        if (on) { video.currentTime = 0; paused = false; sync(); }
      });
    });
    pauseButton.addEventListener('click', () => { paused = !paused; sync(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; sync(); }, {threshold: 0.2}).observe(trio);
    } else { onScreen = true; sync(); }
  }

  // Style tiles: load a clip shortly before it scrolls into view, play it only while it is visible.
  const startTile = (video) => {
    if (video.dataset.started) return;
    video.dataset.started = '1';
    // Start each tile somewhere inside its caption, so a row never shows empty frames together.
    const offset = () => { video.currentTime = 0.9 + Math.random() * 1.6; };
    if (video.readyState >= 1) offset(); else video.addEventListener('loadedmetadata', offset, {once: true});
  };
  const tiles = $$('.style-card video');
  if (tiles.length && 'IntersectionObserver' in window) {
    const loader = new IntersectionObserver((entries) => {
      for (const {target, isIntersecting} of entries) {
        if (!isIntersecting || !target.dataset.src) continue;
        target.poster = target.dataset.poster;
        target.src = target.dataset.src;
        delete target.dataset.src;
        loader.unobserve(target);
      }
    }, {rootMargin: '600px 0px'});
    const player = new IntersectionObserver((entries) => {
      for (const {target, isIntersecting} of entries) {
        if (isIntersecting && !reduceMotion && target.getAttribute('src')) { target.preload = 'auto'; startTile(target); target.play().catch(() => {}); }
        else target.pause();
      }
    }, {threshold: 0.35});
    tiles.forEach((video) => { if (video.dataset.src) loader.observe(video); player.observe(video); });
  } else {
    tiles.forEach((video) => { if (video.dataset.src) { video.poster = video.dataset.poster; video.src = video.dataset.src; } });
  }

  // Framing panel: one clip in three shapes. They wait for each other, play together while on screen
  // and restart together, so the same caption shows in all three.
  const framing = $('.frame-demo');
  if (framing && !reduceMotion && 'IntersectionObserver' in window) {
    const clips = $$('video', framing);
    let visible = false;
    const ready = () => Promise.all(clips.map((clip) => clip.readyState >= 3 ? null : new Promise((resolve) => clip.addEventListener('canplay', resolve, {once: true}))));
    const playAll = () => ready().then(() => { if (visible) clips.forEach((clip) => clip.play().catch(() => {})); });
    clips.forEach((clip) => clip.addEventListener('ended', () => {
      if (!clips.every((other) => other.ended)) return;
      clips.forEach((other) => { other.currentTime = 0; });
      playAll();
    }));
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) { clips.forEach((clip) => clip.pause()); return; }
      clips.forEach((clip) => { if (clip.preload !== 'auto') { clip.preload = 'auto'; clip.load(); } });
      playAll();
    }, {threshold: 0.35}).observe(framing);
  }

  // Docs: the walkthrough's chapter buttons jump to their step and play from there.
  const walkthrough = $('#walkthroughVideo');
  if (walkthrough) {
    const chapters = $$('.chapters button');
    // Static hosts like Cloudflare Pages answer a video request whole, without byte ranges, so the browser cannot jump
    // past what it has downloaded. The first chapter click fetches the video once and plays it from memory; after that
    // every jump works.
    let loaded = null;
    const inMemory = () => loaded || (loaded = fetch(walkthrough.currentSrc || walkthrough.src).then((r) => r.blob()).then((blob) => new Promise((resolve) => {
      walkthrough.addEventListener('loadedmetadata', resolve, {once: true});
      walkthrough.src = URL.createObjectURL(blob);
    })));
    chapters.forEach((button) => button.addEventListener('click', async () => {
      const t = Number(button.dataset.t) || 0;
      button.classList.add('loading');
      try { await inMemory(); } catch { loaded = null; } finally { button.classList.remove('loading'); }
      walkthrough.currentTime = t;
      walkthrough.play().catch(() => {});
    }));
    walkthrough.addEventListener('timeupdate', () => {
      const now = walkthrough.currentTime;
      const current = chapters.filter((button) => Number(button.dataset.t) <= now + 0.05).pop();
      chapters.forEach((button) => button.classList.toggle('active', button === current));
    });
  }

  // Styles page: filter by group and search by name.
  const grid = $('#styleGrid');
  const search = $('#styleSearch');
  if (grid && search) {
    const items = $$('li', grid);
    const filters = $$('[data-filter]');
    const count = $('#styleCount');
    const empty = $('#styleEmpty');
    let group = new URLSearchParams(location.search).get('group') || 'all';
    if (!filters.some((button) => button.dataset.filter === group)) group = 'all';
    const apply = () => {
      const query = search.value.trim().toLowerCase();
      let shown = 0;
      for (const item of items) {
        const visible = (group === 'all' || item.dataset.group === group) && (!query || item.dataset.name.includes(query));
        item.hidden = !visible;
        if (visible) { shown++; item.classList.add('in'); }
      }
      filters.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.filter === group)));
      count.textContent = shown === items.length ? `${shown} styles` : `${shown} of ${items.length} styles`;
      empty.hidden = shown > 0;
    };
    filters.forEach((button) => button.addEventListener('click', () => {
      group = button.dataset.filter;
      const url = new URL(location.href);
      group === 'all' ? url.searchParams.delete('group') : url.searchParams.set('group', group);
      history.replaceState(null, '', url);
      apply();
    }));
    search.addEventListener('input', apply);
    $('#styleReset')?.addEventListener('click', () => { search.value = ''; group = 'all'; history.replaceState(null, '', location.pathname); apply(); search.focus(); });
    apply();
  }

  // Transcript demo: one sentence in each spoken language and output, words lighting up in time.
  const line = $('#scriptLine');
  if (line) {
    const english = {text: "From a tier three college, you can't win.", hl: 2};
    // hl counts from the end, so it lands on the "win" word in every output.
    const samples = {
      te: {name: 'Telugu', roman: 'Tenglish', self: 'తెలుగు', hl: 1, translit: 'Tier three college nunchi nuvvu gelavalevu.', native: 'టైర్ త్రీ కాలేజ్ నుంచి నువ్వు గెలవలేవు.', mixed: 'Tier three college నుంచి నువ్వు గెలవలేవు.'},
      hi: {name: 'Hindi', roman: 'Hinglish', self: 'हिन्दी', hl: 3, translit: 'Tier three college se tum jeet nahi sakte.', native: 'टियर थ्री कॉलेज से तुम जीत नहीं सकते।', mixed: 'Tier three college से तुम जीत नहीं सकते।'},
      ta: {name: 'Tamil', roman: 'Tanglish', self: 'தமிழ்', hl: 2, translit: 'Tier three college-la irundhu nee jeyikka mudiyaadhu.', native: 'டியர் த்ரீ காலேஜ்ல இருந்து நீ ஜெயிக்க முடியாது.', mixed: 'Tier three college-ல இருந்து நீ ஜெயிக்க முடியாது.'},
      kn: {name: 'Kannada', roman: 'Kanglish', self: 'ಕನ್ನಡ', hl: 2, translit: 'Tier three college-ninda neenu gellakke aagalla.', native: 'ಟಿಯರ್ ತ್ರೀ ಕಾಲೇಜ್‌ನಿಂದ ನೀನು ಗೆಲ್ಲಕ್ಕೆ ಆಗಲ್ಲ.', mixed: 'Tier three college-ನಿಂದ ನೀನು ಗೆಲ್ಲಕ್ಕೆ ಆಗಲ್ಲ.'},
      ml: {name: 'Malayalam', roman: 'Manglish', self: 'മലയാളം', hl: 2, translit: 'Tier three college-il ninnu ninakku jayikkan pattilla.', native: 'ടിയർ ത്രീ കോളേജിൽ നിന്ന് നിനക്ക് ജയിക്കാൻ പറ്റില്ല.', mixed: 'Tier three college-ൽ നിന്ന് നിനക്ക് ജയിക്കാൻ പറ്റില്ല.'},
      bn: {name: 'Bengali', roman: 'Banglish', self: 'বাংলা', hl: 3, translit: 'Tier three college theke tumi jitte parbe na.', native: 'টিয়ার থ্রি কলেজ থেকে তুমি জিততে পারবে না।', mixed: 'Tier three college থেকে তুমি জিততে পারবে না।'},
      mr: {name: 'Marathi', roman: 'Roman', self: 'मराठी', hl: 3, translit: 'Tier three college madhun tu jinku shakat nahis.', native: 'टियर थ्री कॉलेजमधून तू जिंकू शकत नाहीस.', mixed: 'Tier three college मधून तू जिंकू शकत नाहीस.'},
      gu: {name: 'Gujarati', roman: 'Roman', self: 'ગુજરાતી', hl: 3, translit: 'Tier three college maanthi tu jeeti nahi shake.', native: 'ટિયર થ્રી કૉલેજમાંથી તું જીતી નહીં શકે.', mixed: 'Tier three college માંથી તું જીતી નહીં શકે.'},
      pa: {name: 'Punjabi', roman: 'Roman', self: 'ਪੰਜਾਬੀ', hl: 3, translit: 'Tier three college ton tu jitt nahi sakda.', native: 'ਟੀਅਰ ਥ੍ਰੀ ਕਾਲਜ ਤੋਂ ਤੂੰ ਜਿੱਤ ਨਹੀਂ ਸਕਦਾ।', mixed: 'Tier three college ਤੋਂ ਤੂੰ ਜਿੱਤ ਨਹੀਂ ਸਕਦਾ।'},
      ur: {name: 'Urdu', roman: 'Roman', self: 'اردو', hl: 3, rtl: true, translit: 'Tier three college se tum jeet nahin sakte.', native: 'ٹیئر تھری کالج سے تم جیت نہیں سکتے۔', mixed: 'Tier three college سے تم جیت نہیں سکتے۔'},
      or: {name: 'Odia', roman: 'Roman', self: 'ଓଡ଼ିଆ', hl: 3, translit: 'Tier three college ru tume jiti paariba nahin.', native: 'ଟିଅର ଥ୍ରୀ କଲେଜରୁ ତୁମେ ଜିତି ପାରିବ ନାହିଁ।', mixed: 'Tier three college ରୁ ତୁମେ ଜିତି ପାରିବ ନାହିଁ।'},
      ne: {name: 'Nepali', roman: 'Roman', self: 'नेपाली', hl: 2, translit: 'Tier three college bata timi jitna sakdainau.', native: 'टियर थ्री कलेजबाट तिमी जित्न सक्दैनौ।', mixed: 'Tier three college बाट तिमी जित्न सक्दैनौ।'},
    };
    const picker = $('#scriptLang');
    const label = $('#scriptLangName');
    const timing = $('#scriptTiming');
    const wordsChip = $('#scriptWords');
    const buttons = $$('.script-demo .segmented button');
    const button = (mode) => buttons.find((item) => item.dataset.mode === mode);
    let language = 'te';
    let mode = 'translit';
    let step = -1;
    let timer = 0;
    const render = () => {
      const sample = samples[language];
      const scripted = mode === 'native' || mode === 'mixed';
      const {text, hl} = mode === 'english' ? english : {text: sample[mode], hl: sample.hl};
      const words = text.split(' ');
      line.lang = mode === 'english' ? 'en' : scripted ? language : language + '-Latn';
      line.dir = scripted && sample.rtl ? 'rtl' : 'ltr';
      line.classList.toggle('native', scripted);
      line.replaceChildren(...words.flatMap((word, index) => {
        const span = document.createElement('span');
        span.className = 'w' + (index === words.length - hl ? ' hl' : '');
        span.textContent = word;
        return index ? [document.createTextNode(' '), span] : [span];
      }));
      timing.dir = line.dir;
      timing.style.setProperty('--n', words.length);
      timing.replaceChildren(...words.map(() => document.createElement('i')));
      wordsChip.textContent = words.length + ' words';
      step = -1;
      tick();
    };
    const tick = () => {
      clearTimeout(timer);
      const spans = $$('.w', line);
      const bars = $$('i', timing);
      step = (step + 1) % (spans.length + 3);
      spans.forEach((span, index) => span.classList.toggle('on', index <= step));
      bars.forEach((bar, index) => bar.classList.toggle('on', index <= step));
      if (reduceMotion) { spans.forEach((span) => span.classList.add('on')); bars.forEach((bar) => bar.classList.add('on')); return; }
      timer = setTimeout(tick, step >= spans.length - 1 ? 900 : 380);
    };
    const setLanguage = (next) => {
      language = samples[next] ? next : 'te';
      const sample = samples[language];
      label.textContent = sample.name;
      button('translit').textContent = sample.roman;
      button('native').textContent = sample.self;
      button('native').lang = language;
      render();
    };
    picker?.addEventListener('change', () => setLanguage(picker.value));
    buttons.forEach((item) => item.addEventListener('click', () => {
      mode = item.dataset.mode;
      buttons.forEach((other) => other.setAttribute('aria-pressed', String(other === item)));
      render();
    }));
    setLanguage(picker?.value || 'te');
  }

  // Docs: highlight the section being read.
  const docLinks = $$('.docs-nav a[href^="#"]');
  if (docLinks.length && 'IntersectionObserver' in window) {
    const byId = new Map(docLinks.map((link) => [link.getAttribute('href').slice(1), link]));
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        docLinks.forEach((link) => link.classList.remove('active'));
        byId.get(entry.target.id)?.classList.add('active');
      }
    }, {rootMargin: '-20% 0px -70% 0px'});
    byId.forEach((_, id) => { const section = document.getElementById(id); if (section) observer.observe(section); });
  }
})();
