import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from './logic.js';
import { COLS, CASTLE, squareAt, POSITION, nextPos } from './layout.js';
import { takeBack } from '../../undo.js';

const LETTERS = 'abcdefghijklmno';
const sq = (name) => (3 - Number(name[1])) * COLS + LETTERS.indexOf(name[0]);
// a position from square names: 'e1' an awake soldier, 'e1/s' a sleeping one
const pos = (light, dark, pend = [0, 0, 0, 0], king = ['h2', 0], extra = {}) => {
  const s = { ...L.initialState(), b: Array(45).fill(0), pend, owe: 0, dice: [0, 0, 0], king: sq(king[0]), kown: king[1], ...extra };
  [[1, light], [2, dark]].forEach(([w, text]) => (text ?? '').split(' ').filter(Boolean).forEach((tok) => {
    const [name, flag] = tok.split('/');
    s.b[sq(name)] = w + (flag === 's' ? 2 : 0);
  }));
  return s;
};
const X = [1, 0, 0, 0], II = [0, 1, 0, 0], III = [0, 0, 1, 0], IV = [0, 0, 0, 1];
const step = (a, b) => L.encodeStep(sq(a), sq(b));
const moves = (s) => L.legalMoves(s);
const sorted = (a) => [...a].sort((x, y) => x - y);

test('the road: home row to the right, middle row to the left, enemy row to the right, then the middle row again; Dark the same from the other side', () => {
  assert.equal(squareAt(0, 0), sq('a1'));
  assert.equal(squareAt(0, 14), sq('o1'));
  assert.equal(squareAt(0, 15), sq('o2'));
  assert.equal(squareAt(0, 29), sq('a2'));
  assert.equal(squareAt(0, 30), sq('a3'));
  assert.equal(squareAt(0, 44), sq('o3'));
  assert.equal(nextPos(44), 15);
  assert.equal(squareAt(1, 0), sq('o3'));
  assert.equal(squareAt(1, 14), sq('a3'));
  assert.equal(squareAt(1, 15), sq('a2'));
  assert.equal(squareAt(1, 30), sq('o1'));
  assert.equal(POSITION[0][CASTLE], POSITION[1][CASTLE], 'the castle is half way along the middle row for both');
  assert.equal(CASTLE, sq('h2'));
});

test('the start: fifteen sleeping soldiers on each home row, the king on the castle; the first move is a die with four equal faces', () => {
  const s = L.initialState();
  assert.deepEqual(L.scores(s), [15, 15]);
  assert.deepEqual(L.chance(s), { base: 30, weights: [1, 1, 1, 1] });
  assert.deepEqual(L.legalMoves(s), [30, 31, 32, 33]);
  const p = L.pieces(s);
  assert.equal(p[sq('a1')], 10);
  assert.equal(p[sq('a3')], 11);
  assert.equal(p[sq('h2')], 30, 'the king belongs to nobody');
  assert.deepEqual(L.checkInvariants(s), []);
});

test('three dice make a set, thrown one after the other; their values are 1 2 3 4 for X II III blank; the player then plays them in any order', () => {
  let s = L.initialState();
  s = L.applyMove(s, L.THROW).newState;      // X: 1
  assert.equal(s.owe, 2);
  s = L.applyMove(s, L.THROW + 3).newState;  // blank: 4
  s = L.applyMove(s, L.THROW + 2).newState;  // III: 3
  assert.equal(s.owe, 0);
  assert.deepEqual(s.pend, [1, 0, 1, 1]);
  assert.deepEqual(s.dice, [1, 4, 3]);
  assert.equal(s.currentPlayer, 0);
  assert.equal(L.chance(s), null);
  // only the X can be played: it wakes the front soldier; the others cannot move a sleeping soldier
  assert.deepEqual(moves(s), [step('o1', 'o2')]);
});

