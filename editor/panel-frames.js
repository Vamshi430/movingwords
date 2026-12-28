'use strict';
// Panels as frames with gaps between them (like Premiere Pro and After Effects), so no lines are needed to tell them
// apart. The frame you're working in gets a faint outline. Sizes and gaps are in app-polish.css; panel-resize.js
// measures the gaps when it places the resize handles.
(() => {
  const editor = $('editor');
  if (!editor) return;
  const selector = '#editor > .source-panel, #editor > .stage, #editor > .inspector, #editor > .timeline';
  function mark(target) {
    const frame = target?.closest?.(selector);
    if (!frame) return;
    for (const f of editor.querySelectorAll(':scope > .frame-active')) if (f !== frame) f.classList.remove('frame-active');
    frame.classList.add('frame-active');
  }
  document.addEventListener('pointerdown', (e) => mark(e.target), true);
  document.addEventListener('focusin', (e) => mark(e.target));
  mark(editor.querySelector(':scope > .source-panel'));
})();
