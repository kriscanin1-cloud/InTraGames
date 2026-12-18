/**
 * The computer player runs here, off the main thread, so the board keeps animating while it thinks
 * (on "Master" a move takes up to 0.7 s). Each game's logic is loaded on demand, the first time it is asked for.
 *
 *   in:  { id, slug, state, level }
 *   out: { id, move }  or  { id, error }
 */
const logics = import.meta.glob('../games/*/logic.js');
const LEVELS = ['easy', 'medium', 'hard'];

self.onmessage = async (event) => {
  // A dedicated worker only hears the page that started it (its messages carry an empty origin). Anything else,
  // or a message that is not a well-formed request, is ignored.
  if (event.origin && event.origin !== self.location.origin) return;
  const { id, slug, state, level } = event.data ?? {};
  if (!Number.isInteger(id) || typeof slug !== 'string' || !state || typeof state !== 'object' || !LEVELS.includes(level)) return;
  try {
    const load = logics[`../games/${slug}/logic.js`];
    if (!load) throw new Error(`unknown game ${slug}`);
    const logic = await load();
    self.postMessage({ id, move: logic.aiChooseMove(state, level) });
  } catch (e) {
    self.postMessage({ id, error: String(e?.message ?? e) });
  }
};
