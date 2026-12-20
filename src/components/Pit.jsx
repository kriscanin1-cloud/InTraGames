import { useEffect, useRef } from 'react';
import styles from './Pit.module.css';

export default function Pit({ count, index, playerOwner, clickable, tuz, tuzLabel, badge, label: labelProp, ariaLabel, animating, landed, onClick }) {
  const ref = useRef(null);

  useEffect(() => {
    if (animating && ref.current) {
      ref.current.classList.remove(styles.pulse);
      void ref.current.offsetWidth;
      ref.current.classList.add(styles.pulse);
      const t = setTimeout(() => ref.current?.classList.remove(styles.pulse), 400);
      return () => clearTimeout(t);
    }
  }, [animating]);

  // players count their own pits 1..N from their left; the board passes the label, this is only a fallback
  const label = labelProp ?? (playerOwner === 0 ? index + 1 : index);

  const cls = [
    styles.pit,
    clickable ? styles.clickable : styles.inactive,
    tuz ? styles.tuz : '',
    count === 0 ? styles.empty : '',
    landed && !tuz ? styles.landed : '',
  ].filter(Boolean).join(' ');

  return (
    // a real button: reachable with Tab, pressed with Enter or Space, read aloud as "Pit 3, 9 stones"
    <button type="button" className={cls} ref={ref} onClick={clickable ? onClick : undefined} disabled={!clickable} aria-label={ariaLabel}>
      {tuz && (
        <div className={styles.tuzBadge}>{tuzLabel}</div>
      )}
      {badge && !tuz && <div className={styles.tuzBadge}>{badge}</div>}
      <span className={styles.count}>{count}</span>
      <span className={styles.idx}>{label}</span>
    </button>
  );
}