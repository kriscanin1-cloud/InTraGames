/**
 * The online side of fair throws (the maths is in src/fair.js, the check of the log in src/security.js).
 * No React and no backend here: a driver gets a transport, so the same code is used by the game hook and by the tests,
 * which play two clients against each other through the in-memory backend.
 *
 * Who does what at a throw (log position i, the player on turn is the "roller"):
 *   1. every other seat shows its chain element for i as soon as it sees the throw is due (automatic, `serve`);
 *   2. the roller, once all the others have shown theirs, shows his own, computes the result and writes the throw
 *      as an ordinary move (`throwMove`, then the usual `makeOnlineMove`);
 *   3. everybody re-plays the log and checks the throw against the reveals (`verifySyncedState`).
 * The database rules enforce the order (the roller's reveal is refused until the others' are in), so a client cannot
 * show its value early even by mistake.
 */
import { chanceProblem, makeChain, newSecret, throwOutcome } from '../fair.js';

/** A seat's secret and chain. Building it hashes about 5,000 times (about 50 ms). */
export function newSeatFair(secret = newSecret()) {
  const chain = makeChain(secret);
  return { secret, chain, anchor: chain.anchor };
}

/** What `verifySyncedState` needs from a room (src/security.js). */
export function fairContext(game, code, room) {
  return {
    game,
    code,
    anchors: (room?.players ?? []).map((p) => p?.commit),
    reveals: room?.fair ?? {},
  };
}

/**
 * Is a throw due? `verified` is the result of the last successful check of the log; `rules` has `chance`.
 * Returns null, or { index, roller, ch, reveals, mine, ready }:
 *   index    the log position of the throw (also the position of the reveals)
 *   roller   the seat that throws (the player on turn)
 *   reveals  what is shown so far, one entry per seat (hex or null)
 *   mine     this seat has shown its value
 *   ready    every other seat has shown theirs (the roller may go now)
 */
export function pendingThrow(verified, rules, room, seat) {
  if (!rules.chance || !verified || verified.state.gameOver) return null;
  const ch = rules.chance(verified.state);
  if (!ch || chanceProblem(ch)) return null;
  const index = verified.moves.length;
  const seats = verified.anchors?.length ?? 2;
  const reveals = Array.from({ length: seats }, (_, s) => room?.fair?.[index]?.[s] ?? null);
  return {
    index,
    roller: verified.state.currentPlayer,
    ch,
    reveals,
    mine: Boolean(reveals[seat]),
    ready: reveals.every((r, s) => s === seat || Boolean(r)),
  };
}

/**
 * @param transport  the OnlineTransport
 * @param room       { game, code }
 * @param seat       my seat
 * @param seatFair   from newSeatFair (kept in the saved seat so a reload can go on)
 * @param rules      { chance, ... } of the game
 */
export function createFairDriver({ transport, room, seat, seatFair, rules }) {
  const sent = new Set(); // positions whose reveal is on its way (or in), so a burst of room updates sends one

  /** Shows my value for a position. Resolves false if it was already on its way. */
  async function reveal(index) {
    if (sent.has(index)) return false;
    sent.add(index);
    try {
      await transport.pushReveal(room, index, seat, seatFair.chain.reveal(index));
      return true;
    } catch (e) {
      sent.delete(index); // the next update tries again
      throw e;
    }
  }

  return {
    /** Not the roller: show my value when a throw is due. Resolves true if it sent it now. */
    async serve(verified, roomData) {
      const p = pendingThrow(verified, rules, roomData, seat);
      if (!p || p.roller === seat || p.mine) return false;
      return reveal(p.index);
    },

    /**
     * The roller: when everyone else has shown their value, show mine and return the move that is the throw
     * (null if it is not time yet). The caller writes it like any other move.
     */
    async throwMove(verified, roomData) {
      const p = pendingThrow(verified, rules, roomData, seat);
      if (!p || p.roller !== seat || !p.ready) return null;
      if (!p.mine) await reveal(p.index);
      const reveals = [...p.reveals];
      reveals[seat] = seatFair.chain.reveal(p.index);
      return p.ch.base + throwOutcome({ game: room.game, code: room.code, index: p.index, reveals }, p.ch.weights);
    },
  };
}
