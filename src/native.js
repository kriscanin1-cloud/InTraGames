/**
 * True in the App Store build (Capacitor, `npm run build:native`), false on the website. Fixed at build time, so the
 * web bundle carries no native code and the native bundle carries no service worker.
 */
export const isNative = import.meta.env.VITE_NATIVE === '1';
