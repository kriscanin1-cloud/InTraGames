import { ref, set, get, remove, onValue, onDisconnect } from 'firebase/database';
import { db, ensureAuth } from '../firebase';
import { roomPath } from '../security';
import { isHex32 } from '../fair';
import { normalizeFair } from './fairRoom';
import { assertTransport, transportError } from './transport';

function toRoom(data) {
  if (!data) return null;
  const player = (p) => (p && p.name ? { name: String(p.name), uid: String(p.uid ?? ''), online: p.online !== false, ...(isHex32(p.commit) ? { commit: p.commit } : {}) } : null);
  return {
    state: data.state ?? null,
    players: [player(data.player0), player(data.player1)],
    fair: normalizeFair(data.fair),
    createdAt: data.createdAt ?? 0,
  };
}

/** Firebase Realtime Database implementation of OnlineTransport. Rules: database.rules.json. */
export function createFirebaseTransport() {
  const roomRef = (r) => ref(db, roomPath(r.game, r.code));

  return assertTransport({
    async signIn() {
      const user = await ensureAuth();
      return { uid: user.uid };
    },

    async createRoom({ game, code, name, state, commit }) {
      const { uid } = await this.signIn();
      try {
        await set(roomRef({ game, code }), {
          state,
          player0: { name, uid, ...(commit ? { commit } : {}) },
          createdAt: Date.now(),
        });
      } catch {
        throw transportError('rejected');
      }
    },

    async getRoom(r) {
      await ensureAuth(); // the rules only let signed-in users read; a first-time visitor may not be signed in yet
      return toRoom((await get(roomRef(r))).val());
    },

    async joinRoom({ game, code, name, commit }) {
      const { uid } = await this.signIn();
      try {
        // the rules only allow filling an empty seat, so a lost race lands here
        await set(ref(db, `${roomPath(game, code)}/player1`), { name, uid, ...(commit ? { commit } : {}) });
      } catch {
        throw transportError('full');
      }
    },

    async pushState(r, state) {
      try {
        await set(ref(db, `${roomPath(r.game, r.code)}/state`), state);
      } catch {
        throw transportError('rejected');
      }
    },

    async pushReveal(r, index, seat, hex) {
      if (!Number.isInteger(index) || index < 0 || index > 9999 || (seat !== 0 && seat !== 1)) throw transportError('rejected');
      try {
        await set(ref(db, `${roomPath(r.game, r.code)}/fair/${index}/${seat}`), hex);
      } catch {
        throw transportError('rejected');
      }
    },

    subscribe(r, { onRoom, onConnection }) {
      const offConn = onValue(ref(db, '.info/connected'), (snap) => onConnection?.(snap.val() === true));
      const offRoom = onValue(roomRef(r), (snap) => onRoom(toRoom(snap.val())));
      return () => { offConn(); offRoom(); };
    },

    async setPresence({ game, code, seat }) {
      const me = ref(db, `${roomPath(game, code)}/player${seat}/online`);
      try {
        await onDisconnect(me).set(false);
        await set(me, true);
      } catch { /* presence is best effort */ }
    },

    async armLobbyCleanup(r) {
      try { await onDisconnect(roomRef(r)).remove(); } catch { /* best effort */ }
    },

    async disarmLobbyCleanup(r) {
      try { await onDisconnect(roomRef(r)).cancel(); } catch { /* best effort */ }
    },

    async leaveRoom({ game, code, seat }) {
      const path = roomPath(game, code);
      try { await onDisconnect(ref(db, path)).cancel(); } catch { /* ignore */ }
      try { await remove(seat === 0 ? ref(db, path) : ref(db, `${path}/player1`)); } catch { /* ignore */ }
    },
  });
}
