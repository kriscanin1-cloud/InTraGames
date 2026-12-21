import { useDialog } from './useDialog';
import sheet from './platform/SettingsSheet.module.css';
import styles from './GameSettings.module.css';

/** One row of choices (a radio group drawn as a segmented control). options: [[value, label], ...] */
function Choice({ id, label, value, options, onChange }) {
  return (
    <div className={styles.group}>
      <h3 id={id} className={sheet.label}>{label}</h3>
      <div role="radiogroup" aria-labelledby={id} className={styles.segment}>
        {options.map(([v, text]) => (
          <button key={String(v)} type="button" role="radio" aria-checked={value === v} className={`${styles.choice} ${value === v ? styles.on : ''}`} onClick={() => onChange(v)}>
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Everything the person can set while playing, in one sheet so it takes no room on the board's page: the mode,
 * the side (games whose sides differ), the computer's level, the board's view (two players at one screen), sound.
 * `t` is the interface text (src/i18n.js), `gt` the game's own texts. Changes apply at once; the sheet stays open until closed.
 */
export default function GameSettings({ t, gt, mode, onMode, isOnline, humanSeat, onSide, level, onLevel, explainOn, onExplain, showExplain, followTurn, onFollowTurn, soundOn, onSound, onClose }) {
  const ref = useDialog(onClose);
  const g = t.gameSettings;
  const vsComputer = mode === 'ai' && !isOnline;
  return (
    <div className={sheet.scrim} onClick={onClose}>
      <section ref={ref} className={sheet.sheet} role="dialog" aria-modal="true" aria-labelledby="game-settings-title" onClick={(e) => e.stopPropagation()}>
        <div className={sheet.grip} aria-hidden="true" />
        <div className={sheet.top}>
          <h2 id="game-settings-title" className={sheet.title}>{g.title}</h2>
          <button type="button" className={sheet.close} onClick={onClose} aria-label={t.close}>✕</button>
        </div>

        <Choice
          id="gs-mode" label={g.mode} value={isOnline ? 'online' : mode} onChange={onMode}
          options={[['pvp', t.twoPlayers], ['ai', t.vsAI], ['online', t.online]]}
        />

        {vsComputer && gt.sides && (
          <Choice id="gs-side" label={t.playAs} value={humanSeat} onChange={onSide} options={[0, 1].map((side) => [side, gt.sides[side]])} />
        )}

        {vsComputer && (
          <>
            <Choice id="gs-level" label={t.level.label} value={level} onChange={onLevel} options={['easy', 'medium', 'hard'].map((id) => [id, t.level[id]])} />
            {showExplain && <label className={styles.check}>
              <input type="checkbox" checked={explainOn} onChange={(e) => onExplain(e.target.checked)} />
              <span>{t.explain.toggle}</span>
            </label>}
          </>
        )}

        {mode === 'pvp' && !isOnline && (
          <Choice id="gs-view" label={t.boardView.label} value={followTurn} onChange={onFollowTurn} options={[[true, t.boardView.follow], [false, t.boardView.fixed]]} />
        )}

        <Choice id="gs-sound" label={g.sound} value={soundOn} onChange={onSound} options={[[true, g.on], [false, g.off]]} />

        <button type="button" className="btn primary" onClick={onClose}>{t.close}</button>
      </section>
    </div>
  );
}
