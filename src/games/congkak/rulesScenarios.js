// Worked examples of the rules text (rulesSteps in i18n.js), replayed against logic.js by npm test and drawn in the
// rules dialog (rulesVisuals.js). Holes 0..6 are player 0's (left to right), 7..13 player 1's; 13 faces 0, 7 faces 6.
const zeros = (changes) => Array.from({ length: 14 }, (_, i) => changes[i] ?? 0);

export default [
  { step: 0, name: 'the board starts with 7 seeds in each of the 14 holes and empty stores',
    state: {}, expect: { legalMoves: [0, 1, 2, 3, 4, 5, 6], kazans: [0, 0] } },

  { step: 1, name: 'three seeds from hole 5: one into hole 6, one into the store, one into the opponent\'s empty hole 7; the turn ends',
    state: { pits: zeros({ 5: 3, 0: 1, 12: 1 }), kazans: [0, 0] }, move: 5,
    expect: { pits: { 5: 0, 6: 1, 7: 1 }, kazans: [1, 0], currentPlayer: 1 } },
  { step: 1, name: 'the last seed in your own store gives another turn',
    state: { pits: zeros({ 5: 2, 0: 1, 12: 1 }), kazans: [0, 0] }, move: 5,
    expect: { pits: { 5: 0, 6: 1 }, kazans: [1, 0], currentPlayer: 0, meta: { extraTurn: true } } },

  { step: 2, name: 'the last seed lands in hole 6, which has a seed: take both and sow on, into the store and the empty hole 7',
    state: { pits: zeros({ 4: 2, 6: 1, 0: 1, 12: 1 }), kazans: [0, 0] }, move: 4,
    expect: { pits: { 4: 0, 5: 1, 6: 0, 7: 1 }, kazans: [1, 0], currentPlayer: 1 } },

  { step: 3, name: 'nine seeds from hole 6 go round the board: the store, the seven holes of the opponent (not their store), then the empty hole 0: take that seed and the two across',
    state: { pits: zeros({ 6: 9, 13: 1 }), kazans: [0, 0] }, move: 6,
    expect: { pits: { 6: 0, 0: 0, 13: 0, 7: 1, 12: 1 }, kazans: [4, 0], captured: 3, currentPlayer: 1 } },
  { step: 3, name: 'if the hole across is empty, only the last seed goes to the store',
    state: { pits: zeros({ 5: 1, 12: 1 }), kazans: [0, 0] }, move: 5,
    expect: { pits: { 5: 0, 6: 0 }, kazans: [1, 0], captured: 1, currentPlayer: 1 } },

  { step: 4, name: 'the opponent has no seeds left to sow: the other player keeps the seeds on their side and wins 53 to 45',
    state: { pits: zeros({ 3: 2, 4: 3 }), kazans: [48, 45] }, move: 3,
    expect: { gameOver: true, winner: 0, kazans: [53, 45] } },
];
