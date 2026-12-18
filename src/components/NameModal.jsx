import { useState } from 'react';
import styles from './NameModal.module.css';
import { useDialog } from './useDialog';

export default function NameModal({ t, initialName = '', onStart }) {
  const [name1, setName1] = useState(initialName);
  const [name2, setName2] = useState('');
  const ref = useDialog(null); // must be answered: names, then start

  const handle = () => {
    onStart(
      name1.trim() || t.player1,
      name2.trim() || t.player2
    );
  };

  return (
    <div className={styles.overlay}>
      <div className={styles.modal} ref={ref} role="dialog" aria-modal="true" aria-labelledby="names-title">
        <div className={styles.ornament}>— ✦ —</div>
        <h2 className={styles.title} id="names-title">{t.enterNames}</h2>
        <div className={styles.fields}>
          <div className={styles.field}>
            <div className={styles.dot} style={{background:'#c8963c'}} />
            <input
              className={styles.input}
              placeholder={t.namePlaceholder1}
              aria-label={t.namePlaceholder1}
              value={name1}
              maxLength={20}
              onChange={e => setName1(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handle()}
              autoFocus
            />
          </div>
          <div className={styles.field}>
            <div className={styles.dot} style={{background:'#6aacaa'}} />
            <input
              className={styles.input}
              placeholder={t.namePlaceholder2}
              aria-label={t.namePlaceholder2}
              value={name2}
              maxLength={20}
              onChange={e => setName2(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handle()}
            />
          </div>
        </div>
        <button className={styles.btn} onClick={handle}>
          {t.startGame}
        </button>
      </div>
    </div>
  );
}