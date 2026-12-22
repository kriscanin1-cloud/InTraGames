import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from './logic.js';
import { COLS, squareAt, POSITION } from './layout.js';
import { takeBack } from '../../undo.js';

const LETTERS = 'abcdefghi';
const sq = (name) => (4 - Number(name[1])) * COLS + LETTERS.indexOf(name[0]);
// a position from square names: 'i3' one piece, 'a2*3' a stack of three, 'a2/2' a piece that has been in the enemy home row, '/9' asleep
const pos = (light, dark, pend = [0, 0, 0, 0, 0], extra = {}) => {
  const s = { ...L.initialState(), cnt: Array(36).fill(0), who: Array(36).fill(0), lvl: Array(36).fill(0), pend, owe: 0, ...extra };
  [[1, light], [2, dark]].forEach(([w, text]) => (text ?? '').split(' ').filter(Boolean).forEach((tok) => {
    const [head, lvl = '0'] = tok.split('/');
    const [name, count = '1'] = head.split('*');
    s.cnt[sq(name)] = Number(count); s.who[sq(name)] = w; s.lvl[sq(name)] = Number(lvl);
  }));
  return s;
};
const ROW4_ASLEEP = [...LETTERS].map((c) => `${c}4/9`).join(' ');
const ONE = [1, 0, 0, 0, 0], TWO = [0, 1, 0, 0, 0], THREE = [0, 0, 1, 0, 0], FOUR = [0, 0, 0, 1, 0], SIX = [0, 0, 0, 0, 1];
const step = (a, b) => L.encodeStep(sq(a), sq(b));
const moves = (s) => L.legalMoves(s);
const sorted = (a) => [...a].sort((x, y) => x - y);

test('the route: nine squares per row, a row to the right and the next to the left, mirrored for Dark', () => {
  assert.equal(squareAt(0, 0), sq('a1'));
  assert.equal(squareAt(0, 8), sq('i1'));
  assert.equal(squareAt(0, 9), sq('i2'));
  assert.equal(squareAt(0, 17), sq('a2'));
  assert.equal(squareAt(0, 18), sq('a3'));
  assert.equal(squareAt(0, 26), sq('i3'));
  assert.equal(squareAt(0, 27), sq('i4'));
  assert.equal(squareAt(0, 35), sq('a4'));
  assert.equal(squareAt(1, 0), sq('i4'));
  assert.equal(squareAt(1, 8), sq('a4'));
  assert.equal(squareAt(1, 9), sq('a3'));
  assert.equal(squareAt(1, 26), sq('a2'));
  assert.equal(squareAt(1, 27), sq('a1'));
  for (const p of [0, 1]) assert.equal(new Set(POSITION[p]).size, 36, 'every square is on the route of both players');
});

test('the start: nine sleeping pieces on each home row; the first move is a throw with five outcomes weighted 1 4 6 4 1', () => {
  const s = L.initialState();
  assert.deepEqual(L.scores(s), [9, 9]);
  assert.deepEqual(L.chance(s), { base: 20, weights: [1, 4, 6, 4, 1] });
  assert.deepEqual(L.legalMoves(s), [20, 21, 22, 23, 24]);
  const p = L.pieces(s);
  assert.equal(p[sq('e1')], 10, 'a sleeping Light piece');
  assert.equal(p[sq('e4')], 11, 'a sleeping Dark piece');
  assert.equal(p[sq('e2')], 0);
  assert.deepEqual(L.checkInvariants(s), []);
});

test('the throws: 1 4 and 6 give another throw, 2 and 3 end the throwing; the values are 6 1 2 3 4 for 0-4 white sides', () => {
  const again = [[0, 6, true], [1, 1, true], [2, 2, false], [3, 3, false], [4, 4, true]];
  for (const [k, v, more] of again) {
    const r = L.applyMove({ ...pos('e2', 'a4'), owe: 1 }, L.THROW + k);
    assert.equal(r.meta.thrown, v, `k=${k}`);
    assert.equal(Boolean(r.newState.owe), more, `k=${k} throws again`);
    assert.equal(r.meta.extraTurn, more);
    assert.equal(r.newState.pend[L.VALUES.indexOf(v)], 1);
  }
  // throws pile up until a 2 or a 3
  let s = { ...pos('e2', 'a4'), owe: 1 };
  s = L.applyMove(s, L.THROW).newState;      // 6
  s = L.applyMove(s, L.THROW + 4).newState;  // 4
  s = L.applyMove(s, L.THROW + 3).newState;  // 3: the end
  assert.deepEqual(s.pend, [0, 0, 1, 1, 1]);
  assert.equal(s.owe, 0);
  assert.equal(s.currentPlayer, 0);
});

