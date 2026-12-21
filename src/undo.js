/**
 * "Take back": against the computer, the person's last turn is undone together with everything the computer played after it.
 * The game is rebuilt from the move log (the same way a saved game is restored), so it works for every game through the
 * shell and needs nothing from the game itself. A turn can be several moves in a row (a mill, then the removal of a piece);
 * all of them go back together. Moves are a deterministic log, so a game with chance (dice) must put each throw into the
 * move itself, as the online mode already requires.
 *
 * A game with chance (`logic.chance`): the person takes back a decision, never a throw. The game goes back to just before the
 * person's last move that was not a throw, with the throw that came before it still in the log, so taking back cannot be used to
 * throw again for a better number (one move at a time; the computer's replies after it go too).
 */

/**
 * Where the game goes back to. `moves` is the move log, `humanSeat` the person's player index.
 * Returns { length, state, metas } for the log cut to `length`, or null when there is nothing of the person's to take back
 * (no move of theirs yet, the game is over, or the log does not replay).
 */
export function takeBack(logic, moves, humanSeat) {
  let state = logic.initialState();
  const states = [state]; // states[i] is the position before moves[i]
  const metas = [];
  for (const move of moves) {
    const r = logic.applyMove(state, move);
    if (r.meta?.illegal) return null;
    state = r.newState;
    states.push(state);
    metas.push(r.meta);
  }
  if (state.gameOver) return null;
  if (logic.chance) {
    for (let k = moves.length - 1; k >= 0; k--) {
      if (states[k].currentPlayer === humanSeat && !logic.chance(states[k])) return { length: k, state: states[k], metas: metas.slice(0, k) };
    }
    return null;
  }
  let i = moves.length;
  while (i > 0 && states[i - 1].currentPlayer !== humanSeat) i--; // the computer's replies after the person's last turn
  if (i === 0) return null;
  while (i > 0 && states[i - 1].currentPlayer === humanSeat) i--; // the person's last turn (one or more moves)
  return { length: i, state: states[i], metas: metas.slice(0, i) };
}
