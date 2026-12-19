import { Link } from 'react-router-dom';
import { useDialog } from '../useDialog';
import { legalText } from '../../legal/texts';
import { appText, LANGUAGES } from '../../appText';
import styles from './SettingsSheet.module.css';

/** Theme and language, in one sheet, plus the privacy policy and support. Changes apply at once; the sheet stays open until closed. */
export default function SettingsSheet({ lang, setLang, theme, setTheme, onClose }) {
  const t = appText[lang].settings;
  const ref = useDialog(onClose);
  const icons = {
    system: <><rect x="6" y="2.5" width="12" height="19" rx="2.5" /><path d="M12 7.5a4.5 4.5 0 0 0 0 9z" fill="currentColor" /><circle cx="12" cy="12" r="4.5" /></>,
    light: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" /></>,
    dark: <path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z" />,
  };
  return (
    <div className={styles.scrim} onClick={onClose}>
      <section ref={ref} className={styles.sheet} role="dialog" aria-modal="true" aria-labelledby="settings-title" onClick={(e) => e.stopPropagation()}>
        <div className={styles.grip} aria-hidden="true" />
        <div className={styles.top}>
          <h2 id="settings-title" className={styles.title}>{t.title}</h2>
          <button className={styles.close} onClick={onClose} aria-label={t.close}>✕</button>
        </div>

        <h3 id="theme-title" className={styles.label}>{t.theme}</h3>
        <div role="radiogroup" aria-labelledby="theme-title" className={styles.themes}>
          {['system', 'light', 'dark'].map((id) => (
            <button key={id} role="radio" aria-checked={theme === id} className={`${styles.theme} ${theme === id ? styles.on : ''}`} onClick={() => setTheme(id)}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">{icons[id]}</svg>
              {t.themes[id]}
            </button>
          ))}
        </div>
        <p className={styles.note}>{t.systemNote}</p>

        <h3 id="lang-title" className={styles.label}>{t.language}</h3>
        <div role="radiogroup" aria-labelledby="lang-title" className={styles.langs}>
          {Object.entries(LANGUAGES).map(([id, l]) => (
            <button key={id} role="radio" aria-checked={lang === id} lang={id} className={`${styles.lang} ${lang === id ? styles.on : ''}`} onClick={() => setLang(id)}>
              <span className={styles.langText}>
                <span className={styles.native}>{l.native}</span>
                <span className={styles.local} lang={lang}>{l.in[lang]}</span>
              </span>
              {lang === id && <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
            </button>
          ))}
        </div>
        <p className={styles.note}>{t.moreLanguages}</p>

        <nav className={styles.legal}>
          {['privacy', 'support'].map((doc) => (
            <Link key={doc} to={`/${doc}`} className={styles.legalLink} onClick={onClose}>{legalText[lang].links[doc]}</Link>
          ))}
        </nav>
      </section>
    </div>
  );
}
