import { useEffect, useState } from 'react';
import styles from './AboutModal.module.css';
import rules from './RulesModal.module.css';
import { useDialog } from './useDialog';
import { loadAbout } from '../games/aboutRegistry';

/** Text is plain strings: paragraphs are separated by a blank line and rendered as text, never as HTML. */
const paragraphs = (text) => String(text).split(/\n\s*\n/).filter(Boolean);

/**
 * "About the game": history, meaning and cultural context of a game, loaded from games/<slug>/about.js.
 * `t` is the interface text of the current language (t.about, t.close), `gameTitle` the game's own title.
 */
export default function AboutModal({ slug, lang, t, gameTitle, onClose }) {
  const ref = useDialog(onClose);
  const [state, setState] = useState({ status: 'loading', data: null });

  useEffect(() => {
    let cancelled = false;
    loadAbout(slug)
      .then((data) => { if (!cancelled) setState({ status: data ? 'ready' : 'failed', data }); })
      .catch(() => { if (!cancelled) setState({ status: 'failed', data: null }); });
    return () => { cancelled = true; };
  }, [slug]);

  const text = state.data?.[lang] ?? state.data?.en;

  return (
    <div className={rules.overlay} onClick={onClose}>
      <div className={`${rules.modal} ${styles.modal}`} onClick={(e) => e.stopPropagation()} ref={ref} role="dialog" aria-modal="true" aria-labelledby="about-title">
        <button className={rules.closeBtn} onClick={onClose} aria-label={t.close}>✕</button>
        <h2 className={rules.title} id="about-title">{t.about.title}</h2>
        <p className={styles.gameName}>{gameTitle}</p>

        {state.status === 'loading' && <p className={styles.status} role="status">{t.about.loading}</p>}
        {state.status === 'failed' && <p className={styles.status} role="alert">{t.about.failed}</p>}

        {state.status === 'ready' && text && (
          <div className={styles.body}>
            {text.sections.map((s) => (
              <section key={s.title} className={styles.section}>
                <h3 className={styles.heading}>{s.title}</h3>
                {paragraphs(s.text).map((p, i) => <p key={i} className={styles.text}>{p}</p>)}
              </section>
            ))}
            {text.note && (
              <aside className={styles.note}>
                <h3 className={styles.noteTitle}>{t.about.note}</h3>
                {paragraphs(text.note).map((p, i) => <p key={i} className={styles.text}>{p}</p>)}
              </aside>
            )}
            {state.data.sources?.length > 0 && (
              <details className={styles.sources}>
                <summary>{t.about.sources}</summary>
                <ul>{state.data.sources.map((s) => <li key={s}>{s}</li>)}</ul>
              </details>
            )}
          </div>
        )}

        <div className={rules.nav} style={{ justifyContent: 'flex-end' }}>
          <button className={rules.navBtn} onClick={onClose}>{t.close}</button>
        </div>
      </div>
    </div>
  );
}
