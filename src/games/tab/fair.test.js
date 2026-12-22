// Tâb online: fair throws between two clients (commit-reveal, same rules as the database), and a cheating roller.
// The attacks of src/online/fairPlay.test.js that apply to a game with throws, run with the real rules of Tâb.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as tab from './logic.js';
import { playFairGame } from '../../fair.testkit.js';
import { syncedAfter } from '../../security.js';

const rules = { initialState: tab.initialState, applyMove: tab.applyMove, chance: tab.chance };

test('Tâb: honest games between two clients finish, with every throw agreed and every move verified', async () => {
  const seen = new Set();
  for (let seed = 1; seed <= 3; seed++) {
    const g = await playFairGame(tab, { game: 'tab', seed, maxPlies: 2100 });
    assert.equal(g.failure, null, `seed ${seed}: ${g.failure}`);
    assert.equal(g.final.state.gameOver, true);
    g.final.state.moves.forEach((m) => { if (m >= tab.THROW && m < tab.THROW + 5) seen.add(m - tab.THROW); });
    assert.ok(g.final.state.moves.length < tab.PLY_LIMIT);
  }
  assert.deepEqual([...seen].sort(), [0, 1, 2, 3, 4], 'all five outcomes of the throw occur');
});

test('Tâb: a roller who writes another throw than the agreed one is stopped, at the first throw and in mid-game', async () => {
  for (const at of [0, 12]) {
    let tampered = false;
    const g = await playFairGame(tab, {
      game: 'tab', seed: 2, maxPlies: 200,
      tamper: ({ ply, move, known, next }) => {
        if (tampered || ply < at || !tab.chance(known.state)) return next;
        tampered = true;
        return syncedAfter(known, tab.THROW + ((move - tab.THROW + 1) % 5), rules);
      },
    });
    assert.ok(tampered, 'a throw was tampered with');
    assert.equal(g.failure, 'unfair-throw', `at ${at}: ${g.failure}`);
  }
});

test('Tâb: a throw that passes the turn, and a SKIP, are moves like any other online', async () => {
  const g = await playFairGame(tab, { game: 'tab', seed: 5, maxPlies: 400 });
  assert.equal(g.failure, null);
  const moves = g.final.state.moves;
  assert.ok(moves.length > 100);
  assert.ok(moves.every((m) => Number.isInteger(m) && m >= 0 && m <= 99999));
});
