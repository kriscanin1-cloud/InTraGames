// Worked examples of the rules text (rulesSteps in i18n.js). Index `step` refers to rulesSteps. Run by contract.test.js.
// Pits 0..15 belong to player 0 (back row 0..7 from left to right, front row 8..15 from right to left), 16..31 to player 1.
// Pit 12 faces pit 27 (front) and pit 20 (back).
import { QUIET_LIMIT } from './logic.js';

const zeros = (changes) => Array.from({ length: 32 }, (_, i) => changes[i] ?? 0);

export default [
  { step: 0, name: 'the board starts with 4 seeds in every pit of both back rows: 64 seeds',
    state: {}, expect: { legalMoves: [0, 1, 2, 3, 4, 5, 6, 7] } },

  { step: 1, name: 'the seeds of a pit are sown one by one into the next pits; the lap ends in an empty pit',
    state: { pits: zeros({ 3: 4, 20: 2 }) }, move: 3,
    expect: { pits: { 3: 0, 4: 1, 5: 1, 6: 1, 7: 1 }, captured: 0, state: { currentPlayer: 1 } } },
  { step: 1, name: 'a pit with one seed cannot be played',
    state: { pits: zeros({ 3: 1, 5: 2, 20: 2 }) }, expect: { legalMoves: [5] } },

  { step: 2, name: 'if the last seed falls in a pit that has seeds, they are all lifted and sown on',
    state: { pits: zeros({ 3: 2, 5: 1, 20: 2 }) }, move: 3,
    expect: { pits: { 3: 0, 4: 1, 5: 0, 6: 1, 7: 1 }, captured: 0 } },

  { step: 3, name: 'a lap ends in an occupied front pit facing two occupied enemy pits: both are captured and sown from the first pit of the lap',
    state: { pits: zeros({ 10: 2, 12: 1, 27: 3, 20: 2, 16: 2 }) }, move: 10,
    expect: { pits: { 10: 1, 11: 2, 12: 3, 13: 1, 14: 1, 27: 0, 20: 0 }, captured: 5 } },
  { step: 3, name: 'with one of the two facing pits empty nothing is captured, and the seeds are sown on',
    state: { pits: zeros({ 10: 2, 12: 1, 27: 3, 16: 2 }) }, move: 10,
    expect: { pits: { 10: 0, 11: 1, 12: 0, 13: 1, 14: 1, 27: 3 }, captured: 0 } },

  { step: 4, name: 'a player who cannot play (no pit with two seeds) has lost: the last player who can move wins',
    state: { pits: zeros({ 3: 2, 16: 1, 17: 1 }) }, move: 3,
    expect: { gameOver: true, winner: 0 } },

  { step: 5, name: `${QUIET_LIMIT} moves without a capture: a draw (a rule of this app)`,
    state: { pits: zeros({ 3: 2, 19: 2 }), quiet: QUIET_LIMIT - 1 }, move: 3,
    expect: { gameOver: true, winner: 'draw' } },
];
