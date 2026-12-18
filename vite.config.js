import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

/**
 * Content-Security-Policy via <meta>: GitHub Pages cannot send response headers.
 * Production build only; in dev Vite injects inline scripts (React Refresh) which a strict CSP would block.
 * Note: `frame-ancestors` is not supported in <meta>, so clickjacking protection needs a host that can set headers
 * (see docs/SECURITY.md).
 */
function cspPlugin(env) {
  const appCheck = Boolean(env.VITE_APPCHECK_SITE_KEY)
  // When a WebSocket cannot be opened (some networks and proxies), the Realtime Database SDK falls back to long polling,
  // which loads each reply as a <script> from the database host. Allow exactly that host, nothing wider.
  let dbHost = ''
  try { dbHost = new URL(env.VITE_FIREBASE_DATABASE_URL).origin } catch { /* no database configured */ }
  const policy = [
    "default-src 'self'",
    `script-src 'self'${dbHost ? ` ${dbHost}` : ''}${appCheck ? ' https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/' : ''}`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data:",
    "connect-src 'self' https://*.firebaseio.com wss://*.firebaseio.com https://*.firebasedatabase.app wss://*.firebasedatabase.app https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firebaseappcheck.googleapis.com",
    appCheck ? "frame-src https://www.google.com/recaptcha/ https://recaptcha.google.com/recaptcha/" : "frame-src 'none'",
    "worker-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'none'",
  ].join('; ')
  return {
    name: 'inject-csp',
    apply: 'build',
    transformIndexHtml() {
      return [
        { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy }, injectTo: 'head-prepend' },
        { tag: 'meta', attrs: { name: 'referrer', content: 'strict-origin-when-cross-origin' }, injectTo: 'head-prepend' },
      ]
    },
  }
}

// Where the app is served from. GitHub Pages: /InTraGames/. A native (Capacitor) build sets VITE_BASE=/ .
const base = process.env.VITE_BASE || '/InTraGames/'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    base,
    // the computer player's worker loads game logic on demand, which needs ES-module workers
    worker: { format: 'es' },
    plugins: [
      react(),
      cspPlugin(env),
      VitePWA({
        registerType: 'prompt', // a new version waits until the person taps "Update" (see UpdateBanner), so a game is never reloaded under their hands
        includeAssets: ['favicon.svg', 'favicon.ico', 'apple-touch-icon-180x180.png'],
        manifest: {
          name: 'InTraGames',
          short_name: 'InTraGames',
          description: 'Traditional strategy games of the world',
          start_url: base,
          scope: base,
          display: 'standalone',
          background_color: '#e3d6bc',
          theme_color: '#9b2d20',
          icons: [
            { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
            { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
            { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
            { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,ico,mp3,wav,ogg}'],
          navigateFallback: `${base}index.html`,
        },
      }),
    ],
  }
})
