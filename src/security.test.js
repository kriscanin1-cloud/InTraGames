import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateRoomCode, normalizeRoomCode, isValidRoomCode, roomPath, sanitizeName, verifyRemoteMove, canonicalState,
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