test('after three X the player uses them or throws all three dice again, and may not do both', () => {
  let s = pos('e1', 'a3/s', [0, 0, 0, 0], ['h2', 0], { owe: 3 });
  [L.THROW, L.THROW, L.THROW].forEach((m) => { s = L.applyMove(s, m).newState; });
  assert.equal(s.again, 1);
  assert.deepEqual(s.pend, [3, 0, 0, 0]);
  assert.deepEqual(sorted(moves(s)), sorted([L.RETHROW, step('e1', 'f1')]));
  assert.deepEqual(L.decodeMove(L.RETHROW), { from: null, to: null }, 'shown as a button');
  // throwing again: the three X are gone, the same player throws three dice
  const r = L.applyMove(s, L.RETHROW);
  assert.equal(r.newState.currentPlayer, 0);
  assert.equal(r.newState.owe, 3);
  assert.equal(r.newState.again, 0);
  assert.deepEqual(r.newState.pend, [0, 0, 0, 0]);
  assert.deepEqual(r.newState.b, s.b);
  // using them: after the first one the choice is gone, and after the third the turn passes
  s = L.applyMove(s, step('e1', 'f1')).newState;
  assert.deepEqual(moves(s), [step('f1', 'g1')]);
  assert.equal(L.applyMove(s, L.RETHROW).meta.illegal, true);
  s = L.applyMove(s, step('f1', 'g1')).newState;
  s = L.applyMove(s, step('g1', 'h1')).newState;
  assert.equal(s.currentPlayer, 1);
  assert.equal(s.owe, 3);
  // two X and a II give no choice
  let t = pos('e1', 'a3/s', [0, 0, 0, 0], ['h2', 0], { owe: 3 });
  [L.THROW, L.THROW, L.THROW + 1].forEach((m) => { t = L.applyMove(t, m).newState; });
  assert.equal(t.again, 0);
  assert.equal(moves(t).includes(L.RETHROW), false);
});

test('three X that nothing can use may still be thrown again', () => {
  // (a position without a movable piece: Light has nothing that an X could use)
  const all = pos('', 'a3/s', [3, 0, 0, 0], ['h2', 0], { again: 1, xs: 3 });
  assert.deepEqual(moves(all), [L.RETHROW]);
});

test('an X wakes the front sleeping soldier, which goes one line as it wakes; sleeping soldiers cannot move otherwise but can be taken', () => {
  const start = { ...L.initialState(), pend: X, owe: 0 };
  assert.deepEqual(moves(start), [step('o1', 'o2')], 'only the soldier furthest along the road');
  const r = L.applyMove(start, step('o1', 'o2'));
  assert.equal(r.newState.b[sq('o1')], 0);
  assert.equal(r.newState.b[sq('o2')], 1, 'awake, on the first line of the middle row');
  assert.equal(r.newState.b[sq('n1')], 3);
  assert.equal(r.meta.woke, true);
  // the next X: the soldier behind it wakes, or the awake one goes on
  assert.deepEqual(sorted(moves({ ...r.newState, currentPlayer: 0, owe: 0, pend: X })), sorted([step('n1', 'o1'), step('o2', 'n2')]));
  // only an X wakes: a II, a III or a blank do not
  [II, III, IV].forEach((d) => assert.deepEqual(moves({ ...L.initialState(), pend: d, owe: 0 }), []));
  // an X may also move an awake soldier one line; only the front sleeper wakes
  const s = pos('e1 a1/s c1/s', 'a3/s', X);
  assert.deepEqual(sorted(moves(s)), sorted([step('c1', 'd1'), step('e1', 'f1')]));
  // no waking onto a soldier of its own
  assert.deepEqual(moves(pos('d1 c1/s', 'a3/s', X)), [step('d1', 'e1')]);
  // a soldier that wakes onto an enemy takes it, and onto the king's line wins him
  const w = L.applyMove(pos('o1/s', 'o2 a3/s', X), step('o1', 'o2'));
  assert.equal(w.meta.captured, 1);
  assert.equal(w.newState.b[sq('o2')], 1);
  const k = L.applyMove(pos('o1/s', 'a3/s', X, ['o2', 2]), step('o1', 'o2'));
  assert.equal(k.newState.kown, 1);
  assert.equal(k.newState.king, sq('n2'));
  // a sleeping soldier is taken like any other
  const c = L.applyMove(pos('e1', 'g1/s', II), step('e1', 'g1'));
  assert.equal(c.meta.captured, 1);
  assert.deepEqual(L.scores(c.newState), [1, 0]);
});

