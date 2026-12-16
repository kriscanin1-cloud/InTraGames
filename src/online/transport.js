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
 *     createdAt: number,
 *   }
 *   Player = { name: string, uid: string, online: boolean }   // online is true unless the backend says otherwise
 *
 * Methods (all async unless noted). Errors use `error.code`:
 *   'full'        the seat was taken first
 *   'not-found'   no such room
 *   'rejected'    the backend refused the write (rules / policies)
 *   'offline'     could not reach the backend
 *
 *   signIn()                                  -> { uid }          anonymous identity; same uid across reloads
 *   createRoom({ game, code, name, state })   -> void             seat 0, writes the initial state
 *   getRoom({ game, code })                   -> Room | null
 *   joinRoom({ game, code, name })            -> void             seat 1; throws code 'full' if taken
 *   pushState({ game, code }, state)          -> void             throws 'rejected' when the backend refuses
 *   subscribe({ game, code }, handlers)       -> unsubscribe()    (sync)
 *        handlers.onRoom(room | null)         null = the room was deleted
 *        handlers.onConnection(boolean)       backend reachable or not
 *   setPresence({ game, code, seat })         -> void             mark me online; backend marks me offline on disconnect
 *   armLobbyCleanup({ game, code })           -> void             delete the room if the creator disconnects (lobby only)
 *   disarmLobbyCleanup({ game, code })        -> void
 *   leaveRoom({ game, code, seat })           -> void             creator deletes the room, guest frees seat 1 (best effort)
 */

export const TRANSPORT_METHODS = [
  'signIn', 'createRoom', 'getRoom', 'joinRoom', 'pushState',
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
