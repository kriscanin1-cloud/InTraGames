/**
 * Contract tests. They discover every folder in src/games and hold each game to the same standard, so a new game
 * is checked the moment it is added: catalog entry, translations, pure + deterministic rules, and that its moves
 * survive the online peer-verification (src/security.js) after a Firebase round trip.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { validateMeta, validateLogic, validateTranslations } from './defineGame.js';
import { verifyRemoteMove } from '../security.js';

const dir = path.dirname(fileURLToPath(import.meta.url));
const slugs = fs.readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
const load = (slug, file) => (fs.existsSync(path.join(dir, slug, file)) ? import(pathToFileURL(path.join(dir, slug, file)).href) : null);

const sum = (a) => a.reduce((x, y) => x + y, 0);
function rng(seed) { return () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296; }
function deepFreeze(o) { Object.values(o).forEach((v) => typeof v === 'object' && v && deepFreeze(v)); return Object.freeze(o); }
// what Realtime Database does to a state: JSON round trip, null keys disappear
// Realtime Database also hands keys back in alphabetical order, whatever order they were written in
const sortKeys = (v) => (Array.isArray(v) ? v.map(sortKeys) : v && typeof v === 'object'
  ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys(v[k])])) : v);
const viaDb = (o) => sortKeys(JSON.parse(JSON.stringify(o, (k, v) => (v === null ? undefined : v))));

test('there is at least one game folder', () => assert.ok(slugs.length > 0));

for (const slug of slugs) {
  const metaMod = await load(slug, 'meta.js');
  const logic = await load(slug, 'logic.js');
  const i18n = await load(slug, 'i18n.js');
  const visualsMod = await load(slug, 'rulesVisuals.js');

  test(`${slug}: meta.js is a complete catalog entry`, () => {
    assert.ok(metaMod, `${slug}/meta.js is required`);
    assert.deepEqual(validateMeta(metaMod.default, slug), []);
  });

  if (!logic) continue; // meta-only folder = "coming soon"

  test(`${slug}: logic exports the full contract`, () => {
    assert.deepEqual(validateLogic(logic, slug), []);
  });

  test(`${slug}: translations are complete in en/ru/de and match the rules illustrations`, () => {
    assert.ok(i18n, `${slug}/i18n.js is required for playable games`);
    const tr = Object.values(i18n).find((v) => v && v.en);
    assert.deepEqual(validateTranslations(tr, slug, visualsMod?.default), []);
  });

  test(`${slug}: initial state is well formed`, () => {
    const s = logic.initialState();
    assert.equal(s.currentPlayer, 0);
    assert.equal(s.gameOver, false);
    assert.equal(s.kazans.length, 2);
    assert.equal(sum(s.pits) + sum(s.kazans), logic.TOTAL_STONES);
  });

  test(`${slug}: applyMove is pure, deterministic and JSON-safe`, () => {
    const s = deepFreeze(logic.initialState());
    const move = logic.legalMoves(s)[0];
    const a = logic.applyMove(s, move); // throws on mutation of a frozen object in strict mode
    const b = logic.applyMove(s, move);
    assert.deepEqual(a, b);
    assert.deepEqual(JSON.parse(JSON.stringify(a.newState)), JSON.parse(JSON.stringify(a.newState)));
    assert.ok(a.meta && typeof a.meta.captured === 'number');
  });

  test(`${slug}: 150 random games finish, conserve stones and verify as online moves`, () => {
    for (let seed = 1; seed <= 150; seed++) {
      const r = rng(seed);
      let s = { ...logic.initialState(), seq: 0 };
      let n = 0;
      while (!s.gameOver && n < 4000) {
        const moves = logic.legalMoves(s);
        assert.ok(moves.length > 0, `${slug}: no legal moves while the game is not over (seed ${seed})`);
        assert.ok(moves.every((m) => logic.isLegalMove(s, m)), 'isLegalMove disagrees with legalMoves');
        const pit = moves[Math.floor(r() * moves.length)];
        assert.equal(logic.pitOwner(pit), s.currentPlayer, 'a legal move must be on the mover\'s side');
        const { newState } = logic.applyMove(s, pit);
        assert.equal(sum(newState.pits) + sum(newState.kazans), logic.TOTAL_STONES, `stones not conserved (seed ${seed})`);
        assert.ok(newState.pits.every((p) => Number.isInteger(p) && p >= 0), 'invalid pit value');

        const next = { ...newState, seq: s.seq + 1, lastMove: { by: s.currentPlayer, pit } };
        const verdict = verifyRemoteMove(viaDb(s), viaDb(next), logic.applyMove);
        assert.ok(verdict.ok, `online verification failed: ${verdict.reason} (seed ${seed}, move ${n})`);

        // the AI must always pick a legal move for the side it plays
        if (newState.currentPlayer === 1 && !newState.gameOver) {
          const ai = logic.aiChooseMove(newState);
          assert.ok(logic.isLegalMove(newState, ai), `AI chose an illegal move ${ai} (seed ${seed})`);
        }
        s = next;
        n++;
      }
      assert.ok(s.gameOver, `${slug}: did not finish in 4000 moves (seed ${seed})`);
    }
  });
}
