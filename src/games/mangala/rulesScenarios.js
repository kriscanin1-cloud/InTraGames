// Worked examples of the rules text (rulesSteps in i18n.js), replayed against logic.js by npm test and drawn in the
// rules dialog (rulesVisuals.js). Pits 0..5 are player 0's (left to right), 6..11 player 1's; 11 faces 0, 6 faces 5.
const board = (changes) => Array.from({ length: 12 }, (_, i) => changes[i] ?? 4);
const zeros = (changes) => Array.from({ length: 12 }, (_, i) => changes[i] ?? 0);

export default [
  { step: 0, name: 'the board starts with 4 stones in each of the 12 pits and empty treasures',
    state: {}, expect: { legalMoves: [0, 1, 2, 3, 4, 5], kazans: [0, 0] } },

  { step: 1, name: 'the first stone goes back into the same pit, the rest one by one to the right',
    state: {}, move: 1,
    expect: { pits: { 1: 1, 2: 5, 3: 5, 4: 5, 5: 4 }, captured: 0, currentPlayer: 1 } },
  { step: 1, name: 'a single stone moves on to the next pit',
    state: { pits: board({ 0: 1, 1: 4 }), kazans: [3, 0] }, move: 0,
    expect: { pits: { 0: 0, 1: 5 }, currentPlayer: 1 } },
  { step: 1, name: 'sowing passes through your own treasure but skips the opponent\'s',
    state: { pits: board({ 4: 15, 6: 0, 7: 0, 8: 0, 9: 0, 10: 0, 11: 0 }), kazans: [0, 11 + 24] }, move: 4,
    expect: { kazans: [1, 35], pits: { 0: 5, 4: 2, 5: 6, 11: 1 } } },

  { step: 2, name: 'the last stone in your own treasure gives you another turn',
    state: {}, move: 3,
    expect: { kazans: [1, 0], currentPlayer: 0, meta: { extraTurn: true } } },

  { step: 3, name: 'the last stone makes an opponent\'s pit even: you take the whole pit',
    state: { pits: board({ 5: 3, 6: 3 }), kazans: [2, 0] }, move: 5,
    expect: { pits: { 5: 1, 6: 0 }, kazans: [2 + 1 + 4, 0], captured: 4 } },
  { step: 3, name: 'an odd number stays where it is',
    state: { pits: board({ 5: 3, 6: 4 }), kazans: [1, 0] }, move: 5,
    expect: { pits: { 6: 5 }, kazans: [2, 0], captured: 0 } },

  { step: 4, name: 'the last stone in an empty pit of yours takes the stones across, with itself',
    state: { pits: board({ 1: 1, 2: 0 }), kazans: [7, 0] }, move: 1,
    expect: { pits: { 2: 0, 9: 0 }, kazans: [7 + 5, 0], captured: 5 } },
  { step: 4, name: 'if the pit across is empty, nothing is taken',
    state: { pits: board({ 1: 1, 2: 0, 9: 0 }), kazans: [7, 4] }, move: 1,
    expect: { pits: { 2: 1 }, kazans: [7, 4], captured: 0 } },

  { step: 5, name: 'when your side is empty the game ends and you take every stone left on the other side',
    state: { pits: zeros({ 5: 1, 6: 2, 7: 3 }), kazans: [20, 22] }, move: 5,
    expect: { gameOver: true, winner: 0, kazans: [26, 22] } },
  { step: 5, name: 'equal treasures, 24 each, is a draw',
    state: { pits: zeros({ 5: 1, 6: 3 }), kazans: [20, 24] }, move: 5,
    expect: { gameOver: true, winner: 'draw', kazans: [24, 24] } },
  { step: 5, name: 'fifty moves each with no stone into a treasure end the game; everyone keeps their own side (a rule of this app)',
    state: { pits: zeros({ 0: 1, 3: 2, 8: 1 }), kazans: [3, 2], quiet: 99 }, move: 0,
    expect: { gameOver: true, winner: 0, kazans: [6, 3] } },
];
