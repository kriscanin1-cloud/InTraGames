import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Fonts ship with the app (no request to Google: works offline, nothing to disclose under GDPR). Each file covers a
// set of characters (Latin, Cyrillic, ...), and the browser downloads only the sets a page actually uses.
import '@fontsource/golos-text/400.css';
import '@fontsource/golos-text/500.css';
import '@fontsource/golos-text/600.css';
import '@fontsource/philosopher/400.css';
import '@fontsource/philosopher/700.css';
import './index.css';
import './online'; // picks the online backend (Firebase, loaded only when someone plays online)
import Platform from './App';
import { prefs } from './prefs';
import { applyTheme } from './theme';

// before the first paint, so a dark theme picked in Settings does not flash light
applyTheme(prefs.getTheme());

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Platform />
  </StrictMode>
);