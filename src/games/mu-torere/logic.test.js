// Mu Torere: checks from the requirements document (MT-1..MT-6) that the worked examples in rulesScenarios.js do not
// cover, and the known solution of the game as an independent check of the move generator.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from './logic.js';

const position = (cells, currentPlayer = 0) => ({ ...L.initialState(), board: cells, currentPlayer });

test('MT-2: four pieces each on four neighbouring points, the two groups facing each other, the centre empty', () => {
  const s = L.initialState();
  assert.deepEqual(s.board, [2, 2, 1, 1, 1, 1, 2, 2, 0]);
  assert.equal(s.currentPlayer, 0);
});

test('MT-4: entering the centre from a point with no enemy neighbour is illegal', () => {
  // player 0 on 0 (neighbours 7 and 1 empty), 3 (next to enemy 4) ...
  const s = position([1, 0, 0, 1, 2, 0, 0, 0, 0], 0);
  const moves = L.legalMoves(s).map(L.decodeMove);
  assert.ok(!moves.some((m) => m.from === 0 && m.to === L.CENTER), 'point 0 has no enemy neighbour');
  assert.ok(moves.some((m) => m.from === 3 && m.to === L.CENTER), 'point 3 stands next to the enemy on 4');
});

test('MT-3: a piece in the centre may go to the empty point on the edge, whatever its neighbours', () => {
  const s = position([1, 1, 1, 2, 2, 2, 2, 0, 1], 0); // the only empty point is 7, the centre holds a piece of player 0
  const moves = L.legalMoves(s).map(L.decodeMove);
  assert.ok(moves.some((m) => m.from === L.CENTER && m.to === 7));
});

test('MT-6: a player who cannot move on their turn has lost; the winner is the player who blocked them', () => {
  let x = 5;
  const rnd = () => ((x = (x * 16807) % 2147483647) / 2147483647);
  let wins = 0;
  for (let g = 0; g < 400 && wins < 20; g++) {
    let s = L.initialState();
    while (!s.gameOver) { const m = L.legalMoves(s); s = L.applyMove(s, m[Math.floor(rnd() * m.length)]).newState; }
    if (s.winner === 'draw') continue;
    wins++;
    assert.deepEqual(L.movesOf(s.board, 1 - s.winner), [], 'the loser has no move');
  }
  assert.ok(wins >= 5, 'random games do end in blocks');
});

test('app rule: 60 moves each without a win is a draw; the first player moves first', () => {
  assert.equal(L.MAX_PLIES, 120);
  const s = { ...L.initialState(), plies: L.MAX_PLIES - 1 };
  const r = L.applyMove(s, L.legalMoves(s)[0]).newState;
  assert.equal(r.gameOver, true);
  assert.equal(r.winner, 'draw');
});

test('VERIFY (reported, not changed): there is no restriction on the first moves of the game', () => {
  const start = L.initialState();
  assert.deepEqual(L.legalMoves(start), L.movesOf(start.board, 0), 'the opening moves are all ordinary moves');
  assert.deepEqual(L.legalMoves(start).map(L.decodeMove).map((m) => [m.from, m.to]), [[2, 8], [5, 8]]);
});

test('every position has exactly one empty point and four pieces each, in random games', () => {
  let x = 3;
  const rnd = () => ((x = (x * 16807) % 2147483647) / 2147483647);
  for (let g = 0; g < 200; g++) {
    let s = L.initialState();
    for (let n = 0; n < 130 && !s.gameOver; n++) {
      assert.equal(s.board.filter((v) => v === 0).length, 1);
      assert.deepEqual(L.checkInvariants(s), []);
      const moves = L.legalMoves(s);
      s = L.applyMove(s, moves[Math.floor(rnd() * moves.length)]).newState;
    }
  }
});

test('the known solution: 1,180 reachable positions, 208 won, 128 lost, 844 drawn, and a drawn start', () => {
  // positions are (board, player to move); a player with no move has lost; the rest is retrograde analysis
  const key = (b, p) => `${b.join('')}${p}`;
  const succ = new Map();
  const start = L.initialState();
  const queue = [[start.board, 0]];
  const seen = new Set([key(start.board, 0)]);
  const nodes = new Map([[key(start.board, 0), [start.board, 0]]]);
  while (queue.length) {
    const [b, p] = queue.pop();
    const out = [];
    for (const m of L.movesOf(b, p)) {
      const { from, to } = L.decodeMove(m);
      const nb = [...b];
      nb[to] = nb[from];
      nb[from] = 0;
      const k = key(nb, 1 - p);
      out.push(k);
      if (!seen.has(k)) { seen.add(k); nodes.set(k, [nb, 1 - p]); queue.push([nb, 1 - p]); }
    }
    succ.set(key(b, p), out);
  }
  assert.equal(seen.size, 1180);
  const result = new Map(); // 'W' the player to move wins, 'L' loses
  for (const [k, out] of succ) if (out.length === 0) result.set(k, 'L');
  for (let changed = true; changed;) {
    changed = false;
    for (const [k, out] of succ) {
      if (result.has(k)) continue;
      if (out.some((n) => result.get(n) === 'L')) { result.set(k, 'W'); changed = true; }
      else if (out.length && out.every((n) => result.get(n) === 'W')) { result.set(k, 'L'); changed = true; }
    }
  }
  const count = (r) => [...succ.keys()].filter((k) => result.get(k) === r).length;
  assert.equal(count('W'), 208);
  assert.equal(count('L'), 128);
  assert.equal(seen.size - count('W') - count('L'), 844);
  assert.equal(result.get(key(start.board, 0)), undefined, 'the starting position is a draw');
});
