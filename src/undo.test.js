import test from 'node:test';
import assert from 'node:assert/strict';
import { takeBack } from './undo.js';
import * as mangala from './games/mangala/logic.js';
import * as nmm from './games/nine-mens-morris/logic.js';

/** Plays `n` moves from the start, always the first legal move. Returns the log. */
function play(logic, n, moves = []) {
  let state = logic.initialState();
  for (const m of moves) state = logic.applyMove(state, m).newState;
  const log = [...moves];
  while (log.length < n && !state.gameOver) {
    const m = logic.legalMoves(state)[0];
    log.push(m);
    state = logic.applyMove(state, m).newState;
  }
  return log;
}
const seatsOf = (logic, log) => {
  let s = logic.initialState();
  return log.map((m) => { const p = s.currentPlayer; s = logic.applyMove(s, m).newState; return p; });
};

test('nothing to take back before the person has moved', () => {
  assert.equal(takeBack(mangala, [], 0), null);
});

test('after the person\'s move and the computer\'s reply, both go', () => {
  const log = play(mangala, 6);
  const who = seatsOf(mangala, log);
  const r = takeBack(mangala, log, 0);
  assert.ok(r);
  // what is left ends with the computer's move, or is empty, and the person is to move again
  assert.equal(r.state.currentPlayer, 0);
  assert.ok(r.length < log.length);
  assert.equal(r.metas.length, r.length);
  assert.ok(who.slice(r.length).includes(0));
});

test('before the computer has answered, only the person\'s move goes', () => {
  const log = play(mangala, 1);
  const r = takeBack(mangala, log, 0);
  assert.equal(r.length, 0);
  assert.deepEqual(r.state, mangala.initialState());
});

test('the person playing the second side never loses the computer\'s opening move', () => {
  let log = play(mangala, 1); // the computer (seat 0) opens
  assert.equal(takeBack(mangala, log, 1), null);
  log = play(mangala, 3);
  const r = takeBack(mangala, log, 1);
  assert.ok(r && r.length >= 1);
  assert.equal(r.state.currentPlayer, 1);
});

test('a turn of several moves in a row (a mill, then a removal) goes back as one', () => {
  // find a log in nine men's morris where one player moves twice in a row
  let found = null;
  for (let seed = 1; seed < 200 && !found; seed++) {
    let s = nmm.initialState();
    let x = seed;
    const log = [];
    for (let k = 0; k < 40 && !s.gameOver; k++) {
      x = (x * 1103515245 + 12345) % 2147483648;
      const legal = nmm.legalMoves(s);
      const m = legal[x % legal.length];
      const before = s.currentPlayer;
      s = nmm.applyMove(s, m).newState;
      log.push(m);
      if (log.length > 2 && s.currentPlayer === before && !s.gameOver) { found = { log: [...log], seat: before }; break; }
    }
  }
  assert.ok(found, 'a double move exists in the sample');
  // the person closed the mill (first move of the turn); finish the turn with the removal, then let the computer answer
  let s = nmm.initialState();
  for (const m of found.log) s = nmm.applyMove(s, m).newState;
  const turnStart = found.log.length - 1;
  const log = [...found.log];
  for (let k = 0; k < 2; k++) { const m = nmm.legalMoves(s)[0]; log.push(m); s = nmm.applyMove(s, m).newState; }
  const r = takeBack(nmm, log, found.seat);
  assert.ok(r);
  assert.equal(r.length, turnStart); // the mill move and the removal go together, with the reply
  assert.equal(r.state.currentPlayer, found.seat);
});

test('a finished game cannot be taken back (its result is already in the statistics)', () => {
  let s = mangala.initialState();
  const log = [];
  while (!s.gameOver && log.length < 2000) {
    const m = mangala.legalMoves(s)[0];
    log.push(m);
    s = mangala.applyMove(s, m).newState;
  }
  assert.ok(s.gameOver);
  assert.equal(takeBack(mangala, log, 0), null);
});

test('a log that does not replay is refused', () => {
  assert.equal(takeBack(mangala, [0, 999], 0), null);
});
