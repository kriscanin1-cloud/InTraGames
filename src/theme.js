/**
 * Light / dark theme. 'system' leaves html without data-theme, so the CSS media query follows the device (and switches
 * when the device does); 'light' and 'dark' pin it. The browser bar colour (meta theme-color) follows the page.
 */
const media = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null);

function paintBar() {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#EEF2EF');
}

let listening = false;
export function applyTheme(pref) {
  const el = document.documentElement;
  if (pref === 'light' || pref === 'dark') el.dataset.theme = pref;
  else delete el.dataset.theme;
  paintBar();
  const m = media();
  if (m && !listening) { m.addEventListener?.('change', paintBar); listening = true; }
}
