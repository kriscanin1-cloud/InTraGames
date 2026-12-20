import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { explainMove, cleanWhy, REASONS, MAX_REASONS } from './explain.js';
import { explainReasons } from './explainText.js';
import { translations } from '../i18n.js';
import { createAiClient } from './client.js';

/**
 * A tiny game to prove each reason: a row of cells, each holds 0 (empty), 1 (player 0) or 2 (player 1).
 * A piece steps one cell right (player 0) or left (player 1) into an empty cell, or jumps over an enemy into an empty
 * cell (a capture). Whoever cannot move loses. Enough to show a capture, a threat, a parried threat and a safe move.
 */
const dir = (p) => (p === 0 ? 1 : -1);
const toy = {
  legalMoves(s) {
    if (s.gameOver) return [];
    const p = s.currentPlayer;
    const out = [];
    s.cells.forEach((c, i) => {
      if (c !== p + 1) return;
      const a = i + dir(p), b = i + 2 * dir(p);
      if (s.cells[a] === 0) out.push(i * 10 + a);
      else if (s.cells[a] === 2 - p && s.cells[b] === 0) out.push(i * 10 + b);
    });
    return out;
  },
  applyMove(s, move) {
    const p = s.currentPlayer;
    if (!toy.legalMoves(s).includes(move)) return { newState: s, meta: { illegal: true, player: p, move } };
    const from = Math.floor(move / 10), to = move % 10;
    const cells = [...s.cells];
    cells[from] = 0; cells[to] = p + 1;
    let captured = 0;
    if (Math.abs(to - from) === 2) { cells[(from + to) / 2] = 0; captured = 1; }
    const next = { cells, currentPlayer: 1 - p, gameOver: false, winner: null };
    if (toy.legalMoves(next).length === 0) { next.gameOver = true; next.winner = p; }
    return { newState: next, meta: { player: p, move, from, to, captured } };
  },
};
const toyState = (cells, currentPlayer = 0) => ({ cells, currentPlayer, gameOver: false, winner: null });
const ids = (why) => why.map((r) => r.id);

test('a capture is the headline of a move that captures', () => {
  const why = explainMove(toy, toyState([1, 2, 0, 0, 0, 2]), 2);
  assert.deepEqual(why[0], { id: 'capture', n: 1 });
});

test('a move that ends the game says so', () => {
  const why = explainMove(toy, toyState([1, 2, 0]), 2);
  assert.equal(why[0].id, 'win');
});

test('a quiet move that leaves nothing to capture, when the other move would lose a piece, is called safe', () => {
  // player 0 on 0 and 4, the enemy on 6: stepping 4 -> 5 walks into a jump, stepping 0 -> 1 does not
  const s = toyState([1, 0, 0, 0, 1, 0, 2, 0, 0, 0]);
  assert.ok(ids(explainMove(toy, s, 1)).includes('safe'));
  assert.ok(!ids(explainMove(toy, s, 45)).includes('safe'));
});

test('a move that creates a capture for next turn is called a threat', () => {
  const s = toyState([1, 0, 0, 0, 1, 0, 2, 0, 0, 0]);
  assert.deepEqual(explainMove(toy, s, 45)[0], { id: 'threat', n: 1 });
});

test('a move that answers the opponent\'s threat is called a defence', () => {
  // the enemy on 4 threatens to jump over 3 into 2; stepping 1 -> 2 fills the landing cell
  const s = toyState([0, 1, 0, 1, 2, 0, 0, 0, 0, 0, 2, 0]);
  assert.deepEqual(explainMove(toy, s, 12)[0], { id: 'defend', n: 1 });
});

test('an illegal move is explained as a plain position move, never throws', () => {
  assert.deepEqual(explainMove(toy, toyState([1, 0, 0]), 99), [{ id: 'position' }]);
});

test('a game can add a reason of its own, and a broken hook is ignored', () => {
  const withHook = { ...toy, explainExtra: () => [{ id: 'special' }] };
  assert.ok(ids(explainMove(withHook, toyState([1, 0, 0, 0]), 1)).includes('special'));
  const broken = { ...toy, explainExtra: () => { throw new Error('boom'); } };
  assert.ok(explainMove(broken, toyState([1, 0, 0, 0]), 1).length >= 1);
});

