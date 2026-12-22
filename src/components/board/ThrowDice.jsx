/**
 * What the last throw showed: a row of dice or sticks, the marked ones lit, and a line of words. It only draws what the state
 * says (`logic.diceView(state)`), it never decides anything. Used by createBoardGame for every game with chance.
 *
 *   view   { by: player who threw, value: the number it counts for (-1 before the first throw), faces: [boolean], noMove, due,
 *            shape?: 'stick' (flat throwing sticks, white side up where lit) | tetrahedral dice (default),
 *            pending?: [number] the throws of this turn that are not used yet (a game that collects several throws per turn) }
 *   t      the app's texts for the line (`t.dice`), names the player names
 */
import styles from './ThrowDice.module.css';

export default function ThrowDice({ view, t, names }) {
  const none = view.value < 0;
  const line = none
    ? t.none
    : view.noMove
      ? t.noMove(names[view.by], view.value)
      : t.thrown(names[view.by], view.value);
  return (
    <div className={styles.dice} role="status" aria-live="polite" aria-label={`${t.title}: ${line}`}>
      {/* the key restarts the little tumble each time a new throw is shown */}
      <div className={styles.row} key={`${view.by}-${view.value}-${view.faces.filter(Boolean).length}-${view.noMove}`} aria-hidden="true">
        {view.faces.map((on, i) => (
          <svg key={i} className={`${styles.die} ${view.shape === 'stick' ? styles.stick : ''} ${on ? styles.on : ''} ${none ? styles.idle : ''}`} viewBox="0 0 24 24" style={{ animationDelay: `${i * 60}ms` }}>
            {view.shape === 'stick'
              ? <rect x="8" y="1.5" width="8" height="21" rx="4" />
              : <polygon points="12,3 22,20 2,20" />}
            {on && view.shape !== 'stick' && <circle cx="12" cy="14" r="2.6" />}
          </svg>
        ))}
        {!none && <span className={styles.value}>{view.value}</span>}
      </div>
      <div className={styles.line}>{line}</div>
      {view.pending?.length > 0 && <div className={styles.line}>{`${t.pending}: ${view.pending.join(' · ')}`}</div>}
    </div>
  );
}
