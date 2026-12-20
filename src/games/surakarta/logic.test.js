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

// ---- checks from the requirements document (SK-1..SK-7) -------------------------------------------------------------

test('SK-2: twelve pieces each on the two rows nearest the player; the player at the bottom moves first', () => {
  const s = logic.initialState();
  const rows = (v) => labels(s.board.flatMap((x, i) => (x === v ? [i] : [])));
  assert.deepEqual(rows(1), ['a1', 'a2', 'b1', 'b2', 'c1', 'c2', 'd1', 'd2', 'e1', 'e2', 'f1', 'f2']);
  assert.deepEqual(rows(2), ['a5', 'a6', 'b5', 'b6', 'c5', 'c6', 'd5', 'd6', 'e5', 'e6', 'f5', 'f6']);
  assert.equal(s.currentPlayer, 0);
});
function labels(squares) { return squares.map(label).sort(); }

test('SK-3: a step goes one point in any of the 8 directions to an empty point, and never captures', () => {
  const s = position('c3', 'f6');
  assert.deepEqual(labels(logic.legalMoves(s).map(logic.decodeMove).filter((m) => m.from === at('c3')).map((m) => m.to)), ['b2', 'b3', 'b4', 'c2', 'c4', 'd2', 'd3', 'd4']);
  // an enemy piece next to the mover: no step onto it. a3 is on the large circuit and b3 lies next to it with no loop
  // between them; the c1 piece closes the long way round, so nothing can take b3
  assert.equal(logic.isLegalMove(position('a3 c1', 'b3'), mv('a3', 'b3')), false);
  assert.equal(logic.isLegalMove(position('a3', 'b3'), mv('a3', 'b3')), true, 'only the long way round through the loops takes it');
});

test('SK-4: a capture needs a loop; the same straight line without one cannot take', () => {
  // c3 and e3 on rank 3, no loop between them. b3 and c4 close the two long ways round.
  assert.equal(logic.isLegalMove(position('c3 b3 c4', 'e3'), mv('c3', 'e3')), false);
  // without those blockers the long way round (through the loops) is open, and the capture is legal
  assert.equal(logic.isLegalMove(position('c3', 'e3'), mv('c3', 'e3')), true);
});

test('SK-4: both directions round a circuit are tried', () => {
  // a5 is on the small circuit only. Forwards (along rank 5, round the loop at f6) it reaches e6; backwards (round the
  // loop at a6) it reaches b6.
  assert.equal(logic.isLegalMove(position('a5', 'e6'), mv('a5', 'e6')), true, 'forwards');
  assert.equal(logic.isLegalMove(position('a5', 'b6'), mv('a5', 'b6')), true, 'backwards');
});

test('SK-5: any piece on the way blocks the path, an own piece and an enemy piece alike', () => {
  // forwards a5 -> e6 runs over b5 c5 d5 e5 f5; the backwards way is closed by the second piece on b6
  assert.equal(logic.isLegalMove(position('a5 c5 b6', 'e6'), mv('a5', 'e6')), false, 'own piece on c5');
  assert.equal(logic.isLegalMove(position('a5 b6', 'c5 e6'), mv('a5', 'e6')), false, 'enemy piece on c5 (no loop yet: it cannot be taken either)');
  assert.equal(logic.isLegalMove(position('a5 b6', 'c5 e6'), mv('a5', 'c5')), false);
});

test('SK-4/app rule: the starting point of the capturing piece counts as empty, so a path may cross it', () => {
  // c3 lies twice on the large circuit. The d3 piece closes the way east; what is left leads round the loop at a1 and
  // back over c3 itself (the starting point) to c5
  const s = position('c3 d3', 'c5');
  assert.equal(logic.isLegalMove(s, mv('c3', 'c5')), true);
  const route = logic.captureRoute(s, mv('c3', 'c5'));
  assert.ok(route.slice(1, -1).some((x) => x.p === at('c3')), 'the route runs over c3 again');
});

test('SK-4: a piece on a point shared by both circuits may capture along either', () => {
  // b3 is on the small circuit (file b) and on the large one (rank 3)
  assert.equal(logic.isLegalMove(position('b3', 'e1'), mv('b3', 'e1')), true, 'along the small circuit: b1 loop a1, then rank 2 ... e1');
  assert.equal(logic.isLegalMove(position('b3', 'f4'), mv('b3', 'f4')), true, 'along the large circuit: a3, loop a1, c1 ... c4 ... f4');
});

test('SK-6: capturing is never compulsory', () => {
  const s = position('a5 f1', 'e6');
  const moves = logic.legalMoves(s);
  assert.ok(moves.includes(mv('a5', 'e6')), 'the capture is offered');
  assert.ok(moves.includes(mv('f1', 'e1')), 'a quiet move is offered as well');
});

test('SK-7: taking the last enemy piece wins; no capture is possible any more: the larger army wins', () => {
  const win = logic.applyMove(position('a5', 'e6'), mv('a5', 'e6')).newState;
  assert.equal(win.gameOver, true);
  assert.equal(win.winner, 0);
  assert.equal(win.reason, 'all');
  // the side to move is boxed in on a corner and cannot step or capture: the game ends, more pieces win
  const stuck = logic.applyMove(position('a5 b5 b6 f1', 'a6'), mv('f1', 'e1')).newState;
  assert.equal(stuck.gameOver, true);
  assert.equal(stuck.reason, 'stuck');
  assert.equal(stuck.winner, 0);
});

test('app rule: 50 moves each without a capture end the game: more pieces win, equal numbers draw', () => {
  assert.equal(logic.QUIET_LIMIT, 100);
  const more = { ...position('a5 f1 c3', 'f5 b6'), quiet: logic.QUIET_LIMIT - 1 };
  const end = logic.applyMove(more, mv('f1', 'e1')).newState;
  assert.equal(end.gameOver, true);
  assert.equal(end.winner, 0);
  const equal = { ...position('a5 f1', 'f5 b6'), quiet: logic.QUIET_LIMIT - 1 };
  assert.equal(logic.applyMove(equal, mv('f1', 'e1')).newState.winner, 'draw');
});
