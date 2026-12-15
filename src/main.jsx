import { StrictMode, Suspense, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import './index.css';
import Navbar from './components/platform/Navbar';
import Home from './pages/Home';
import Catalog from './pages/Catalog';
import { playableGames } from './games/registry';

function Platform() {
  const [lang, setLang] = useState('en');

  return (
    <BrowserRouter basename="/InTraGames">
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
    </BrowserRouter>
  );
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Platform />
  </StrictMode>
);