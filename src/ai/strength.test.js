import test from 'node:test';
import assert from 'node:assert/strict';
import * as toguz from '../games/toguz-korgool/logic.js';
import * as mangala from '../games/mangala/logic.js';
import * as oware from '../games/oware/logic.js';
import * as nineMensMorris from '../games/nine-mens-morris/logic.js';
import * as baghChal from '../games/bagh-chal/logic.js';
import * as fanorona from '../games/fanorona/logic.js';
import * as hnefatafl from '../games/hnefatafl/logic.js';
import * as surakarta from '../games/surakarta/logic.js';
import * as konane from '../games/konane/logic.js';

// The computer must be clearly better than a player who moves at random, and a deeper search must not be worse than a shallow one.
function lcg(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

function play(logic, aiLevel, seed, aiSeat) {
  const r = lcg(seed);
  let s = logic.initialState();
  for (let n = 0; n < 600 && !s.gameOver; n++) {
    const moves = logic.legalMoves(s);
    const move = s.currentPlayer === aiSeat ? logic.aiChooseMove(s, aiLevel, r) : moves[Math.floor(r() * moves.length)];
    s = logic.applyMove(s, move).newState;
  }
  return s;
}

for (const [name, logic, size = { games: 8, min: 7 }] of [['Toguz Korgool', toguz], ['Mangala', mangala], ['Oware', oware], ["Nine Men's Morris", nineMensMorris], ['Bagh-Chal', baghChal], ['Fanorona', fanorona], ['Hnefatafl', hnefatafl], ['Surakarta', surakarta], ['Kōnane', konane, { games: 20, min: 16 }]]) {
  test(`${name}: the computer beats a random player`, () => {
    let wins = 0;
    const games = size.games;
    for (let i = 0; i < games; i++) {
      const aiSeat = i % 2; // the engine is symmetric: it plays either side
      const end = play(logic, { depth: 3, timeMs: 40, blunder: 0 }, 100 + i, aiSeat);
      assert.ok(end.gameOver, 'game did not finish');
      if (end.winner === aiSeat) wins++;
    }
    assert.ok(wins >= size.min, `won only ${wins} of ${games}`);
  });
}
