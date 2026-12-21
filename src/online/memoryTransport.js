import { assertTransport, transportError } from './transport.js';
import { isHex32 } from '../fair.js';

/**
 * In-memory backend for tests and offline demos. One backend = one shared "database";
 * `backend.connect(uid)` returns the OnlineTransport of one signed-in user, so two players can be simulated.
 * It enforces the same core rules as database.rules.json: only an empty seat can be taken, only a seated player
 * writes state, only on their turn, with seq + 1; a reveal of a throw (src/fair.js) is the seat owner's, once, for the
 * position the game is at, and the player who throws goes last.
 */
export function createMemoryBackend() {
  const rooms = new Map();          // key -> { state, players, createdAt }
  const listeners = new Map();      // key -> Set<fn>
  const lobbyHooks = new Map();     // `${key}|${uid}` -> true (remove room when that user disconnects)
  const presenceHooks = new Map();  // `${key}|${seat}` -> uid

  const key = (r) => `${r.game}/${r.code}`;
  const clone = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
  const emit = (k) => {
    const room = rooms.has(k) ? clone(rooms.get(k)) : null;
    for (const fn of [...(listeners.get(k) ?? [])]) fn(room);
  };

  function connect(uid) {
    let connected = true;
    const connListeners = new Set();

    const t = {
      async signIn() { return { uid }; },

      async createRoom({ game, code, name, state, commit }) {
        const k = key({ game, code });
        if (rooms.has(k) || (commit !== undefined && !isHex32(commit))) throw transportError('rejected');
        rooms.set(k, { state: clone(state), players: [{ name, uid, online: true, ...(commit ? { commit } : {}) }, null], fair: {}, createdAt: Date.now() });
        emit(k);
      },

      async getRoom(r) {
        const room = rooms.get(key(r));
        return room ? clone(room) : null;
      },

      async joinRoom({ game, code, name, commit }) {
        const k = key({ game, code });
        const room = rooms.get(k);
        if (!room) throw transportError('not-found');
        if (room.players[1]) throw transportError('full');
        if (commit !== undefined && !isHex32(commit)) throw transportError('rejected');
        room.players[1] = { name, uid, online: true, ...(commit ? { commit } : {}) };
        emit(k);
      },

      async pushState(r, state) {
        const k = key(r);
        const room = rooms.get(k);
        if (!room) throw transportError('not-found');
        const seat = room.players.findIndex((p) => p?.uid === uid);
        const old = room.state;
        const ok = seat !== -1
          && old.currentPlayer === seat
          && !old.gameOver
          && state.seq === (old.seq ?? 0) + 1;
        if (!ok) throw transportError('rejected');
        room.state = clone(state);
        emit(k);
      },

      async pushReveal(r, index, seat, hex) {
        const k = key(r);
        const room = rooms.get(k);
        if (!room) throw transportError('not-found');
        const taken = room.fair[index]?.[seat];
        const others = [0, 1].filter((s) => s !== seat);
        const ok = (seat === 0 || seat === 1)
          && room.players[0] && room.players[1]
          && room.players[seat].uid === uid
          && isHex32(hex)
          && index === room.state.seq
          && !room.state.gameOver
          && !taken
          // the player who throws shows his value last
          && (room.state.currentPlayer !== seat || others.every((s) => room.fair[index]?.[s]));
        if (!ok) throw transportError('rejected');
        room.fair[index] = room.fair[index] ?? [null, null];
        room.fair[index][seat] = hex;
        emit(k);
      },

      subscribe(r, { onRoom, onConnection }) {
        const k = key(r);
        if (!listeners.has(k)) listeners.set(k, new Set());
        listeners.get(k).add(onRoom);
        connListeners.add(onConnection);
        queueMicrotask(() => {
          onConnection?.(connected);
          onRoom(rooms.has(k) ? clone(rooms.get(k)) : null);
        });
        return () => { listeners.get(k)?.delete(onRoom); connListeners.delete(onConnection); };
      },

      async setPresence({ game, code, seat }) {
        const k = key({ game, code });
        const room = rooms.get(k);
        if (!room?.players[seat] || room.players[seat].uid !== uid) return;
        room.players[seat].online = true;
        presenceHooks.set(`${k}|${seat}`, uid);
        emit(k);
      },

      async armLobbyCleanup(r) { lobbyHooks.set(`${key(r)}|${uid}`, true); },
      async disarmLobbyCleanup(r) { lobbyHooks.delete(`${key(r)}|${uid}`); },

      async leaveRoom({ game, code, seat }) {
        const k = key({ game, code });
        lobbyHooks.delete(`${k}|${uid}`);
        presenceHooks.delete(`${k}|${seat}`);
        const room = rooms.get(k);
        if (!room) return;
        if (seat === 0 && room.players[0]?.uid === uid) rooms.delete(k);
        else if (seat === 1 && room.players[1]?.uid === uid) room.players[1] = null;
        emit(k);
      },

      /** test helper: drop this user's connection, running the server-side disconnect hooks */
      simulateDisconnect() {
        connected = false;
        connListeners.forEach((fn) => fn?.(false));
        for (const hook of [...lobbyHooks.keys()]) {
          const [k, u] = hook.split('|');
          if (u === uid) { rooms.delete(k); lobbyHooks.delete(hook); emit(k); }
        }
        for (const [hook, u] of [...presenceHooks.entries()]) {
          if (u !== uid) continue;
          const [k, seat] = hook.split('|');
          const room = rooms.get(k);
          if (room?.players[Number(seat)]) { room.players[Number(seat)].online = false; emit(k); }
          presenceHooks.delete(hook);
        }
      },

      /** test helper: back online */
      simulateReconnect() {
        connected = true;
        connListeners.forEach((fn) => fn?.(true));
      },
    };
    assertTransport(t);
    return t;
  }

  return { connect, rooms };
}
