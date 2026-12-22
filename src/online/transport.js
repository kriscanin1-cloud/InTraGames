/**
 * OnlineTransport: the only thing the online game code knows about the backend.
 *
 * The hook (`useOnlineGame`) and the games never import Firebase or Supabase; they talk to a transport.
 * Swapping the backend means writing one more file that satisfies this contract and passes
 * `runTransportContract` (see transport.contract.js).
 *
 * A room is addressed by `{ game, code }` (validated by src/security.js before it reaches a transport).
 *
 * Normalized room shape handed to subscribers and returned by getRoom:
 *   {
 *     state:     object | null,                          // game state incl. sync metadata (seq, lastMove, updatedAt)
 *     players:   [Player | null, Player | null],         // seat 0 = creator, seat 1 = guest
 *     fair:      { [logPosition]: [hex | null, hex | null] },   // reveals of the throws (games with chance only), see src/fair.js
 *     fairAt:    { [logPosition]: [time | null, time | null] }, // BACKEND time at which each seat showed its reveal (chess clocks)
 *     forfeit:   [Forfeit | null, Forfeit | null],              // by the seat that lost: the game was lost by leaving or by resigning
 *     limit:     number | null,                                 // chess clock per player in ms (src/online/clock.js); null in an old room
 *     createdAt: number,
 *   }
 *   Player = { name: string, uid: string, online: boolean, commit?: hex, offlineAt?: number, joinedAt?: number }
 *            // online is true unless the backend says otherwise; commit: the seat's commitment of a game with chance;
 *            // offlineAt: BACKEND time at which the backend noticed the player had dropped off; joinedAt: BACKEND time of taking the seat
 *   Forfeit = { at: number (backend time), reason: 'left' | 'resign' }
 *
 * Times that decide a result are always the backend's own (never the client's clock): a write that carries the placeholder
 * SERVER_TIME (src/online/serverTime.js) gets the backend's time, and the backend refuses any other number in those fields.
 * `onOffset` (see subscribe) tells the offset between this device and the backend, so a clock can run on the screen between writes.
 *
 * Methods (all async unless noted). Errors use `error.code`:
 *   'full'        the seat was taken first
 *   'not-found'   no such room
 *   'rejected'    the backend refused the write (rules / policies)
 *   'offline'     could not reach the backend
 *
 *   signIn()                                  -> { uid }          anonymous identity; same uid across reloads
 *   createRoom({ game, code, name, state, commit?, limit })   -> void     seat 0, writes the initial state (and the seat's commitment) and the clock `limit`
 *   getRoom({ game, code })                   -> Room | null
 *   joinRoom({ game, code, name, commit? })   -> void             seat 1 (with its commitment) and `joinedAt`; throws code 'full' if taken
 *   pushState({ game, code }, state)          -> void             throws 'rejected' when the backend refuses. In a game with a clock
 *                                                                `state.stamps` ends with SERVER_TIME (the new move's time) and so does `state.updatedAt`
 *   pushReveal({ game, code }, index, seat, hex) -> void          show my chain element for the throw at log position `index`;
 *                                                                the backend accepts it only once, for the position the game is at,
 *                                                                from the seat's own user, and from the player who throws only
 *                                                                after all the others have shown theirs. Throws 'rejected' otherwise.
 *   claimForfeit({ game, code }, seat)        -> void             the other player (seat) has been offline for REJOIN_MS: the game is lost
 *                                                                for them. Throws 'rejected' unless the backend agrees (it checks its own time)
 *   subscribe({ game, code }, handlers)       -> unsubscribe()    (sync)
 *        handlers.onRoom(room | null)         null = the room was deleted
 *        handlers.onConnection(boolean)       backend reachable or not
 *        handlers.onOffset(ms)                backend time minus this device's time (optional; 0 when unknown)
 *   setPresence({ game, code, seat })         -> void             mark me online; backend marks me offline (and stamps `offlineAt`) on disconnect
 *   armLobbyCleanup({ game, code })           -> void             delete the room if the creator disconnects (lobby only)
 *   disarmLobbyCleanup({ game, code })        -> void
 *   leaveRoom({ game, code, seat, resign? })  -> void             creator deletes the room, guest frees seat 1 (best effort);
 *                                                                with `resign` the loss is written first, so the other player sees a win
 */

export const TRANSPORT_METHODS = [
  'signIn', 'createRoom', 'getRoom', 'joinRoom', 'pushState', 'pushReveal', 'claimForfeit',
  'subscribe', 'setPresence', 'armLobbyCleanup', 'disarmLobbyCleanup', 'leaveRoom',
];

export function assertTransport(t) {
  for (const m of TRANSPORT_METHODS) {
    if (typeof t?.[m] !== 'function') throw new Error(`OnlineTransport is missing method "${m}"`);
  }
  return t;
}

export function transportError(code, message = code) {
  const err = new Error(message);
  err.code = code;
  return err;
}

let current = null;

/** Called once at startup (src/online/index.js) or by tests to inject an in-memory transport. */
export function setTransport(t) {
  current = assertTransport(t);
}

export function getTransport() {
  if (!current) throw new Error('No OnlineTransport configured');
  return current;
}
