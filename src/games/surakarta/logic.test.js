import test from 'node:test';
import assert from 'node:assert/strict';
import * as logic from './logic.js';
import layout, { CIRCUITS } from './layout.js';

const at = (label) => layout.nodes.findIndex((n) => n.label === label);
const label = (i) => layout.nodes[i].label;
const position = (mine, theirs, currentPlayer = 0) => {
  const board = Array(logic.POINTS).fill(0);
  for (const l of mine.split(' ').filter(Boolean)) board[at(l)] = 1;
  for (const l of theirs.split(' ').filter(Boolean)) board[at(l)] = 2;
  return { ...logic.initialState(), board, currentPlayer };
};
const mv = (a, b) => logic.encodeMove(at(a), at(b));

test('the circuits run along the right lines and loop round the corners', () => {
  assert.equal(CIRCUITS[0].points.map(label).join(' '), 'a5 b5 c5 d5 e5 f5 e6 e5 e4 e3 e2 e1 f2 e2 d2 c2 b2 a2 b1 b2 b3 b4 b5 b6');
  assert.equal(CIRCUITS[1].points.map(label).join(' '), 'a4 b4 c4 d4 e4 f4 d6 d5 d4 d3 d2 d1 f3 e3 d3 c3 b3 a3 c1 c2 c3 c4 c5 c6');
  for (const c of CIRCUITS) assert.deepEqual(Object.keys(c.loops).map(Number), [0, 6, 12, 18]);
});

test('a capture may pass several loops; every piece on either way round blocks it', () => {
  // d1 on the large circuit has two ways to a4: up file d and round the loop at f6 onto rank 4 (one loop), or
  // round f1 along rank 3, round a1 up file c, round a6 onto rank 4 (three loops)
  const loopsOf = (s) => logic.captureRoute(s, mv('d1', 'a4')).filter((x) => x.around !== undefined).map((x) => label(x.around));
  assert.deepEqual(loopsOf(position('d1', 'a4 f6')), ['f6'], 'the shorter way is drawn');
  assert.deepEqual(loopsOf(position('d1 d2', 'a4 f6')), ['f1', 'a1', 'a6'], 'd2 closes the short way: three loops');
  assert.equal(logic.isLegalMove(position('d1 d2 c2', 'a4 f6'), mv('d1', 'a4')), false, 'both ways closed: no capture');
});

test('every capture route is unbroken: neighbouring points on a line, or a loop round a corner', () => {
  const r = (() => { let x = 7; return () => ((x = (x * 16807) % 2147483647) / 2147483647); })();
  let checked = 0;
  for (let g = 0; g < 40; g++) {
    let s = logic.initialState();
    while (!s.gameOver) {
      const moves = logic.legalMoves(s);
      for (const m of moves) {
        const { from, to } = logic.decodeMove(m);
        const route = logic.captureRoute(s, m);
        if (s.board[to] === 0) { assert.equal(route, null, 'a step has no route'); continue; }
        assert.equal(route[0].p, from);
        assert.equal(route.at(-1).p, to);
        assert.ok(route.some((x) => x.around !== undefined), 'a capture passes a loop');
        for (let k = 1; k < route.length; k++) {
          const a = layout.nodes[route[k - 1].p], b = layout.nodes[route[k].p];
          if (route[k].around === undefined) assert.ok(Math.abs(Math.hypot(a.x - b.x, a.y - b.y) - 9.4) < 0.01, 'straight steps join neighbours');
          else {
            const c = layout.nodes[route[k].around];
            assert.ok(Math.abs(Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y)) < 0.01, 'a loop is a circle round its corner');
          }
          if (k < route.length - 1) assert.ok(route[k].p === from || s.board[route[k].p] === 0, 'the path is free');
        }
        checked++;
      }
      s = logic.applyMove(s, moves[Math.floor(r() * moves.length)]).newState;
    }
  }
  assert.ok(checked > 100, `only ${checked} captures checked`);
});

test('a piece on a corner can neither capture nor be captured', () => {
  const s = position('a1 c3', 'f6 d4');
  const moves = logic.legalMoves(s).map(logic.decodeMove);
  assert.ok(moves.filter((m) => m.from === at('a1')).every((m) => s.board[m.to] === 0), 'a1 only steps');
  for (let from = 0; from < logic.POINTS; from++) assert.equal(logic.isLegalMove(s, logic.encodeMove(from, at('f6'))), false);
});
