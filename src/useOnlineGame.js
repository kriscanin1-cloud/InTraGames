import { useState, useCallback, useRef, useEffect } from 'react';
import { getTransport } from './online/transport';
import { canonicalState, generateRoomCode, normalizeRoomCode, roomPath, sanitizeName, syncedAfter, verifySyncedState } from './security';
import { prefs } from './prefs';

export { generateRoomCode };

/**
 * Online play, independent of the backend: every call goes through the OnlineTransport (src/online/transport.js).
 * Today that is Firebase Realtime Database (src/online/firebaseTransport.js).
 *
 * Trust model (there is no game server):
 *  1. The backend rules (database.rules.json for Firebase) let only the seated players write, only on their turn, with seq + 1.
 *  2. The state carries the log of every move. Each client re-plays that log with the game's own applyMove whenever a
 *     state arrives (also when joining and after a reload) and stops the game on a mismatch (verifySyncedState), so a
 *     tampered client can neither invent a position, skip the check by writing twice, nor rig the starting board.
 *
 * Resilience:
 *  - The seat is remembered in localStorage; `resume()` re-joins after a reload (the anonymous uid persists in the browser).
 *  - The SDK reconnects by itself after a network drop; `connected` shows it, and presence flags tell each side if the other is online.
 *  - A lobby nobody joined is deleted by the server the moment its creator disconnects (armLobbyCleanup); abandoned games are
 *    removed by the scheduled cleanup (scripts/cleanup-rooms.mjs).
 *
 * `error` is a code ('opponentLeft' | 'invalidMove' | 'moveRejected'); the UI translates it. 'moveRejected' is shown
 * for a moment and clears itself (`notice`), the others end the game.
 * `metas`: applyMove's meta for every move so far, in order (the history, rebuilt from the verified log).
 */
export function useOnlineGame(initialStateFn, applyMoveFn, gamePrefix) {
  const [roomCode, setRoomCode] = useState('');
  const [playerSeat, setPlayerSeat] = useState(null);
  const [gameState, setGameState] = useState(null);
  const [onlineStatus, setOnlineStatus] = useState('idle'); // idle | waiting | playing | error
  const [opponentName, setOpponentName] = useState('');
  const [myName, setMyName] = useState('');
  const [error, setError] = useState('');
  const [connected, setConnected] = useState(true);
  const [opponentOnline, setOpponentOnline] = useState(true);
  const [metas, setMetas] = useState([]);
  const [notice, setNotice] = useState('');

  // the game's rules are module-level functions: they never change while the page is open
  const rules = useRef({ initialState: initialStateFn, applyMove: applyMoveFn });

  const unsubs = useRef([]);
  const verifiedRef = useRef(null); // { moves, state, metas } of the last state that passed verification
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

  // accept a state that passed verification
  const accept = useCallback((state, verified) => {
    verifiedRef.current = verified;
    setGameState(state);
    setMetas(verified.metas);
  }, []);

  // a rejected move is not fatal: say so for a moment, the board stays playable
  const noticeTimer = useRef(null);
  const flash = useCallback((code) => {
    setNotice(code);
    clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(''), 4000);
  }, []);
  useEffect(() => () => clearTimeout(noticeTimer.current), []);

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
      const known = verifiedRef.current;
      if (known && next.seq === known.moves.length) return; // our own echo, or only the players changed

      // any number of new moves (or an undone write of ours) is re-played from the log
      const check = verifySyncedState(next, rules.current, known);
      if (!check.ok) { fail('invalidMove'); return; }
      accept(next, check.verified);
      },
    }));
  }, [accept, fail, gamePrefix, registerPresence, teardown]);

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

    accept(state, { moves: [], state: canonicalState(initialStateFn()), metas: [] });
    setMyName(name);
    setRoomCode(code);
    setPlayerSeat(0);
    setOpponentName('');
    setOnlineStatus('waiting');
    attach(room, 0, { waiting: true });
    return code;
  }, [initialStateFn, gamePrefix, attach, accept]);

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
    const check = verifySyncedState(data.state, rules.current); // a room must start from the real starting position
    if (!check.ok) throw new Error('Room not found');

    try {
      await transport.joinRoom({ ...room, name });
    } catch (e) {
      throw new Error(e?.code === 'not-found' ? 'Room not found' : 'Room is full'); // a lost race lands here
    }

    accept(data.state, check.verified);
    setMyName(name);
    setRoomCode(code);
    setPlayerSeat(1);
    setOpponentName(sanitizeName(data.players[0]?.name));
    setOnlineStatus('playing');
    attach(room, 1, { waiting: false });
  }, [gamePrefix, attach, accept]);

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
      const check = verifySyncedState(data.state, rules.current);
      if (!check.ok) { prefs.setSession(gamePrefix, null); return false; }

      const other = data.players[1 - saved.seat];
      accept(data.state, check.verified);
      setMyName(sanitizeName(me.name));
      setRoomCode(saved.code);
      setPlayerSeat(saved.seat);
      setOpponentName(sanitizeName(other?.name));
      setOnlineStatus(other ? 'playing' : 'waiting');
      setError('');
      attach(room, saved.seat, { waiting: !other });
      return true;
    } catch {
      return false; // offline right now: keep the saved seat for the next attempt
    }
  }, [gamePrefix, attach, accept]);

  const makeOnlineMove = useCallback(async (move) => {
    const verified = verifiedRef.current;
    const s = session.current;
    if (!verified || !s) return;
    if (verified.state.currentPlayer !== s.seat) return;

    const synced = syncedAfter(verified, move, rules.current);
    if (!synced) return;
    try {
      await getTransport().pushState(s.room, synced);
    } catch {
      flash('moveRejected');
    }
  }, [flash]);

  const leaveRoom = useCallback(() => {
    const s = session.current;
    teardown();
    // best effort; the creator removes the room, a guest frees their own seat
    if (s) getTransport().leaveRoom({ ...s.room, seat: s.seat }).catch(() => {});
    session.current = null;
    verifiedRef.current = null;
    setMetas([]);
    setNotice('');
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
    opponentName, myName, error, notice, connected, opponentOnline, metas,
    createRoom, joinRoom, resume, makeOnlineMove, leaveRoom,
  };
}
