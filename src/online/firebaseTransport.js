import { ref, set, get, remove, onValue, onDisconnect, serverTimestamp } from 'firebase/database';
import { db, ensureAuth } from '../firebase';
import { roomPath } from '../security';
import { isHex32 } from '../fair';
import { normalizeFair, normalizeFairAt, normalizeForfeit } from './fairRoom';
import { resolveServerTime } from './serverTime';
import { assertTransport, transportError } from './transport';

function toRoom(data) {
  if (!data) return null;
  const time = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
  const player = (p) => (p && p.name ? {
    name: String(p.name),
    uid: String(p.uid ?? ''),
    online: p.online !== false,
    ...(isHex32(p.commit) ? { commit: p.commit } : {}),
    ...(time(p.offlineAt) !== undefined ? { offlineAt: p.offlineAt } : {}),
    ...(time(p.joinedAt) !== undefined ? { joinedAt: p.joinedAt } : {}),
  } : null);
  return {
    state: data.state ?? null,
    players: [player(data.player0), player(data.player1)],
    fair: normalizeFair(data.fair),
    fairAt: normalizeFairAt(data.fair),
    forfeit: normalizeForfeit(data.forfeit),
    limit: time(data.limit) ?? null,
    createdAt: data.createdAt ?? 0,
  };
}

/** The placeholder SERVER_TIME of a state becomes Firebase's own (the same thing, built by the SDK). */
const stamped = (value) => resolveServerTime(value, () => serverTimestamp());

/** Firebase Realtime Database implementation of OnlineTransport. Rules: database.rules.json. */
export function createFirebaseTransport() {
  const roomRef = (r) => ref(db, roomPath(r.game, r.code));

  return assertTransport({
    async signIn() {
      const user = await ensureAuth();
      return { uid: user.uid };
    },

    async createRoom({ game, code, name, state, commit, limit }) {
      const { uid } = await this.signIn();
      try {
        await set(roomRef({ game, code }), {
          state: stamped(state),
          limit,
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
        await set(ref(db, `${roomPath(game, code)}/player1`), { name, uid, joinedAt: serverTimestamp(), ...(commit ? { commit } : {}) });
      } catch {
        throw transportError('full');
      }
    },

    async pushState(r, state) {
      try {
        await set(ref(db, `${roomPath(r.game, r.code)}/state`), stamped(state));
      } catch {
        throw transportError('rejected');
      }
    },

    async pushReveal(r, index, seat, hex) {
      if (!Number.isInteger(index) || index < 0 || index > 9999 || (seat !== 0 && seat !== 1)) throw transportError('rejected');
      const base = `${roomPath(r.game, r.code)}/fair/${index}`;
      try {
        await set(ref(db, `${base}/${seat}`), hex);
      } catch {
        throw transportError('rejected');
      }
      // when the value was shown, by the backend's clock (the rules only accept it after the value itself, once);
      // a failure here is not fatal: without it the clocks charge the whole stretch to the one who had to show first
      try { await set(ref(db, `${base}/a${seat}`), serverTimestamp()); } catch { /* best effort */ }
    },

    async claimForfeit(r, seat) {
      if (seat !== 0 && seat !== 1) throw transportError('rejected');
      try {
        await set(ref(db, `${roomPath(r.game, r.code)}/forfeit/${seat}`), { at: serverTimestamp(), reason: 'left' });
      } catch {
        throw transportError('rejected');
      }
    },

    subscribe(r, { onRoom, onConnection, onOffset }) {
      const offConn = onValue(ref(db, '.info/connected'), (snap) => onConnection?.(snap.val() === true));
      const offOffset = onValue(ref(db, '.info/serverTimeOffset'), (snap) => { if (typeof snap.val() === 'number') onOffset?.(snap.val()); });
      const offRoom = onValue(roomRef(r), (snap) => onRoom(toRoom(snap.val())));
      return () => { offConn(); offOffset(); offRoom(); };
    },

    async setPresence({ game, code, seat }) {
      const base = `${roomPath(game, code)}/player${seat}`;
      const me = ref(db, `${base}/online`);
      const since = ref(db, `${base}/offlineAt`);
      try {
        // the server runs both when it notices the connection is gone: it stamps the time itself, the client cannot
        await onDisconnect(me).set(false);
        await onDisconnect(since).set(serverTimestamp());
        await set(me, true);
        await remove(since);
      } catch { /* presence is best effort */ }
    },

    async armLobbyCleanup(r) {
      try { await onDisconnect(roomRef(r)).remove(); } catch { /* best effort */ }
    },

    async disarmLobbyCleanup(r) {
      try { await onDisconnect(roomRef(r)).cancel(); } catch { /* best effort */ }
    },

    async leaveRoom({ game, code, seat, resign }) {
      const path = roomPath(game, code);
      // a game in progress is lost by leaving it: write that first, so the other player sees a win and not a vanished room
      if (resign) { try { await set(ref(db, `${path}/forfeit/${seat}`), { at: serverTimestamp(), reason: 'resign' }); } catch { /* ignore */ } }
      try { await onDisconnect(ref(db, path)).cancel(); } catch { /* ignore */ }
      try { await remove(seat === 0 ? ref(db, path) : ref(db, `${path}/player1`)); } catch { /* ignore */ }
    },
  });
}
