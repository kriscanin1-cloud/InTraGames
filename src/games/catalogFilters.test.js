import test from 'node:test';
import assert from 'node:assert/strict';
import { lengthOf, readFilters, filterGames, optionsOf } from './catalogFilters.js';

const games = [
  { slug: 'a', area: 'asia', kind: 'sowing', duration: '20–40 min', difficulty: 2 },
  { slug: 'b', area: 'asia', kind: 'hunt', duration: '15–30 min', difficulty: 2 },
  { slug: 'c', area: 'africa', kind: 'sowing', duration: '15–30 min', difficulty: 2 },
  { slug: 'd', area: 'oceania', kind: 'blocking', duration: '5–15 min', difficulty: 1 },
];

test('length comes from the middle of the duration', () => {
  assert.equal(lengthOf({ duration: '5–15 min' }), 'short');
  assert.equal(lengthOf({ duration: '10–20 min' }), 'short');
  assert.equal(lengthOf({ duration: '15–30 min' }), 'medium');
  assert.equal(lengthOf({ duration: '20–40 min' }), 'long');
  assert.equal(lengthOf({ duration: 'long' }), null);
});

test('only known values are read from the address bar', () => {
  const p = new URLSearchParams('region=asia&type=<script>&length=short&level=9&other=1');
  assert.deepEqual(readFilters(p), { region: 'asia', length: 'short' });
});

test('filters combine', () => {
  assert.deepEqual(filterGames(games, { region: 'asia' }).map((g) => g.slug), ['a', 'b']);
  assert.deepEqual(filterGames(games, { region: 'asia', type: 'sowing' }).map((g) => g.slug), ['a']);
  assert.deepEqual(filterGames(games, { length: 'medium', level: '2' }).map((g) => g.slug), ['b', 'c']);
  assert.deepEqual(filterGames(games, {}).length, 4);
});

test('options count the games together with the other filters, and skip values no game has', () => {
  assert.deepEqual(optionsOf(games, 'region', { type: 'sowing' }), [
    { value: 'asia', count: 1 }, { value: 'africa', count: 1 }, { value: 'oceania', count: 0 },
  ]);
  assert.deepEqual(optionsOf(games, 'type', {}).map((o) => o.value), ['sowing', 'hunt', 'blocking']);
});

test('the kinds war and position (wave 2) are known filter values', () => {
  const p = new URLSearchParams('type=war');
  assert.deepEqual(readFilters(p), { type: 'war' });
  assert.deepEqual(readFilters(new URLSearchParams('type=position')), { type: 'position' });
  assert.deepEqual(filterGames([{ slug: 'm', area: 'asia', kind: 'war', duration: '20–40 min', difficulty: 3 }], { type: 'war' }).map((g) => g.slug), ['m']);
});
