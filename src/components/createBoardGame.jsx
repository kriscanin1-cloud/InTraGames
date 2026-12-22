import GameShell from './GameShell';
import GraphBoard from './board/GraphBoard';
import ThrowDice from './board/ThrowDice';

/**
 * Builds the page for a game played on a graph board (see GraphBoard). The rules module supplies, besides the usual
 * contract: pieces(state) -> one number per point, decodeMove(move) -> { from, to } (from === null for placing a piece;
 * to === null for a move that is not on the board, such as ending a capture sequence: it is offered as a button labelled
 * with the game's `endTurn` text), and optionally scores(state) -> [a, b] and pieceText(state) -> a short string per point
 * written on the pieces (see GraphBoard); the layout supplies the geometry, and layout.pieceKinds how each kind of piece looks.
 *
 * @param {object} cfg
 * @param {string} cfg.slug          the game's folder name (the computer player loads its logic by it)
 * @param {string} cfg.prefix        online room key
 * @param {object} cfg.translations  { en, ru, de }
 * @param {object} cfg.logic         the game's logic.js namespace
 * @param {object} cfg.layout        the game's layout.js default export
 * @param {Array}  cfg.rulesVisuals  data from rulesVisuals.js
 */
export default function createBoardGame({ slug, prefix, translations, logic, layout, rulesVisuals }) {
  // `removed`: a piece taken after a mill; `mill`: this move closed a mill. Both are plain data, the marks need no translation.
  const labelOf = (i) => layout.nodes[i]?.label ?? String(i + 1);
  const hasScores = typeof logic.scores === 'function';

  function Board({ state, seat = 0, legalMoves, onMove, landed, name1, name2, t, gt }) {
    const moves = legalMoves.map((m) => ({ ...logic.decodeMove(m), move: m }));
    const offBoard = moves.find((m) => m.to === null);
    return (
      <>
      <GraphBoard
        layout={layout}
        pieces={logic.pieces(state)}
        pieceText={logic.pieceText ? logic.pieceText(state) : undefined}
        pieceNames={gt.pieceNames}
        moves={moves}
        onMove={onMove}
        flip={seat === 1 && !layout.fixedView}
        marks={{ landed }}
        showLabels={layout.pointLabels !== false}
        ariaLabel={gt.boardLabel}
      />
      {logic.diceView && <ThrowDice view={logic.diceView(state)} t={t.dice} names={[name1, name2]} />}
      {offBoard && onMove && (
        <div className="boardActions">
          <button type="button" className="btn primary" onClick={() => onMove(offBoard.move)}>{gt.endTurn}</button>
        </div>
      )}
      </>
    );
  }

  // History entries are plain data (point indices); wording and names are produced when drawn.
  // a throw of dice or sticks is a move of its own (`thrown`): "Name · 🎲 3", and a note when nothing could be moved
  const describeMove = (meta) => ({ player: meta.player, from: meta.from ?? null, to: meta.to ?? null, captured: meta.captured ?? 0, removed: !!meta.removed, mill: !!meta.mill, ...(meta.thrown !== undefined ? { thrown: meta.thrown, noMove: !!meta.noMove } : {}), ...(meta.extraTurn ? { again: true } : {}) });
  const formatEntry = (e, { names, t }) => e.thrown !== undefined
    ? { title: `${names[e.player]} · 🎲 ${e.thrown}`, note: e.noMove ? t.dice.noMoveShort : '' }
    : ({
    title: e.to === null
      ? `${names[e.player]} · ■`
      : `${names[e.player]} · ${e.removed ? '× ' : e.from === null ? '' : `${labelOf(e.from)} → `}${labelOf(e.to)}`,
    note: e.mill ? '✦' : e.captured > 0 && !e.removed ? `+${e.captured}` : e.again ? '↻' : '',
  });

  return function BoardGame({ lang = 'en' }) {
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
        hasScores={hasScores}
        getScores={hasScores ? logic.scores : undefined}
        describeMove={describeMove}
        formatEntry={formatEntry}
        rulesVisuals={rulesVisuals}
        renderBoard={(props) => <Board {...props} />}
      />
    );
  };
}
