/**
 * What a number in pieces(state) means. Pure, shared by the board (GraphBoard), the rules illustrations and the tests.
 *
 *   0          empty
 *   1, 2       a plain piece of player 0 / player 1
 *   3, 4       the king of player 1 / player 0 (Hnefatafl, Bagh-Chal's tigers ...): drawn with a crown
 *   kind * 10 + side   (kind 1..99, side 0 or 1)   a piece of a named kind, for games with several kinds of pieces
 *              (Jungle: the eight animals; Makruk: khun, met, khon ...). The game's layout.js says how each kind is drawn:
 *              layout.pieceKinds = { [kind]: { text?, shape?: 'round' | 'triangle' | 'square' | 'hex', crown? } }
 *              and the game's i18n.js may name them for screen readers: pieceNames = { [kind]: 'Elephant' }.
 *
 * The codes 1-4 keep their meaning, so every game written before piece kinds existed is unchanged.
 */
export const PIECE_SHAPES = ['round', 'triangle', 'square', 'hex'];

export const pieceCode = (kind, side) => kind * 10 + side;

/** Owner of a piece code: 0 or 1, or -1 for an empty point. */
export function pieceOwner(v) {
  if (!v) return -1;
  if (v < 10) return v === 1 || v === 4 ? 0 : 1;
  return v % 10;
}

/** The kind of a piece code (0 for the plain pieces and kings 1-4). */
export const pieceKind = (v) => (v >= 10 ? Math.floor(v / 10) : 0);

/** A king in the old sense (3, 4), drawn with a crown. */
export const isLegacyKing = (v) => v === 3 || v === 4;

/** Is v a code that the board can draw with this layout? */
export function isValidPiece(v, layout) {
  if (!Number.isInteger(v) || v < 0) return false;
  if (v <= 4) return true;
  if (v < 10 || v > 999 || v % 10 > 1) return false;
  return Boolean(layout?.pieceKinds?.[pieceKind(v)]);
}

/** Problems in layout.pieceKinds (an unknown shape, a text too long to fit in a piece). */
export function validatePieceKinds(kinds, where) {
  const errors = [];
  if (kinds === undefined) return errors;
  if (!kinds || typeof kinds !== 'object') return [`${where}: "pieceKinds" must be an object { kind: { text?, shape? } }`];
  for (const [k, def] of Object.entries(kinds)) {
    const n = Number(k);
    if (!Number.isInteger(n) || n < 1 || n > 99) errors.push(`${where}: piece kind "${k}" must be a whole number 1..99`);
    if (def.shape !== undefined && !PIECE_SHAPES.includes(def.shape)) errors.push(`${where}: piece kind ${k}: unknown shape "${def.shape}"`);
    if (def.text !== undefined && (typeof def.text !== 'string' || [...def.text].length > 3)) errors.push(`${where}: piece kind ${k}: "text" must be a string of at most 3 characters`);
  }
  return errors;
}
