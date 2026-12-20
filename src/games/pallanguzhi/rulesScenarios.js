// Worked examples of the rules text (rulesSteps in i18n.js), replayed against logic.js by npm test and drawn in the
// rules dialog (rulesVisuals.js). Pits 0..6 are player 0's (left to right), 7..13 player 1's; sowing runs 0, 1, ... 13, 0, ...
const zeros = (changes) => Array.from({ length: 14 }, (_, i) => changes[i] ?? 0);

export default [
  { step: 0, name: 'the board starts with 6 seeds in each of the 14 pits and nothing won',
    state: {}, expect: { legalMoves: [0, 1, 2, 3, 4, 5, 6], kazans: [0, 0] } },

  { step: 1, name: 'two seeds from pit 0 go into pits 1 and 2; the next two pits are empty, so the turn ends with nothing taken',
    state: { pits: zeros({ 0: 2, 12: 1 }), kazans: [0, 0] }, move: 0,
    expect: { pits: { 0: 0, 1: 1, 2: 1 }, kazans: [0, 0], currentPlayer: 1 } },

  { step: 2, name: 'the last seed is followed by pit 4 with seeds: lift them and sow on into pits 5 and 6',
    state: { pits: zeros({ 0: 3, 4: 2, 9: 1 }), kazans: [0, 0] }, move: 0,
    expect: { pits: { 0: 0, 1: 1, 2: 1, 3: 1, 4: 0, 5: 1, 6: 1 }, kazans: [0, 0], currentPlayer: 1 } },

  { step: 3, name: 'the last seed lands in pit 2, pit 3 is empty and pit 4 has three seeds: take them',
    state: { pits: zeros({ 0: 2, 4: 3, 10: 1 }), kazans: [0, 0] }, move: 0,
    expect: { pits: { 1: 1, 2: 1, 4: 0 }, kazans: [3, 0], captured: 3, currentPlayer: 1 } },

  { step: 4, name: 'a seed from pit 5 makes pit 8 hold four: they go to its owner, Player 2, not to the player who moved',
    state: { pits: zeros({ 5: 3, 8: 3, 12: 1 }), kazans: [0, 0] }, move: 5,
    expect: { pits: { 5: 0, 6: 1, 7: 1, 8: 0 }, kazans: [0, 4], captured: 0, currentPlayer: 1 } },

  { step: 5, name: 'Player 2 has no seeds left: Player 1 keeps the rest and wins 43 to 41',
    state: { pits: zeros({ 3: 1, 4: 1 }), kazans: [41, 41] }, move: 3,
    expect: { gameOver: true, winner: 0, kazans: [43, 41] } },
  { step: 5, name: 'fifty moves each without a seed won also end the game, each side keeping its own seeds',
    state: { pits: zeros({ 0: 1, 10: 2 }), kazans: [40, 41], quiet: 99 }, move: 0,
    expect: { gameOver: true, winner: 1, kazans: [41, 43] } },
];
