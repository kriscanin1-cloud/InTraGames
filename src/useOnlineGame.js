import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { getTransport } from './online/transport';
import { canonicalState, generateRoomCode, normalizeRoomCode, roomPath, sanitizeName, syncedAfter, verifySyncedState } from './security';
import { prefs } from './prefs';
import { createFairDriver, fairContext, newSeatFair, pendingThrow } from './online/fairPlay';
import { isHex32 } from './fair';
import { CLOCK_LIMITS, REJOIN_MS, deriveClock, stampsOf } from './online/clock';
import { SERVER_TIME } from './online/serverTime';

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
 *
 * Time (src/online/clock.js): `limitMs` is the chess clock of each player (the room carries it, both sides must agree).
 * The clocks are derived from times of the BACKEND (move stamps, the moment a seat showed its throw value), so the
 * returned `clock` is { limit, left: [ms, ms], running, rejoin: [ms | null, ms | null] } and is the same on both screens. A game is
 * also lost by leaving: a player who has been offline for REJOIN_MS (the other client claims it, the rules check it), a player
 * who presses "Leave" in a running game (resign), and a player whose clock reaches zero. In all three cases the returned
 * `gameState` is the state with `gameOver: true`, `winner` and `endedBy: 'time' | 'left' | 'resign'` added (not written
 * anywhere: every client reaches the same end from the same data).
 */
