import { useState, useCallback, useRef, useEffect } from 'react';
import { ref, set, get, remove, onValue, onDisconnect } from 'firebase/database';
import { db, ensureAuth } from './firebase';
import { generateRoomCode, normalizeRoomCode, roomPath, sanitizeName, verifyRemoteMove } from './security';
import { prefs } from './prefs';

export { generateRoomCode };

/**
 * Online play on Firebase Realtime Database.
 *
 * Trust model (there is no game server):
 *  1. Database rules (database.rules.json) let only the seated players write, only on their turn, with seq + 1.
 *  2. Every client re-plays each incoming move with the game's own applyMove and stops the game on a mismatch
 *     (verifyRemoteMove), so a tampered client cannot make an impossible position look legitimate.
 *
 * Resilience:
 *  - The seat is remembered in localStorage; `resume()` re-joins after a reload (the anonymous uid persists in the browser).
 *  - The SDK reconnects by itself after a network drop; `connected` shows it, and presence flags tell each side if the other is online.
 *  - A lobby nobody joined is deleted by the server the moment its creator disconnects (onDisconnect); abandoned games are
 *    removed by the scheduled cleanup (scripts/cleanup-rooms.mjs).
 *
 * `error` is a code ('opponentLeft' | 'invalidMove' | 'moveRejected'); the UI translates it.
 */
