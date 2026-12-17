// Worked examples of the rules text (rulesSteps in i18n.js). Index `step` refers to rulesSteps. Run by contract.test.js.
const board = (changes) => Array.from({ length: 12 }, (_, i) => changes[i] ?? 4);
const zeros = (changes) => Array.from({ length: 12 }, (_, i) => changes[i] ?? 0);

export default [
  { step: 0, name: 'the board starts with 4 stones in each of the 12 pits',
    state: {}, expect: { legalMoves: [0, 1, 2, 3, 4, 5] } },

  { step: 1, name: 'one stone stays in the source pit, the rest are sown one by one',
    state: { pits: board({ 1: 4 }) }, move: 1,
    expect: { pits: { 1: 1, 2: 5, 3: 5, 4: 5, 5: 4 }, captured: 0, currentPlayer: 1 } },
  { step: 1, name: 'a pit with a single stone cannot be played',
    state: { pits: board({ 0: 1 }) }, expect: { legalMoves: [1, 2, 3, 4, 5] } },

  { step: 2, name: 'last stone makes an opponent pit exactly 4: it is captured',
    state: { pits: board({ 3: 4, 6: 3 }) }, move: 3,
    expect: { pits: { 3: 1, 6: 0 }, kazans: [4, 0], captured: 4 } },
  { step: 2, name: 'last stone makes an opponent pit exactly 2: it is captured',
    state: { pits: board({ 3: 4, 6: 1 }) }, move: 3,
    expect: { pits: { 6: 0 }, kazans: [2, 0], captured: 2 } },
  { step: 2, name: 'a pit of 3 is not captured',
    state: { pits: board({ 3: 4, 6: 2 }) }, move: 3,
    expect: { pits: { 6: 3 }, kazans: [0, 0], captured: 0 } },

  { step: 3, name: 'the pits before the captured one are captured too while they hold 2 or 4',
    state: { pits: board({ 3: 6, 6: 1, 7: 3, 8: 3 }) }, move: 3,
    expect: { pits: { 6: 0, 7: 0, 8: 0 }, kazans: [10, 0], captured: 10 } },
  { step: 3, name: 'the chain stops at the first pit that is not 2 or 4',
    state: { pits: board({ 3: 6, 6: 1, 7: 2, 8: 3 }) }, move: 3,
    expect: { pits: { 6: 2, 7: 3, 8: 0 }, kazans: [4, 0], captured: 4 } },

  { step: 4, name: 'if the opponent cannot move you keep playing',
    state: { pits: zeros({ 0: 4, 1: 3, 6: 1, 7: 1, 8: 1, 9: 1, 10: 1, 11: 1 }) }, move: 0,
    expect: { currentPlayer: 0, gameOver: false } },
  { step: 4, name: 'reaching 25 ends the game and each player collects the stones on their own side',
    state: { pits: zeros({ 3: 4, 6: 3 }), kazans: [22, 0] }, move: 3,
    expect: { gameOver: true, winner: 0, kazans: [29, 0] } },
];