export function useOnlineGame(initialStateFn, applyMoveFn, gamePrefix, chanceFn, limitMs = 0) {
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
  const [room, setRoom] = useState(null);       // the latest room data (clocks, forfeits and presence are derived from it)
  const [timing, setTiming] = useState(null);   // { movers, throws } of the verified log
  const [offset, setOffset] = useState(0);      // backend time minus this device's time
  const [now, setNow] = useState(() => Date.now());

  // the game's rules are module-level functions: they never change while the page is open
  const rules = useRef({ initialState: initialStateFn, applyMove: applyMoveFn, chance: chanceFn });
  const fairRef = useRef(null);   // { seatFair, driver }: this seat's chain (games with chance only)
  const roomRef = useRef(null);   // the latest room data (players with their commitments, the reveals)
  const startRef = useRef(null);  // backend time at which the guest sat down (the game starts then)
  const endedRef = useRef(false); // the game has ended by time, leaving or resigning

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
    setTiming({ movers: verified.metas.map((m) => m?.player), throws: verified.throws ?? [] });
  }, []);

  // the check of a state: a game with chance also needs the commitments and reveals of the room
  // and a game with a clock needs a server time for every move
  const verify = useCallback((state, roomId, data, known = null) => {
    const start = data.players[1]?.joinedAt ?? startRef.current;
    const clock = CLOCK_LIMITS.includes(data.limit) ? { start } : null;
    return verifySyncedState(state, rules.current, known, rules.current.chance ? fairContext(roomId.game, roomId.code, data) : null, clock);
  }, []);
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
      onOffset: setOffset,
      onRoom: (data) => {
      if (!data) {
        // the room vanished: if the other player gave the game up first (resigned and left), the win stands
        if (roomRef.current?.forfeit?.some(Boolean)) return;
        prefs.setSession(gamePrefix, null);
        fail('opponentLeft');
        return;
      }
      const other = data.players[1 - seat];
      const lost = data.forfeit.some(Boolean); // the game was lost by leaving (the end is derived below)
      if (data.players[1]?.joinedAt) startRef.current = data.players[1].joinedAt;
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
      } else if (presenceOn && seat === 0 && !lost) {
        fail('opponentLeft'); // the guest removed their seat
        return;
      }
      roomRef.current = data;
      setRoom(data);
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
    const state = { ...initialStateFn(), seq: 0, updatedAt: SERVER_TIME };

    // a game with chance: commit to my hash chain with the seat (src/fair.js)
    const seatFair = chanceFn ? newSeatFair() : null;
    await transport.createRoom({ ...room, name, state, limit: limitMs, ...(seatFair ? { commit: seatFair.anchor } : {}) });
    fairRef.current = seatFair && { seatFair, driver: createFairDriver({ transport, room, seat: 0, seatFair, rules: rules.current }) };

    startRef.current = null;
    endedRef.current = false;
    accept(state, { moves: [], state: canonicalState(initialStateFn()), metas: [], heads: null, anchors: null, throws: [], stamps: [] });
    setMyName(name);
    setRoomCode(code);
    setPlayerSeat(0);
    setOpponentName('');
    setOnlineStatus('waiting');
    attach(room, 0, { waiting: true });
    return code;
  }, [initialStateFn, gamePrefix, chanceFn, limitMs, attach, accept]);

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
    // the clock is part of the game: a room with another one (or none) is not ours to join
    if (data.limit !== limitMs) throw new Error('Room not found');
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
    startRef.current = null;
    endedRef.current = false;
    accept(data.state, check.verified);
    setMyName(name);
    setRoomCode(code);
    setPlayerSeat(1);
    setOpponentName(sanitizeName(data.players[0]?.name));
    setOnlineStatus('playing');
    attach(room, 1, { waiting: false });
  }, [gamePrefix, chanceFn, limitMs, attach, accept, verify]);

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
      startRef.current = data.players[1]?.joinedAt ?? null;
      endedRef.current = false;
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
    if (verified.state.currentPlayer !== s.seat || endedRef.current) return;

    // a game with a clock: the move's stamp is added to the ones the room has (they must be written back unchanged)
    const data = roomRef.current;
    const clocked = CLOCK_LIMITS.includes(data?.limit);
    const stamps = clocked ? stampsOf(data.state, verified.moves.length, startRef.current) : null;
    if (clocked && !stamps) return;
    const synced = syncedAfter(verified, move, rules.current, Date.now(), stamps);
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
    // leaving a game in progress gives it up (the other player wins); leaving a lobby or a finished game does not
    const running = Boolean(verifiedRef.current && verifiedRef.current.moves.length > 0 && !verifiedRef.current.state.gameOver && !endedRef.current
      && roomRef.current?.players[1]);
    // best effort; the creator removes the room, a guest frees their own seat
    if (s) getTransport().leaveRoom({ ...s.room, seat: s.seat, ...(running ? { resign: true } : {}) }).catch(() => {});
    session.current = null;
    verifiedRef.current = null;
    fairRef.current = null;
    roomRef.current = null;
    startRef.current = null;
    endedRef.current = false;
    setRoom(null);
    setTiming(null);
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

  // ---- time: the clocks, the two minutes to come back, and how a game ends other than by its own rules ----
  const serverNow = now + offset;
  const derived = useMemo(
    () => deriveClock({ room, timing, game: gameState, chance, now: serverNow }),
    [room, timing, gameState, chance, serverNow],
  );
  const { clock, end } = derived;
  useEffect(() => { endedRef.current = Boolean(end); }, [end]);

  const finalState = useMemo(() => (
    end && gameState ? { ...gameState, gameOver: true, winner: 1 - end.loser, endedBy: end.reason } : gameState
  ), [end, gameState]);

  // the clocks tick on the screen once a second while a game is on
  const ticking = Boolean(room?.players[1]) && onlineStatus === 'playing' && !end && !finalState?.gameOver;
  useEffect(() => {
    if (!ticking) return undefined;
    const first = setTimeout(() => setNow(Date.now()), 0);
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => { clearTimeout(first); clearInterval(id); };
  }, [ticking]);

  // the other player dropped off and did not come back in time: claim the game (the rules check the backend's clock, so a
  // claim that is too early, or against someone who is back, is refused and simply tried again a little later)
  const otherSeat = playerSeat === null ? null : 1 - playerSeat;
  const other = otherSeat === null ? null : room?.players[otherSeat];
  const otherGone = other && other.online === false && Number.isFinite(other.offlineAt) && Boolean(room?.players[1]) ? other.offlineAt : null;
  const over = Boolean(end) || Boolean(finalState?.gameOver);
  useEffect(() => {
    if (otherGone === null || over || !connected || !session.current) return undefined;
    const target = session.current.room;
    let cancelled = false;
    let timer;
    let tries = 0;
    const attempt = async () => {
      try { await getTransport().claimForfeit(target, otherSeat); } catch { if (!cancelled && tries++ < 6) timer = setTimeout(attempt, 3000); }
    };
    timer = setTimeout(attempt, Math.max(0, otherGone + REJOIN_MS - (Date.now() + offset)) + 300);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [otherGone, over, connected, otherSeat, offset]);

  return {
    roomCode, playerSeat, gameState: finalState, onlineStatus,
    opponentName, myName, error, notice, connected, opponentOnline, metas, chance, clock,
    createRoom, joinRoom, resume, makeOnlineMove, throwDice, leaveRoom,
  };
}
