/**
 * The computer player runs here, off the main thread, so the board keeps animating while it thinks
 * (on "Master" a move takes up to 0.7 s). Each game's logic is loaded on demand, the first time it is asked for.
 *
 *   in:  { id, slug, state, level }
 *   out: { id, move }  or  { id, error }
 */
const logics = import.meta.glob('../games/*/logic.js');

self.onmessage = async ({ data: { id, slug, state, level } }) => {
  try {
    const load = logics[`../games/${slug}/logic.js`];
    if (!load) throw new Error(`unknown game ${slug}`);
    const logic = await load();
    self.postMessage({ id, move: logic.aiChooseMove(state, level) });
  } catch (e) {
    self.postMessage({ id, error: String(e?.message ?? e) });
  }
};