test('a sleeping piece wakes only with a 1: the front one steps a square; while some sleep, a 1 cannot move an awake piece', () => {
  const start = { ...L.initialState(), pend: ONE, owe: 0 };
  assert.deepEqual(moves(start), [step('i1', 'i2')]);
  const r = L.applyMove(start, step('i1', 'i2'));
  assert.equal(r.newState.cnt[sq('i2')], 1);
  assert.equal(r.newState.lvl[sq('i2')], 0, 'awake');
  assert.equal(r.meta.woke, true);
  assert.equal(r.newState.currentPlayer, 1);
  // any other throw: nothing can be moved, so the throw is lost and the turn passes
  const two = { ...L.initialState(), owe: 1 };
  const t = L.applyMove(two, L.THROW + 2);
  assert.equal(t.meta.noMove, 1);
  assert.equal(t.newState.currentPlayer, 1);
  assert.equal(t.newState.owe, 1);
  // a 1 with sleeping pieces left must wake one, an awake piece is not moved with it
  const s = pos('e2 h1/9', 'a4', ONE);
  assert.deepEqual(moves(s), [step('h1', 'i1')]);
});

test('an awake piece moves exactly the throw, a piece in the home row too', () => {
  assert.deepEqual(moves(pos('e2', 'a4', THREE)), [step('e2', 'b2')]);
  assert.deepEqual(moves(pos('c1', 'a4', FOUR)), [step('c1', 'g1')]);
  assert.deepEqual(moves(pos('g1', 'a4', FOUR)), [step('g1', 'h2')].map(() => L.encodeStep(sq('g1'), squareAt(0, 6 + 4))));
});

test('several throws are used one by one, in any order, and the turn passes when the last one is used', () => {
  const s = pos('e2 g1', 'a4', [0, 1, 1, 0, 0]);
  assert.deepEqual(sorted(moves(s)), sorted([step('e2', 'c2'), step('e2', 'b2'), step('g1', 'i1'), step('g1', 'i2')]));
  const r = L.applyMove(s, step('g1', 'i1')); // the 2 is used; the 3 is still to play
  assert.equal(r.newState.currentPlayer, 0);
  assert.deepEqual(r.newState.pend, [0, 0, 1, 0, 0]);
  assert.deepEqual(sorted(moves(r.newState)), sorted([step('e2', 'b2'), step('i1', 'g2')]));
  const end = L.applyMove(r.newState, step('e2', 'b2'));
  assert.equal(end.newState.currentPlayer, 1);
  assert.equal(end.newState.owe, 1);
});

test('at the end of the third row: round the middle rows again, or into the enemy home row (once)', () => {
  const s = pos('i3', 'a4/9', ONE);
  assert.deepEqual(sorted(moves(s)), sorted([step('i3', 'i2'), step('i3', 'i4')]));
  // no enemy piece left on that row: only the middle rows
  assert.deepEqual(moves(pos('i3', 'e3', ONE)), [step('i3', 'i2')]);
  // a piece that has been there before may not enter again
  assert.deepEqual(moves(pos('i3/2', 'a4/9', ONE)), [step('i3', 'i2')]);
  // a throw that passes the end carries on into the row
  assert.deepEqual(sorted(moves(pos('h3', 'a4/9', THREE))), sorted([step('h3', 'h4'), step('h3', 'h2')]));
});