export function useOnlineGame(initialStateFn, applyMoveFn, gamePrefix = 'toguz') {
  const [roomCode, setRoomCode] = useState('');
  const [playerSeat, setPlayerSeat] = useState(null);
  const [gameState, setGameState] = useState(null);
  const [onlineStatus, setOnlineStatus] = useState('idle'); // idle | waiting | playing | error
  const [opponentName, setOpponentName] = useState('');
  const [myName, setMyName] = useState('');
  const [error, setError] = useState('');
  const [connected, setConnected] = useState(true);
  const [opponentOnline, setOpponentOnline] = useState(true);

  const unsubs = useRef([]);
  const stateRef = useRef(null);   // last accepted state, used for verification
  const session = useRef(null);    // { path, seat }

  const teardown = useCallback(() => {
    unsubs.current.forEach((u) => u());
    unsubs.current = [];
  }, []);
  useEffect(() => teardown, [teardown]);

  const fail = useCallback((code) => {
    setError(code);
    setOnlineStatus('error');
  }, []);

  // presence: mark me online now, offline when the connection dies (the server runs onDisconnect)
  const registerPresence = useCallback(() => {
    const s = session.current;
    if (!s) return;
    const me = ref(db, `${s.path}/player${s.seat}/online`);
    onDisconnect(me).set(false).then(() => set(me, true)).catch(() => {});
  }, []);

  const attach = useCallback((path, seat, { waiting }) => {
    teardown();
    session.current = { path, seat };
    prefs.setSession(gamePrefix, { code: path.split('/').pop(), seat });

    const roomRef = ref(db, path);
    // a lobby that nobody joined disappears when its creator drops off; presence is added once the game starts
    if (waiting) onDisconnect(roomRef).remove().catch(() => {});
    let presenceOn = !waiting;

    unsubs.current.push(onValue(ref(db, '.info/connected'), (snap) => {
      const on = snap.val() === true;
      setConnected(on);
      if (on && presenceOn) registerPresence();
    }));

    unsubs.current.push(onValue(roomRef, (snap) => {
      const data = snap.val();
      if (!data) {
        prefs.setSession(gamePrefix, null);
        fail('opponentLeft');
        return;
      }
      const other = data[`player${1 - seat}`];
      if (other?.name) {
        setOpponentName(sanitizeName(other.name));
        setOpponentOnline(other.online !== false);
        setOnlineStatus((s) => (s === 'error' ? s : 'playing'));
        if (!presenceOn) {
          presenceOn = true;
          if (seat === 0) onDisconnect(roomRef).cancel().catch(() => {}).finally(registerPresence);
          else registerPresence();
        }
      } else if (presenceOn && seat === 0) {
        fail('opponentLeft'); // the guest removed their seat
        return;
      }
      const next = data.state;
      if (!next) return;
      const prev = stateRef.current;
      if (prev && next.seq === prev.seq) return; // our own echo or no change

      // Exactly one step ahead: verify it. After a reconnect several moves can arrive at once; the rules still
      // guarantee each was written by the right player with seq + 1, so a larger gap is accepted as is.
      if (prev && next.seq === (prev.seq ?? 0) + 1) {
        const check = verifyRemoteMove(prev, next, applyMoveFn);
        if (!check.ok) { fail('invalidMove'); return; }
      }
      stateRef.current = next;
      setGameState(next);
    }));
  }, [applyMoveFn, fail, gamePrefix, registerPresence, teardown]);

  const createRoom = useCallback(async (rawName) => {
    const name = sanitizeName(rawName);
    if (!name) throw new Error('Name required');
    setError('');
    const user = await ensureAuth();
    const code = generateRoomCode();
    const path = roomPath(gamePrefix, code);
    const state = { ...initialStateFn(), seq: 0, updatedAt: Date.now() };

    await set(ref(db, path), {
      state,
      player0: { name, uid: user.uid },
      createdAt: Date.now(),
    });

    stateRef.current = state;
    setMyName(name);
    setRoomCode(code);
    setPlayerSeat(0);
    setGameState(state);
    setOpponentName('');
    setOnlineStatus('waiting');
    attach(path, 0, { waiting: true });
    return code;
  }, [initialStateFn, gamePrefix, attach]);

  const joinRoom = useCallback(async (rawCode, rawName) => {
    const name = sanitizeName(rawName);
    const code = normalizeRoomCode(rawCode);
    if (!name) throw new Error('Name required');
    if (!code) throw new Error('Room not found');
    setError('');
    const user = await ensureAuth();
    const path = roomPath(gamePrefix, code);

    const data = (await get(ref(db, path))).val();
    if (!data) throw new Error('Room not found');
    if (data.player1?.name) throw new Error('Room is full');

    try {
      await set(ref(db, `${path}/player1`), { name, uid: user.uid });
    } catch {
      throw new Error('Room is full'); // the rules only allow filling an empty seat, so a lost race lands here
    }

    stateRef.current = data.state;
    setMyName(name);
    setRoomCode(code);
    setPlayerSeat(1);
    setOpponentName(sanitizeName(data.player0?.name));
    setGameState(data.state);
    setOnlineStatus('playing');
    attach(path, 1, { waiting: false });
  }, [gamePrefix, attach]);

  /** Re-enters the room this browser was seated in (after a reload). Resolves true if resumed. */
  const resume = useCallback(async () => {
    const saved = prefs.getSession(gamePrefix);
    if (!saved) return false;
    let path;
    try { path = roomPath(gamePrefix, saved.code); } catch { prefs.setSession(gamePrefix, null); return false; }
    try {
      const user = await ensureAuth();
      const data = (await get(ref(db, path))).val();
      const me = data?.[`player${saved.seat}`];
      if (!data || !me || me.uid !== user.uid) { prefs.setSession(gamePrefix, null); return false; }

      const other = data[`player${1 - saved.seat}`];
      stateRef.current = data.state;
      setMyName(sanitizeName(me.name));
      setRoomCode(saved.code);
      setPlayerSeat(saved.seat);
      setOpponentName(sanitizeName(other?.name));
      setGameState(data.state);
      setOnlineStatus(other?.name ? 'playing' : 'waiting');
      setError('');
      attach(path, saved.seat, { waiting: !other?.name });
      return true;
    } catch {
      return false; // offline right now: keep the saved seat for the next attempt
    }
  }, [gamePrefix, attach]);

  const makeOnlineMove = useCallback(async (pitIdx) => {
    const current = stateRef.current;
    const s = session.current;
    if (!current || !s) return;
    if (current.currentPlayer !== s.seat) return;

    const { newState, meta } = applyMoveFn(current, pitIdx);
    if (meta?.illegal) return;
    const synced = {
      ...newState,
      seq: (current.seq ?? 0) + 1,
      lastMove: { by: s.seat, pit: pitIdx },
      updatedAt: Date.now(),
    };
    try {
      await set(ref(db, `${s.path}/state`), synced);
    } catch {
      setError('moveRejected');
    }
  }, [applyMoveFn]);

  const leaveRoom = useCallback(() => {
    const s = session.current;
    teardown();
    if (s) {
      onDisconnect(ref(db, s.path)).cancel().catch(() => {});
      // best effort; the rules let the creator remove the room and a guest remove their own seat
      remove(ref(db, s.seat === 0 ? s.path : `${s.path}/player1`)).catch(() => {});
    }
    session.current = null;
    stateRef.current = null;
    prefs.setSession(gamePrefix, null);
    setRoomCode('');
    setPlayerSeat(null);
    setGameState(null);
    setOnlineStatus('idle');
    setOpponentName('');
    setMyName('');
    setError('');
    setOpponentOnline(true);
  }, [gamePrefix, teardown]);

  return {
    roomCode, playerSeat, gameState, onlineStatus,
    opponentName, myName, error, connected, opponentOnline,
    createRoom, joinRoom, resume, makeOnlineMove, leaveRoom,
  };
}
