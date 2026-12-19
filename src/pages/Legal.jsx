import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CONTACT, UPDATED, legalText } from '../legal/texts';
import styles from './Legal.module.css';

const dateFormat = { en: 'en-GB', ru: 'ru-RU', de: 'de-DE' };

/** The privacy policy (`doc="privacy"`) or the support page (`doc="support"`). Text only, from src/legal/texts.js. */
export default function Legal({ lang, doc }) {
  const t = legalText[lang] ?? legalText.en;
  const d = t[doc];
  const updated = new Date(`${UPDATED}T12:00:00Z`).toLocaleDateString(dateFormat[lang] ?? 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const other = doc === 'privacy' ? 'support' : 'privacy';
  useEffect(() => window.scrollTo(0, 0), [doc]); // the link to the other page sits at the bottom
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>{d.title}</h1>
      {doc === 'privacy' && <p className={styles.muted}>{t.updated}: {updated}</p>}
      {d.intro.map((p) => <p key={p} className={styles.lead}>{p}</p>)}
      {d.sections.map((s) => (
        <section key={s.h} className={styles.section}>
          <h2 className={styles.h}>{s.h}</h2>
          {s.p?.map((p) => <p key={p}>{p}</p>)}
          {s.list && <ul className={styles.list}>{s.list.map((li) => <li key={li}>{li}</li>)}</ul>}
        </section>
      ))}
      <section className={`${styles.section} ${styles.contact}`}>
        <h2 className={styles.h}>{t.contact.h}</h2>
        {CONTACT.controller && <p>{t.contact.controller} {CONTACT.controller}</p>}
        {CONTACT.email && <p>{t.contact.email} <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></p>}
        <p>{t.contact.issues} <a href={CONTACT.issues} target="_blank" rel="noopener noreferrer">{CONTACT.issues.replace('https://', '')}</a></p>
      </section>
      <p><Link className={styles.other} to={`/${other}`}>{t.links[other]}</Link></p>
    </main>
  );
}
