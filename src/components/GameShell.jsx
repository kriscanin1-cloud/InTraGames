import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useOnlineGame } from '../useOnlineGame';
import { translations } from '../i18n';
import { prefs } from '../prefs';
import { normalizeRoomCode } from '../security';
import History from './History';
import NameModal from './NameModal';
import OnlineModal from './OnlineModal';
import RulesModal from './RulesModal';
import AboutModal from './AboutModal';
import GameSettings from './GameSettings';
import { hasAbout } from '../games/aboutRegistry';
import { soundEngine } from '../audio/sound';
import { createAiClient } from '../ai/client';
import { explainReasons } from '../ai/explainText';
import { EXPLAIN_AI_MOVES } from '../features';
import { useNavigate } from 'react-router-dom';
import { progress, replay } from '../progress';
import { takeBack } from '../undo';
import { localThrow } from '../fair';
import { games as allGames } from '../games/registry';
import { appText, gameTitle } from '../appText';
import { getTransport } from '../online/transport';
import { MINUTE, clockLimitFor, formatClock } from '../online/clock';
import { useDialog } from './useDialog';

/** "Start X? Your game of Y is not finished": only one game is in progress at a time. */
function ReplaceDialog({ text, other, thisTitle, otherTitle, onStart, onBack }) {
  const ref = useDialog(onBack);
  return (
    <div className="sheetScrim">
      <section ref={ref} className="sheet" role="dialog" aria-modal="true" aria-labelledby="replace-title">
        <h2 id="replace-title" className="sheetTitle">{text.title(thisTitle)}</h2>
        <p className="sheetText">{other.mode === 'online' ? text.online(otherTitle) : text.local(otherTitle, other.moves.length)}</p>
        <button className="btn primary" onClick={onStart}>{text.start(thisTitle)}</button>
        <button className="btn" onClick={onBack}>{text.back(otherTitle)}</button>
      </section>
    </div>
  );
}
import '../styles/game.css';

/** The computer takes at least this long over a move, however fast the search is (it was 0.35 s and moves felt abrupt). */
const AI_PACE_MS = 1200;
/** A local throw (no opponent to be fair to) takes this long, so the board can show the previous move first. */
const CHANCE_PACE_MS = 700;

/**
 * Everything that is the same for every game: modes (two players, AI, online), score, history, sound, dialogs.
 * The shell knows nothing about boards. A game supplies pure rules and a board; a move is one integer.
 *
 *   rules:    initialState(), applyMove(state, move) -> { newState, meta }, legalMoves(state), isLegalMove(state, move), aiChooseMove(state)
 *             a game with chance also gives chance(state): the throw is a move (base + k) that nobody chooses; online it comes from
 *             the commit-reveal protocol of src/fair.js, in local play from the device's secure random generator
 *             meta.captured / meta.special (or meta.mill) / meta.path drive sound and animation
 *   score:    getScores(state) -> [score0, score1]; scoreMax (optional) shows the progress bars
 *   history:  describeMove(meta) -> entry (plain data, language free); formatEntry(entry, { names, t }) -> { title, note }
 *   board:    renderBoard({ state, seat, legalMoves, onMove, animating, landed, name1, name2, t, gt }) -> JSX  (gt: the game's own texts)
 *             legalMoves is empty unless the viewer may move right now; the board turns clicks into one move number and calls onMove
 */
