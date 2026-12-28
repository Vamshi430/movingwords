'use strict';
// Font picker: one control to see, search and pick a caption font. The list opens under the button with a search box
// at the top; each name is shown in its own font. It replaces the browser's own dropdown and the separate search
// field. The hidden #font select stays the source of truth: picking a font sets it and fires its input event, so the
// existing font logic (style, undo, export) is unchanged. "Style's own font" runs Reset font.
(() => {
  const select = $('font'), fontField = select.closest('label'), resetButton = $('resetTemplateFont');
  if (!select || !fontField) return;
  const SCRIPT_SAMPLES = [
    [/telugu|ramabhadra|mallanna|gurajada|mandali|^ntr$|peddana|timmana/i, 'తెలుగు', 'telugu'], [/devanagari|mukta|hindi/i, 'हिन्दी', 'hindi devanagari marathi'],
    [/tamil/i, 'தமிழ்', 'tamil'], [/kannada/i, 'ಕನ್ನಡ', 'kannada'], [/malayalam/i, 'മലയാളം', 'malayalam'], [/bengali/i, 'বাংলা', 'bengali bangla'], [/gujarati/i, 'ગુજરાતી', 'gujarati'], [/gurmukhi/i, 'ਪੰਜਾਬੀ', 'punjabi gurmukhi'],
  ];
  const languageOf = (name) => SCRIPT_SAMPLES.find(([pattern]) => pattern.test(name))?.[2] || '';
  const GENERIC = {'sans-serif': 'Sans', serif: 'Serif', monospace: 'Mono', cursive: 'Script', CustomCaptionFont: 'Your font'};
  const nameOf = (value) => { const name = String(value || '').split(',')[0].replace(/['"]/g, '').trim(); return GENERIC[name] || name || 'Sans'; };
  const sampleFor = (name) => SCRIPT_SAMPLES.find(([pattern]) => pattern.test(name))?.[1] || '';
  const styleNow = () => ($('styleScope').value === 'selected' ? activeStyle() : settings);
  // The font a style draws with when nobody picked one: the catalogue style's font, or what textFont() uses for
  // Wordroom's own styles ("sans-serif" means Barlow Condensed in Impact stack and DM Sans elsewhere).
  function ownFontName(style) {
    const spec = referenceSpec(style);
    if (spec) return nameOf(spec.fontFamily || fontFamiliesFor(spec)[0] || 'sans-serif');
    if (!style.fontOverride && style.font && style.font !== 'sans-serif') return nameOf(style.font);
    return style.template === 'stack' ? 'Barlow Condensed' : style.template === 'duo' ? 'DM Sans + Playfair Display' : 'DM Sans';
  }

  // Previews load only the letters each name needs, as a separate face, so they never clash with the full font.
  const previews = new Map();
  function previewFamily(name, text) {
    if (!name || Object.values(GENERIC).includes(name)) return null;
    const key = name + '|' + text;
    if (previews.has(key)) return previews.get(key);
    const family = 'wr-preview-' + key.replace(/[^\w]+/g, '-');
    const ready = fetch('https://fonts.googleapis.com/css2?family=' + encodeURIComponent(name).replace(/%20/g, '+') + '&text=' + encodeURIComponent(text))
      .then((r) => (r.ok ? r.text() : Promise.reject()))
      .then((css) => { const url = css.match(/url\(([^)]+)\)/)?.[1]; if (!url) throw Error(); const face = new FontFace(family, `url(${url})`); return face.load(); })
      .then((face) => { document.fonts.add(face); return family; })
      .catch(() => null);
    previews.set(key, ready);
    return ready;
  }

  const picker = create('div', {className: 'font-picker'});
  picker.innerHTML = `<button type="button" class="font-picker-button" aria-haspopup="listbox" aria-expanded="false"><span class="font-picker-name"></span><span class="font-picker-chevron" aria-hidden="true"></span></button>`;
  const button = picker.querySelector('button'), label = picker.querySelector('.font-picker-name');
  const panel = create('div', {className: 'font-picker-panel', id: 'fontPickerPanel'}); panel.hidden = true;
  panel.innerHTML = `<input type="search" class="font-picker-search" placeholder="Search fonts" aria-label="Search fonts" role="combobox" aria-expanded="true" aria-controls="fontPickerList" aria-autocomplete="list" autocomplete="off" spellcheck="false"><div class="font-picker-list" id="fontPickerList" role="listbox" aria-label="Fonts"></div>`;
  const search = panel.querySelector('input'), list = panel.querySelector('.font-picker-list');
  document.body.append(panel);
  // The native select and the separate search, sample and reset controls give way to the picker.
  select.hidden = true; select.tabIndex = -1; select.setAttribute('aria-hidden', 'true'); fontField.after(picker);
  button.setAttribute('aria-labelledby', 'fontPickerLabel'); fontField.id = 'fontPickerLabel';
  for (const el of [$('fontSearch')?.closest('label'), $('fontSample'), resetButton]) if (el) el.hidden = true;

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      const target = entry.target.querySelector('.font-option-preview'), name = entry.target.dataset.name;
      previewFamily(name, target.textContent)?.then((family) => { if (family) target.style.fontFamily = `"${family}", var(--ui-font, sans-serif)`; });
    }
  }, {root: list, rootMargin: '120px 0px'});

  let options = [], activeIndex = -1;
  function currentValue() { const s = styleNow(); return s.fontOverride ? s.font : null; }
  function build() {
    const query = search.value.trim().toLowerCase(), chosen = currentValue(), ownName = ownFontName(styleNow());
    list.replaceChildren(); options = []; observer.disconnect();
    const add = (parent, {value, name, group, reset}) => {
      const sample = sampleFor(name), item = create('button', {className: 'font-option', type: 'button', id: 'fontOption' + options.length});
      item.setAttribute('role', 'option'); item.dataset.name = name; item.dataset.value = value ?? '';
      const selected = reset ? !chosen : value === chosen; item.setAttribute('aria-selected', String(selected));
      item.innerHTML = '<span class="font-option-preview"></span><span class="font-option-note"></span>';
      item.querySelector('.font-option-preview').textContent = reset ? ownName : sample || name;
      item.querySelector('.font-option-note').textContent = reset ? "Style's own font" : sample ? name : '';
      item.addEventListener('click', () => choose(reset ? null : value));
      item.addEventListener('mousemove', () => setActive(options.indexOf(item), false));
      parent.append(item); options.push(item);
      observer.observe(item);
    };
    if (!query || "style's own font".includes(query) || ownName.toLowerCase().includes(query)) add(list, {name: ownName, reset: true});
    const groups = new Map();
    for (const node of select.children) {
      const entries = node.tagName === 'OPTGROUP' ? [...node.children].map((o) => [node.label, o]) : [[node.id === 'customFont' ? 'Your fonts' : 'Basic', node]];
      for (const [group, option] of entries) {
        const name = option.textContent;
        if (query && !(name + ' ' + group + ' ' + languageOf(name)).toLowerCase().includes(query)) continue;
        if (!groups.has(group)) groups.set(group, []);
        groups.get(group).push({value: option.value, name, group});
      }
    }
    for (const [group, items] of groups) {
      const head = create('div', {className: 'font-group-label', textContent: group}); head.setAttribute('role', 'presentation'); list.append(head);
      for (const item of items) add(list, item);
    }
    if (!options.length) list.append(create('p', {className: 'font-picker-empty', textContent: 'No fonts match "' + search.value.trim() + '"'}));
    setActive(Math.max(0, options.findIndex((o) => o.getAttribute('aria-selected') === 'true')), true);
  }
  function setActive(index, scroll) {
    options.forEach((o, i) => o.classList.toggle('active', i === index)); activeIndex = index;
    const item = options[index]; search.setAttribute('aria-activedescendant', item ? item.id : '');
    if (item && scroll) item.scrollIntoView({block: 'nearest'});
  }
  function updateLabel() {
    const style = styleNow(), name = style.fontOverride ? nameOf(style.font) : ownFontName(style);
    label.textContent = name; label.style.fontFamily = '';
    const sample = sampleFor(name);
    previewFamily(name, sample || name)?.then((family) => { if (family && label.textContent === name) label.style.fontFamily = `"${family}", var(--ui-font, sans-serif)`; });
  }
  function place() {
    const r = button.getBoundingClientRect(), below = innerHeight - r.bottom - 12, height = Math.min(420, Math.max(220, below));
    const up = below < 260 && r.top > below;
    panel.style.width = Math.max(r.width, 260) + 'px'; panel.style.left = Math.min(r.left, innerWidth - Math.max(r.width, 260) - 8) + 'px';
    panel.style.top = up ? '' : r.bottom + 6 + 'px'; panel.style.bottom = up ? innerHeight - r.top + 6 + 'px' : '';
    list.style.maxHeight = (up ? Math.min(420, r.top - 70) : height - 56) + 'px';
  }
  function open(initial = '') {
    if (!panel.hidden) return;
    search.value = initial; build(); panel.hidden = false; place(); button.setAttribute('aria-expanded', 'true');
    search.focus(); if (initial) search.setSelectionRange(initial.length, initial.length);
  }
  function close(focusButton = true) {
    if (panel.hidden) return;
    panel.hidden = true; button.setAttribute('aria-expanded', 'false'); observer.disconnect();
    if (focusButton) button.focus();
  }
  function choose(value) {
    close();
    if (value === null) { if (currentValue() !== null) resetButton.click(); }
    else if (value !== currentValue() || !styleNow().fontOverride) { select.value = value; select.dispatchEvent(new Event('input', {bubbles: true})); }
    updateLabel();
  }
  button.addEventListener('click', () => (panel.hidden ? open() : close()));
  button.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); open(e.key); }
  });
  search.addEventListener('input', build);
  search.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(Math.min(options.length - 1, activeIndex + 1), true); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(Math.max(0, activeIndex - 1), true); }
    else if (e.key === 'Enter') { e.preventDefault(); options[activeIndex]?.click(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    else if (e.key === 'Tab') close(false);
  });
  document.addEventListener('pointerdown', (e) => { if (!panel.hidden && !panel.contains(e.target) && !picker.contains(e.target)) close(false); }, true);
  addEventListener('resize', () => { if (!panel.hidden) place(); });
  document.addEventListener('scroll', (e) => { if (!panel.hidden && !panel.contains(e.target)) close(false); }, true);
  // Keep the button's name in step with the style being edited.
  const pickerUpdateInspector = updateInspector;
  updateInspector = function (...args) { const result = pickerUpdateInspector.apply(this, args); updateLabel(); return result; };
  select.addEventListener('input', updateLabel);
  $('styleScope')?.addEventListener('change', updateLabel);
  window.fontPicker = {open, close, build, updateLabel, panel, button, search};
  updateLabel();
})();
