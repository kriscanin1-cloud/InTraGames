// Attacks run against EVERY game (discovered from src/games/*/logic.js), so a new game is covered without new tests.
// Three layers, as an opponent with a modified client would hit them:
//   1. the rules module: any number that is not a legal move is refused and changes nothing (all of 0..99999);
//   2. the peer check (verifySyncedState): forged positions, forged or reordered logs, a rigged start, a wrong mover;
//   3. the database rules (targaryen): only the player on turn writes, never after the end, mid-turn states fit.
// Plus the saved game on this device, and how long the longest honest log takes to check.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { verifySyncedState, syncedAfter, firebaseNormalize, MAX_LOG } from './security.js';
import { cleanCurrentGame, replay } from './progress.js';

const targaryen = createRequire(import.meta.url)('targaryen');
const dbRules = JSON.parse(fs.readFileSync(new URL('../database.rules.json', import.meta.url), 'utf8'));
const clean = (o) => JSON.parse(JSON.stringify(o, (k, v) => (v === null ? undefined : v)));

const slugs = fs.readdirSync(new URL('./games/', import.meta.url), { withFileTypes: true })
  .filter((e) => e.isDirectory() && fs.existsSync(new URL(`./games/${e.name}/logic.js`, import.meta.url)))
  .map((e) => e.name);
const games = await Promise.all(slugs.map(async (slug) => [slug, await import(`./games/${slug}/logic.js`)]));

const rng = (seed) => () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);

/** A random game with the synced state after every move (as the players would write it). */
function randomGame(logic, seed, maxMoves = MAX_LOG) {
  const rules = { initialState: logic.initialState, applyMove: logic.applyMove };
  const r = rng(seed);
  let known = verifySyncedState({ ...logic.initialState(), seq: 0 }, rules).verified;
  const synced = [];
  while (!known.state.gameOver && synced.length < maxMoves) {
    const legal = logic.legalMoves(known.state);
    const s = syncedAfter(known, legal[Math.floor(r() * legal.length)], rules);
    synced.push(s);
    known = verifySyncedState(s, rules, known).verified;
  }
  return { rules, synced, known };
}

/** Every way to nudge one value of a state: each number +1, each boolean flipped, each list entry, one level down. */
function tamperings(state) {
  const out = [];
  const skip = ['seq', 'moves', 'lastMove', 'updatedAt', 'stamps'];
  for (const [k, v] of Object.entries(state)) {
    if (skip.includes(k)) continue;
    if (typeof v === 'number') out.push([`${k}+1`, { ...state, [k]: v + 1 }]);
    else if (typeof v === 'boolean') out.push([`${k} flipped`, { ...state, [k]: !v }]);
    else if (Array.isArray(v)) {
      v.forEach((x, i) => { if (typeof x === 'number') out.push([`${k}[${i}]+1`, { ...state, [k]: v.map((y, j) => (j === i ? y + 1 : y)) }]); });
    } else if (v && typeof v === 'object') {
      for (const [k2, x] of Object.entries(v)) {
        if (typeof x === 'number') out.push([`${k}.${k2}+1`, { ...state, [k]: { ...v, [k2]: x + 1 } }]);
        if (Array.isArray(x)) out.push([`${k}.${k2} changed`, { ...state, [k]: { ...v, [k2]: [...x, 0] } }]);
      }
    }
  }
  const fakeWinner = [0, 1, 'draw'].find((w) => w !== state.winner);
  out.push(['winner set', { ...state, winner: fakeWinner, gameOver: true }]);
  out.push(['extra key', { ...state, extra: 1 }]);
  return out;
}

