import { useState, useCallback, useRef, useEffect } from 'react';
import { ref, set, get, remove, onValue } from 'firebase/database';
import { db, ensureAuth } from './firebase';
import { generateRoomCode, normalizeRoomCode, roomPath, sanitizeName, verifyRemoteMove } from './security';

export { generateRoomCode };

/**
 * Online play on Firebase Realtime Database.
 * Trust model (there is no game server):
 *  1. Database rules (database.rules.json) let only the seated players write, only on their turn,
 *     with seq incremented by exactly 1.
 *  2. Every client re-plays each incoming move with the game's own applyMove and rejects the game if the
 *     resulting state differs (see verifyRemoteMove). A tampered client cannot make the other side accept
 *     an impossible position.
 */
export function useOnlineGame(initialStateFn, applyMoveFn, gamePrefix = 'toguz') {
  const [roomCode, setRoomCode] = useState('');
  const [playerSeat, setPlayerSeat] = useState(null);
  const [gameState, setGameState] = useState(null);
  const [onlineStatus, setOnlineStatus] = useState('idle');
  const [opponentName, setOpponentName] = useState('');
  const [myName, setMyName] = useState('');
  const [error, setError] = useState('');

  const unsubRef = useRef(null);
  const stateRef = useRef(null); // last accepted state, used for verification

  const stopListening = useCallback(() => {
    if (unsubRef.current) { unsubRef.current(); unsubRef.current = null; }
  }, []);

  useEffect(() => stopListening, [stopListening]);

  const listen = useCallback((path) => {
    stopListening();
    unsubRef.current = onValue(ref(db, path), (snap) => {
      const data = snap.val();
      if (!data) {
        setError('Opponent left the room');
        setOnlineStatus('error');
        return;
      }
      if (data.player1?.name) {
        setOpponentName((prev) => prev || data.player0?.name || '');
      }
      if (data.player0?.name && data.player1?.name) {
        setOnlineStatus((s) => (s === 'error' ? s : 'playing'));
      }
      const next = data.state;
      if (!next) return;
      const prev = stateRef.current;
      if (prev && next.seq === prev.seq) return; // our own echo or no change

      if (prev && next.seq === (prev.seq ?? 0) + 1) {
        const check = verifyRemoteMove(prev, next, applyMoveFn);
        if (!check.ok) {
          setError(`Invalid move received (${check.reason}). Game stopped.`);
          setOnlineStatus('error');
          return;
        }
      }
      stateRef.current = next;
      setGameState(next);
    });
  }, [applyMoveFn, stopListening]);

  const createRoom = useCallback(async (rawName) => {
    const name = sanitizeName(rawName);
    if (!name) throw new Error('Name required');
    setError('');
    const user = await ensureAuth();
    const code = generateRoomCode();
    const path = roomPath(gamePrefix, code);
    const state = { ...initialStateFn(), seq: 0 };

    await set(ref(db, path), {
      state,
      player0: { name, uid: user.uid, ready: true },
      createdAt: Date.now(),
    });

    stateRef.current = state;
    setMyName(name);
    setRoomCode(code);
    setPlayerSeat(0);
    setGameState(state);
    setOnlineStatus('waiting');
    listen(path);
    return code;
  }, [initialStateFn, gamePrefix, listen]);

  const joinRoom = useCallback(async (rawCode, rawName) => {
    const name = sanitizeName(rawName);
    const code = normalizeRoomCode(rawCode);
    if (!name) throw new Error('Name required');
    if (!code) throw new Error('Room not found');
    setError('');
    const user = await ensureAuth();
    const path = roomPath(gamePrefix, code);

    const snap = await get(ref(db, path));
    const data = snap.val();
    if (!data) throw new Error('Room not found');
    if (data.player1?.name) throw new Error('Room is full');

    try {
      await set(ref(db, `${path}/player1`), { name, uid: user.uid, ready: true });
    } catch {
      // the rules only allow filling an empty seat, so a lost race lands here
      throw new Error('Room is full');
    }

    stateRef.current = data.state;
    setMyName(name);
    setRoomCode(code);
    setPlayerSeat(1);
    setOpponentName(sanitizeName(data.player0?.name));
    setGameState(data.state);
    setOnlineStatus('playing');
    listen(path);
  }, [gamePrefix, listen]);

  const makeOnlineMove = useCallback(async (pitIdx) => {
    const current = stateRef.current;
    if (!current || !roomCode || playerSeat === null) return;
    if (current.currentPlayer !== playerSeat) return;

    const { newState, meta } = applyMoveFn(current, pitIdx);
    if (meta?.illegal) return;
    const synced = {
      ...newState,
      seq: (current.seq ?? 0) + 1,
      lastMove: { by: playerSeat, pit: pitIdx },
    };
    try {
      await set(ref(db, `${roomPath(gamePrefix, roomCode)}/state`), synced);
    } catch {
      setError('Move was rejected');
    }
  }, [roomCode, playerSeat, applyMoveFn, gamePrefix]);

  const leaveRoom = useCallback(() => {
    stopListening();
    if (roomCode && playerSeat !== null) {
      const path = roomPath(gamePrefix, roomCode);
      // best effort; the rules only let a player remove their own seat (the creator may remove the room)
      remove(ref(db, playerSeat === 0 ? path : `${path}/player1`)).catch(() => {});
    }
    stateRef.current = null;
    setRoomCode('');
    setPlayerSeat(null);
    setGameState(null);
    setOnlineStatus('idle');
    setOpponentName('');
    setMyName('');
    setError('');
  }, [roomCode, playerSeat, gamePrefix, stopListening]);

  return {
    roomCode, playerSeat, gameState, onlineStatus,
    opponentName, myName, error,
    createRoom, joinRoom, makeOnlineMove, leaveRoom,
  };
}
