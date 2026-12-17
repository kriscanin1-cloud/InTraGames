import { useRegisterSW } from 'virtual:pwa-register/react';
import { translations } from '../../i18n';
import styles from './UpdateBanner.module.css';

const HOUR = 60 * 60 * 1000;

/** Shows "A new version is available" when the service worker has downloaded an update; the person decides when to reload. */
export default function UpdateBanner({ lang }) {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      // look for a new version hourly and whenever the app comes back to the foreground
      setInterval(() => registration.update(), HOUR);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') registration.update();
      });
    },
  });

  if (!needRefresh) return null;
  const t = translations[lang].update;
  return (
    <div className={styles.banner} role="status">
      <span>{t.available}</span>
      <button className={styles.primary} onClick={() => updateServiceWorker(true)}>{t.now}</button>
      <button className={styles.secondary} onClick={() => setNeedRefresh(false)}>{t.later}</button>
    </div>
  );
}
