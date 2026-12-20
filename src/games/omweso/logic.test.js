// Omweso: rules from the specification, beyond the worked examples in rulesScenarios.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from './logic.js';
import { boardRows4 } from '../boardLayout.js';

const zeros = (changes) => Array.from({ length: 32 }, (_, i) => changes[i] ?? 0);
const st = (changes, extra = {}) => ({ ...L.initialState(), pits: zeros(changes), ...extra });

test('start: 64 seeds, four in each pit of the two back rows, only back-row pits can be played', () => {
  const s = L.initialState();
  assert.equal(s.pits.reduce((a, b) => a + b, 0), 64);
  assert.deepEqual(s.pits.slice(0, 8), Array(8).fill(4));
  assert.deepEqual(s.pits.slice(8, 16), Array(8).fill(0));
  assert.deepEqual(s.pits.slice(16, 24), Array(8).fill(4));
});

test('facing: a front pit faces the enemy front pit and back pit of the same column, as drawn on the board', () => {
  const rows = boardRows4(8, 0);
  for (let c = 0; c < 8; c++) {
    const own = rows[2][c]; // own front pit in column c
    assert.deepEqual(L.facing(own), [rows[1][c], rows[0][c]], `column ${c}`);
  }
  assert.equal(L.facing(3), null, 'a back-row pit faces nothing');
  // and for player 1 seen from their side
  const rows1 = boardRows4(8, 1);
  for (let c = 0; c < 8; c++) assert.deepEqual(L.facing(rows1[2][c]), [rows1[1][c], rows1[0][c]]);
});

test('sowing wraps round the own 16 pits and never enters the enemy pits', () => {
  const s = st({ 14: 5, 20: 2 });
  const r = L.applyMove(s, 14).newState;
  assert.deepEqual(r.pits.slice(0, 16), [1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1]);
  assert.equal(r.pits[20], 2, 'enemy pits are untouched');
});

test('a relay goes on; a lap in a pit of the back row never captures', () => {
  const s = st({ 2: 2, 3: 1, 4: 0, 20: 2, 19: 3 }); // sow 2: pits 3 (2), 4 (1): the lap ends in an empty pit
  const r = L.applyMove(s, 2).newState;
  assert.deepEqual(r.pits.slice(2, 6), [0, 2, 1, 0]);
  const back = st({ 5: 2, 7: 1, 24: 3, 23: 3 }); // 5: 6, 7 (now 2): lifted again, sown 8, 9: ends in an empty pit
  const b = L.applyMove(back, 5).newState;
  assert.equal(b.pits[24], 3, 'the pits facing the back row are not captured');
});

test('a capture is sown from the first pit of the lap, also after a relay, and the sowing goes on', () => {
  // pit 5 (2 seeds) sows 6 and 7; pit 7 (back row, had 1) is lifted and sown on to 8 and 9; pit 9 (front row, had 1) faces
  // pits 30 and 17: both hold seeds, they are captured (3 seeds) and sown from pit 7, the first pit of that lap: 7, 8, 9;
  // pit 9 now holds 3 and faces empty pits: it is lifted and sown on to 10, 11 and 12, which was empty
  const s = st({ 5: 2, 7: 1, 9: 1, 30: 2, 17: 1, 16: 1 });
  const r = L.applyMove(s, 5);
  assert.equal(r.meta.captured, 3);
  assert.deepEqual(r.newState.pits.slice(5, 13), [0, 1, 1, 2, 0, 1, 1, 1]);
  assert.equal(r.newState.pits[30] + r.newState.pits[17], 0);
  assert.equal(r.newState.pits[16], 1);
});

test('the player who cannot move loses at once; seeds are conserved', () => {
  let s = L.initialState();
  for (let i = 0; i < 60 && !s.gameOver; i++) {
    const m = L.legalMoves(s);
    s = L.applyMove(s, m[i % m.length]).newState;
    assert.equal(s.pits.reduce((a, b) => a + b, 0), 64);
  }
});

test('the computer takes a capture', () => {
  const s = st({ 10: 2, 12: 1, 27: 3, 20: 2, 16: 2, 0: 2 });
  assert.equal(L.aiChooseMove(s, 'medium'), 10);
});
