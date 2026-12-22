import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateRoomCode, normalizeRoomCode, isValidRoomCode, roomPath, sanitizeName, verifySyncedState, syncedAfter, movesOf, canonicalState, moveOf, firebaseNormalize, findStateHazards, MAX_LOG,
} from './security.js';
import * as mangala from './games/mangala/logic.js';
import * as toguz from './games/toguz-korgool/logic.js';
import * as oware from './games/oware/logic.js';
import * as fanorona from './games/fanorona/logic.js';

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

const rulesOf = (g) => ({ initialState: g.initialState, applyMove: g.applyMove });
function play(game, moves) {
  const rules = rulesOf(game);
  let known = verifySyncedState({ ...game.initialState(), seq: 0 }, rules).verified;
  let state = null;
  for (const m of moves) { state = syncedAfter(known, m, rules); known = verifySyncedState(state, rules, known).verified; }
  return { state, known };
}
const fromDb = (s) => firebaseNormalize(s);

test('a genuine game passes, also after Firebase drops nulls and sorts keys', () => {
  const { state } = play(toguz, [3, 12, 5]);
  assert.equal(verifySyncedState(fromDb(state), rulesOf(toguz)).ok, true);
  assert.equal(state.seq, 3);
  assert.deepEqual(state.moves, [3, 12, 5]);
  assert.deepEqual(state.lastMove, { by: 0, move: 5 });
});

test('several moves arriving at once are all checked (no gap is taken on trust)', () => {
  const { known } = play(mangala, [0]);
  const honest = play(mangala, [0, 6, 1]).state;
  assert.equal(verifySyncedState(honest, rulesOf(mangala), known).ok, true);
  // a cheater writes two states quickly so the other side only sees the second: the forged first move is still caught
  const forged = { ...honest, moves: [0, 9, 1] };
  assert.equal(verifySyncedState(forged, rulesOf(mangala), known).ok, false);
});

test('forged states are rejected', () => {
  const rules = rulesOf(mangala);
  const { state } = play(mangala, [0]);
  assert.equal(verifySyncedState({ ...state, kazans: [10, 0] }, rules).reason, 'state-mismatch');
  assert.equal(verifySyncedState({ ...state, lastMove: { by: 1, move: 0 } }, rules).reason, 'wrong-player');
  assert.equal(verifySyncedState({ ...state, lastMove: { by: 0, move: 2 } }, rules).reason, 'wrong-player');
  assert.equal(verifySyncedState({ ...state, seq: 2 }, rules).reason, 'bad-sequence');
  assert.equal(verifySyncedState({ ...state, moves: [7], seq: 1 }, rules).reason, 'illegal-move'); // the opponent's pit
  assert.equal(verifySyncedState({ ...state, moves: ['0'] }, rules).reason, 'bad-log');
  assert.equal(verifySyncedState({ ...state, moves: undefined }, rules).reason, 'bad-sequence'); // log removed
});

test('a room cannot start from a rigged position', () => {
  const rigged = { ...toguz.initialState(), kazans: [40, 0], seq: 0 };
  assert.equal(verifySyncedState(rigged, rulesOf(toguz)).reason, 'state-mismatch');
  assert.equal(verifySyncedState({ ...toguz.initialState(), seq: 0 }, rulesOf(toguz)).ok, true);
});

test('the log gives the history: one meta per move, saying who moved', () => {
  const { known } = play(toguz, [3, 12, 5]);
  assert.deepEqual(known.metas.map((m) => m.player), [0, 1, 0]);
  assert.deepEqual(known.metas.map((m) => m.pitIdx), [3, 12, 5]);
});

test('an undone write of our own (a shorter log) is re-checked from the start', () => {
  const { known } = play(oware, [2, 8]);
  const earlier = play(oware, [2]).state;
  assert.equal(verifySyncedState(earlier, rulesOf(oware), known).ok, true);
});

