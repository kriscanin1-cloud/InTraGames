import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

/**
 * Content-Security-Policy via <meta>: GitHub Pages cannot send response headers.
 * Production build only; in dev Vite injects inline scripts (React Refresh) which a strict CSP would block.
 * Note: `frame-ancestors` is not supported in <meta>, so clickjacking protection needs a host that can set headers
 * (see SECURITY.md).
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
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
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

// The App Store build (Capacitor, `npm run build:native`): the app runs from capacitor://localhost/, so it lives at the
// root, and it has no service worker (WKWebView does not run one for a custom scheme; App Store updates replace it).
const native = process.env.VITE_NATIVE === '1'
// Where the app is served from. GitHub Pages: /InTraGames/; the native build: /.
const base = process.env.VITE_BASE || (native ? '/' : '/InTraGames/')

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  if (native) {
    // App Check uses reCAPTCHA, which only works on the website's own domain; the app would need App Attest instead
    env.VITE_APPCHECK_SITE_KEY = ''
    // invite links from the app open the same game on the website (the app has no public address of its own)
    env.VITE_PUBLIC_URL ||= 'https://kriscanin1-cloud.github.io/InTraGames'
  }
  return {
    base,
    define: native ? {
      'import.meta.env.VITE_APPCHECK_SITE_KEY': JSON.stringify(''),
      'import.meta.env.VITE_PUBLIC_URL': JSON.stringify(env.VITE_PUBLIC_URL),
    } : {},
    // the computer player's worker loads game logic on demand, which needs ES-module workers
    worker: { format: 'es' },
    plugins: [
      react(),
      cspPlugin(env),
      VitePWA({
        disable: native,
        registerType: 'prompt', // a new version waits until the person taps "Update" (see UpdateBanner), so a game is never reloaded under their hands
        includeAssets: ['favicon.svg', 'favicon.ico', 'apple-touch-icon-180x180.png'],
        manifest: {
          name: 'InTraGames',
          short_name: 'InTraGames',
          description: 'Traditional strategy games of the world',
          start_url: base,
          scope: base,
          display: 'standalone',
          background_color: '#EEF2EF',
          theme_color: '#0E5E50',
          icons: [
            { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
            { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
            { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
            { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,ico,mp3,wav,ogg,woff2}'],
          navigateFallback: `${base}index.html`,
        },
      }),
    ],
  }
})
