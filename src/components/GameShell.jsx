import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useOnlineGame } from '../useOnlineGame';
import { translations } from '../i18n';
import { prefs } from '../prefs';
import { normalizeRoomCode } from '../security';
import History from './History';
import NameModal from './NameModal';
import OnlineModal from './OnlineModal';
import RulesModal from './RulesModal';
import { soundEngine } from '../audio/sound';
import { createAiClient } from '../ai/client';
import '../styles/game.css';

/**
 * Everything that is the same for every game: modes (two players, AI, online), score, history, sound, dialogs.
 * The shell knows nothing about boards. A game supplies pure rules and a board; a move is one integer.
 *
 *   rules:    initialState(), applyMove(state, move) -> { newState, meta }, legalMoves(state), isLegalMove(state, move), aiChooseMove(state)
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
  getScores = (state) => state.kazans,
  hasScores = true,  // false for games without a score (blocking games): only names are shown
  scoreMax,          // optional: total that scores are measured against (shows the progress bars)
  describeMove = (meta) => ({ player: meta.player, label: String(meta.move ?? ''), captured: meta.captured ?? 0 }),
  formatEntry = (entry, { names }) => ({ title: `${names[entry.player]} · ${entry.label}`, note: '' }),

  rulesVisuals,      // data for the rules dialog (games/<slug>/rulesVisuals.js)
  renderBoard,
}) {
  const [state, setState] = useState(initialState);
  const [mode, setMode] = useState('ai');
  const [aiThinking, setAiThinking] = useState(false);
  const [level, setLevelState] = useState(() => prefs.getLevel());
  const setLevel = (l) => { setLevelState(l); prefs.setLevel(l); };
  const [animating, setAnimating] = useState([]);
  const [landed, setLanded] = useState([]);
  const [history, setHistory] = useState([]);
  const [soundOn, setSoundOn] = useState(() => prefs.getSound());
  const [names, setNames] = useState(['Player 1', 'Player 2']);
  const [showModal, setShowModal] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [showOnline, setShowOnline] = useState(false);
  // a link like ...?room=K7M2 opens the join dialog with the code filled in (unless this browser already has a seat here)
  const [invite, setInvite] = useState(() => (prefs.getSession(gamePrefix) ? '' : normalizeRoomCode(new URLSearchParams(window.location.search).get('room'))));

  const t = translations[lang];
  const gt = gameTranslations[lang];
  const savedName = prefs.getName();

  const ai = useMemo(() => createAiClient(slug, aiChooseMove), [slug, aiChooseMove]);
  const online = useOnlineGame(initialState, applyMove, gamePrefix);
  const lastOnlineSeq = useRef(null);

  const isOnline = mode === 'online' || online.onlineStatus === 'playing';
  const activeState = isOnline && online.gameState ? online.gameState : state;

  // Names by player index (0, 1). Online, the seat decides who is "me".
  const playerNames = useMemo(() => {
    if (mode === 'ai') return [savedName || t.you, t.ai];
    if (!isOnline) return names;
    const opp = online.opponentName || '...';
    return online.playerSeat === 1 ? [opp, online.myName] : [online.myName, opp];
  }, [mode, isOnline, savedName, t, names, online.opponentName, online.myName, online.playerSeat]);
  // The board is shown from the viewer's side: your own row is always at the bottom.
  const seat = isOnline && online.playerSeat === 1 ? 1 : 0;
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

  const resetGame = useCallback((newNames) => {
    setState(initialState());
    setAiThinking(false);
    setAnimating([]);
    setLanded([]);
    setHistory([]);
    if (newNames) setNames(newNames);
  }, [initialState]);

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
    } else if (newMode === 'online') {
      setShowOnline(true);
    } else {
      setMode('ai');
      resetGame();
    }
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
  const recordMove = useCallback((meta, newState) => {
    playMove(meta, newState);
    setHistory((h) => [...h, describeMove(meta)]);
  }, [playMove, describeMove]);

  const handleMove = useCallback((move, currentState) => {
    if (currentState.gameOver) return null;
    const { newState, meta } = applyMove(currentState, move);
    if (meta.illegal) return null;
    recordMove(meta, newState);
    setState(newState);
    return newState;
  }, [applyMove, recordMove]);

  // Who may move right now, and which moves they have. Online: only the seat whose turn it is. Against the AI: only player 0.
  const canAct = !activeState.gameOver && (isOnline
    ? online.onlineStatus === 'playing' && online.playerSeat !== null && activeState.currentPlayer === online.playerSeat
    : !aiThinking && (mode === 'pvp' || activeState.currentPlayer === 0));
  const viewerMoves = useMemo(() => (canAct ? legalMoves(activeState) : []), [canAct, activeState, legalMoves]);

  const handleMoveRequest = useCallback((move) => {
    if (!viewerMoves.includes(move) || !isLegalMove(activeState, move)) return;
    if (isOnline) {
      online.makeOnlineMove(move);
      return;
    }
    const newState = handleMove(move, activeState);
    if (newState && !newState.gameOver && mode === 'ai' && newState.currentPlayer === 1) {
      setAiThinking(true);
    }
  }, [viewerMoves, activeState, mode, handleMove, online, isOnline, isLegalMove]);

  // AI move: computed in a Web Worker, so the page stays responsive. A short pause first, so the reply does not feel instant.
  // If anything changes meanwhile (new game, mode switch, another level), the answer is thrown away.
  useEffect(() => {
    if (!aiThinking || activeState.currentPlayer !== 1 || activeState.gameOver) return;
    let cancelled = false;
    const position = activeState;
    const started = Date.now();
    const timer = setTimeout(async () => {
      const best = await ai.choose(position, level);
      if (cancelled) return;
      const wait = Math.max(0, 350 - (Date.now() - started));
      if (wait) await new Promise((r) => setTimeout(r, wait));
      if (cancelled) return;
      if (best === -1) { setAiThinking(false); return; }
      const next = handleMove(best, position);
      // the computer may have to move again (it closed a mill and must now remove a piece, or the human has no move)
      setAiThinking(Boolean(next && !next.gameOver && next.currentPlayer === 1));
    }, 0);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [aiThinking, activeState, handleMove, ai, level]);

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

  // Status line
  const [score0, score1] = hasScores ? getScores(activeState) : [null, null];
  const winnerText = (winner) => (winner === 'draw' ? t.draw : hasScores ? t.winPlayer(playerNames[winner], score0, score1) : t.winName(playerNames[winner]));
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
    statusText = t.opponentOffline(online.opponentName);
  } else if (activeState.gameOver) {
    statusClass = 'win';
    statusText = winnerText(activeState.winner);
  } else if (aiThinking) {
    statusText = t.turnAI;
  } else {
    const who = activeState.currentPlayer;
    // against the computer and online the viewer is one seat; with two people at one screen both are named
    const mine = mode === 'pvp' && !isOnline ? false : who === seat;
    statusText = mine ? t.yourTurn : who === 0 ? t.turn1(playerNames[0]) : t.turn2(playerNames[1]);
  }

  const pct = (n) => Math.round((n / scoreMax) * 100);
  const scores = [score0, score1];

  const scoreBox = (player) => (
    <div className={`playerScore ${activeState.currentPlayer === player && !activeState.gameOver ? 'active' : ''} ${activeState.gameOver && activeState.winner === player ? 'winner' : ''}`}>
      <div className="playerName">{playerNames[player]}</div>
      {hasScores && <div className="scoreVal">{scores[player]}</div>}
    </div>
  );

  return (
    <div className="app">
      <header className="header">
        <div className="ornament" aria-hidden="true">— ✦ —</div>
        <h1>{gt.title}</h1>
        <p className="subtitle">{gt.subtitle}</p>
      </header>

      <div className="modeBar">
        <button className={`modeBtn ${mode === 'pvp' ? 'active' : ''}`} onClick={() => handleModeChange('pvp')}>
          {t.twoPlayers}
        </button>
        <button className={`modeBtn ${mode === 'ai' ? 'active' : ''}`} onClick={() => handleModeChange('ai')}>
          {t.vsAI}
        </button>
        <button className={`modeBtn ${isOnline ? 'active' : ''}`} onClick={() => handleModeChange('online')}>
          {t.online}
        </button>
        <div className="rightControls">
          <button className="rulesBtn" onClick={() => setShowRules(true)}>{t.rules}</button>
          <button className={`soundBtn ${soundOn ? '' : 'muted'}`} onClick={() => setSoundOn((s) => !s)} aria-label={t.sound} aria-pressed={soundOn}>
            {soundOn ? '♪' : '♩'}
          </button>
        </div>
      </div>

      {mode === 'ai' && (
        <div className="levelBar" role="radiogroup" aria-label={t.level.label}>
          <span className="levelLabel">{t.level.label}</span>
          {['easy', 'medium', 'hard'].map((id) => (
            <button key={id} role="radio" aria-checked={level === id} className={`levelBtn ${level === id ? 'active' : ''}`} onClick={() => setLevel(id)}>
              {t.level[id]}
            </button>
          ))}
        </div>
      )}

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
        </div>
        <History moves={isOnline ? onlineHistory : history} format={(e) => formatEntry(e, { names: playerNames, t })} t={t} />
      </div>

      <div className="bottomBar">
        {isOnline ? (
          <button className="btn" onClick={() => { online.leaveRoom(); setMode('ai'); resetGame(); }}>
            {t.leaveRoom}
          </button>
        ) : (
          <button className="btn primary" onClick={() => (mode === 'pvp' ? setShowModal(true) : resetGame())}>
            {t.newGame}
          </button>
        )}
      </div>

      {showModal && <NameModal t={t} initialName={savedName} onStart={handleModalStart} />}
      {showRules && (
        <RulesModal
          t={{ ...t, ...gt }}
          visuals={rulesVisuals}
          onClose={() => setShowRules(false)}
        />
      )}
      {showOnline && (
        <OnlineModal
          t={t}
          initialName={savedName}
          initialView={invite ? 'join' : 'menu'}
          initialCode={invite}
          onClose={closeOnline}
          onCancel={() => { online.leaveRoom(); setMode('ai'); closeOnline(); }}
          onCreate={async (name) => {
            const code = await online.createRoom(name);
            prefs.setName(name);
            setMode('online'); // the dialog stays open on the waiting view until the opponent joins
            return code;
          }}
          onJoin={async (code, name) => {
            await online.joinRoom(code, name);
            prefs.setName(name);
            setMode('online');
            closeOnline();
          }}
        />
      )}
    </div>
  );
}
