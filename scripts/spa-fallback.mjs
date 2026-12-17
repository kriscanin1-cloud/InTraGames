// GitHub Pages has no server-side routing: a direct link such as /InTraGames/games/toguz-korgool would show
// GitHub's own 404. Pages serves 404.html for unknown paths, so it gets a copy of index.html and the app's router
// takes over from there.
import { copyFileSync } from 'node:fs';

copyFileSync('dist/index.html', 'dist/404.html');
console.log('dist/404.html written (SPA fallback for GitHub Pages)');
