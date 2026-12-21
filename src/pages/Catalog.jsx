import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { playableGames, games } from '../games/registry';
import { FILTERS, readFilters, filterGames, optionsOf } from '../games/catalogFilters';
import { hasAbout } from '../games/aboutRegistry';
import { translations } from '../i18n';
import { appText, gameTitle, gameRegion } from '../appText';
import { useCurrentGame } from '../useCurrentGame';
import BoardGlyph from '../components/platform/BoardGlyph';
import AboutModal from '../components/AboutModal';
import styles from './Catalog.module.css';

/** The start page: every playable game, and the game in progress on top. */
export default function Catalog({ lang }) {
  const t = appText[lang];
  const current = useCurrentGame();
  const currentMeta = current && games.find((g) => g.slug === current.slug);
  const [params, setParams] = useSearchParams();
  const [aboutSlug, setAboutSlug] = useState(null); // "About the game" opens here, without leaving the list
  const aboutMeta = aboutSlug && games.find((g) => g.slug === aboutSlug);
  const filters = readFilters(params);
  const shown = filterGames(playableGames, filters);
  const ft = t.catalog.filters;
  const active = Object.keys(filters).length > 0;
  // the filters live in the address: they survive a reload and the back button, and a filtered list can be shared
  const setFilter = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    setParams(next, { replace: true });
  };
  const reset = () => setParams({}, { replace: true });

  return (
    <main className={styles.page}>
      <div className={styles.intro}>
        <h1 className={styles.title}>{t.catalog.title}</h1>
        <p className={styles.lead}>{t.catalog.lead}</p>
      </div>

      {currentMeta && (
        <section className={styles.current} aria-labelledby="current-title">
          <div className={styles.currentTop}>
            <span className={styles.currentGlyph}><BoardGlyph glyph={currentMeta.glyph} size={56} /></span>
            <div className={styles.currentText}>
              <div className={styles.currentKicker}>{t.current.unfinished}</div>
              <div id="current-title" className={styles.currentName}>{gameTitle(currentMeta, lang)}</div>
              <div className={styles.currentMode}>
                {current.mode === 'online' ? t.current.mode.online(current.code) : current.mode === 'ai' ? t.current.mode.ai(current.level) : t.current.mode.pvp}
              </div>
            </div>
          </div>
          <Link to={`/games/${current.slug}`} className={styles.currentBtn}>{t.current.resume}</Link>
        </section>
      )}

      <section className={styles.filters} aria-label={ft.title}>
        <div className={styles.filterGrid}>
          {Object.keys(FILTERS).map((key) => {
            const options = optionsOf(playableGames, key, filters);
            if (options.length < 2 && !filters[key]) return null; // nothing to choose between yet
            return (
              <label key={key} className={`${styles.filter} ${filters[key] ? styles.filterOn : ''}`}>
                <span className={styles.filterLabel}>{ft[key]}</span>
                <select className={styles.select} value={filters[key] ?? ''} onChange={(e) => setFilter(key, e.target.value)}>
                  <option value="">{ft.any}</option>
                  {options.map((o) => (
                    <option key={o.value} value={o.value} disabled={o.count === 0 && filters[key] !== o.value}>
                      {ft.values[key][o.value]}{filters[key] === o.value ? '' : ` (${o.count})`}
                    </option>
                  ))}
                </select>
              </label>
            );
          })}
        </div>
        <div className={styles.filterStatus}>
          <span role="status" aria-live="polite">{ft.shown(shown.length, playableGames.length)}</span>
          {active && <button type="button" className={styles.reset} onClick={reset}>{ft.reset}</button>}
        </div>
      </section>

      {shown.length === 0 ? (
        <div className={styles.empty}>
          <p>{ft.empty}</p>
          <button type="button" className={styles.play} onClick={reset}>{ft.reset}</button>
        </div>
      ) : (
      <ul className={styles.list}>
        {shown.map((g) => {
          const name = gameTitle(g, lang);
          return (
            <li key={g.slug} className={styles.item}>
              <span className={styles.glyph}><BoardGlyph glyph={g.glyph} /></span>
              <div className={styles.body}>
                <div className={styles.region}>{gameRegion(g, lang)} · {ft.values.type[g.kind]}</div>
                <h2 className={styles.name}>{name}</h2>
                <p className={styles.desc}>{g.description[lang]}</p>
                <div className={styles.meta}>
                  {t.catalog.players(g.players)} · {t.catalog.minutes(g.duration)} · {t.catalog.difficulty[g.difficulty - 1]}
                </div>
                <div className={styles.actions}>
                  <Link to={`/games/${g.slug}`} className={styles.play} aria-label={`${t.catalog.play}: ${name}`}>{t.catalog.play}</Link>
                  <Link to={`/games/${g.slug}?rules=1`} className={styles.rules} aria-label={`${t.catalog.rules}: ${name}`}>{t.catalog.rules}</Link>
                  {hasAbout(g.slug) && (
                    <button type="button" className={styles.rules} onClick={() => setAboutSlug(g.slug)} aria-haspopup="dialog" aria-label={`${t.catalog.about}: ${name}`}>{t.catalog.about}</button>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      )}

      {aboutMeta && (
        <AboutModal slug={aboutMeta.slug} lang={lang} t={translations[lang]} gameTitle={gameTitle(aboutMeta, lang)} onClose={() => setAboutSlug(null)} />
      )}
    </main>
  );
}
