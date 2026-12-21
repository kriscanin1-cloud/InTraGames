import GameShell from './GameShell';
import Pit from './Pit';
import { boardRows, boardRows4, pitLabelOf } from '../games/boardLayout';

/**
 * Builds the page for any pit game (Toguz Korgool, Mangala, Oware, Bao, Omweso, ...).
 * The board is derived from the rules module: pits per side from initialState(), tuz markers if the state has `tuz`.
 * Optional exports of the rules module:
 *   ROWS = 4            four rows, two per player (boardRows4: your two rows at the bottom); default two rows
 *   scores(state)       [a, b] shown as the score; default the kazans
 *   pitBadges(state)    { [pit]: 'short text' } a badge on a pit (Bao: the nyumba)
 *   CHOICES = [100, ...] moves that are not pits but a choice that the player makes next (Bao: the direction of a sowing); they are
 *                       shown as buttons below the board, labelled by the game's translations `choices[move]`
 * The kazans are shown when the state has `kazans`, the seeds still in hand when it has `hand` (Bao).
 *
 * @param {object} cfg
 * @param {string} cfg.slug          the game's folder name (the computer player loads its logic by it)
 * @param {string} cfg.prefix        online room key, e.g. 'toguz' (a-z, 0-9, dash)
 * @param {object} cfg.translations  { en, ru, de } from i18n.js
 * @param {object} cfg.logic         the game's logic.js namespace
 * @param {Array}  cfg.rulesVisuals  data from rulesVisuals.js
 */
export default function createPitGame({ slug, prefix, translations, logic, rulesVisuals }) {
  const perSide = logic.initialState().pits.length / 2;
  const fourRows = logic.ROWS === 4;

  function PitBoard({ state, seat = 0, legalMoves, onMove, animating, landed, name1, name2, t, gt }) {
    const tuz = state.tuz || [];
    const badges = logic.pitBadges ? logic.pitBadges(state) : {};
    const names = [name1, name2];
    const labelOf = (idx) => pitLabelOf(idx, perSide);
    const renderPit = (idx) => (
      <Pit
        key={idx}
        count={state.pits[idx]}
        index={idx}
        label={labelOf(idx)}
        playerOwner={idx < perSide ? 0 : 1}
        clickable={legalMoves.includes(idx)}
        tuz={tuz.includes(idx)}
        tuzLabel={tuz[0] === idx ? 'T1' : 'T2'}
        badge={badges[idx]}
        ariaLabel={t.pitAria(labelOf(idx), state.pits[idx], tuz.includes(idx))}
        animating={animating.includes(idx)}
        landed={landed.includes(idx)}
        onClick={() => onMove(idx)}
      />
    );
    const opp = 1 - seat;
    // a store per player above the board: the kazans, or the seeds still in hand
    const stores = state.kazans ? { values: state.kazans, label: t.kazanOf } : state.hand ? { values: state.hand, label: t.handOf } : null;
    // moves that are choices, not pits (Bao): buttons, only while the viewer may make them
    const choices = (logic.CHOICES ?? []).filter((m) => legalMoves.includes(m));
    const choiceRow = choices.length > 0 && onMove && (
      <div className="boardActions">
        {choices.map((m) => <button key={m} type="button" className="btn primary" onClick={() => onMove(m)}>{gt?.choices?.[m] ?? m}</button>)}
      </div>
    );
    // a store stands at each end of the rows, like the treasures of a mancala board: the opponent's on the left, your own on the
    // right, where your sowing (from your left to your right along the bottom) reaches it
    const storeEnd = (p) => {
      const text = stores.label(names[p]);
      return (
        <div className={`kazan ${p === seat ? 'kazanMine' : 'kazanTheirs'}`} role="group" aria-label={`${text}: ${stores.values[p]}`} title={text}>
          <span className="kazanVal">{stores.values[p]}</span>
          <span className="kazanLabel" aria-hidden="true">{text}</span>
        </div>
      );
    };
    const withStores = (rowsJsx) => (stores ? (
      <div className="boardStores">
        {storeEnd(opp)}
        <div className="boardRows">{rowsJsx}</div>
        {storeEnd(seat)}
      </div>
    ) : rowsJsx);
    if (fourRows) {
      const rows = boardRows4(perSide / 2, seat); // your two rows at the bottom
      return (
        <>
          {withStores(
            <>
              <div className="pitRow">{rows[0].map(renderPit)}</div>
              <div className="pitRow">{rows[1].map(renderPit)}</div>
              <div className="boardDivider" />
              <div className="pitRow">{rows[2].map(renderPit)}</div>
              <div className="pitRow">{rows[3].map(renderPit)}</div>
            </>,
          )}
          {choiceRow}
        </>
      );
    }
    const rows = boardRows(perSide, seat); // your row is at the bottom
    return (
      <>
        {withStores(
          <>
            <div className="pitRow">{rows.top.map(renderPit)}</div>
            <div className="boardDivider" />
            <div className="pitRow">{rows.bottom.map(renderPit)}</div>
          </>,
        )}
        {choiceRow}
      </>
    );
  }

  // History entries are plain data (pit as its owner counts it, stones taken, tuz); the words come from the language at draw time.
  const describeMove = (meta) => ({ player: meta.player, label: pitLabelOf(meta.pitIdx, perSide), captured: meta.captured ?? 0, tuz: !!meta.newTuz, again: !!meta.extraTurn });
  const formatEntry = (e, { names, t }) => ({
    title: `${names[e.player]} · ${e.label}`,
    note: [e.tuz && t.tuzDeclared, e.captured > 0 && `+${e.captured} ${t.toKazan}`, e.again && t.extraTurn].filter(Boolean).join(' · '),
  });

  return function PitGame({ lang = 'en' }) {
    return (
      <GameShell
        lang={lang}
        gameTranslations={translations}
        gamePrefix={prefix}
        slug={slug}
        initialState={logic.initialState}
        applyMove={logic.applyMove}
        aiChooseMove={logic.aiChooseMove}
        chance={logic.chance}
        legalMoves={logic.legalMoves}
        isLegalMove={logic.isLegalMove}
        getScores={logic.scores ?? ((st) => st.kazans)}
        scoreMax={logic.TOTAL_STONES}
        describeMove={describeMove}
        formatEntry={formatEntry}
        explainUnit="stones"
        rulesVisuals={rulesVisuals}
        renderBoard={(props) => <PitBoard {...props} />}
      />
    );
  };
}
