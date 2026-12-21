/**
 * Asks the computer player for a move without blocking the page: in a Web Worker (src/ai/worker.js) when the browser
 * has one, otherwise (tests, very old browsers, a worker that failed to start) on the main thread with `fallback`.
 *
 *   const ai = createAiClient(slug, logic.aiChooseMove, logic);
 *   const move = await ai.choose(state, 'hard');
 *   const { move, why } = await ai.chooseExplained(state, 'hard');   // why: [{ id, n? }] or null (src/ai/explain.js)
 */
import { cleanWhy, explainMove } from './explain.js';

let worker = null;
let workerBroken = false;
let nextId = 1;
const pending = new Map();

function getWorker() {
  if (worker || workerBroken) return worker;
  if (typeof Worker === 'undefined') { workerBroken = true; return null; }
  try {
    worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = (event) => {
      // only our own worker can post here; still, accept nothing from another origin and nothing we did not ask for
      if (event.origin && event.origin !== window.location.origin) return;
      const data = event.data ?? {};
      const p = pending.get(data.id);
      if (!p) return;
      pending.delete(data.id);
      if (data.error) p.fallback(); else p.resolve({ move: data.move, why: cleanWhy(data.why) });
    };
    worker.onerror = () => {
      // the worker could not start or crashed: answer every waiting request on the main thread from now on
      workerBroken = true;
      worker = null;
      for (const p of pending.values()) p.fallback();
      pending.clear();
    };
  } catch {
    workerBroken = true;
    worker = null;
  }
  return worker;
}

/** `rules` (the game's legalMoves and applyMove) lets the page explain a move itself when there is no worker. */
export function createAiClient(slug, fallbackChoose, rules) {
  const chooseExplained = (state, level) => new Promise((resolve) => {
    const fallback = () => {
      const move = fallbackChoose(state, level);
      let why = null;
      try { why = move === -1 || !rules || rules.chance ? null : cleanWhy(explainMove(rules, state, move)); } catch { /* no explanation */ }
      resolve({ move, why });
    };
    const w = getWorker();
    if (!w) { fallback(); return; }
    const id = nextId++;
    pending.set(id, { resolve, fallback });
    w.postMessage({ id, slug, state, level });
  });
  return {
    chooseExplained,
    choose: async (state, level) => (await chooseExplained(state, level)).move,
  };
}
