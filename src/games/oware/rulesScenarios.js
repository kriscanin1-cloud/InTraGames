// Worked examples of the rules text (rulesSteps in i18n.js). Index `step` refers to rulesSteps. Run by contract.test.js.
const board = (changes) => Array.from({ length: 12 }, (_, i) => changes[i] ?? 4);
const zeros = (changes) => Array.from({ length: 12 }, (_, i) => changes[i] ?? 0);

export default [
  { step: 0, name: 'the board starts with 4 stones in each of the 12 pits',
    state: {}, expect: { legalMoves: [0, 1, 2, 3, 4, 5] } },

  { step: 1, name: 'all stones are lifted and sown, none stays behind',
    state: { pits: board({ 1: 4 }) }, move: 1,
    expect: { pits: { 1: 0, 2: 5, 3: 5, 4: 5, 5: 5, 6: 4 }, captured: 0 } },
  { step: 1, name: 'with 12 or more stones the source pit is skipped',
    state: { pits: board({ 0: 12 }) }, move: 0,
    expect: { pits: { 0: 0, 1: 6, 2: 5, 11: 5 }, captured: 0 } },

  { step: 2, name: 'last stone makes an opponent pit 2 or 3, and the chain goes backwards',
    state: { pits: board({ 4: 3, 6: 1, 7: 1 }) }, move: 4,
    expect: { pits: { 5: 5, 6: 0, 7: 0 }, kazans: [4, 0], captured: 4 } },
  { step: 2, name: 'the chain stops at the first pit that is not 2 or 3',
    state: { pits: board({ 4: 3, 6: 3, 7: 1 }) }, move: 4,
    expect: { pits: { 6: 4, 7: 0 }, kazans: [2, 0], captured: 2 } },

  { step: 3, name: 'a Grand Slam captures nothing: the stones stay on the board',
    state: { pits: zeros({ 5: 6, 6: 1, 7: 1, 8: 1, 9: 1, 10: 1, 11: 1 }) }, move: 5,
    expect: { pits: { 6: 2, 7: 2, 8: 2, 9: 2, 10: 2, 11: 2 }, kazans: [0, 0], captured: 0, isGrandSlam: true } },

  { step: 4, name: 'if the opponent has no stones you must make a move that gives them some',
    state: { pits: zeros({ 0: 1, 5: 3 }) }, expect: { legalMoves: [5] } },
  { step: 4, name: 'if no move can give them stones the game ends and you keep the stones on your side',
    state: { pits: zeros({ 0: 1, 11: 1 }), kazans: [23, 23], currentPlayer: 1 }, move: 11,
    expect: { gameOver: true, winner: 0, kazans: [25, 23] } },
];