export default function GameShell({
  lang,
  gameTranslations,  // { en, ru, de } from the game's i18n.js
  gamePrefix,        // online room key, e.g. 'toguz'
  slug,              // the game's folder: the computer player loads its logic by it (in a Web Worker)

  // pure rules
  initialState,
  applyMove,
  legalMoves,
  isLegalMove,
  aiChooseMove,
  chance,            // optional: chance(state) -> null | { base, weights } where a throw is due (dice, sticks); see src/fair.js
  getScores = (state) => state.kazans,
  hasScores = true,  // false for games without a score (blocking games): only names are shown
  scoreMax,          // optional: total that scores are measured against (shows the progress bars)
  describeMove = (meta) => ({ player: meta.player, label: String(meta.move ?? ''), captured: meta.captured ?? 0 }),
  formatEntry = (entry, { names }) => ({ title: `${names[entry.player]} · ${entry.label}`, note: '' }),
  explainUnit = 'pieces', // what a capture is counted in, for the computer's explanations: 'stones' (pit games) or 'pieces'

  rulesVisuals,      // data for the rules dialog (games/<slug>/rulesVisuals.js)
  renderBoard,
}) {
  // The game in progress on this device. If it is this game (and not online), it is rebuilt from its moves.
  const [restored] = useState(() => {
    const cg = progress.currentGame();
    if (!cg || cg.slug !== slug || cg.mode === 'online') return null;
    const r = replay({ initialState, applyMove }, cg.moves);
    return r && !r.state.gameOver ? { ...cg, ...r } : null;
  });
  // ... and if it is another game, ask before this one starts
  const [blocker, setBlocker] = useState(() => {
    const cg = progress.currentGame();
    return cg && cg.slug !== slug ? cg : null;
  });

  const [state, setState] = useState(() => restored?.state ?? initialState());
  const [moveLog, setMoveLog] = useState(() => restored?.moves ?? []);
  const startedAt = useRef(restored?.startedAt ?? Date.now());
  const recorded = useRef(false); // the result of this game has gone into the statistics
  const [mode, setMode] = useState(() => restored?.mode ?? 'ai');
  // Against the computer you may play either side of a game whose sides differ (gt.sides, e.g. goats and tigers).
  const [humanSeat, setHumanSeat] = useState(() => (restored?.mode === 'ai' ? restored.side : 0));
  const aiSeat = 1 - humanSeat;
  const [aiThinking, setAiThinking] = useState(() => Boolean(restored && restored.mode === 'ai' && restored.state.currentPlayer === 1 - restored.side));
  const [level, setLevelState] = useState(() => (restored?.mode === 'ai' ? restored.level : prefs.getLevel()));
  const setLevel = (l) => { setLevelState(l); prefs.setLevel(l); };
  const [animating, setAnimating] = useState([]);
  const [landed, setLanded] = useState([]);
  const [history, setHistory] = useState(() => (restored ? restored.metas.map((m) => describeMove(m)) : []));
  const [soundOn, setSoundOn] = useState(() => prefs.getSound());
  // Against the computer: say why it played each move (the reasons are kept with the history line; this only hides them)
  const [explainPref, setExplainOnState] = useState(() => prefs.getExplain());
  const explainOn = EXPLAIN_AI_MOVES && explainPref; // the whole feature is hidden while the switch in src/features.js is off
  const setExplainOn = (on) => { setExplainOnState(on); prefs.setExplain(on); };
  const [aiWhy, setAiWhy] = useState(null); // the computer's latest move: { entry, why }
  // two people at one screen: the board turns to the player to move (so "my side" is at the bottom), unless switched off
  const [followTurn, setFollowTurnState] = useState(() => prefs.getFollowTurn());
  const setFollowTurn = (on) => { setFollowTurnState(on); prefs.setFollowTurn(on); };
  const [names, setNames] = useState(() => (restored?.mode === 'pvp' ? restored.names : ['Player 1', 'Player 2']));
  const [showModal, setShowModal] = useState(false);
  // The rules open by themselves the first time this game is opened on this device (a game already in progress has
  // been played, so it does not count), and always with ?rules=1 (the catalog's "Rules").
  const [showRules, setShowRules] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('rules') === '1' || (!restored && params.get('about') !== '1' && !prefs.hasSeenRules(slug));
  });
  // ?about=1 opens "About the game" straight away
  const [showAbout, setShowAbout] = useState(() => hasAbout(slug) && new URLSearchParams(window.location.search).get('about') === '1');
  const [showSettings, setShowSettings] = useState(false);
  const [showOnline, setShowOnline] = useState(false);
  // a link like ...?room=K7M2 opens the join dialog with the code filled in (unless this browser already has a seat here)
  const [invite, setInvite] = useState(() => (prefs.getSession(gamePrefix) ? '' : normalizeRoomCode(new URLSearchParams(window.location.search).get('room'))));

  // another game in progress asks first (the replace dialog); the rules wait until this game really starts
  const rulesVisible = showRules && !blocker;
  useEffect(() => {
    if (rulesVisible || restored) prefs.markRulesSeen(slug);
  }, [rulesVisible, restored, slug]);

  const t = translations[lang];
  const at = appText[lang];
  const navigate = useNavigate();
  const gt = gameTranslations[lang];
  const savedName = prefs.getName();

  const ai = useMemo(() => createAiClient(slug, aiChooseMove, { legalMoves, applyMove, chance }), [slug, aiChooseMove, legalMoves, applyMove, chance]);
  // the chess clock of each player follows from the game's longest estimated duration (src/online/clock.js)
  const clockLimit = useMemo(() => clockLimitFor(allGames.find((g) => g.slug === slug)?.duration) ?? 15 * MINUTE, [slug]);
  const online = useOnlineGame(initialState, applyMove, gamePrefix, chance, clockLimit);
  const lastOnlineSeq = useRef(null);

  const isOnline = mode === 'online' || online.onlineStatus === 'playing';
  const activeState = isOnline && online.gameState ? online.gameState : state;

  // Names by player index (0, 1). Online, the seat decides who is "me".
  const playerNames = useMemo(() => {
    if (mode === 'ai') return humanSeat === 0 ? [savedName || t.you, t.ai] : [t.ai, savedName || t.you];
    if (!isOnline) return names;
    const opp = online.opponentName || '...';
    return online.playerSeat === 1 ? [opp, online.myName] : [online.myName, opp];
  }, [mode, isOnline, savedName, t, names, online.opponentName, online.myName, online.playerSeat, humanSeat]);
  // The board is shown from the viewer's side: your own row is always at the bottom.
  const seat = isOnline ? (online.playerSeat === 1 ? 1 : 0)
    : mode === 'ai' ? humanSeat
      : followTurn && activeState.currentPlayer === 1 ? 1 : 0;
  const mePlayer = seat;
  const oppPlayer = 1 - seat;

  useEffect(() => { prefs.setSound(soundOn); }, [soundOn]);

  const closeOnline = useCallback(() => { setShowOnline(false); setInvite(''); }, []);

  useEffect(() => {
    if (!invite) return;
    setShowOnline(true);
    window.history.replaceState(null, '', window.location.pathname); // the code is consumed; a reload must not reopen it
  }, [invite]);

  // the creator's dialog closes by itself as soon as the opponent has joined
  useEffect(() => {
    if (showOnline && online.onlineStatus === 'playing') closeOnline();
  }, [showOnline, online.onlineStatus, closeOnline]);

  // resume a seat after a reload or a dropped connection
  useEffect(() => {
    let cancelled = false;
    online.resume().then((ok) => { if (ok && !cancelled) setMode('online'); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Statistics and the saved game. `latest` lets the callbacks below see the current values.
  const latest = useRef({});
  latest.current = { state, moveLog, mode, level };

  /** The local game is being left before its end: it counts as unfinished (against the computer) and is no longer saved. */
  const abandonLocal = useCallback(() => {
    const { state: s, moveLog: moves, mode: m, level: l } = latest.current;
    if (moves.length > 0 && !s.gameOver && !recorded.current && m === 'ai') progress.record({ slug, mode: 'ai', result: 'unfinished', level: l });
    recorded.current = true;
    const cg = progress.currentGame();
    if (cg && cg.slug === slug && cg.mode !== 'online') progress.setCurrentGame(null);
  }, [slug]);

  const resetGame = useCallback((newNames) => {
    abandonLocal();
    recorded.current = false;
    startedAt.current = Date.now();
    setMoveLog([]);
    setState(initialState());
    setAiThinking(false);
    setAnimating([]);
    setLanded([]);
    setHistory([]);
    setAiWhy(null);
    if (newNames) setNames(newNames);
  }, [initialState, abandonLocal]);

  // Take back (against the computer only): the person's last turn goes together with the computer's replies.
  // Never online (the opponent has seen the move) and never in a finished game (its result is already in the statistics).
  const backTarget = useMemo(
    () => (mode === 'ai' && !isOnline && !blocker ? takeBack({ initialState, applyMove, chance }, moveLog, humanSeat) : null),
    [mode, isOnline, blocker, initialState, applyMove, chance, moveLog, humanSeat],
  );
  const handleTakeBack = useCallback(() => {
    if (!backTarget) return;
    const { length, state: backState } = backTarget;
    setAiThinking(false); // a reply the computer is still working out is thrown away (the effect below is cancelled)
    setMoveLog((log) => log.slice(0, length));
    setHistory((h) => h.slice(0, length));
    setState(backState);
    setAnimating([]);
    setLanded([]);
    setAiWhy(null);
    if (length === 0) { // no move left: nothing to resume after a reload
      const cg = progress.currentGame();
      if (cg && cg.slug === slug && cg.mode !== 'online') progress.setCurrentGame(null);
    }
  }, [backTarget, slug]);

  const handleModalStart = useCallback((n1, n2) => {
    prefs.setName(n1);
    setNames([n1, n2]);
    setShowModal(false);
    resetGame();
  }, [resetGame]);

  const handleModeChange = useCallback((newMode) => {
    if (newMode === 'pvp') {
      setAiThinking(false); // the computer must not move in the new two-player game
      setMode('pvp');
      setShowModal(true);
      setShowSettings(false); // the names dialog follows
    } else if (newMode === 'online') {
      setAiThinking(false); // a throw or a reply of the computer that was under way in the local game must not carry over into the room
      setShowOnline(true);
      setShowSettings(false);
    } else if (latest.current.mode !== 'ai') {
      setMode('ai');
      resetGame();
    } // already playing the computer: keep the game (a new one is "New game")
  }, [resetGame]);

  // Sound and animation of a finished move. Used by local and online play.
  const animationTimer = useRef(null);
  useEffect(() => () => clearTimeout(animationTimer.current), []);
  const playMove = useCallback((meta, newState) => {
    setAnimating(meta.path || []);
    setLanded(meta.path || []);
    clearTimeout(animationTimer.current);
    animationTimer.current = setTimeout(() => setAnimating([]), 500);

    if (soundOn) {
      if (meta.special || meta.newTuz || meta.mill) soundEngine.playTuz();
      else if (meta.captured > 0) soundEngine.playCapture();
      else soundEngine.playDrop();
      if (newState.gameOver) setTimeout(() => soundEngine.playWin(), 300);
    }
  }, [soundOn]);

  // Local play: sound, animation and a history line. Only data goes into the history; names and wording are produced
  // when it is drawn, so a language switch updates old lines too.
  const recordMove = useCallback((meta, newState, why) => {
    playMove(meta, newState);
    const entry = describeMove(meta);
    if (why) entry.why = why; // the computer's reasons ride along with its history line
    setHistory((h) => [...h, entry]);
    setAiWhy(why ? { entry, why } : null);
  }, [playMove, describeMove]);

  const handleMove = useCallback((move, currentState, why) => {
    if (currentState.gameOver) return null;
    const { newState, meta } = applyMove(currentState, move);
    if (meta.illegal) return null;
    recordMove(meta, newState, why);
    setState(newState);
    setMoveLog((log) => [...log, move]);
    return newState;
  }, [applyMove, recordMove]);

  // Who may move right now, and which moves they have. Online: only the seat whose turn it is. Against the AI: only player 0.
  const canAct = !activeState.gameOver && (isOnline
    ? online.onlineStatus === 'playing' && online.playerSeat !== null && activeState.currentPlayer === online.playerSeat
    : !aiThinking && (mode === 'pvp' || activeState.currentPlayer === humanSeat));
  // while a throw is due nobody picks a move: the throw is drawn (locally) or agreed (online), see below
  const throwDue = Boolean(chance && !activeState.gameOver && chance(activeState));
  const viewerMoves = useMemo(() => (canAct && !throwDue ? legalMoves(activeState) : []), [canAct, throwDue, activeState, legalMoves]);

  const handleMoveRequest = useCallback((move) => {
    if (!viewerMoves.includes(move) || !isLegalMove(activeState, move)) return;
    if (isOnline) {
      online.makeOnlineMove(move);
      return;
    }
    const newState = handleMove(move, activeState);
    if (newState && !newState.gameOver && mode === 'ai' && newState.currentPlayer === aiSeat) {
      setAiThinking(true);
    }
  }, [viewerMoves, activeState, mode, handleMove, online, isOnline, isLegalMove, aiSeat]);

  // Local play (two people at one screen, or against the computer): a throw is drawn on this device after a short pause.
  useEffect(() => {
    if (isOnline || blocker || !chance || state.gameOver) return;
    const ch = chance(state);
    if (!ch) return;
    const timer = setTimeout(() => {
      const next = handleMove(ch.base + localThrow(ch.weights), state);
      if (next && !next.gameOver && mode === 'ai' && next.currentPlayer === aiSeat) setAiThinking(true);
    }, CHANCE_PACE_MS);
    return () => clearTimeout(timer);
  }, [isOnline, blocker, chance, state, handleMove, mode, aiSeat]);

  // AI move: computed in a Web Worker, so the page stays responsive. The reply is never faster than AI_PACE_MS, so the
  // person can see their own move land and then follow what the computer does (it comes with a line saying why).
  // If anything changes meanwhile (new game, mode switch, another level), the answer is thrown away.
  useEffect(() => {
    if (isOnline || !aiThinking || activeState.currentPlayer !== aiSeat || activeState.gameOver || throwDue) return;
    let cancelled = false;
    const position = activeState;
    const started = Date.now();
    const timer = setTimeout(async () => {
      const { move: best, why } = await ai.chooseExplained(position, level);
      if (cancelled) return;
      const wait = Math.max(0, AI_PACE_MS - (Date.now() - started));
      if (wait) await new Promise((r) => setTimeout(r, wait));
      if (cancelled) return;
      if (best === -1) { setAiThinking(false); return; }
      const next = handleMove(best, position, why);
      // the computer may have to move again (it closed a mill and must now remove a piece, or the human has no move)
      setAiThinking(Boolean(next && !next.gameOver && next.currentPlayer === aiSeat));
    }, 0);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [isOnline, aiThinking, activeState, handleMove, ai, level, aiSeat, throwDue]);

  // The computer's turn with nobody thinking yet (it plays the side that opens, a new game, a restored game): start.
  const computerToMove = mode === 'ai' && !isOnline && !blocker && !state.gameOver && state.currentPlayer === aiSeat;
  if (computerToMove && !aiThinking) setAiThinking(true);

  // Online: the history is rebuilt from the verified move log (so it survives a reload), and the newest move gets its
  // sound and animation. A state seen for the first time (join, resume) or an undone write plays nothing.
  useEffect(() => {
    const curr = online.gameState;
    const before = lastOnlineSeq.current;
    lastOnlineSeq.current = curr?.seq ?? null;
    if (!isOnline || !curr || before === null || curr.seq <= before) return;
    const meta = online.metas[curr.seq - 1];
    if (meta) playMove(meta, curr);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online.gameState]);
  const onlineHistory = useMemo(() => online.metas.map((m) => describeMove(m)), [online.metas, describeMove]);

  // Keep the local game on the device after every move, and put its result into the statistics when it ends.
  useEffect(() => {
    if (isOnline || blocker || moveLog.length === 0) return;
    if (state.gameOver) {
      if (!recorded.current) {
        recorded.current = true;
        const result = state.winner === 'draw' ? 'draw' : state.winner === (mode === 'pvp' ? 0 : humanSeat) ? 'win' : 'loss';
        progress.record({ slug, mode: mode === 'pvp' ? 'pvp' : 'ai', result, level });
      }
      const cg = progress.currentGame();
      if (cg && cg.slug === slug && cg.mode !== 'online') progress.setCurrentGame(null);
      return;
    }
    progress.setCurrentGame({ slug, mode: mode === 'pvp' ? 'pvp' : 'ai', level, side: humanSeat, names, moves: moveLog, startedAt: startedAt.current });
  }, [moveLog, state, mode, level, humanSeat, names, isOnline, blocker, slug]);

  // Online: the room is the game in progress until it ends; its result counts once.
  const onlineRecorded = useRef('');
  useEffect(() => {
    const g = online.gameState;
    if (!g || !online.roomCode || online.playerSeat === null) return;
    if (!g.gameOver) {
      const cg = progress.currentGame();
      if (!cg || cg.slug !== slug || cg.mode !== 'online' || cg.code !== online.roomCode) {
        progress.setCurrentGame({ slug, mode: 'online', prefix: gamePrefix, code: online.roomCode, seat: online.playerSeat, startedAt: Date.now() });
      }
      return;
    }
    if (onlineRecorded.current === online.roomCode) return;
    onlineRecorded.current = online.roomCode;
    // a game given up before the first move was never played
    const result = g.endedBy && (g.seq ?? 0) === 0 ? 'unfinished' : g.winner === 'draw' ? 'draw' : g.winner === online.playerSeat ? 'win' : 'loss';
    progress.record({ slug, mode: 'online', result });
    const cg = progress.currentGame();
    if (cg && cg.mode === 'online' && cg.code === online.roomCode) progress.setCurrentGame(null);
  }, [online.gameState, online.roomCode, online.playerSeat, slug, gamePrefix]);

  /** Leaving an online room: a game that had started is given up (a loss; the other player wins), and it is no longer the game in progress. */
  const leaveOnline = useCallback(() => {
    const g = online.gameState;
    if (g && !g.gameOver && (g.seq ?? 0) > 0 && onlineRecorded.current !== online.roomCode) {
      onlineRecorded.current = online.roomCode;
      // an opponent who has already gone (the room is dead) is no loss for anyone
      progress.record({ slug, mode: 'online', result: online.onlineStatus === 'error' ? 'unfinished' : 'loss' });
    }
    const cg = progress.currentGame();
    if (cg && cg.mode === 'online' && cg.code === online.roomCode) progress.setCurrentGame(null);
    online.leaveRoom();
  }, [online, slug]);

  /** The other game in progress is given up so this one can start. */
  const replaceOther = useCallback(async () => {
    const other = blocker;
    if (!other) return;
    if (other.mode === 'online') {
      // giving up a game in progress counts as a loss for me and a win for the other player
      try { await getTransport().leaveRoom({ game: other.prefix, code: other.code, seat: other.seat, resign: true }); } catch { /* offline: the room expires */ }
      prefs.setSession(other.prefix, null);
      progress.record({ slug: other.slug, mode: 'online', result: 'loss' });
    } else if (other.mode === 'ai') {
      progress.record({ slug: other.slug, mode: 'ai', result: 'unfinished', level: other.level });
    }
    progress.setCurrentGame(null);
    setBlocker(null);
  }, [blocker]);

  // Status line
  const [score0, score1] = hasScores ? getScores(activeState) : [null, null];
  // the final score in the same order as the score boxes above it (opponent on the left, the viewer on the right)
  const boxScores = seat === 1 ? [score0, score1] : [score1, score0];
  const winnerText = (winner) => (winner === 'draw' ? t.draw : hasScores ? t.winPlayer(playerNames[winner], ...boxScores) : t.winName(playerNames[winner]));
  let statusText;
  let statusClass = '';
  if (isOnline && online.onlineStatus === 'error') {
    statusClass = 'win';
    statusText = t.onlineErrors[online.error] || t.onlineErrors.moveRejected;
  } else if (isOnline && online.notice) {
    statusClass = 'win';
    statusText = t.onlineErrors[online.notice];
  } else if (isOnline && online.onlineStatus === 'waiting') {
    statusText = t.waitingRoom(online.roomCode);
  } else if (isOnline && !online.connected) {
    statusText = t.reconnecting;
  } else if (isOnline && !online.opponentOnline && !activeState.gameOver) {
    const back = online.clock?.rejoin[1 - online.playerSeat];
    statusText = typeof back === 'number' ? t.opponentAway(online.opponentName, formatClock(back)) : t.opponentOffline(online.opponentName);
  } else if (activeState.gameOver && activeState.endedBy) {
    // lost on time, by not coming back, or by leaving
    statusClass = 'win';
    statusText = t.endedBy[activeState.endedBy](playerNames[1 - activeState.winner], playerNames[activeState.winner]);
  } else if (activeState.gameOver) {
    statusClass = 'win';
    statusText = winnerText(activeState.winner);
  } else if (isOnline && online.chance) {
    // a throw is due: the player on turn throws once the others have shown their value
    statusText = online.chance.iThrow
      ? (online.chance.ready ? t.throwNow : t.throwWaiting)
      : t.opponentThrows(online.opponentName);
  } else if (aiThinking && !isOnline) {
    statusText = t.turnAI;
  } else {
    const who = activeState.currentPlayer;
    // against the computer and online the viewer is one seat; with two people at one screen both are named
    const mine = mode === 'pvp' && !isOnline ? false : who === seat;
    statusText = mine ? t.yourTurn : who === 0 ? t.turn1(playerNames[0]) : t.turn2(playerNames[1]);
  }

  const whyText = (why) => explainReasons(why, { t, gt, unit: explainUnit });

  const pct = (n) => Math.round((n / scoreMax) * 100);
  const scores = [score0, score1];

  const scoreBox = (player) => (
    <div className={`playerScore ${activeState.currentPlayer === player && !activeState.gameOver ? 'active' : ''} ${activeState.gameOver && activeState.winner === player ? 'winner' : ''}`}>
      <div className="playerName">{playerNames[player]}</div>
      {gt.sides && <div className="playerSide">{gt.sides[player]}</div>}
      {isOnline && online.clock && (
        <div
          className={`playerClock ${online.clock.running === player ? 'running' : ''} ${online.clock.left[player] < 60000 ? 'low' : ''}`}
          role="timer" aria-label={`${t.clockLabel}: ${playerNames[player]}`}
        >{formatClock(online.clock.left[player])}</div>
      )}
      {hasScores && <div className="scoreVal">{scores[player]}</div>}
    </div>
  );

  return (
    <div className="app">
      <header className="header">
        <h1>{gt.title}</h1>
        <p className="subtitle">{gt.subtitle}</p>
      </header>

      <div className="toolbar">
        <div className="toolLinks">
          <button className="rulesBtn" onClick={() => setShowRules(true)}>{t.rules}</button>
          {hasAbout(slug) && <button className="rulesBtn" onClick={() => setShowAbout(true)}>{t.about.button}</button>}
        </div>
        <div className="toolMain">
          <button className="btn" onClick={() => setShowSettings(true)} aria-haspopup="dialog">
            <svg className="btnIcon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" />
            </svg>
            {t.gameSettings.button}
          </button>
          {isOnline ? (
            <button className="btn" onClick={() => { leaveOnline(); setMode('ai'); resetGame(); }}>{t.leaveRoom}</button>
          ) : (
            <>
              {mode === 'ai' && (
                <button className="btn" onClick={handleTakeBack} disabled={!backTarget} title={t.takeBackHint}>
                  {t.takeBack}
                </button>
              )}
              <button className="btn primary" onClick={() => (mode === 'pvp' ? setShowModal(true) : resetGame())}>{t.newGame}</button>
            </>
          )}
        </div>
      </div>

      <div className="scorePanel">
        {scoreBox(oppPlayer)}
        <div className="scoreSep">·</div>
        {scoreBox(mePlayer)}
      </div>

      {scoreMax ? (
      <div className="progressRow">
        <span className="progressLabel p2label">{pct(scores[oppPlayer])}%</span>
        <div className="progressTrack">
          <div className="progressFill p2fill" style={{ width: pct(scores[oppPlayer]) + '%' }} />
        </div>
        <div className="progressDivider" />
        <div className="progressTrack">
          <div className="progressFill p1fill" style={{ width: pct(scores[mePlayer]) + '%', marginLeft: 'auto' }} />
        </div>
        <span className="progressLabel p1label">{pct(scores[mePlayer])}%</span>
      </div>
      ) : null}

      <div className={`statusBar ${statusClass}`} role="status" aria-live="polite">{statusText}</div>

      {mode === 'ai' && !isOnline && explainOn && (
        // a fixed-height slot, so the board does not jump when the computer's reasons appear and go
        <div className="aiNoteSlot">
          {aiWhy && (
            <div className="aiNote" role="status" aria-live="polite">
              <span className="aiNoteTitle">{t.explain.title}</span>
              <span className="aiNoteMove">{formatEntry(aiWhy.entry, { names: playerNames, t }).title}</span>
              <span className="aiNoteWhy">{whyText(aiWhy.why)}</span>
            </div>
          )}
        </div>
      )}

      <div className="gameLayout">
        <div className="boardWrap">
          <div className="board">
            {renderBoard({
              state: activeState,
              seat,
              legalMoves: viewerMoves,
              onMove: handleMoveRequest,
              animating,
              landed,
              name1: playerNames[0],
              name2: playerNames[1],
              t,
              gt,
            })}
          </div>
          {isOnline && online.chance?.iThrow && !activeState.gameOver && (
            <div className="boardActions">
              <button type="button" className="btn primary" disabled={!online.chance.ready} onClick={online.throwDice}>{t.throwButton}</button>
            </div>
          )}
        </div>
        <History
          moves={isOnline ? onlineHistory : history}
          format={(e) => ({ ...formatEntry(e, { names: playerNames, t }), why: explainOn && e.why ? whyText(e.why) : '' })}
          t={t}
        />
      </div>

      {blocker && (() => {
        const otherMeta = allGames.find((g) => g.slug === blocker.slug);
        const thisMeta = allGames.find((g) => g.slug === slug);
        return otherMeta && thisMeta ? (
          <ReplaceDialog text={at.replace} other={blocker} thisTitle={gameTitle(thisMeta, lang)} otherTitle={gameTitle(otherMeta, lang)}
            onStart={replaceOther} onBack={() => navigate(`/games/${blocker.slug}`)} />
        ) : null;
      })()}
      {showSettings && (
        <GameSettings
          t={t} gt={gt}
          mode={mode} onMode={handleModeChange} isOnline={isOnline}
          humanSeat={humanSeat} onSide={(side) => { if (side !== humanSeat) { resetGame(); setHumanSeat(side); } }}
          level={level} onLevel={setLevel}
          explainOn={explainPref} onExplain={setExplainOn} showExplain={EXPLAIN_AI_MOVES}
          followTurn={followTurn} onFollowTurn={setFollowTurn}
          soundOn={soundOn} onSound={setSoundOn}
          onClose={() => setShowSettings(false)}
        />
      )}
      {showModal && <NameModal t={t} initialName={savedName} onStart={handleModalStart} />}
      {rulesVisible && (
        <RulesModal
          t={{ ...t, ...gt }}
          visuals={rulesVisuals}
          onClose={() => { setShowRules(false); if (window.location.search.includes('rules=')) window.history.replaceState(null, '', window.location.pathname); }}
        />
      )}
      {showAbout && (
        <AboutModal
          slug={slug}
          lang={lang}
          t={t}
          gameTitle={gt.title}
          onClose={() => { setShowAbout(false); if (window.location.search.includes('about=')) window.history.replaceState(null, '', window.location.pathname); }}
        />
      )}
      {showOnline && !rulesVisible && (
        <OnlineModal
          t={t}
          initialName={savedName}
          initialView={invite ? 'join' : 'menu'}
          initialCode={invite}
          clockMinutes={Math.round(clockLimit / MINUTE)}
          onClose={closeOnline}
          onCancel={() => { leaveOnline(); setMode('ai'); closeOnline(); }}
          onCreate={async (name) => {
            const code = await online.createRoom(name);
            abandonLocal(); // an online room becomes the game in progress
            prefs.setName(name);
            setMode('online'); // the dialog stays open on the waiting view until the opponent joins
            return code;
          }}
          onJoin={async (code, name) => {
            await online.joinRoom(code, name);
            abandonLocal();
            prefs.setName(name);
            setMode('online');
            closeOnline();
          }}
        />
      )}
    </div>
  );
}
