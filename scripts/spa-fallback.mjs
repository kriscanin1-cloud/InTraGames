// GitHub Pages has no server-side routing: a direct link such as /InTraGames/games/toguz-korgool would show
// GitHub's own 404. Pages serves 404.html for unknown paths, so it gets a copy of index.html and the app's router
// takes over from there.
// The privacy policy and support pages get real copies too: App Store Connect links to them, and those addresses must
// answer 200, not 404.
import { copyFileSync, mkdirSync } from 'node:fs';

copyFileSync('dist/index.html', 'dist/404.html');
for (const page of ['privacy', 'support']) {
  mkdirSync(`dist/${page}`, { recursive: true });
  copyFileSync('dist/index.html', `dist/${page}/index.html`);
}
console.log('dist/404.html, dist/privacy/, dist/support/ written (SPA fallback for GitHub Pages)');
