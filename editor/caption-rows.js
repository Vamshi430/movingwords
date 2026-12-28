'use strict';
// Captions page as rows (like Premiere's Captions panel): each caption is one line, its start time and then its words,
// with highlighted words in colour. Only the selected row opens to show its text box, word chips, start and end, and
// its buttons. The transcript box folds into "Paste a transcript", and Transcribe is a plain section, not a box.
// The cards are still built by renderCaptions; this file adds the time and the folds, and app-polish.css does the rest.
(() => {
  const panel = $('panel-captions'), list = $('captions');
  if (!panel || !list) return;
  const clockText = (seconds) => { const s = Math.max(0, Number(seconds) || 0), m = Math.floor(s / 60); return m + ':' + (s - m * 60).toFixed(1).padStart(4, '0'); };

  // Paste a transcript: the text box and its button, closed until needed (open on a project with no captions yet).
  const transcript = $('transcript'), field = transcript?.closest('label'), generate = $('generate');
  let paste = null;
  if (field && generate) {
    paste = create('details', {className: 'paste-transcript'});
    paste.innerHTML = '<summary>Paste a transcript</summary>';
    field.before(paste); paste.append(field, generate);
    transcript.setAttribute('aria-label', 'Transcript');
    for (const node of [...field.childNodes]) if (node.nodeType === 3 && node.textContent.trim()) node.textContent = '';
    // Remembers open or closed like the editor's other folds (wordroom:ui:<name>).
    try { paste.open = localStorage.getItem('wordroom:ui:pasteTranscript') === '1'; } catch {}
    paste.addEventListener('toggle', () => { try { localStorage.setItem('wordroom:ui:pasteTranscript', paste.open ? '1' : '0'); } catch {} });
  }

  // "Captions · 17" and a plain Add button.
  const head = panel.querySelector(':scope > .sectionhead'), title = head?.querySelector('h3'), add = $('add');
  if (add) { add.textContent = '＋ Add'; add.classList.add('text-button', 'caption-add'); }

  function decorate() {
    if (title) title.textContent = captions.length ? `Captions · ${captions.length}` : 'Captions';
    [...list.children].forEach((card, i) => {
      const caption = captions[i]; if (!caption) return;
      let time = card.querySelector(':scope > .cap-time');
      if (!time) { time = create('span', {className: 'cap-time'}); time.setAttribute('aria-hidden', 'true'); card.prepend(time); }
      time.textContent = clockText(caption.start);
    });
    if (paste && !captions.length && !paste.open) paste.open = true;
  }
  const rowsRender = renderCaptions;
  renderCaptions = function (...args) { const result = rowsRender.apply(this, args); decorate(); return result; };
  // A start time typed into the open row updates its time at once.
  list.addEventListener('change', (e) => { if (e.target.matches('.times input')) decorate(); });
  decorate();
})();
