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
import { validateMeta, validateLogic, validateTranslations, validateScenarios, validateLayout, familyOf } from './defineGame.js';
import { verifySyncedState, syncedAfter, firebaseNormalize, findStateHazards } from '../security.js';

const dir = path.dirname(fileURLToPath(import.meta.url));
const slugs = fs.readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
const load = (slug, file) => (fs.existsSync(path.join(dir, slug, file)) ? import(pathToFileURL(path.join(dir, slug, file)).href) : null);

const sum = (a) => a.reduce((x, y) => x + y, 0);
function rng(seed) { return () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296; }
function deepFreeze(o) { Object.values(o).forEach((v) => typeof v === 'object' && v && deepFreeze(v)); return Object.freeze(o); }
// what Realtime Database does to a state: see firebaseNormalize in src/security.js
const viaDb = (o) => firebaseNormalize(o);

test('there is at least one game folder', () => assert.ok(slugs.length > 0));

for (const slug of slugs) {
  const metaMod = await load(slug, 'meta.js');
  const logic = await load(slug, 'logic.js');
  const i18n = await load(slug, 'i18n.js');
  const visualsMod = await load(slug, 'rulesVisuals.js');
  const scenariosMod = await load(slug, 'rulesScenarios.js');
  const layoutMod = await load(slug, 'layout.js');
  const family = familyOf(metaMod?.default);

  test(`${slug}: meta.js is a complete catalog entry`, () => {
    assert.ok(metaMod, `${slug}/meta.js is required`);
    assert.deepEqual(validateMeta(metaMod.default, slug), []);
  });

  if (!logic) continue; // meta-only folder = "coming soon"

  test(`${slug}: logic exports the full contract`, () => {
    assert.deepEqual(validateLogic(logic, slug, family), []);
  });

  const tr = i18n && Object.values(i18n).find((v) => v && v.en);

  test(`${slug}: translations are complete in en/ru/de and match the rules illustrations`, () => {
    assert.ok(i18n, `${slug}/i18n.js is required for playable games`);
    assert.deepEqual(validateTranslations(tr, slug, visualsMod?.default), []);
  });

  test(`${slug}: rules examples (rulesScenarios.js) are valid and agree with the logic`, () => {
    assert.ok(scenariosMod, `${slug}/rulesScenarios.js is required for playable games`);
    const scenarios = scenariosMod.default;
    assert.deepEqual(validateScenarios(scenarios, slug, tr.en.rulesSteps.length), []);
    for (const sc of scenarios) {
      const label = `${slug} rules step ${sc.step} "${sc.name}"`;
      const state = { ...logic.initialState(), ...sc.state };
      const ex = sc.expect;
      if (ex.legalMoves) assert.deepEqual([...logic.legalMoves(state)].sort((a, b) => a - b), ex.legalMoves, `${label}: legal moves`);
      if (sc.move === undefined) continue;
      assert.ok(logic.isLegalMove(state, sc.move), `${label}: the example move is not legal`);
      const { newState, meta } = logic.applyMove(state, sc.move);
      for (const k of ['kazans', 'tuz', 'currentPlayer', 'gameOver', 'winner']) {
        if (ex[k] !== undefined) assert.deepEqual(newState[k], ex[k], `${label}: ${k}`);
      }
      for (const [i, v] of Object.entries(ex.pits ?? {})) assert.equal(newState.pits[i], v, `${label}: pit ${i}`);
      for (const [i, v] of Object.entries(ex.pieces ?? {})) assert.equal(logic.pieces(newState)[i], v, `${label}: point ${i}`);
      for (const k of ['captured', 'isGrandSlam', 'newTuz']) {
        if (ex[k] !== undefined) assert.equal(meta[k], ex[k], `${label}: ${k}`);
      }
      for (const [k, v] of Object.entries(ex.state ?? {})) assert.deepEqual(newState[k], v, `${label}: state.${k}`);
      for (const [k, v] of Object.entries(ex.meta ?? {})) assert.deepEqual(meta[k], v, `${label}: meta.${k}`);
    }
  });

  if (family === 'board') {
    test(`${slug}: layout.js is a valid board and matches the pieces of the rules`, () => {
      assert.ok(layoutMod, `${slug}/layout.js is required for board games`);
      assert.deepEqual(validateLayout(layoutMod.default, slug), []);
      const n = layoutMod.default.nodes.length;
      const p = logic.pieces(logic.initialState());
      assert.equal(p.length, n, 'pieces() must have one entry per point');
      assert.ok(p.every((v) => [0, 1, 2, 3, 4].includes(v)), 'pieces are 0 (empty), 1 or 2 (3, 4: a king of player 1 or 0)');
      // every legal move of the opening, and a random game, must decode to points that exist
      let s = logic.initialState();
      for (let i = 0; i < 40 && !s.gameOver; i++) {
        const moves = logic.legalMoves(s);
        for (const m of moves) {
          const { from, to } = logic.decodeMove(m);
          if (to === null) { assert.equal(from, null, `move ${m}: a move off the board has no "from"`); continue; } // e.g. "end the turn"
          assert.ok(from === null || (from >= 0 && from < n), `move ${m}: unknown "from" ${from}`);
          assert.ok(to >= 0 && to < n, `move ${m}: unknown "to" ${to}`);
        }
        s = logic.applyMove(s, moves[i % moves.length]).newState;
        assert.equal(logic.pieces(s).length, n);
      }
    });
  }

  test(`${slug}: every move that is not in legalMoves is rejected and changes nothing`, () => {
    // candidates: everything a board click, a stale client or a cheater could send
    const candidates = [-1, 1.5, NaN, 99999, 100000, ...Array.from({ length: 1100 }, (_, i) => i), ...Array.from({ length: 200 }, (_, i) => 1000 + i)];
    const r = rng(77);
    let s = logic.initialState();
    for (let ply = 0; ply < 60; ply++) {
      const legal = new Set(logic.legalMoves(s));
      const frozen = deepFreeze(JSON.parse(JSON.stringify(s)));
      for (const m of candidates) {
        if (legal.has(m)) continue;
        const { newState, meta } = logic.applyMove(frozen, m);
        assert.ok(meta?.illegal, `${slug}: move ${m} was accepted at ply ${ply}`);
        assert.deepEqual(newState, frozen, `${slug}: rejected move ${m} changed the state`);
        assert.equal(logic.isLegalMove(frozen, m), false, `${slug}: isLegalMove(${m}) disagrees with legalMoves`);
      }
      if (s.gameOver) {
        assert.equal(legal.size, 0, `${slug}: a finished game has no legal moves`);
        break;
      }
      const moves = [...legal];
      s = logic.applyMove(s, moves[Math.floor(r() * moves.length)]).newState;
    }
  });

  test(`${slug}: initial state is well formed and safe for Realtime Database`, () => {
    const s = logic.initialState();
    assert.equal(s.currentPlayer, 0);
    assert.equal(s.gameOver, false);
    assert.deepEqual(findStateHazards(s), []);
    if (family === 'pits') {
      assert.equal(s.kazans.length, 2);
      assert.equal(sum(s.pits) + sum(s.kazans), logic.TOTAL_STONES);
    }
    if (logic.checkInvariants) assert.deepEqual(logic.checkInvariants(s), []);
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

  test(`${slug}: 150 random games finish, keep their invariants and verify as online moves`, () => {
    for (let seed = 1; seed <= 150; seed++) {
      const r = rng(seed);
      let s = { ...logic.initialState(), seq: 0 };
      let n = 0;
      // what an online game looks like: the synced state after each move, checked the way the other client checks it
      const rules = { initialState: logic.initialState, applyMove: logic.applyMove };
      let known = verifySyncedState(viaDb(s), rules).verified;
      assert.ok(known, `${slug}: the starting position does not pass online verification`);
      while (!s.gameOver && n < 4000) {
        const moves = logic.legalMoves(s);
        assert.ok(moves.length > 0, `${slug}: no legal moves while the game is not over (seed ${seed})`);
        assert.ok(moves.every((m) => Number.isInteger(m) && m >= 0 && m < 100000), 'a move must be an integer in 0..99999');
        assert.ok(moves.every((m) => logic.isLegalMove(s, m)), 'isLegalMove disagrees with legalMoves');
        const move = moves[Math.floor(r() * moves.length)];
        if (family === 'pits') assert.equal(logic.pitOwner(move), s.currentPlayer, 'a legal move must be on the mover\'s side');
        const { newState, meta } = logic.applyMove(s, move);
        assert.equal(meta.player, s.currentPlayer, 'meta.player must say who moved (the online check and the history use it)');
        assert.deepEqual(findStateHazards(newState), [], `state would be damaged by Realtime Database (seed ${seed}, move ${n})`);
        if (family === 'pits') {
          assert.equal(sum(newState.pits) + sum(newState.kazans), logic.TOTAL_STONES, `stones not conserved (seed ${seed})`);
          assert.ok(newState.pits.every((p) => Number.isInteger(p) && p >= 0), 'invalid pit value');
        }
        if (logic.checkInvariants) assert.deepEqual(logic.checkInvariants(newState), [], `invariant broken (seed ${seed})`);

        const next = syncedAfter(known, move, rules);
        // every few moves the other client sees two at once (a reconnect, or two quick writes): checked from the log too
        // (re-playing the whole log is the expensive path: often early on, rarely in long games)
        const fromScratch = n < 200 ? n % 5 === 4 : n % 50 === 49;
        const verdict = verifySyncedState(viaDb(next), rules, fromScratch ? null : known);
        assert.ok(verdict.ok, `online verification failed: ${verdict.reason} (seed ${seed}, move ${n})`);
        known = verdict.verified;

        // the AI must always pick a legal move for the side it plays (sampled: on a big board each call takes its full time)
        if (newState.currentPlayer === 1 && !newState.gameOver && seed <= 10 && n % 20 === 0) {
          const ai = logic.aiChooseMove(newState, { depth: 2, timeMs: 20, blunder: 0 });
          assert.ok(logic.isLegalMove(newState, ai), `AI chose an illegal move ${ai} (seed ${seed})`);
        }
        s = next;
        n++;
      }
      assert.ok(s.gameOver, `${slug}: did not finish in 4000 moves (seed ${seed})`);
    }
  });
}
