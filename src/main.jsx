import { StrictMode, Suspense, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import './index.css';
import Navbar from './components/platform/Navbar';
import UpdateBanner from './components/platform/UpdateBanner';
import Home from './pages/Home';
import Catalog from './pages/Catalog';
import { playableGames } from './games/registry';
import { prefs } from './prefs';
import './online'; // picks the online backend (Firebase)

function Platform() {
  // saved choice first, then the browser's language, then English
  const [lang, setLangState] = useState(() => prefs.getLang(typeof navigator !== 'undefined' ? navigator.languages : []));
  const setLang = (l) => { setLangState(l); prefs.setLang(l); };
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <Navbar lang={lang} setLang={setLang} />
      <Routes>
        <Route path="/" element={<Home lang={lang} />} />
        <Route path="/games" element={<Catalog lang={lang} />} />
        {playableGames.map(({ slug, Page }) => (
          <Route
            key={slug}
            path={`/games/${slug}`}
            element={<Suspense fallback={<div style={{ padding: '3rem 1rem', textAlign: 'center' }}>…</div>}><Page lang={lang} /></Suspense>}
          />
        ))}
      </Routes>
      <UpdateBanner lang={lang} />
    </BrowserRouter>
  );
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Platform />
  </StrictMode>
);