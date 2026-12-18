import test from 'node:test';
import assert from 'node:assert/strict';
import { addResult, cleanStats, totals, cleanCurrentGame, replay, emptyEntry } from './progress.js';
import * as mangala from './games/mangala/logic.js';

test('results add up per game and mode; two-player games only count as played', () => {
  let s = {};
  s = addResult(s, { slug: 'oware', mode: 'ai', result: 'win', level: 'medium' });
  s = addResult(s, { slug: 'oware', mode: 'ai', result: 'loss', level: 'hard' });
  s = addResult(s, { slug: 'oware', mode: 'online', result: 'draw' });
  s = addResult(s, { slug: 'oware', mode: 'pvp', result: 'win' });
  s = addResult(s, { slug: 'oware', mode: 'pvp', result: 'unfinished' });
  s = addResult(s, { slug: 'mangala', mode: 'ai', result: 'unfinished' });
  assert.deepEqual(s.oware.ai, { w: 1, l: 1, d: 0, u: 0, best: 'medium' });
  assert.deepEqual(s.oware.online, { w: 0, l: 0, d: 1, u: 0 });
  assert.equal(s.oware.pvp.n, 1);
  assert.equal(s.mangala.ai.u, 1);
  assert.deepEqual(totals(s), { w: 1, l: 1, d: 1, u: 1, pvp: 1 });
  assert.deepEqual(totals(s, 'online'), { w: 0, l: 0, d: 1, u: 0, pvp: 1 });
});

test('the best level beaten only goes up', () => {
  let s = {};
  for (const level of ['hard', 'easy', 'medium']) s = addResult(s, { slug: 'oware', mode: 'ai', result: 'win', level });
  assert.equal(s.oware.ai.best, 'hard');
});

test('stored data is cleaned: junk keys, negative or huge numbers, unknown levels', () => {
  const s = cleanStats({ oware: { ai: { w: 3, l: -2, d: 'x', u: 1e9, best: 'god' }, pvp: { n: 2 } }, 'bad slug!': { ai: { w: 1 } }, x: 5 });
  assert.deepEqual(Object.keys(s), ['oware']);
  assert.deepEqual(s.oware.ai, { w: 3, l: 0, d: 0, u: 0, best: null });
  assert.equal(s.oware.pvp.n, 2);
  assert.deepEqual(cleanStats(null), {});
  assert.deepEqual(emptyEntry().online, { w: 0, l: 0, d: 0, u: 0 });
});

test('a stored current game is validated', () => {
  assert.equal(cleanCurrentGame({ slug: 'oware', mode: 'ai', moves: [0, 'x'] }), null);
  assert.equal(cleanCurrentGame({ slug: 'oware', mode: 'chess', moves: [] }), null);
  assert.equal(cleanCurrentGame({ slug: 'oware', mode: 'online', prefix: 'oware', code: 'K7M2', seat: 2 }), null);
  const ok = cleanCurrentGame({ slug: 'oware', mode: 'ai', level: 'hard', moves: [2, 8], names: ['A', 'B'], startedAt: 5 });
  assert.deepEqual(ok.moves, [2, 8]);
  assert.equal(ok.level, 'hard');
  assert.equal(cleanCurrentGame({ slug: 'oware', mode: 'online', prefix: 'oware', code: 'K7M2', seat: 1 }).code, 'K7M2');
});

test('replay rebuilds the position and refuses an illegal move', () => {
  const r = replay(mangala, [3, 0]);
  assert.equal(r.metas.length, 2);
  assert.equal(r.state.kazans[0], 1);
  assert.equal(replay(mangala, [7]), null); // the opponent's pit
});
