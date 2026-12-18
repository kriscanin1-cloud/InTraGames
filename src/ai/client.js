/**
 * Asks the computer player for a move without blocking the page: in a Web Worker (src/ai/worker.js) when the browser
 * has one, otherwise (tests, very old browsers, a worker that failed to start) on the main thread with `fallback`.
 *
 *   const ai = createAiClient(slug, logic.aiChooseMove);
 *   const move = await ai.choose(state, 'hard');
 */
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
      if (data.error) p.fallback(); else p.resolve(data.move);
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

export function createAiClient(slug, fallbackChoose) {
  return {
    choose(state, level) {
      return new Promise((resolve) => {
        const fallback = () => resolve(fallbackChoose(state, level));
        const w = getWorker();
        if (!w) { fallback(); return; }
        const id = nextId++;
        pending.set(id, { resolve, fallback });
        w.postMessage({ id, slug, state, level });
      });
    },
  };
}
