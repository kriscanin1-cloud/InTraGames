/**
 * Light / dark theme. 'system' leaves html without data-theme, so the CSS media query follows the device (and switches
 * when the device does); 'light' and 'dark' pin it. The browser bar colour (meta theme-color) follows the page; in the
 * App Store build the iOS status bar text follows it too (dark text on the light theme, light text on the dark one).
 */
const media = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null);

function isDark() {
  const pinned = document.documentElement.dataset.theme;
  return pinned ? pinned === 'dark' : Boolean(media()?.matches);
}

function paintBar() {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#EEF2EF');
  // checked inline (not through native.js) so the website build drops this branch and the plugin with it
  if (import.meta.env.VITE_NATIVE === '1') {
    const dark = isDark();
    import('@capacitor/status-bar')
      .then(({ StatusBar, Style }) => StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light }))
      .catch(() => { /* not running inside the app shell (a browser preview of the native build) */ });
  }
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
