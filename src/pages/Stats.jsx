import { useEffect, useState } from 'react';
import { games } from '../games/registry';
import { appText, gameTitle } from '../appText';
import { progress, totals } from '../progress';
import styles from './Stats.module.css';

/** Results on this device. Two-player games at one screen are only counted as played (whose win would it be?). */
export default function Stats({ lang }) {
  const t = appText[lang].stats;
  const [stats, setStats] = useState(() => progress.stats());
  const [filter, setFilter] = useState('all');
  useEffect(() => progress.subscribe(() => setStats(progress.stats())), []);

  const modes = filter === 'all' ? ['ai', 'online'] : [filter];
  const sum = totals(stats, filter);
  const played = sum.w + sum.l + sum.d;
  const rows = games
    .filter((g) => stats[g.slug])
    .map((g) => {
      const e = stats[g.slug];
      const r = { w: 0, l: 0, d: 0, u: 0 };
      for (const m of modes) for (const k of Object.keys(r)) r[k] += e[m][k];
      return { slug: g.slug, name: gameTitle(g, lang), ...r, best: modes.includes('ai') ? e.ai.best : null };
    })
    .filter((r) => r.w + r.l + r.d + r.u > 0);

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>{t.title}</h1>
      <div role="group" aria-label={t.title} className={styles.segment}>
        {['all', 'ai', 'online'].map((f) => (
          <button key={f} aria-pressed={filter === f} className={`${styles.seg} ${filter === f ? styles.on : ''}`} onClick={() => setFilter(f)}>{t.filters[f]}</button>
        ))}
      </div>

      <div className={styles.tiles}>
        {[[played, t.games], [sum.w, t.wins], [sum.l, t.losses], [sum.d, t.draws]].map(([n, label]) => (
          <div key={label} className={styles.tile}><b>{n}</b><span>{label}</span></div>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className={styles.empty}>{t.empty}</p>
      ) : (
        <>
          <div className={styles.legend} aria-hidden="true">
            <span><i className={styles.kw} />{t.legendWins}</span><span><i className={styles.kl} />{t.legendLosses}</span><span><i className={styles.kd} />{t.legendDraws}</span>
          </div>
          <ul className={styles.list}>
            {rows.map((r) => {
              const total = r.w + r.l + r.d || 1;
              return (
                <li key={r.slug} className={styles.row}>
                  <div className={styles.rowHead}>
                    <span className={styles.name}>{r.name}</span>
                    <span className={styles.score} aria-label={`${r.w} ${t.wins}, ${r.l} ${t.losses}, ${r.d} ${t.draws}`}>{r.w} · {r.l} · {r.d}</span>
                  </div>
                  <div className={styles.bar} aria-hidden="true">
                    <span className={styles.bw} style={{ width: `${(r.w / total) * 100}%` }} />
                    <span className={styles.bl} style={{ width: `${(r.l / total) * 100}%` }} />
                  </div>
                  {(r.best || r.u > 0) && (
                    <div className={styles.note}>{[r.best && t.best(r.best), r.u > 0 && t.unfinished(r.u)].filter(Boolean).join(' · ')}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}

      {sum.pvp > 0 && <p className={styles.muted}>{t.pvp(sum.pvp)}</p>}
      <section className={styles.local}>
        <p>{t.local}</p>
        <p className={styles.muted}>{t.later}</p>
      </section>
    </main>
  );
}
