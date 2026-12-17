import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateRoomCode, normalizeRoomCode, isValidRoomCode, roomPath, sanitizeName, verifyRemoteMove, canonicalState, moveOf, firebaseNormalize, findStateHazards,
} from './security.js';
import * as mangala from './games/mangala/logic.js';
import * as toguz from './games/toguz-korgool/logic.js';

test('new room codes are 4 symbols from the safe alphabet and do not repeat', () => {
  const seen = new Set();
  for (let i = 0; i < 500; i++) {
    const c = generateRoomCode();
    assert.match(c, /^[A-HJ-NP-Z2-9]{4}$/);
    seen.add(c);
  }
  assert.ok(seen.size > 495);
});

test('normalizeRoomCode accepts lowercase and spaces but rejects anything else', () => {
  assert.equal(normalizeRoomCode(' ab-cd23 '), 'ABCD23');
  assert.equal(normalizeRoomCode('ABC'), '');
  assert.equal(normalizeRoomCode('../x'), '');
  assert.equal(normalizeRoomCode('OIO11O'), ''); // look-alike symbols are not in the alphabet
});

test('roomPath refuses path traversal and malformed ids', () => {
  assert.equal(roomPath('toguz', 'ABCD23'), 'rooms/toguz/ABCD23');
  assert.throws(() => roomPath('toguz', '../ABC'));
  assert.throws(() => roomPath('toguz', 'AB/CD2'));
  assert.throws(() => roomPath('../admin', 'ABCD23'));
  assert.throws(() => roomPath('To guz', 'ABCD23'));
  assert.throws(() => roomPath('toguz', undefined));
});

test('sanitizeName strips control, bidi and zero-width characters and limits length', () => {
  assert.equal(sanitizeName('  Ali ‮ gnirps '), 'Ali gnirps');
  assert.equal(sanitizeName('A​b\u0000c'), 'Abc');
  assert.equal(sanitizeName('x'.repeat(100)).length, 20);
  assert.equal(sanitizeName('<b onclick=x>'), '<b onclick=x>'); // escaping is React's job, content is kept as text
  assert.equal(sanitizeName(null), '');
  assert.equal(Array.from(sanitizeName('😀'.repeat(30))).length, 20);
});

function synced(state, by, pit, seq) { return { ...state, seq, lastMove: { by, pit } }; }

test('verifyRemoteMove accepts a genuine move', () => {
  const s0 = { ...mangala.initialState(), seq: 0 };
  const { newState } = mangala.applyMove(s0, 0);
  assert.deepEqual(verifyRemoteMove(s0, synced(newState, 0, 0, 1), mangala.applyMove), { ok: true });
});

test('verifyRemoteMove accepts a genuine move after Firebase drops null fields', () => {
  const s0 = { ...toguz.initialState(), seq: 0 };
  const { newState } = toguz.applyMove(s0, 3);
  const fromDb = JSON.parse(JSON.stringify(synced(newState, 0, 3, 1)));
  delete fromDb.winner; // null is not stored
  assert.deepEqual(verifyRemoteMove(s0, fromDb, toguz.applyMove), { ok: true });
});

test('verifyRemoteMove rejects forged states', () => {
  const s0 = { ...mangala.initialState(), seq: 0 };
  const { newState } = mangala.applyMove(s0, 0);

  const bonus = synced({ ...newState, kazans: [10, 0] }, 0, 0, 1);
  assert.equal(verifyRemoteMove(s0, bonus, mangala.applyMove).reason, 'state-mismatch');

  const wrongPlayer = synced(newState, 1, 0, 1);
  assert.equal(verifyRemoteMove(s0, wrongPlayer, mangala.applyMove).reason, 'wrong-player');

  const skipped = synced(newState, 0, 0, 2);
  assert.equal(verifyRemoteMove(s0, skipped, mangala.applyMove).reason, 'bad-sequence');

  const illegal = synced(newState, 0, 5, 1); // pit 5 holds 4 stones, but this move was not what produced newState
  assert.equal(verifyRemoteMove(s0, illegal, mangala.applyMove).reason, 'state-mismatch');

  const emptyPit = { ...mangala.initialState(), pits: [0, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4], seq: 0 };
  assert.equal(verifyRemoteMove(emptyPit, synced(newState, 0, 0, 1), mangala.applyMove).ok, false);
});

test('canonicalState ignores sync metadata and null values', () => {
  assert.deepEqual(canonicalState({ a: 1, seq: 3, updatedAt: 99, lastMove: { by: 0, pit: 1 }, winner: null }), { a: 1 });
});

test('codes of 4 to 6 symbols are accepted (older rooms have 6), anything else is not', () => {
  for (const ok of ['ABCD', 'ABCDE', 'ABCDEF']) assert.equal(isValidRoomCode(ok), true, ok);
  for (const bad of ['ABC', 'ABCDEFG', 'ABC0', 'abcd', 'AB CD', '']) assert.equal(isValidRoomCode(bad), false, bad);
  assert.equal(normalizeRoomCode(' ab-cd '), 'ABCD');
  assert.equal(normalizeRoomCode('ab1'), '');
});

test('moveOf reads the new `move` key and the older `pit` key', () => {
  assert.equal(moveOf({ by: 0, move: 305 }), 305);
  assert.equal(moveOf({ by: 0, move: 5, pit: 5 }), 5);
  assert.equal(moveOf({ by: 0, pit: 7 }), 7);
  assert.equal(moveOf(undefined), undefined);
});

test('verifyRemoteMove accepts lastMove with `move` (board games, moves above 99)', () => {
  const applyMove = (state, move) => ({ newState: { ...state, cells: state.cells.map((c, i) => (i === move % 10 ? 1 : c)), currentPlayer: 1 - state.currentPlayer }, meta: {} });
  const prev = { cells: [0, 0, 0], currentPlayer: 0, gameOver: false, seq: 4 };
  const { newState } = applyMove(prev, 102);
  assert.equal(verifyRemoteMove(prev, { ...newState, seq: 5, lastMove: { by: 0, move: 102 } }, applyMove).ok, true);
});

test('firebaseNormalize reproduces what Realtime Database does to a state', () => {
  // nulls and empty containers vanish
  assert.deepEqual(firebaseNormalize({ a: 1, b: null, c: [], d: {} }), { a: 1 });
  // a dense array survives as an array
  assert.deepEqual(firebaseNormalize({ pits: [0, 3, 0] }), { pits: [0, 3, 0] });
  // an array with a null cell loses the cell: that is the board-game trap
  assert.deepEqual(firebaseNormalize({ cells: [1, null, 2] }), { cells: [1, null, 2] }); // mostly dense: comes back with a hole
  assert.notDeepEqual(firebaseNormalize({ cells: [null, null, null, 1] }), { cells: [null, null, null, 1] });
  // keys come back sorted
  assert.deepEqual(Object.keys(firebaseNormalize({ z: 1, a: 2 })), ['a', 'z']);
});

test('findStateHazards flags what a board-game state must not contain', () => {
  assert.deepEqual(findStateHazards({ pits: [0, 1], winner: null, currentPlayer: 0 }), []); // top-level null is fine
  assert.deepEqual(findStateHazards({ board: [[0, 1], [2, 0]] }), []);
  assert.equal(findStateHazards({ board: [null, 1] }).length, 1);       // empty cell written as null
  assert.equal(findStateHazards({ captured: [] }).length, 1);            // empty list
  assert.equal(findStateHazards({ meta: { x: undefined } }).length, 1);
  assert.equal(findStateHazards({ n: NaN }).length, 1);
});