test('cleanWhy keeps only well-formed reasons', () => {
  assert.equal(cleanWhy('x'), null);
  assert.equal(cleanWhy([{ id: '<script>' }, { id: 5 }, null]), null);
  assert.deepEqual(cleanWhy([{ id: 'capture', n: 3 }, { id: 'safe', n: -1 }, { id: 'win', n: 1.5 }]), [{ id: 'capture', n: 3 }, { id: 'safe' }, { id: 'win' }]);
  assert.equal(cleanWhy(Array.from({ length: 9 }, () => ({ id: 'safe' }))).length, 4);
});

test('every reason has words in en, ru and de, and the words come out as one clean line', () => {
  for (const lang of ['en', 'ru', 'de']) {
    const t = translations[lang];
    assert.ok(t.explain.title && t.explain.toggle, `${lang}: title and toggle`);
    for (const id of REASONS) {
      for (const unit of ['stones', 'pieces']) {
        for (const n of [0, 1, 2, 5, 11, 21]) {
          const text = explainReasons([{ id, n }], { t, unit });
          assert.ok(typeof text === 'string' && text.length > 3 && !/undefined|NaN|\[object/.test(text), `${lang}/${id}/${n}: "${text}"`);
        }
      }
    }
  }
});

test('Russian plural forms of the capture line', () => {
  const t = translations.ru;
  const line = (n, unit) => explainReasons([{ id: 'capture', n }], { t, unit });
  assert.equal(line(1, 'stones'), 'Забирает 1 камень');
  assert.equal(line(3, 'stones'), 'Забирает 3 камня');
  assert.equal(line(11, 'stones'), 'Забирает 11 камней');
  assert.equal(line(22, 'pieces'), 'Берёт 22 фишки');
  assert.equal(line(5, 'pieces'), 'Берёт 5 фишек');
});

test("a game's own wording wins over the app's, and an unknown reason without words is left out", () => {
  const t = translations.en;
  const gt = { explain: { capture: (n) => `Plants ${n}`, grandSlam: () => 'Slam' } };
  assert.equal(explainReasons([{ id: 'capture', n: 2 }, { id: 'grandSlam' }, { id: 'nonsense' }], { t, gt }), 'Plants 2 · Slam');
  assert.equal(explainReasons([{ id: 'constructor' }, { id: '__proto__' }], { t, gt }), '');
});

test('the client explains a move on the main thread when there is no worker', async () => {
  const ai = createAiClient('toy', (s) => toy.legalMoves(s)[0], toy);
  const { move, why } = await ai.chooseExplained(toyState([1, 2, 0, 0, 2]), 'easy');
  assert.equal(move, 2);
  assert.deepEqual(why[0], { id: 'capture', n: 1 });
  assert.equal(await ai.choose(toyState([1, 2, 0, 0, 2]), 'easy'), 2);
});

// ---- every game: the explanation is always well formed, fast, and has words in all three languages ----

const gamesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'games');
const slugs = fs.readdirSync(gamesDir, { withFileTypes: true }).filter((d) => d.isDirectory() && fs.existsSync(path.join(gamesDir, d.name, 'logic.js'))).map((d) => d.name);
const load = (slug, file) => (fs.existsSync(path.join(gamesDir, slug, file)) ? import(pathToFileURL(path.join(gamesDir, slug, file)).href) : null);
function rng(seed) { return () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296; }

for (const slug of slugs) {
  test(`${slug}: every move of a game is explained with known reasons that have words`, async () => {
    const logic = await load(slug, 'logic.js');
    const i18n = await load(slug, 'i18n.js');
    const tr = i18n && Object.values(i18n).find((v) => v && v.en);
    const r = rng(7);
    let s = logic.initialState();
    let slowest = 0;
    for (let ply = 0; ply < 40 && !s.gameOver; ply++) {
      const moves = logic.legalMoves(s);
      const move = moves[Math.floor(r() * moves.length)];
      const before = Date.now();
      const why = explainMove(logic, s, move);
      slowest = Math.max(slowest, Date.now() - before);
      assert.ok(why.length >= 1 && why.length <= MAX_REASONS, `${slug} ply ${ply}: ${JSON.stringify(why)}`);
      assert.deepEqual(cleanWhy(why), why, 'survives the worker message and the history');
      for (const lang of ['en', 'ru', 'de']) {
        const text = explainReasons(why, { t: translations[lang], gt: tr?.[lang] });
        assert.ok(text.length > 3 && !/undefined|NaN/.test(text), `${slug}/${lang} ply ${ply}: "${text}" for ${JSON.stringify(why)}`);
      }
      s = logic.applyMove(s, move).newState;
    }
    assert.ok(slowest < 1500, `${slug}: explaining took ${slowest} ms`);
  });
}
