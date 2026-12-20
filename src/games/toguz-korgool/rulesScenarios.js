// Worked examples of the rules text (rulesSteps in i18n.js). Index `step` refers to rulesSteps. Run by contract.test.js.
const board = (changes) => Array.from({ length: 18 }, (_, i) => changes[i] ?? 9);
const zeros = (changes) => Array.from({ length: 18 }, (_, i) => changes[i] ?? 0);

export default [
  { step: 0, name: 'the board starts with 9 stones in each of the 18 pits',
    state: {}, expect: { legalMoves: [0, 1, 2, 3, 4, 5, 6, 7, 8] } },

  { step: 1, name: 'the first stone goes back into the source pit, the rest are sown on',
    state: { pits: board({ 0: 3 }) }, move: 0,
    expect: { pits: { 0: 1, 1: 10, 2: 10, 3: 9 }, captured: 0, currentPlayer: 1 } },
  { step: 1, name: 'a single stone simply moves to the next pit',
    state: { pits: board({ 4: 1 }) }, move: 4,
    expect: { pits: { 4: 0, 5: 10 }, currentPlayer: 1 } },
  { step: 1, name: 'sowing continues from your pits into the opponent\'s',
    state: { pits: board({ 7: 4, 10: 6 }) }, move: 7,
    expect: { pits: { 7: 1, 8: 10, 9: 10, 10: 7 }, captured: 0 } },

  { step: 2, name: 'last stone makes an opponent pit even: the whole pit is captured',
    state: { pits: board({ 7: 4, 10: 5 }) }, move: 7,
    expect: { pits: { 7: 1, 8: 10, 9: 10, 10: 0 }, kazans: [6, 0], captured: 6 } },
  { step: 2, name: 'an odd count is not captured',
    state: { pits: board({ 7: 4, 10: 6 }) }, move: 7,
    expect: { kazans: [0, 0], captured: 0 } },
  { step: 2, name: 'landing on your own side never captures',
    state: { pits: board({ 0: 3, 2: 1 }) }, move: 0,
    expect: { kazans: [0, 0], captured: 0 } },

  { step: 3, name: 'last stone makes an opponent pit exactly 3: it becomes your Tuz and its 3 stones go to your kazan',
    state: { pits: board({ 7: 4, 10: 2 }) }, move: 7,
    expect: { tuz: [10, -1], kazans: [3, 0], pits: { 10: 0 }, newTuz: true } },
  { step: 3, name: 'the opponent\'s 9th pit can never become a Tuz',
    state: { pits: board({ 8: 10, 17: 2 }) }, move: 8,
    expect: { tuz: [-1, -1], pits: { 17: 3 }, newTuz: false } },
  { step: 3, name: 'a pit with the same number as the opponent\'s Tuz cannot become a Tuz',
    state: { pits: board({ 2: 0, 7: 5, 11: 2 }), tuz: [-1, 2] }, move: 7,
    expect: { tuz: [-1, 2], pits: { 11: 3 }, newTuz: false } },
  { step: 3, name: 'stones that land in a Tuz go straight to its owner\'s kazan',
    state: { pits: board({ 7: 4, 10: 0 }), tuz: [10, -1] }, move: 7,
    expect: { pits: { 10: 0 }, kazans: [1, 0] } },
  { step: 3, name: 'only one Tuz per player: a second pit of 3 is just left alone',
    state: { pits: board({ 7: 4, 10: 2 }), tuz: [12, -1] }, move: 7,
    expect: { tuz: [12, -1], pits: { 10: 3 }, newTuz: false } },

  { step: 4, name: 'the game ends when the player to move has no stones; each side keeps its own stones; 82 wins',
    state: { pits: zeros({ 0: 1 }), kazans: [81, 80] }, move: 0,
    expect: { gameOver: true, winner: 0, kazans: [82, 80] } },
  { step: 4, name: '81 to 81 is a draw',
    state: { pits: zeros({ 0: 1 }), kazans: [80, 81] }, move: 0,
    expect: { gameOver: true, winner: 'draw', kazans: [81, 81] } },
  { step: 4, name: 'fifty moves each with no stone into a kazan end the game the same way (a rule of this app)',
    state: { pits: zeros({ 0: 2, 4: 1, 12: 3 }), kazans: [10, 10], quiet: 99 }, move: 4,
    expect: { gameOver: true, winner: 'draw', kazans: [13, 13] } },
];
