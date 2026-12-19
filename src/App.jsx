import { Suspense, useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/platform/Navbar';
import SettingsSheet from './components/platform/SettingsSheet';
import UpdateBanner from './components/platform/UpdateBanner';
import Catalog from './pages/Catalog';
import Playing from './pages/Playing';
import Stats from './pages/Stats';
import Legal from './pages/Legal';
import { playableGames } from './games/registry';
import { prefs } from './prefs';
import { applyTheme } from './theme';
import { isNative } from './native';

/**
 * The whole app: three sections (Games, Playing now, Statistics), settings (theme, language), one route per game.
 * Old addresses keep working: /games is the catalog, /games/<slug> the game.
 */
export default function Platform() {
  // saved choice first, then the browser's language, then English
  const [lang, setLangState] = useState(() => prefs.getLang(typeof navigator !== 'undefined' ? navigator.languages : []));
  const setLang = (l) => { setLangState(l); prefs.setLang(l); };
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  const [theme, setThemeState] = useState(() => prefs.getTheme());
  const setTheme = (th) => { setThemeState(th); prefs.setTheme(th); };
  useEffect(() => { applyTheme(theme); }, [theme]);

  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <Navbar lang={lang} onOpenSettings={() => setSettingsOpen(true)} />
      <Routes>
        <Route path="/" element={<Catalog lang={lang} />} />
        <Route path="/games" element={<Catalog lang={lang} />} />
        <Route path="/playing" element={<Playing lang={lang} />} />
        <Route path="/stats" element={<Stats lang={lang} />} />
        <Route path="/privacy" element={<Legal lang={lang} doc="privacy" />} />
        <Route path="/support" element={<Legal lang={lang} doc="support" />} />
        {playableGames.map(({ slug, Page }) => (
          <Route
            key={slug}
            path={`/games/${slug}`}
            element={<Suspense fallback={<div style={{ padding: '3rem 1rem', textAlign: 'center' }}>…</div>}><Page lang={lang} /></Suspense>}
          />
        ))}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {settingsOpen && <SettingsSheet lang={lang} setLang={setLang} theme={theme} setTheme={setTheme} onClose={() => setSettingsOpen(false)} />}
      {/* the App Store version updates through the App Store; only the website has a service worker to update */}
      {!isNative && <UpdateBanner lang={lang} />}
    </BrowserRouter>
  );
}