test('canonicalState ignores sync metadata and null values', () => {
  assert.deepEqual(canonicalState({ a: 1, seq: 3, updatedAt: 99, lastMove: { by: 0, pit: 1 }, moves: [1], winner: null }), { a: 1 });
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

test('movesOf reads a log, also one Firebase turned into an object, and rejects anything else', () => {
  assert.deepEqual(movesOf({ moves: [3, 305] }), [3, 305]);
  assert.deepEqual(movesOf({}), []);
  assert.deepEqual(movesOf({ moves: { 1: 9, 0: 4 } }), [4, 9]);
  assert.equal(movesOf({ moves: [1, -2] }), null);
  assert.equal(movesOf({ moves: 'x' }), null);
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

test('Fanorona: a capture sequence is checked step by step, and its state cannot be forged', () => {
  const rules = rulesOf(fanorona);
  const opening = [4217, 683, 2010, 3003]; // White ends in the middle of a capture sequence
  const { state, known } = play(fanorona, opening);
  assert.ok(state.chain, 'White is in the middle of a sequence');
  assert.equal(verifySyncedState(fromDb(state), rules).ok, true);
  // stopping is a genuine move
  const stopped = syncedAfter(known, fanorona.STOP_MOVE, rules);
  assert.equal(verifySyncedState(fromDb(stopped), rules).ok, true);
  assert.equal(stopped.currentPlayer, 1);

  // "stop" when no sequence is going on
  const early = { ...play(fanorona, [4217]).state };
  assert.equal(verifySyncedState({ ...early, moves: [4217, fanorona.STOP_MOVE], seq: 2, lastMove: { by: 1, move: fanorona.STOP_MOVE } }, rules).reason, 'illegal-move');
  // another piece moves in the middle of the sequence
  const other = fanorona.legalMoves(fanorona.initialState())[0];
  assert.equal(verifySyncedState({ ...state, moves: [...opening, other], seq: 5, lastMove: { by: 0, move: other } }, rules).reason, 'illegal-move');
  // the state claims the sequence is over (the turn handed over) or has a different path
  assert.equal(verifySyncedState({ ...state, chain: null, currentPlayer: 1 }, rules).reason, 'state-mismatch');
  assert.equal(verifySyncedState({ ...state, chain: { ...state.chain, visited: [state.chain.at] } }, rules).reason, 'state-mismatch');
  assert.equal(verifySyncedState({ ...state, board: state.board.map((v) => (v === 2 ? 0 : v)) }, rules).reason, 'state-mismatch');
});

test('an oversized move log is refused before any work is done on it', () => {
  const rules = rulesOf(toguz);
  assert.equal(verifySyncedState({ ...toguz.initialState(), seq: MAX_LOG + 1, moves: Array(MAX_LOG + 1).fill(0) }, rules).reason, 'bad-log');
  const huge = {};
  for (let i = 0; i < 300000; i++) huge[i] = 0;
  const t = Date.now();
  assert.equal(verifySyncedState({ ...toguz.initialState(), seq: 300000, moves: huge }, rules).reason, 'bad-log');
  assert.ok(Date.now() - t < 500, 'rejected quickly');
});

/* ---- chess clocks: every move carries the server's time (src/online/clock.js) ---- */

test('a game with a clock must carry one server time per move, in order, none before the start', () => {
  const rules = rulesOf(toguz);
  const T = 1_800_000_000_000;
  let known = verifySyncedState({ ...toguz.initialState(), seq: 0 }, rules, null, null, { start: T }).verified;
  let stamps = [];
  const written = [];
  for (const [i, m] of [3, 12, 5].entries()) {
    stamps = [...stamps, T + 1000 * (i + 1)];
    const next = { ...syncedAfter(known, m, rules, 0, stamps.slice(0, -1)), stamps };
    next.updatedAt = stamps.at(-1);
    const check = verifySyncedState(fromDb(next), rules, known, null, { start: T });
    assert.equal(check.ok, true, `move ${i + 1}: ${check.reason}`);
    known = check.verified;
    written.push(next);
  }
  assert.deepEqual(known.stamps, [T + 1000, T + 2000, T + 3000]);
  const last = written.at(-1);
  const bad = (stampsOf) => verifySyncedState(fromDb({ ...last, stamps: stampsOf }), rules, null, null, { start: T });
  assert.equal(bad(undefined).reason, 'bad-clock', 'no stamps at all');
  assert.equal(bad([T + 1000, T + 2000]).reason, 'bad-clock', 'a stamp missing');
  assert.equal(bad([T + 1000, T + 2000, T + 3000, T + 4000]).reason, 'bad-clock', 'a stamp too many');
  assert.equal(bad([T + 1000, T + 3000, T + 2000]).reason, 'bad-clock', 'time going back');
  assert.equal(bad([T - 5, T + 2000, T + 3000]).reason, 'bad-clock', 'a move before the game began');
  assert.equal(bad([T + 1000, 'x', T + 3000]).reason, 'bad-clock', 'not a number');
  assert.equal(verifySyncedState(fromDb(last), rules, null, null, {}).reason, 'bad-clock', 'the start of the game is not known');
  assert.equal(bad([T + 1000, T + 2000, T + 3000]).ok, true);
  // a game without a clock (local, saved) is not asked for stamps, and stamps are not part of the game's position
  assert.equal(verifySyncedState(fromDb(last), rules).ok, true);
  assert.equal(verifySyncedState(fromDb({ ...last, stamps: undefined }), rules).ok, true);
});

test('syncedAfter adds the placeholder for the server\'s time, only when asked to', () => {
  const rules = rulesOf(toguz);
  const known = verifySyncedState({ ...toguz.initialState(), seq: 0 }, rules).verified;
  const plain = syncedAfter(known, 3, rules, 123);
  assert.equal(plain.updatedAt, 123);
  assert.equal('stamps' in plain, false);
  const clocked = syncedAfter(known, 3, rules, 123, []);
  assert.deepEqual(clocked.stamps, [{ '.sv': 'timestamp' }]);
  assert.deepEqual(clocked.updatedAt, { '.sv': 'timestamp' });
});
