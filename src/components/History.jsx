import { useEffect, useRef } from 'react';
import styles from './History.module.css';

/**
 * moves: entries made by the game's describeMove (plain data). format(entry) -> { title, note, why? } is called while drawing,
 * so wording and names always follow the current language.
 */
export default function History({ moves, format, t }) {
  const listRef = useRef(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [moves]);

  return (
    <div className={styles.panel}>
      <div className={styles.header}>{t.moveHistory}</div>
      <div className={styles.list} ref={listRef}>
        {moves.length === 0 ? (
          <div className={styles.empty}>{t.noMoves}</div>
        ) : (
          moves.map((entry, i) => {
            const { title, note, why } = format(entry);
            return (
              <div key={i} className={styles.item}>
                <span className={styles.num}>{i + 1}</span>
                <div className={`${styles.dot} ${entry.player === 0 ? styles.p1 : styles.p2}`} />
                <div className={styles.text}>
                  <div>{title}</div>
                  {note && <div className={styles.capture}>{note}</div>}
                  {why && <div className={styles.why}>{why}</div>}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