for (const [slug, logic] of games) {
  test(`${slug}: every number 0..99999 that is not a legal move is refused and changes nothing`, () => {
    const { synced } = randomGame(logic, 11);
    // the start, a few positions along a game, and every position where the same player moves again (multi-step turns)
    const picks = new Set([0, 3, 10, Math.floor(synced.length / 2), synced.length - 1]);
    synced.forEach((s, i) => { if (i > 0 && s.currentPlayer === synced[i - 1].currentPlayer && picks.size < 9) picks.add(i); });
    const positions = [logic.initialState(), ...[...picks].filter((i) => i >= 0 && i < synced.length).map((i) => synced[i])];
    for (const pos of positions) {
      const state = structuredClone(pos);
      const before = JSON.stringify(state);
      const legal = new Set(logic.legalMoves(state));
      for (let m = 0; m < 100000; m++) {
        if (legal.has(m)) continue;
        const { newState, meta } = logic.applyMove(state, m);
        if (!meta?.illegal) assert.fail(`${slug}: move ${m} accepted in a position where it is not legal`);
        if (newState !== state && JSON.stringify(newState) !== before) assert.fail(`${slug}: illegal move ${m} changed the position`);
      }
      for (const m of [-1, 0.5, NaN, Infinity, 100000, '1', null, undefined, {}, [1]]) {
        let res;
        try { res = logic.applyMove(state, m); } catch { continue; } // throwing is a refusal too (the check catches it)
        assert.ok(res.meta?.illegal, `${slug}: odd value ${String(m)} accepted`);
      }
      assert.equal(JSON.stringify(state), before, `${slug}: the position was modified in place`);
    }
  });

  test(`${slug}: forged positions, logs and starts are rejected by the other player`, () => {
    const { rules, synced } = randomGame(logic, 23);
    for (const idx of [2, Math.floor(synced.length / 2), synced.length - 1].filter((i) => i >= 1)) {
      const real = synced[idx];
      assert.equal(verifySyncedState(firebaseNormalize(real), rules).ok, true, 'the real state passes');

      // the position does not match the moves
      for (const [what, forged] of tamperings(real)) {
        const res = verifySyncedState(firebaseNormalize(forged), rules);
        assert.equal(res.ok, false, `${slug} @${idx}: ${what} was accepted`);
      }
      // the log was rewritten
      const log = real.moves;
      const variants = [
        ['a move dropped', log.slice(0, -1)],
        ['a move added twice', [...log, log.at(-1)]],
        ['two moves swapped', log.length > 2 ? [log[1], log[0], ...log.slice(2)] : null],
        ['an earlier move changed', log.length > 1 ? [log[0] + 1, ...log.slice(1)] : null],
      ];
      for (const [what, moves] of variants) {
        if (!moves) continue;
        const res = verifySyncedState({ ...real, moves, seq: moves.length }, rules);
        assert.equal(res.ok, false, `${slug} @${idx}: ${what} was accepted`);
      }
      // the counter or the mover do not match
      assert.equal(verifySyncedState({ ...real, seq: real.seq + 1 }, rules).ok, false, `${slug}: wrong seq`);
      assert.equal(verifySyncedState({ ...real, lastMove: { ...real.lastMove, by: 1 - real.lastMove.by } }, rules).ok, false, `${slug}: wrong mover`);
      assert.equal(verifySyncedState({ ...real, lastMove: { by: real.lastMove.by, move: real.lastMove.move + 1 } }, rules).ok, false, `${slug}: lastMove differs from the log`);
    }
    // a room that starts from a rigged position
    const start = { ...logic.initialState(), seq: 0 };
    for (const [what, forged] of tamperings(start)) {
      assert.equal(verifySyncedState(firebaseNormalize(forged), rules).ok, false, `${slug}: rigged start (${what}) accepted`);
    }
  });

  test(`${slug}: the database lets only the player on turn write, and nobody after the end`, () => {
    const A = { uid: 'userA' }, B = { uid: 'userB' }, C = { uid: 'userC' };
    const room = `/rooms/${slug}/K7M2`;
    const SV = { '.sv': 'timestamp' }; // "the server's time": the rules demand it for every move
    let now = 1_800_000_000_000;
    let db = targaryen.database(dbRules, {}, now);
    const write = (user, path, value) => {
      const r = db.as(user).write(path, clean(value), { now });
      if (r.allowed) db = r.newDatabase;
      return r.allowed;
    };
    assert.ok(write(A, room, { state: { ...logic.initialState(), seq: 0, updatedAt: SV }, player0: { name: 'Ann', uid: 'userA' }, limit: 900000, createdAt: 1 }));
    assert.ok(write(B, `${room}/player1`, { name: 'Ben', uid: 'userB', joinedAt: SV }));
    const { synced } = randomGame(logic, 37, 600);
    let prev = { ...logic.initialState() };
    for (const [i, s] of synced.entries()) {
      const onTurn = prev.currentPlayer === 0 ? A : B;
      const other = onTurn === A ? B : A;
      now += 1500;
      const value = { ...s, updatedAt: SV, stamps: [...Object.values(db.snapshot(`${room}/state/stamps`).val() ?? {}), SV] };
      if (i % 7 === 0) {
        assert.equal(write(other, `${room}/state`, value), false, `${slug}: move ${i + 1} written by the player not on turn`);
        assert.equal(write(C, `${room}/state`, value), false, `${slug}: move ${i + 1} written by a stranger`);
      }
      assert.ok(write(onTurn, `${room}/state`, value), `${slug}: honest move ${i + 1} refused`);
      prev = s;
    }
    if (prev.gameOver) {
      const after = { ...prev, seq: prev.seq + 1, updatedAt: SV, stamps: [...Object.values(db.snapshot(`${room}/state/stamps`).val() ?? {}), SV] };
      assert.equal(write(A, `${room}/state`, after), false, `${slug}: write after the end (A)`);
      assert.equal(write(B, `${room}/state`, after), false, `${slug}: write after the end (B)`);
    }
  });

  test(`${slug}: a tampered saved game on this device is not restored`, () => {
    const { synced } = randomGame(logic, 41, 40);
    const moves = synced.at(-1).moves;
    assert.ok(replay(logic, moves), 'the honest game replays');
    const illegalAt = (state) => { const legal = new Set(logic.legalMoves(state)); return [...Array(100000).keys()].find((m) => !legal.has(m)); };
    assert.equal(replay(logic, [illegalAt(logic.initialState()), ...moves]), null, 'an illegal first move');
    const at5 = replay(logic, moves.slice(0, 5)).state;
    assert.equal(replay(logic, [...moves.slice(0, 5), illegalAt(at5)]), null, 'an illegal move later on');
    const raw = { slug, mode: 'ai', level: 'hard', side: 0, names: ['a', 'b'], startedAt: 1 };
    assert.equal(cleanCurrentGame({ ...raw, moves: Array(MAX_LOG + 1).fill(0) }), null, 'an overlong saved log');
    assert.equal(cleanCurrentGame({ ...raw, moves: ['1'] }), null, 'not numbers');
    assert.equal(cleanCurrentGame({ ...raw, slug: '../x', moves }), null, 'a path in the slug');
  });

  test(`${slug}: honest games stay well within the log limit and are checked quickly`, () => {
    let longest = 0;
    let worst = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const { rules, synced } = randomGame(logic, seed);
      longest = Math.max(longest, synced.length);
      const t = performance.now();
      assert.equal(verifySyncedState(synced.at(-1), rules).ok, true);
      worst = Math.max(worst, performance.now() - t);
    }
    assert.ok(longest < MAX_LOG / 2, `${slug}: a random game took ${longest} moves`);
    assert.ok(worst < 1000, `${slug}: checking a whole game took ${Math.round(worst)} ms`);
  });
}
