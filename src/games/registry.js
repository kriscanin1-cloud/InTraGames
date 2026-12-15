import { lazy } from 'react';

/**
 * Games are discovered, not listed. Adding src/games/<slug>/ with a meta.js (and a GamePage.jsx once it is
 * playable) is all it takes: the catalog, the home page and the router pick it up automatically,
 * and each game is its own lazy-loaded chunk.
 */
const metas = import.meta.glob('./*/meta.js', { eager: true });
const pages = import.meta.glob('./*/GamePage.jsx');

export const games = Object.entries(metas)
  .map(([path, mod]) => {
    const slug = path.split('/')[1];
    const loadPage = pages[`./${slug}/GamePage.jsx`];
    return {
      ...mod.default,
      slug,
      available: Boolean(loadPage) && mod.default.available !== false,
      Page: loadPage ? lazy(loadPage) : null,
    };
  })
  .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));

export const playableGames = games.filter((g) => g.available);