test('the enemy home row: a piece there only moves when its owner has no piece on his own home row (or one stack that no 1 divides), and goes on to the third row', () => {
  assert.deepEqual(moves(pos('c4/2 d1', 'a3', ONE)), [step('d1', 'e1')]);
  assert.deepEqual(moves(pos('c4/2', 'a3', ONE)), [step('c4', 'b4')]);
  assert.deepEqual(moves(pos('a4/2', 'e3', ONE)), [step('a4', 'a3')], 'the last square leads to the start of the third row');
  // Lane: pieces of one side may be united anywhere, in this row too
  assert.deepEqual(sorted(moves(pos('c4/2 b4/2', 'e3', ONE))), sorted([step('b4', 'a4'), step('c4', 'b4')]));
  const u = L.applyMove(pos('i3 h4/2', 'a4/9', TWO), step('i3', 'h4'));
  assert.equal(u.newState.cnt[sq('h4')], 2);
  // a stack that leaves the row comes into a row it has been in: one piece is left
  assert.equal(L.applyMove(pos('a4*2/2', 'e3', TWO), step('a4', 'b3')).newState.cnt[sq('b3')], 1);
  // Lane: only one stack at home and no 1 to divide it: the piece in the enemy row may go on
  assert.ok(moves(pos('c4/2 d1*2', 'e3', TWO)).includes(step('c4', 'a4')));
  assert.equal(moves(pos('c4/2 d1*2', 'e3', [1, 1, 0, 0, 0])).includes(step('c4', 'a4')), false, 'a 1 could divide the stack');
  assert.equal(moves(pos('c4/2 d1*2 f1', 'e3', TWO)).includes(step('c4', 'a4')), false, 'a single piece is at home too');
  assert.equal(moves(pos('c4/2 d1*2 f1*2', 'e3', TWO)).includes(step('c4', 'a4')), false, 'two stacks are at home');
});

test('a piece never comes back to its own home row: the middle rows turn round on themselves', () => {
  const s = pos('a2/1', 'e3', ONE); // the end of the second row leads to the third row
  assert.deepEqual(moves(s), [step('a2', 'a3')]);
  const r = L.applyMove(pos('i3/1', 'e3', TWO), step('i3', 'h2'));
  assert.equal(r.newState.who[sq('h2')], 1);
  assert.equal(L.pieces(r.newState)[sq('i1')], 0);
});

test('landing on an enemy piece or stack takes all of it off the board; a sleeping enemy piece in its row too', () => {
  const r = L.applyMove(pos('e2', 'c2*2', TWO), step('e2', 'c2'));
  assert.equal(r.meta.captured, 2);
  assert.deepEqual(L.scores(r.newState), [1, 0]);
  const s = pos('i3', ROW4_ASLEEP, ONE);
  const c = L.applyMove(s, step('i3', 'i4'));
  assert.equal(c.meta.captured, 1);
  assert.deepEqual(L.scores(c.newState), [1, 8]);
});

test('stacks: landing on your own piece makes one, it moves together, a 1 splits one piece off', () => {
  const r = L.applyMove(pos('e2 c2', 'a4', TWO), step('e2', 'c2'));
  assert.equal(r.newState.cnt[sq('c2')], 2);
  assert.equal(r.meta.stacked, true);
  assert.equal(L.pieceText(r.newState)[sq('c2')], '2');
  // the stack moves with a 2 as one
  const t = L.applyMove(pos('e2*2', 'a4', TWO), step('e2', 'c2'));
  assert.equal(t.newState.cnt[sq('c2')], 2);
  assert.equal(t.newState.cnt[sq('e2')], 0);
  // with a 1 only one piece leaves the stack
  const u = L.applyMove(pos('e2*2', 'a4', ONE), step('e2', 'd2'));
  assert.equal(u.newState.cnt[sq('e2')], 1);
  assert.equal(u.newState.cnt[sq('d2')], 1);
  assert.equal(u.meta.split, true);
});

test('a stack that goes into a row it has been in is reduced to one piece; the player may pass when every move would do that', () => {
  const s = pos('i3*3', 'e3', TWO);
  assert.deepEqual(sorted(moves(s)), sorted([step('i3', 'h2'), L.SKIP]));
  const r = L.applyMove(s, step('i3', 'h2'));
  assert.equal(r.newState.cnt[sq('h2')], 1);
  assert.equal(r.meta.reduced, 2);
  assert.deepEqual(L.scores(r.newState), [1, 1]);
  const k = L.applyMove(s, L.SKIP);
  assert.equal(k.newState.currentPlayer, 1);
  assert.equal(k.newState.cnt[sq('i3')], 3);
  // a stack that goes on into a new row is not reduced
  const n = L.applyMove(pos('b2*3', 'e3', FOUR), step('b2', 'c3'));
  assert.equal(n.newState.cnt[sq('c3')], 3);
  // and a stack with another way (into the enemy row) may choose it: nothing to decline
  assert.equal(moves(pos('i3*3', 'a4', TWO)).includes(L.SKIP), false);
});

