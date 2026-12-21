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
 *     createdAt: number,
 *   }
 *   Player = { name: string, uid: string, online: boolean, commit?: hex }   // online is true unless the backend says otherwise;
 *                                                                          // commit: the seat's commitment of a game with chance
 *
 * Methods (all async unless noted). Errors use `error.code`:
 *   'full'        the seat was taken first
 *   'not-found'   no such room
 *   'rejected'    the backend refused the write (rules / policies)
 *   'offline'     could not reach the backend
 *
 *   signIn()                                  -> { uid }          anonymous identity; same uid across reloads
 *   createRoom({ game, code, name, state, commit? })   -> void     seat 0, writes the initial state (and the seat's commitment)
 *   getRoom({ game, code })                   -> Room | null
 *   joinRoom({ game, code, name, commit? })   -> void             seat 1 (with its commitment); throws code 'full' if taken
 *   pushState({ game, code }, state)          -> void             throws 'rejected' when the backend refuses
 *   pushReveal({ game, code }, index, seat, hex) -> void          show my chain element for the throw at log position `index`;
 *                                                                the backend accepts it only once, for the position the game is at,
 *                                                                from the seat's own user, and from the player who throws only
 *                                                                after all the others have shown theirs. Throws 'rejected' otherwise.
 *   subscribe({ game, code }, handlers)       -> unsubscribe()    (sync)
 *        handlers.onRoom(room | null)         null = the room was deleted
 *        handlers.onConnection(boolean)       backend reachable or not
 *   setPresence({ game, code, seat })         -> void             mark me online; backend marks me offline on disconnect
 *   armLobbyCleanup({ game, code })           -> void             delete the room if the creator disconnects (lobby only)
 *   disarmLobbyCleanup({ game, code })        -> void
 *   leaveRoom({ game, code, seat })           -> void             creator deletes the room, guest frees seat 1 (best effort)
 */

export const TRANSPORT_METHODS = [
  'signIn', 'createRoom', 'getRoom', 'joinRoom', 'pushState', 'pushReveal',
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
