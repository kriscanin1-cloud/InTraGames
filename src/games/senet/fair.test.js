// The Senet online: fair throws between two clients (commit-reveal, same rules as the database), and a cheating roller.
// The attacks of src/online/fairPlay.test.js that apply to a game with throws, run with the real rules of Senet.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as ur from './logic.js';
import { playFairGame } from '../../fair.testkit.js';
import { syncedAfter } from '../../security.js';

const rules = { initialState: ur.initialState, applyMove: ur.applyMove, chance: ur.chance };

test('Senet: honest games between two clients finish, with every throw agreed and every move verified', async () => {
  const seen = new Set();
  for (let seed = 1; seed <= 3; seed++) {
    const g = await playFairGame(ur, { game: 'senet', seed, maxPlies: 2100 });
    assert.equal(g.failure, null, `seed ${seed}: ${g.failure}`);
    assert.equal(g.final.state.gameOver, true);
    g.final.state.moves.forEach((m) => { if (m >= ur.THROW && m < ur.THROW + 5) seen.add(m - ur.THROW); });
    assert.ok(g.final.state.moves.length < ur.PLY_LIMIT);
  }
  assert.deepEqual([...seen].sort(), [0, 1, 2, 3, 4], 'all five outcomes of the throw occur');
});

test('Senet: a roller who writes another throw than the agreed one is stopped, at the first throw and in mid-game', async () => {
  for (const at of [0, 12]) {
    let tampered = false;
    const g = await playFairGame(ur, {
      game: 'senet', seed: 2, maxPlies: 200,
      tamper: ({ ply, move, known, next }) => {
        if (tampered || ply < at || !ur.chance(known.state)) return next;
        tampered = true;
        return syncedAfter(known, ur.THROW + ((move - ur.THROW + 1) % 5), rules);
      },
    });
    assert.ok(tampered, 'a throw was tampered with');
    assert.equal(g.failure, 'unfair-throw', `at ${at}: ${g.failure}`);
  }
});
