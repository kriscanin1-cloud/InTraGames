import { useState, useCallback, useRef, useEffect } from 'react';
import { getTransport } from './online/transport';
import { generateRoomCode, normalizeRoomCode, roomPath, sanitizeName, verifyRemoteMove } from './security';
import { prefs } from './prefs';

export { generateRoomCode };

/**
 * Online play, independent of the backend: every call goes through the OnlineTransport (src/online/transport.js).
 * Today that is Firebase Realtime Database (src/online/firebaseTransport.js).
 *
 * Trust model (there is no game server):
 *  1. The backend rules (database.rules.json for Firebase) let only the seated players write, only on their turn, with seq + 1.
 *  2. Every client re-plays each incoming move with the game's own applyMove and stops the game on a mismatch
 *     (verifyRemoteMove), so a tampered client cannot make an impossible position look legitimate.
 *
 * Resilience:
 *  - The seat is remembered in localStorage; `resume()` re-joins after a reload (the anonymous uid persists in the browser).
 *  - The SDK reconnects by itself after a network drop; `connected` shows it, and presence flags tell each side if the other is online.
 *  - A lobby nobody joined is deleted by the server the moment its creator disconnects (armLobbyCleanup); abandoned games are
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
  const session = useRef(null);    // { room: {game, code}, seat }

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
    getTransport().setPresence({ ...s.room, seat: s.seat });
  }, []);

  const attach = useCallback((room, seat, { waiting }) => {
    teardown();
    const transport = getTransport();
    session.current = { room, seat };
    prefs.setSession(gamePrefix, { code: room.code, seat });

    // a lobby that nobody joined disappears when its creator drops off; presence is added once the game starts
    if (waiting) transport.armLobbyCleanup(room);
    let presenceOn = !waiting;

    unsubs.current.push(transport.subscribe(room, {
      onConnection: (on) => {
        setConnected(on);
        if (on && presenceOn) registerPresence();
      },
      onRoom: (data) => {
      if (!data) {
        prefs.setSession(gamePrefix, null);
        fail('opponentLeft');
        return;
      }
      const other = data.players[1 - seat];
      if (other) {
        setOpponentName(sanitizeName(other.name));
        setOpponentOnline(other.online);
        setOnlineStatus((s) => (s === 'error' ? s : 'playing'));
        if (!presenceOn) {
          presenceOn = true;
          if (seat === 0) transport.disarmLobbyCleanup(room).finally(registerPresence);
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
      },
    }));
  }, [applyMoveFn, fail, gamePrefix, registerPresence, teardown]);

  const createRoom = useCallback(async (rawName) => {
    const name = sanitizeName(rawName);
    if (!name) throw new Error('Name required');
    setError('');
    const transport = getTransport();
    // short codes can collide with a room that already exists: pick another one instead of failing
    let code = '';
    let room = null;
    for (let attempt = 0; attempt < 8; attempt++) {
      code = generateRoomCode();
      roomPath(gamePrefix, code); // validates the game id and code before they reach a backend
      room = { game: gamePrefix, code };
      if (!(await transport.getRoom(room))) break;
      if (attempt === 7) throw new Error('No free room code');
    }
    const state = { ...initialStateFn(), seq: 0, updatedAt: Date.now() };

    await transport.createRoom({ ...room, name, state });

    stateRef.current = state;
    setMyName(name);
    setRoomCode(code);
    setPlayerSeat(0);
    setGameState(state);
    setOpponentName('');
    setOnlineStatus('waiting');
    attach(room, 0, { waiting: true });
    return code;
  }, [initialStateFn, gamePrefix, attach]);

  const joinRoom = useCallback(async (rawCode, rawName) => {
    const name = sanitizeName(rawName);
    const code = normalizeRoomCode(rawCode);
    if (!name) throw new Error('Name required');
    if (!code) throw new Error('Room not found');
    setError('');
    roomPath(gamePrefix, code);
    const room = { game: gamePrefix, code };
    const transport = getTransport();

    const data = await transport.getRoom(room);
    if (!data) throw new Error('Room not found');
    if (data.players[1]) throw new Error('Room is full');

    try {
      await transport.joinRoom({ ...room, name });
    } catch (e) {
      throw new Error(e?.code === 'not-found' ? 'Room not found' : 'Room is full'); // a lost race lands here
    }

    stateRef.current = data.state;
    setMyName(name);
    setRoomCode(code);
    setPlayerSeat(1);
    setOpponentName(sanitizeName(data.players[0]?.name));
    setGameState(data.state);
    setOnlineStatus('playing');
    attach(room, 1, { waiting: false });
  }, [gamePrefix, attach]);

  /** Re-enters the room this browser was seated in (after a reload). Resolves true if resumed. */
  const resume = useCallback(async () => {
    const saved = prefs.getSession(gamePrefix);
    if (!saved) return false;
    try { roomPath(gamePrefix, saved.code); } catch { prefs.setSession(gamePrefix, null); return false; }
    const room = { game: gamePrefix, code: saved.code };
    try {
      const transport = getTransport();
      const user = await transport.signIn();
      const data = await transport.getRoom(room);
      const me = data?.players[saved.seat];
      if (!data || !me || me.uid !== user.uid) { prefs.setSession(gamePrefix, null); return false; }

      const other = data.players[1 - saved.seat];
      stateRef.current = data.state;
      setMyName(sanitizeName(me.name));
      setRoomCode(saved.code);
      setPlayerSeat(saved.seat);
      setOpponentName(sanitizeName(other?.name));
      setGameState(data.state);
      setOnlineStatus(other ? 'playing' : 'waiting');
      setError('');
      attach(room, saved.seat, { waiting: !other });
      return true;
    } catch {
      return false; // offline right now: keep the saved seat for the next attempt
    }
  }, [gamePrefix, attach]);

  const makeOnlineMove = useCallback(async (move) => {
    const current = stateRef.current;
    const s = session.current;
    if (!current || !s) return;
    if (current.currentPlayer !== s.seat) return;

    const { newState, meta } = applyMoveFn(current, move);
    if (meta?.illegal) return;
    const synced = {
      ...newState,
      seq: (current.seq ?? 0) + 1,
      // `pit` is also written while the number is small, so a browser still running the previous version keeps working
      lastMove: move < 100 ? { by: s.seat, move, pit: move } : { by: s.seat, move },
      updatedAt: Date.now(),
    };
    try {
      await getTransport().pushState(s.room, synced);
    } catch {
      setError('moveRejected');
    }
  }, [applyMoveFn]);

  const leaveRoom = useCallback(() => {
    const s = session.current;
    teardown();
    // best effort; the creator removes the room, a guest frees their own seat
    if (s) getTransport().leaveRoom({ ...s.room, seat: s.seat }).catch(() => {});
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