test('a throw that cannot be used is lost: the rest of the turn passes when no throw left can be played', () => {
  // the piece on c4 stays put while d1 is at home; the 6 can only be played by d1 (square d1 + 6 is in the second row)
  const w = pos('c4/2 d1', 'a3', SIX);
  assert.deepEqual(moves(w), [L.encodeStep(sq('d1'), squareAt(0, 3 + 6))]);
  const done = L.applyMove(w, moves(w)[0]);
  assert.equal(done.newState.currentPlayer, 1);
  assert.equal(done.newState.owe, 1);
  assert.deepEqual(done.newState.pend, [0, 0, 0, 0, 0]);
});

test('losing the last piece loses the game; the game is a draw when the 2000-move limit is reached with equal pieces', () => {
  const r = L.applyMove(pos('e2', 'c2', TWO), step('e2', 'c2'));
  assert.equal(r.newState.gameOver, true);
  assert.equal(r.newState.winner, 0);
  assert.deepEqual(L.legalMoves(r.newState), []);
  const late = L.applyMove({ ...pos('e2 a1', 'c3 a4', TWO), plies: L.PLY_LIMIT - 1 }, step('e2', 'c2'));
  assert.equal(late.newState.gameOver, true);
  assert.equal(late.newState.winner, 'draw');
  const more = L.applyMove({ ...pos('e2 a1 b1', 'c3 a4', TWO), plies: L.PLY_LIMIT - 1 }, step('e2', 'c2'));
  assert.equal(more.newState.winner, 0);
});

test('the dice view shows the sticks, the throw and the throws still to play', () => {
  let s = { ...pos('e2', 'a4'), owe: 1 };
  s = L.applyMove(s, L.THROW + 3).newState; // 3 white sides: counts 3
  const v = L.diceView(s);
  assert.deepEqual(v.faces, [true, true, true, false]);
  assert.equal(v.value, 3);
  assert.equal(v.shape, 'stick');
  assert.deepEqual(v.pending, [3]);
  assert.equal(L.diceView(L.initialState()).value, -1);
});

test('random games end well inside the limit, keep their invariants, and never offer a move that fails', () => {
  let seed = 7;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
  let longest = 0;
  for (let g = 0; g < 40; g++) {
    let s = L.initialState();
    let n = 0;
    while (!s.gameOver) {
      const m = L.legalMoves(s);
      assert.ok(m.length > 0, 'a game that is not over always has a move');
      const r = L.applyMove(s, m[Math.floor(rnd() * m.length)]);
      assert.equal(r.meta.illegal, undefined);
      s = r.newState;
      assert.deepEqual(L.checkInvariants(s), []);
      n++;
    }
    longest = Math.max(longest, n);
    assert.ok(s.plies <= L.PLY_LIMIT);
  }
  assert.ok(longest < L.PLY_LIMIT);
});

test('take back (against the computer): one move at a time, back to just before it, with the throws of the turn kept', () => {
  const rules = { initialState: L.initialState, applyMove: L.applyMove, chance: L.chance };
  let s = L.initialState();
  const log = [];
  const play = (m) => { s = L.applyMove(s, m).newState; log.push(m); };
  play(L.THROW + 1);  // one white side: a 1, and another throw
  play(L.THROW + 3);  // three white sides: a 3, the throwing ends
  assert.deepEqual(s.pend, [1, 0, 1, 0, 0]);
  play(step('i1', 'i2')); // the 1 wakes the front piece; the 3 is still to play
  assert.equal(s.currentPlayer, 0);
  assert.deepEqual(s.pend, [0, 0, 1, 0, 0]);
  play(step('i2', 'f2')); // and the 3 is used
  assert.equal(s.currentPlayer, 1);
  const back = takeBack(rules, log, 0);
  assert.equal(back.length, 3, 'only the 3 goes back; the throws and the 1 stay');
  assert.deepEqual(back.state.pend, [0, 0, 1, 0, 0]);
  const again = takeBack(rules, log.slice(0, 3), 0);
  assert.equal(again.length, 2, 'then the 1 goes back, the two throws stay');
  assert.deepEqual(again.state.pend, [1, 0, 1, 0, 0]);
  assert.equal(takeBack(rules, log.slice(0, 2), 0), null, 'a throw is never taken back');
});

test('the computer takes a capture when it can', () => {
  const s = pos('e2 a1', 'c2 a4', TWO);
  assert.equal(L.aiChooseMove(s, 3, () => 0.5), step('e2', 'c2'));
});