test('a soldier goes forward exactly the die, and may not land on or jump over a soldier of its own', () => {
  assert.deepEqual(moves(pos('e1', 'a3/s', III)), [step('e1', 'h1')]);
  assert.deepEqual(moves(pos('e1 f1', 'a3/s', III)), [step('f1', 'i1')], 'e1 would jump over f1');
  assert.deepEqual(moves(pos('e1 g1', 'a3/s', II)), [step('g1', 'i1')], 'e1 would land on g1');
  assert.deepEqual(moves(pos('e1 g1', 'a3/s', IV)), [step('g1', 'k1')], 'e1 would jump over g1 and land beyond it');
  // sleeping soldiers of its own count too
  assert.deepEqual(moves(pos('e1 f1/s', 'a3/s', II)), []);
});

test('the road turns at the end of each row, and goes round the middle row and the enemy row again', () => {
  assert.deepEqual(moves(pos('o1', 'a3/s', X)), [step('o1', 'o2')]);
  assert.deepEqual(moves(pos('a2', 'e3/s', II)), [step('a2', 'b3')], 'from the end of the middle row into the enemy row');
  assert.deepEqual(moves(pos('o3', 'a1/s', X)), [step('o3', 'o2')]);
  assert.deepEqual(moves(pos('n3', 'a1/s', III)), [step('n3', 'n2')], 'o3, o2, n2');
  assert.deepEqual(moves({ ...pos('a1/s', 'c3', X), currentPlayer: 1 }), [step('c3', 'b3')], 'Dark runs the same road seen from the other side: its home row to the left');
});

test('the king: the soldier that lands on his line wins him and pushes him one line ahead; an enemy soldier there is rammed', () => {
  const r = L.applyMove(pos('k2', 'a3/s', III), step('k2', 'h2'));
  assert.equal(r.newState.b[sq('h2')], 1);
  assert.equal(r.newState.king, sq('g2'));
  assert.equal(r.newState.kown, 1);
  assert.equal(r.meta.recruited, true);
  assert.equal(r.meta.captured, 0);
  const ram = L.applyMove(pos('k2', 'g2 a3/s', III), step('k2', 'h2'));
  assert.equal(ram.meta.captured, 1);
  assert.equal(ram.newState.king, sq('g2'));
  assert.deepEqual(L.scores(ram.newState), [1, 1]);
  // a sleeping soldier is rammed too
  assert.equal(L.applyMove(pos('k2', 'g2/s a3/s', III), step('k2', 'h2')).meta.captured, 1);
  // not when one of its own stands on the line ahead
  assert.deepEqual(moves(pos('k2 g2', 'a3/s', III)), [step('g2', 'd2')], 'k2 may not win the king: the line ahead holds a soldier of its own');
});

test('the king is moved by his owner like a soldier, may jump the soldiers of his side, cannot be captured, and is won back the same way', () => {
  // Light owns the king on g2; with a III he goes to d2, over Light soldiers on f2 and e2
  const s = pos('f2 e2', 'a3/s', III, ['g2', 1]);
  assert.ok(moves(s).includes(step('g2', 'd2')), 'the king jumps his own soldiers');
  assert.equal(moves(s).includes(step('f2', 'c2')), false, 'a soldier cannot jump e2, only the king can');
  assert.equal(moves(pos('f2 e2 d2', 'a3/s', III, ['g2', 1])).includes(step('g2', 'd2')), false, 'but not onto one');
  // he takes an enemy soldier where he lands
  const k = L.applyMove(pos('a1/s', 'e2', II, ['g2', 1]), step('g2', 'e2'));
  assert.equal(k.meta.captured, 1);
  assert.equal(k.newState.king, sq('e2'));
  assert.deepEqual(L.scores(k.newState), [1, 0]);
  // a soldier of his own side cannot land on him
  assert.equal(moves(pos('i2', 'a3/s', II, ['g2', 1])).includes(step('i2', 'g2')), false);
  // the other side wins him by landing on his line (Dark goes the other way along the middle row)
  const d = { ...pos('a1/s', 'c2', II, ['e2', 1]), currentPlayer: 1 };
  const w = L.applyMove(d, step('c2', 'e2'));
  assert.equal(w.newState.kown, 2);
  assert.equal(w.newState.king, sq('f2'));
  assert.equal(w.newState.b[sq('e2')], 2);
});

