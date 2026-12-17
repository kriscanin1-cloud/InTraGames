// Worked examples of the rules text (rulesSteps in i18n.js). Replayed against logic.js by npm test, and drawn in the rules
// dialog (see rulesVisuals.js), so the pictures show exactly what the code does. Moves are from * 10 + to; point 8 is the centre.
// Board string: index 0..8, 0 empty, 1 = player 0 (lower side, light), 2 = player 1.
const b = (s) => [...s].map(Number);

export default [
  { step: 0, name: 'at the start only two moves exist: the pieces next to an enemy may enter the centre',
    state: {}, expect: { legalMoves: [28, 58] } },

  { step: 1, name: 'a piece slides to the free neighbouring point on the edge',
    state: { board: b('220111221'), currentPlayer: 1 }, move: 12,
    expect: { pieces: { 1: 0, 2: 2 }, legalMoves: [12], currentPlayer: 0 } },

  { step: 2, name: 'a piece next to an enemy steps into the centre',
    state: {}, move: 28, expect: { pieces: { 2: 0, 8: 1 }, currentPlayer: 1 } },
  { step: 2, name: 'a piece in the centre goes back to any free point on the edge',
    state: { board: b('202111221'), currentPlayer: 0 }, move: 81,
    expect: { pieces: { 8: 0, 1: 1 }, legalMoves: [81] } },

  { step: 3, name: 'the player who cannot move loses',
    state: { board: b('212011221'), currentPlayer: 0 }, move: 43,
    expect: { pieces: { 3: 1, 4: 0 }, gameOver: true, winner: 0 } },

  { step: 4, name: 'after 60 moves each without a winner the game is a draw',
    state: { plies: 119 }, move: 28, expect: { gameOver: true, winner: 'draw' } },
];
