import { Link } from 'react-router-dom';
import { playableGames, games } from '../games/registry';
import { appText, gameTitle, gameRegion } from '../appText';
import { useCurrentGame } from '../useCurrentGame';
import BoardGlyph from '../components/platform/BoardGlyph';
import styles from './Catalog.module.css';

/** The start page: every playable game, and the game in progress on top. */
export default function Catalog({ lang }) {
  const t = appText[lang];
  const current = useCurrentGame();
  const currentMeta = current && games.find((g) => g.slug === current.slug);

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

      <ul className={styles.list}>
        {playableGames.map((g) => {
          const name = gameTitle(g, lang);
          return (
            <li key={g.slug} className={styles.item}>
              <span className={styles.glyph}><BoardGlyph glyph={g.glyph} /></span>
              <div className={styles.body}>
                <div className={styles.region}>{gameRegion(g, lang)}</div>
                <h2 className={styles.name}>{name}</h2>
                <p className={styles.desc}>{g.description[lang]}</p>
                <div className={styles.meta}>
                  {t.catalog.players(g.players)} · {t.catalog.minutes(g.duration)} · {t.catalog.difficulty[g.difficulty - 1]}
                </div>
                <div className={styles.actions}>
                  <Link to={`/games/${g.slug}`} className={styles.play} aria-label={`${t.catalog.play}: ${name}`}>{t.catalog.play}</Link>
                  <Link to={`/games/${g.slug}?rules=1`} className={styles.rules} aria-label={`${t.catalog.rules}: ${name}`}>{t.catalog.rules}</Link>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
