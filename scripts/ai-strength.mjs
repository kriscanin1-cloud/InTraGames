// Measures the computer player against a random player at a given level (GEN-7: the strongest level should win at least
// 45 of 50 games from each side). Too slow for npm test at the real time budget; run it by hand:
//   node scripts/ai-strength.mjs <slug> [games per side = 50] [level = hard]
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const [slug, perSide = '50', level = 'hard'] = process.argv.slice(2);
if (!slug) { console.error('usage: node scripts/ai-strength.mjs <slug> [games per side] [level]'); process.exit(1); }
const logic = await import(pathToFileURL(resolve('src/games', slug, 'logic.js')).href);

function lcg(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

const result = { 0: { win: 0, draw: 0, loss: 0, plies: 0 }, 1: { win: 0, draw: 0, loss: 0, plies: 0 } };
const started = Date.now();
for (const aiSeat of [0, 1]) {
  for (let i = 0; i < Number(perSide); i++) {
    const r = lcg(1000 + i * 7 + aiSeat);
    let s = logic.initialState();
    let n = 0;
    for (; n < 2000 && !s.gameOver; n++) {
      const moves = logic.legalMoves(s);
      const move = s.currentPlayer === aiSeat ? logic.aiChooseMove(s, level, r) : moves[Math.floor(r() * moves.length)];
      s = logic.applyMove(s, move).newState;
    }
    const res = result[aiSeat];
    res.plies += n;
    if (!s.gameOver) res.draw++; else if (s.winner === aiSeat) res.win++; else if (s.winner === 'draw') res.draw++; else res.loss++;
  }
}
const line = (seat) => `AI as player ${seat}: ${result[seat].win} won, ${result[seat].draw} drawn, ${result[seat].loss} lost (avg ${Math.round(result[seat].plies / Number(perSide))} plies)`;
console.log(`${slug}, level ${level}, ${perSide} games per side, ${Math.round((Date.now() - started) / 1000)} s`);
console.log(line(0));
console.log(line(1));
const ok = result[0].win >= Math.ceil(Number(perSide) * 0.9) && result[1].win >= Math.ceil(Number(perSide) * 0.9);
console.log(ok ? 'PASS (at least 90% from each side)' : 'FAIL (less than 90% from a side)');
