import { initializeApp, getApps, getApp } from 'firebase/app';
import { getDatabase } from 'firebase/database';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const db = getDatabase(app);

let authPromise = null;

/**
 * Anonymous sign-in. The database rules require `auth != null`, and every room stores the creator's uid,
 * so only the two seated players can write moves. Loaded lazily: offline play never pays for it.
 * Optional App Check (reCAPTCHA v3) is enabled when VITE_APPCHECK_SITE_KEY is set, which stops scripts
 * that are not our site from creating rooms.
 */
export function ensureAuth() {
  if (!authPromise) {
    authPromise = (async () => {
      const siteKey = import.meta.env.VITE_APPCHECK_SITE_KEY;
      if (siteKey) {
        const { initializeAppCheck, ReCaptchaV3Provider } = await import('firebase/app-check');
        initializeAppCheck(app, { provider: new ReCaptchaV3Provider(siteKey), isTokenAutoRefreshEnabled: true });
      }
      // initializeAuth instead of getAuth: getAuth also loads the popup/redirect helper, an iframe from the auth domain
      // that anonymous sign-in never uses, that the CSP blocks (frame-src), and that hangs sign-in inside the iOS app.
      const { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, signInAnonymously } = await import('firebase/auth');
      const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
      if (auth.currentUser) return auth.currentUser;
      const cred = await signInAnonymously(auth);
      return cred.user;
    })();
    authPromise.catch(() => { authPromise = null; }); // allow retry after a failure
  }
  return authPromise;
}
