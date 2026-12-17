import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useOnlineGame } from '../useOnlineGame';
import { translations } from '../i18n';
import { prefs } from '../prefs';
import { canonicalState, normalizeRoomCode } from '../security';
import { pitLabelOf } from '../games/boardLayout';
import History from './History';
import NameModal from './NameModal';
import OnlineModal from './OnlineModal';
import RulesModal from './RulesModal';
import { soundEngine } from '../audio/sound';
import '../styles/game.css';

/**
 * Everything that is the same for every game: modes (two players, AI, online), score, history, sound, dialogs.
 * A game supplies pure rules + a board; the shell never looks inside the state except through these hooks:
 *   getScores(state) -> [score0, score1]    (default: state.kazans)
 *   isLegalMove(state, idx)                 (single source of truth for clickable moves)
 *   applyMove(state, idx) -> { newState, meta }  where meta.path/captured/newTuz drive sound, animation and history
 */
export default function GameShell({
  lang,
  gameTranslations,  // { en, ru, de } from the game's i18n.js
  gamePrefix,        // online room key, e.g. 'toguz'

  // pure rules
  initialState,
  applyMove,
  aiChooseMove,
  pitOwner,
  totalStones,
  isLegalMove = (state, idx) => state.pits[idx] > 0,
  getScores = (state) => state.kazans,

  rulesVisuals,      // data for the rules dialog (games/<slug>/rulesVisuals.js)
  renderBoard,       // ({ state, seat, onPitClick, isClickable, animatingPits, landedPits, name1, name2, t }) => JSX
}) {
  const [state, setState] = useState(initialState);
  const [mode, setMode] = useState('ai');
  const [aiThinking, setAiThinking] = useState(false);
  const [animatingPits, setAnimatingPits] = useState([]);
  const [landedPits, setLandedPits] = useState([]);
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

  const online = useOnlineGame(initialState, applyMove, gamePrefix);
  const prevOnlineState = useRef(null);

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
    setAnimatingPits([]);
    setLandedPits([]);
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
      setMode('pvp');
      setShowModal(true);
    } else if (newMode === 'online') {
      setShowOnline(true);
    } else {
      setMode('ai');
      resetGame();
    }
  }, [resetGame]);

  // One place that turns a finished move into sound, animation and a history line. Used by local and online play.
  const recordMove = useCallback((meta, newState) => {
    setAnimatingPits(meta.path || []);
    setLandedPits(meta.path || []);
    setTimeout(() => setAnimatingPits([]), 500);

    if (soundOn) {
      if (meta.newTuz) soundEngine.playTuz();
      else if (meta.captured > 0) soundEngine.playCapture();
      else soundEngine.playDrop();
      if (newState.gameOver) setTimeout(() => soundEngine.playWin(), 300);
    }

    const pitLabel = pitLabelOf(meta.pitIdx, (initialState().pits?.length ?? 0) / 2);

    // Only data goes into the history; names and wording are produced when it is drawn, so a language switch updates old lines too.
    setHistory((h) => [...h, { player: meta.player, pitLabel, captured: meta.captured ?? 0, tuz: !!meta.newTuz }]);
  }, [soundOn, initialState]);

  const handleMove = useCallback((pitIdx, currentState) => {
    if (currentState.gameOver) return null;
    const { newState, meta } = applyMove(currentState, pitIdx);
    if (meta.illegal) return null;
    recordMove(meta, newState);
    setState(newState);
    return newState;
  }, [applyMove, recordMove]);

  const handlePitClick = useCallback((pitIdx) => {
    if (isOnline) {
      if (online.playerSeat === null) return;
      if (pitOwner(pitIdx) !== online.playerSeat) return;
      if (online.gameState?.currentPlayer !== online.playerSeat) return;
      if (!isLegalMove(online.gameState, pitIdx)) return;
      online.makeOnlineMove(pitIdx);
      return;
    }
    if (aiThinking || activeState.gameOver) return;
    if (pitOwner(pitIdx) !== activeState.currentPlayer) return;
    if (!isLegalMove(activeState, pitIdx)) return;

    const newState = handleMove(pitIdx, activeState);
    if (newState && !newState.gameOver && mode === 'ai' && newState.currentPlayer === 1) {
      setAiThinking(true);
    }
  }, [activeState, aiThinking, mode, handleMove, online, isOnline, pitOwner, isLegalMove]);

  // AI move
  useEffect(() => {
    if (!aiThinking || activeState.currentPlayer !== 1 || activeState.gameOver) return;
    const timer = setTimeout(() => {
      const best = aiChooseMove(activeState);
      if (best === -1) { setAiThinking(false); return; }
      handleMove(best, activeState);
      setAiThinking(false);
    }, 700);
    return () => clearTimeout(timer);
  }, [aiThinking, activeState, handleMove, aiChooseMove]);

  // Online: describe the move that just arrived by re-playing it (the state carries lastMove), instead of diffing
  // pits and kazans. This keeps the shell independent of how a game stores its score.
  useEffect(() => {
    if (!isOnline || !online.gameState) return;
    const prev = prevOnlineState.current;
    const curr = online.gameState;
    prevOnlineState.current = curr;
    if (!prev || !curr.lastMove || curr.seq !== (prev.seq ?? 0) + 1) return;
    const { meta } = applyMove(canonicalState(prev), curr.lastMove.pit);
    if (meta.illegal) return;
    recordMove(meta, curr);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online.gameState]);

  // Status line
  const [score0, score1] = getScores(activeState);
  const winnerText = (winner) => (winner === 'draw' ? t.draw : t.winPlayer(playerNames[winner], score0, score1));
  let statusText;
  let statusClass = '';
  if (isOnline && online.onlineStatus === 'error') {
    statusClass = 'win';
    statusText = t.onlineErrors[online.error] || t.onlineErrors.moveRejected;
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
    statusText = who === 0 ? t.turn1(playerNames[0]) : t.turn2(playerNames[1]);
  }

  const pct = (n) => Math.round((n / totalStones) * 100);
  const scores = [score0, score1];

  const isClickable = (idx) => {
    if (isOnline) {
      return online.onlineStatus === 'playing' &&
        !activeState.gameOver &&
        online.playerSeat === pitOwner(idx) &&
        activeState.currentPlayer === online.playerSeat &&
        isLegalMove(activeState, idx);
    }
    return !activeState.gameOver &&
      !aiThinking &&
      activeState.currentPlayer === pitOwner(idx) &&
      (mode === 'pvp' || pitOwner(idx) === 0) &&
      isLegalMove(activeState, idx);
  };

  const scoreBox = (player) => (
    <div className={`playerScore ${activeState.currentPlayer === player && !activeState.gameOver ? 'active' : ''} ${activeState.gameOver && activeState.winner === player ? 'winner' : ''}`}>
      <div className="playerName">{playerNames[player]}</div>
      <div className="scoreVal">{scores[player]}</div>
    </div>
  );

  return (
    <div className="app">
      <header className="header">
        <div className="ornament">— ✦ —</div>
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
          <button className={`soundBtn ${soundOn ? '' : 'muted'}`} onClick={() => setSoundOn((s) => !s)}>
            {soundOn ? '♪' : '♩'}
          </button>
        </div>
      </div>

      <div className="scorePanel">
        {scoreBox(oppPlayer)}
        <div className="scoreSep">·</div>
        {scoreBox(mePlayer)}
      </div>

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

      <div className={`statusBar ${statusClass}`} role="status" aria-live="polite">{statusText}</div>

      <div className="gameLayout">
        <div className="boardWrap">
          <div className="board">
            {renderBoard({
              state: activeState,
              seat,
              onPitClick: handlePitClick,
              isClickable,
              animatingPits,
              landedPits,
              name1: playerNames[0],
              name2: playerNames[1],
              t,
            })}
          </div>
        </div>
        <History moves={history} names={playerNames} t={t} />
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
          t={{ ...t, rulesTitle: gt.rulesTitle, rulesSteps: gt.rulesSteps, captions: gt.captions, captionCapture: gt.captionCapture, captionTuz: gt.captionTuz }}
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
