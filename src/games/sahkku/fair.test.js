// Sáhkku online: fair throws between two clients (commit-reveal, same rules as the database), and a cheating roller.
// The attacks of src/online/fairPlay.test.js that apply to a game with throws, run with the real rules of Sáhkku.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as sahkku from './logic.js';
import { playFairGame } from '../../fair.testkit.js';
import { syncedAfter } from '../../security.js';

const rules = { initialState: sahkku.initialState, applyMove: sahkku.applyMove, chance: sahkku.chance };

test('Sáhkku: honest games between two clients finish, with every throw agreed and every move verified', async () => {
  const seen = new Set();
  for (let seed = 1; seed <= 3; seed++) {
    const g = await playFairGame(sahkku, { game: 'sahkku', seed, maxPlies: 3600 });
    assert.equal(g.failure, null, `seed ${seed}: ${g.failure}`);
    assert.equal(g.final.state.gameOver, true);
    g.final.state.moves.forEach((m) => { if (m >= sahkku.THROW && m < sahkku.THROW + 4) seen.add(m - sahkku.THROW); });
    assert.ok(g.final.state.moves.length < sahkku.PLY_LIMIT);
  }
  assert.deepEqual([...seen].sort(), [0, 1, 2, 3], 'all four faces occur');
});

test('Sáhkku: a roller who writes another throw than the agreed one is stopped, at the first throw and in mid-game', async () => {
  for (const at of [0, 40]) {
    let tampered = false;
    const g = await playFairGame(sahkku, {
      game: 'sahkku', seed: 2, maxPlies: 200,
      tamper: ({ ply, move, known, next }) => {
        if (tampered || ply < at || !sahkku.chance(known.state)) return next;
        tampered = true;
        return syncedAfter(known, sahkku.THROW + ((move - sahkku.THROW + 1) % 4), rules);
      },
    });
    assert.ok(tampered, 'a throw was tampered with');
    assert.equal(g.failure, 'unfair-throw', `at ${at}: ${g.failure}`);
  }
});