test('the dice must be played when they can; dice that cannot be played are lost and the turn passes, shown as "no move"', () => {
  // only sleeping soldiers and no X: nothing can move
  let s = L.initialState();
  [L.THROW + 1, L.THROW + 2, L.THROW + 3].forEach((m) => { s = L.applyMove(s, m).newState; });
  assert.equal(s.currentPlayer, 1);
  assert.equal(s.owe, 3);
  assert.deepEqual(s.pend, [0, 0, 0, 0]);
  const last = L.applyMove({ ...L.initialState(), owe: 1, pend: [0, 1, 1, 0], dice: [2, 3, 0] }, L.THROW + 1);
  assert.equal(last.meta.noMove, 1);
  // a die that cannot be played does not stop the others
  const t = pos('e1', 'a3/s', [0, 1, 1, 0]);
  assert.deepEqual(sorted(moves(t)), sorted([step('e1', 'g1'), step('e1', 'h1')]));
  const u = L.applyMove(t, step('e1', 'g1'));
  assert.equal(u.newState.currentPlayer, 0);
  assert.deepEqual(u.newState.pend, [0, 0, 1, 0]);
  assert.deepEqual(moves(u.newState), [step('g1', 'j1')]);
});

test('losing the last soldier loses the game; the 3,500-move limit decides by the soldiers left, equal is a draw', () => {
  const r = L.applyMove(pos('g2', 'e2', II), step('g2', 'e2'));
  assert.equal(r.newState.gameOver, true);
  assert.equal(r.newState.winner, 0);
  assert.deepEqual(L.legalMoves(r.newState), []);
  const late = L.applyMove({ ...pos('e1 a1', 'c1 a3', II), plies: L.PLY_LIMIT - 1 }, step('e1', 'g1'));
  assert.equal(late.newState.gameOver, true);
  assert.equal(late.newState.winner, 'draw');
  const more = L.applyMove({ ...pos('e1 a1 b1', 'c3 a3', II), plies: L.PLY_LIMIT - 1 }, step('e1', 'g1'));
  assert.equal(more.newState.winner, 0);
});

test('the dice view shows the dice of the set, the last die and the dice still to play', () => {
  let s = L.initialState();
  s = L.applyMove(s, L.THROW).newState;
  s = L.applyMove(s, L.THROW + 2).newState;
  const v = L.diceView(s);
  assert.equal(v.value, 3);
  assert.equal(v.shape, 'stick');
  assert.deepEqual(v.pending, [1, 3]);
  assert.deepEqual(v.faces, [true, false, false]);
  assert.equal(v.due, true);
  assert.equal(L.diceView(L.initialState()).value, -1);
});

test('random games end well inside the limit, keep their invariants, and never offer a move that fails', () => {
  let seed = 9;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
  let longest = 0;
  for (let g = 0; g < 25; g++) {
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

test('take back (against the computer): one move at a time, back to just before it, with the dice of the turn kept', () => {
  const rules = { initialState: L.initialState, applyMove: L.applyMove, chance: L.chance };
  let s = L.initialState();
  const log = [];
  const play = (m) => { s = L.applyMove(s, m).newState; log.push(m); };
  play(L.THROW); play(L.THROW + 2); play(L.THROW + 3); // X, III, blank
  assert.deepEqual(s.pend, [1, 0, 1, 1]);
  play(step('o1', 'o2'));                              // the X wakes the soldier on o1
  assert.equal(s.b[sq('o2')], 1);
  play(step('o2', 'l2'));                              // the III: n2, m2, l2
  assert.deepEqual(s.pend, [0, 0, 0, 1]);
  const back = takeBack(rules, log, 0);
  assert.equal(back.length, 4, 'only the III goes back; the dice and the wake-up stay');
  assert.deepEqual(back.state.pend, [0, 0, 1, 1]);
  const again = takeBack(rules, log.slice(0, 4), 0);
  assert.equal(again.length, 3, 'then the wake-up goes back, the three dice stay');
  assert.deepEqual(again.state.pend, [1, 0, 1, 1]);
  assert.equal(takeBack(rules, log.slice(0, 3), 0), null, 'a throw is never taken back');
});

test('the computer takes a capture when it can', () => {
  const s = pos('e1 a1/s', 'g1 a3/s', II);
  assert.equal(L.aiChooseMove(s, 3, () => 0.5), step('e1', 'g1'));
});
