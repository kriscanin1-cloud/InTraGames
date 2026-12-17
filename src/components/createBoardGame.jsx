import GameShell from './GameShell';
import GraphBoard from './board/GraphBoard';

/**
 * Builds the page for a game played on a graph board (see GraphBoard). The rules module supplies, besides the usual
 * contract: pieces(state) -> one number per point, decodeMove(move) -> { from, to } (from === null for placing a piece),
 * and optionally scores(state) -> [a, b]; the layout supplies the geometry.
 *
 * @param {object} cfg
 * @param {string} cfg.prefix        online room key
 * @param {object} cfg.translations  { en, ru, de }
 * @param {object} cfg.logic         the game's logic.js namespace
 * @param {object} cfg.layout        the game's layout.js default export
 * @param {Array}  cfg.rulesVisuals  data from rulesVisuals.js
 */
export default function createBoardGame({ prefix, translations, logic, layout, rulesVisuals }) {
  const labelOf = (i) => layout.nodes[i]?.label ?? String(i + 1);
  const hasScores = typeof logic.scores === 'function';

  function Board({ state, seat = 0, legalMoves, onMove, landed, t }) {
    const moves = legalMoves.map((m) => ({ ...logic.decodeMove(m), move: m }));
    return (
      <GraphBoard
        layout={layout}
        pieces={logic.pieces(state)}
        moves={moves}
        onMove={onMove}
        flip={seat === 1}
        marks={{ landed }}
        showLabels
        ariaLabel={t.boardLabel}
      />
    );
  }

  // History entries are plain data (point indices); wording and names are produced when drawn.
  const describeMove = (meta) => ({ player: meta.player, from: meta.from ?? null, to: meta.to, captured: meta.captured ?? 0 });
  const formatEntry = (e, { names }) => ({
    title: `${names[e.player]} · ${e.from === null ? '' : `${labelOf(e.from)} → `}${labelOf(e.to)}`,
    note: e.captured > 0 ? `+${e.captured}` : '',
  });

  return function BoardGame({ lang = 'en' }) {
    return (
      <GameShell
        lang={lang}
        gameTranslations={translations}
        gamePrefix={prefix}
        initialState={logic.initialState}
        applyMove={logic.applyMove}
        aiChooseMove={logic.aiChooseMove}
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
