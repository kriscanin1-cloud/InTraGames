import { useState } from 'react';
import { describeOnlineError } from '../online/errors';
import { normalizeRoomCode } from '../security';
import styles from './OnlineModal.module.css';
import { useDialog } from './useDialog';

/**
 * Create / join / waiting dialog for online play.
 * onCreate(name) -> code, onJoin(code, name): the parent talks to the backend; this dialog only shows what happened.
 * onCancel: leave the room that was just created (the dialog's close button only hides the dialog).
 * clockMinutes: the chess clock of each player in this game; said before anyone commits to a game.
 */
export default function OnlineModal({ t, initialName = '', initialView = 'menu', initialCode = '', clockMinutes = 0, onClose, onCancel, onCreate, onJoin }) {
  const m = t.onlineModal;
  const [view, setView] = useState(initialView); // menu | create | join | waiting
  const [name, setName] = useState(initialName);
  const [code, setCode] = useState(initialCode);
  const [roomCode, setRoomCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const ref = useDialog(onClose);

  const showError = (err) => {
    const { kind, detail } = describeOnlineError(err);
    setError(detail ? `${m.errors[kind]} (${detail})` : m.errors[kind]);
  };

  // In the web app the link is this page. A native build has no public address of its own, so it sets VITE_PUBLIC_URL
  // (for example https://kriscanin1-cloud.github.io/InTraGames) and the link points at the web version of the same game.
  const inviteLink = () => {
    const pub = import.meta.env.VITE_PUBLIC_URL;
    if (!pub) return `${window.location.origin}${window.location.pathname}?room=${roomCode}`;
    const inApp = window.location.pathname.slice(import.meta.env.BASE_URL.length - 1);
    return `${pub.replace(/\/$/, '')}${inApp}?room=${roomCode}`;
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt(m.copyLink, inviteLink()); // clipboard blocked: let the person copy it by hand
    }
  };

  const handleCreate = async () => {
    if (!name.trim()) return;
    setLoading(true);
    setError('');
    try {
      setRoomCode(await onCreate(name.trim()));
      setView('waiting');
    } catch (e) {
      showError(e);
    }
    setLoading(false);
  };

  const handleJoin = async () => {
    if (!name.trim() || !code.trim()) return;
    setLoading(true);
    setError('');
    try {
      if (!normalizeRoomCode(code)) throw new Error('Room not found');
      await onJoin(code, name.trim());
    } catch (e) {
      showError(e);
    }
    setLoading(false);
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()} ref={ref} role="dialog" aria-modal="true" aria-labelledby="online-title">
        <button className={styles.closeBtn} onClick={onClose} aria-label={t.close}>✕</button>
        <h2 className={styles.title} id="online-title">{m.title}</h2>

        {view === 'menu' && (
          <div className={styles.menu}>
            <button className={styles.menuBtn} onClick={() => setView('create')}>{m.create}</button>
            <button className={styles.menuBtn} onClick={() => setView('join')}>{m.join}</button>
          </div>
        )}

        {view === 'create' && (
          <div className={styles.form}>
            <input
              className={styles.input}
              placeholder={m.yourName}
              value={name}
              maxLength={20}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
              autoFocus
            />
            {clockMinutes > 0 && <div className={styles.note}>{m.clockNote(clockMinutes)}</div>}
            {error && <div className={styles.error}>{error}</div>}
            <button className={styles.btn} onClick={handleCreate} disabled={loading}>{loading ? '...' : m.create}</button>
            <button className={styles.back} onClick={() => { setError(''); setView('menu'); }}>{m.back}</button>
          </div>
        )}

        {view === 'join' && (
          <div className={styles.form}>
            <input
              className={styles.input}
              placeholder={m.yourName}
              value={name}
              maxLength={20}
              onChange={(e) => setName(e.target.value)}
              autoFocus={!initialCode}
            />
            <input
              className={styles.input}
              placeholder={m.codePlaceholder}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
              onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
              maxLength={6}
              autoFocus={Boolean(initialCode)}
            />
            {clockMinutes > 0 && <div className={styles.note}>{m.clockNote(clockMinutes)}</div>}
            {error && <div className={styles.error}>{error}</div>}
            <button className={styles.btn} onClick={handleJoin} disabled={loading}>{loading ? '...' : m.join}</button>
            <button className={styles.back} onClick={() => { setError(''); setView('menu'); }}>{m.back}</button>
          </div>
        )}

        {view === 'waiting' && (
          <div className={styles.waiting}>
            <div className={styles.waitingText}>{m.shareCode}</div>
            <div className={styles.roomCode}>{roomCode}</div>
            <button className={styles.btn} onClick={copyLink}>{copied ? m.copied : m.copyLink}</button>
            <div className={styles.waitingDots}>{m.waiting}<span className={styles.dots}>...</span></div>
            <button className={styles.back} onClick={onCancel}>{m.cancel}</button>
          </div>
        )}
      </div>
    </div>
  );
}
