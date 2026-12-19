import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { games } from '../games/registry';
import { appText, gameTitle, gameRegion } from '../appText';
import { useCurrentGame } from '../useCurrentGame';
import { progress, replay } from '../progress';
import { prefs } from '../prefs';
import { getTransport } from '../online/transport';
import { pitVisual, graphVisual } from '../games/scenarioVisual';
import RulesVisual from '../components/RulesVisual';
import BoardGlyph from '../components/platform/BoardGlyph';
import styles from './Playing.module.css';

const logics = import.meta.glob('../games/*/logic.js');
const layouts = import.meta.glob('../games/*/layout.js');

/** The position of a local game, rebuilt from its moves, as a small picture (the same drawing as the rules use). */
function usePosition(game) {
  const [view, setView] = useState(null);
  useEffect(() => {
    let off = false;
    if (!game || game.mode === 'online') return undefined;
    (async () => {
      const logic = await logics[`../games/${game.slug}/logic.js`]?.();
      if (!logic || off) return;
      const r = replay(logic, game.moves);
      if (!r) return;
      const layout = layouts[`../games/${game.slug}/layout.js`] ? (await layouts[`../games/${game.slug}/layout.js`]()).default : null;
      if (off) return;
      const visual = layout ? graphVisual({ scenario: { state: r.state }, logic, layout }) : pitVisual({ scenario: { state: r.state }, logic });
      const scores = logic.scores ? logic.scores(r.state) : r.state.kazans ?? null;
      setView({ visual, scores, yourTurn: r.state.currentPlayer === (game.side ?? 0) && !r.state.gameOver });
    })();
    return () => { off = true; };
  }, [game]);
  return view;
}

export default function Playing({ lang }) {
  const t = appText[lang];
  const game = useCurrentGame();
  const meta = game && games.find((g) => g.slug === game.slug);
  const view = usePosition(game);
  const [confirm, setConfirm] = useState(false);
  const navigate = useNavigate();

  if (!game || !meta) {
    return (
      <main className={styles.page}>
        <h1 className={styles.title}>{t.playing.title}</h1>
        <section className={styles.empty}>
          <h2 className={styles.emptyTitle}>{t.playing.emptyTitle}</h2>
          <p className={styles.muted}>{t.playing.emptyText}</p>
          <Link to="/" className={styles.primary}>{t.playing.toCatalog}</Link>
        </section>
      </main>
    );
  }

  const online = game.mode === 'online';
  const when = new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(new Date(game.startedAt));
  const modeText = online ? t.current.mode.online(game.code) : game.mode === 'ai' ? t.current.mode.ai(game.level) : t.current.mode.pvp;

  const giveUp = async () => {
    if (online) {
      // best effort: free the seat or close the room, as the game page's "Leave room" does
      try { await getTransport().leaveRoom({ game: game.prefix, code: game.code, seat: game.seat }); } catch { /* offline: the room expires */ }
      prefs.setSession(game.prefix, null);
      progress.record({ slug: game.slug, mode: 'online', result: 'unfinished' });
    } else if (game.mode === 'ai') {
      progress.record({ slug: game.slug, mode: 'ai', result: 'loss', level: game.level });
    }
    progress.setCurrentGame(null);
    setConfirm(false);
    navigate('/');
  };

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>{t.playing.title}</h1>
      <section className={styles.card} aria-labelledby="playing-name">
        <div className={styles.head}>
          <h2 id="playing-name" className={styles.name}>{gameTitle(meta, lang)}</h2>
          <span className={styles.region}>{gameRegion(meta, lang)}</span>
        </div>
        <p className={styles.muted}>{modeText} · {t.playing.started(when)}</p>

        <div className={styles.preview}>
          {view ? <RulesVisual visual={view.visual} t={{ captions: [] }} /> : <BoardGlyph glyph={meta.glyph} size={160} />}
        </div>

        {!online && (
          <div className={styles.facts}>
            <div className={styles.fact}><b>{game.moves.length}</b><span>{t.playing.moves}</span></div>
            {view?.scores && <div className={styles.fact}><b>{view.scores[0]} : {view.scores[1]}</b><span>{t.playing.score}</span></div>}
          </div>
        )}

        <Link to={`/games/${game.slug}`} className={styles.primary}>
          {t.playing.resume}{view?.yourTurn && game.mode === 'ai' ? ` · ${t.current.yourTurn}` : ''}
        </Link>

        {confirm ? (
          <div className={styles.confirm} role="group" aria-label={online ? t.playing.leave : t.playing.resign}>
            <p>{online ? t.playing.confirmLeave : t.playing.confirmResign}</p>
            <div className={styles.row}>
              <button className={styles.danger} onClick={giveUp}>{online ? t.playing.leave : t.playing.resign}</button>
              <button className={styles.secondary} onClick={() => setConfirm(false)}>{t.playing.cancel}</button>
            </div>
          </div>
        ) : (
          <div className={styles.row}>
            <Link to={`/games/${game.slug}?rules=1`} className={styles.secondary}>{t.playing.rules}</Link>
            <button className={styles.secondary} onClick={() => setConfirm(true)}>{online ? t.playing.leave : t.playing.resign}</button>
          </div>
        )}
      </section>
      <p className={styles.muted}>{t.playing.note}</p>
    </main>
  );
}
