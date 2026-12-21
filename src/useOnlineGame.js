import { useState, useCallback, useRef, useEffect } from 'react';
import { getTransport } from './online/transport';
import { canonicalState, generateRoomCode, normalizeRoomCode, roomPath, sanitizeName, syncedAfter, verifySyncedState } from './security';
import { prefs } from './prefs';
import { createFairDriver, fairContext, newSeatFair, pendingThrow } from './online/fairPlay';
import { isHex32 } from './fair';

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
 *
 * Games with chance (dice, throwing sticks): pass the game's `chance(state)` as the fourth argument. Nobody can pick a throw:
 * every seat commits to a hash chain when it sits down, shows one element per throw, and the throw is computed from all of
 * them (src/fair.js, src/online/fairPlay.js, threat model in SECURITY.md). The hook shows its own value automatically when
 * it is not its turn; the player on turn calls `throwDice()`. `chance` (the returned state) is null, or
 * { index, roller, mine, ready, iThrow, base, weights } while a throw is due.
 */
export function useOnlineGame(initialStateFn, applyMoveFn, gamePrefix, chanceFn) {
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
  const [chance, setChance] = useState(null);

  // the game's rules are module-level functions: they never change while the page is open
  const rules = useRef({ initialState: initialStateFn, applyMove: applyMoveFn, chance: chanceFn });
  const fairRef = useRef(null);   // { seatFair, driver }: this seat's chain (games with chance only)
  const roomRef = useRef(null);   // the latest room data (players with their commitments, the reveals)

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

  // the check of a state: a game with chance also needs the commitments and reveals of the room
  const verify = useCallback((state, room, data, known = null) => (
    verifySyncedState(state, rules.current, known, rules.current.chance ? fairContext(room.game, room.code, data) : null)
  ), []);
  const failFor = useCallback((reason) => (
    ['unfair-throw', 'bad-reveal', 'missing-commitment'].includes(reason) ? 'unfairThrow' : 'invalidMove'
  ), []);

  // a throw is due: show my value if it is not my turn, and tell the screen where things stand
  const serveChance = useCallback((data) => {
    const verified = verifiedRef.current;
    const s = session.current;
    if (!rules.current.chance || !verified || !s) { setChance(null); return; }
    const p = pendingThrow(verified, rules.current, data, s.seat);
    setChance(p && { index: p.index, roller: p.roller, mine: p.mine, ready: p.ready, iThrow: p.roller === s.seat, base: p.ch.base, weights: p.ch.weights });
    if (p && p.roller !== s.seat && !p.mine && fairRef.current) {
      fairRef.current.driver.serve(verified, data).catch(() => { /* tried again on the next update of the room */ });
    }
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
    prefs.setSession(gamePrefix, { code: room.code, seat, ...(fairRef.current ? { secret: fairRef.current.seatFair.secret } : {}) });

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
        // a game with chance: the guest must have committed to a chain of his own before any throw
        if (rules.current.chance && (!isHex32(other.commit) || other.commit === data.players[seat]?.commit)) { fail('unfairThrow'); return; }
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
      roomRef.current = data;
      const next = data.state;
      if (!next) return;
      const known = verifiedRef.current;
      if (known && next.seq === known.moves.length) { serveChance(data); return; } // our own echo, a reveal, or only the players changed

      // any number of new moves (or an undone write of ours) is re-played from the log
      const check = verify(next, room, data, known);
      if (!check.ok) { fail(failFor(check.reason)); return; }
      accept(next, check.verified);
      serveChance(data);
      },
    }));
  }, [accept, fail, failFor, gamePrefix, registerPresence, serveChance, teardown, verify]);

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

    // a game with chance: commit to my hash chain with the seat (src/fair.js)
    const seatFair = chanceFn ? newSeatFair() : null;
    await transport.createRoom({ ...room, name, state, ...(seatFair ? { commit: seatFair.anchor } : {}) });
    fairRef.current = seatFair && { seatFair, driver: createFairDriver({ transport, room, seat: 0, seatFair, rules: rules.current }) };

    accept(state, { moves: [], state: canonicalState(initialStateFn()), metas: [], heads: null, anchors: null });
    setMyName(name);
    setRoomCode(code);
    setPlayerSeat(0);
    setOpponentName('');
    setOnlineStatus('waiting');
    attach(room, 0, { waiting: true });
    return code;
  }, [initialStateFn, gamePrefix, chanceFn, attach, accept]);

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
    // a game with chance: the host must have committed, and I commit to my own chain before I see any throw
    const seatFair = chanceFn ? newSeatFair() : null;
    if (seatFair && !isHex32(data.players[0]?.commit)) throw new Error('Room not found');
    const withMe = seatFair ? { ...data, players: [data.players[0], { ...data.players[1], commit: seatFair.anchor }] } : data;
    const check = verify(data.state, room, withMe); // a room must start from the real starting position
    if (!check.ok) throw new Error('Room not found');

    try {
      await transport.joinRoom({ ...room, name, ...(seatFair ? { commit: seatFair.anchor } : {}) });
    } catch (e) {
      throw new Error(e?.code === 'not-found' ? 'Room not found' : 'Room is full'); // a lost race lands here
    }

    fairRef.current = seatFair && { seatFair, driver: createFairDriver({ transport, room, seat: 1, seatFair, rules: rules.current }) };
    accept(data.state, check.verified);
    setMyName(name);
    setRoomCode(code);
    setPlayerSeat(1);
    setOpponentName(sanitizeName(data.players[0]?.name));
    setOnlineStatus('playing');
    attach(room, 1, { waiting: false });
  }, [gamePrefix, chanceFn, attach, accept, verify]);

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
      const check = verify(data.state, room, data);
      if (!check.ok) { prefs.setSession(gamePrefix, null); return false; }
      // a game with chance needs this seat's secret to go on: without it (site data cleared) the seat cannot show its values
      let seatFair = null;
      if (rules.current.chance) {
        if (!isHex32(saved.secret)) { prefs.setSession(gamePrefix, null); return false; }
        seatFair = newSeatFair(saved.secret);
        if (seatFair.anchor !== me.commit) { prefs.setSession(gamePrefix, null); return false; }
        fairRef.current = { seatFair, driver: createFairDriver({ transport, room, seat: saved.seat, seatFair, rules: rules.current }) };
      }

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
  }, [gamePrefix, attach, accept, verify]);

  const pushMove = useCallback(async (move) => {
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

  // a throw is never chosen: while one is due, the board's moves are not offered and this refuses them too
  const makeOnlineMove = useCallback(async (move) => {
    const verified = verifiedRef.current;
    if (verified && rules.current.chance?.(verified.state)) return;
    await pushMove(move);
  }, [pushMove]);

  /** The player on turn throws: shows his value once everyone else has shown theirs, and writes the result as a move. */
  const throwDice = useCallback(async () => {
    const f = fairRef.current;
    const verified = verifiedRef.current;
    const data = roomRef.current;
    if (!f || !verified || !data) return;
    try {
      const move = await f.driver.throwMove(verified, data);
      if (move !== null) await pushMove(move);
    } catch {
      flash('moveRejected');
    }
  }, [flash, pushMove]);

  const leaveRoom = useCallback(() => {
    const s = session.current;
    teardown();
    // best effort; the creator removes the room, a guest frees their own seat
    if (s) getTransport().leaveRoom({ ...s.room, seat: s.seat }).catch(() => {});
    session.current = null;
    verifiedRef.current = null;
    fairRef.current = null;
    roomRef.current = null;
    setChance(null);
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
    opponentName, myName, error, notice, connected, opponentOnline, metas, chance,
    createRoom, joinRoom, resume, makeOnlineMove, throwDice, leaveRoom,
  };
}
