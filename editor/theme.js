'use strict';
// Light and dark themes. The choice is shared with the website (localStorage 'wordroom:theme');
// with no choice saved, the editor follows the system setting. The page's first inline script
// sets data-theme before anything paints; this file adds the toggle buttons and keeps them in step.
(() => {
  const KEY = 'wordroom:theme', root = document.documentElement, systemDark = matchMedia('(prefers-color-scheme: dark)');
  const saved = () => { try { const t = localStorage.getItem(KEY); return t === 'light' || t === 'dark' ? t : ''; } catch { return ''; } };
  const current = () => saved() || (systemDark.matches ? 'dark' : 'light');
  const icons = '<svg class="sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>' +
    '<svg class="moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/></svg>';
  function apply(theme) {
    root.dataset.theme = theme;
    for (const button of document.querySelectorAll('.theme-toggle')) {
      const label = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
      button.setAttribute('aria-label', label); button.title = label;
    }
    // The audio waveform is drawn on a canvas, so it is repainted in the new colours.
    if (typeof paintWaveform === 'function' && document.getElementById('waveform')) paintWaveform();
  }
  function makeToggle() {
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'theme-toggle'; button.innerHTML = icons;
    button.addEventListener('click', () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(KEY, next); } catch {}
      apply(next);
    });
    return button;
  }
  // One toggle on the project library (beside the site links) and one in the editor header.
  const siteLinks = document.querySelector('.site-links');
  if (siteLinks) siteLinks.insertBefore(makeToggle(), document.getElementById('libraryKey'));
  document.querySelector('.header-actions')?.prepend(makeToggle());
  systemDark.addEventListener('change', () => { if (!saved()) apply(current()); });
  window.addEventListener('storage', (e) => { if (e.key === KEY) apply(current()); });
  apply(current());
})();
