import { useEffect, useRef } from 'react';
import styles from './History.module.css';

/** moves: [{ player, pitLabel, captured, tuz }]. Wording and names come from the current language, not from the time of the move. */
export default function History({ moves, names, t }) {
  const listRef = useRef(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [moves]);

  const captureText = (m) => {
    if (m.tuz) return t.tuzDeclared;
    if (m.captured > 0) return `+${m.captured} ${t.toKazan}`;
    return '';
  };

  return (
    <div className={styles.panel}>
      <div className={styles.header}>{t.moveHistory}</div>
      <div className={styles.list} ref={listRef}>
        {moves.length === 0 ? (
          <div className={styles.empty}>{t.noMoves}</div>
        ) : (
          moves.map((m, i) => (
            <div key={i} className={styles.item}>
              <span className={styles.num}>{i + 1}</span>
              <div className={`${styles.dot} ${m.player === 0 ? styles.p1 : styles.p2}`} />
              <div className={styles.text}>
                <div>{names[m.player]} · {m.pitLabel}</div>
                {captureText(m) && <div className={styles.capture}>{captureText(m)}</div>}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
