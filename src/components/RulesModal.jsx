import { useState } from 'react';
import styles from './RulesModal.module.css';
import RulesVisual from './RulesVisual';

export default function RulesModal({ t, visuals, onClose }) {
  const [step, setStep] = useState(0);
  const total = t.rulesSteps.length;
  const current = t.rulesSteps[step];

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <button className={styles.closeBtn} onClick={onClose}>✕</button>
        <div className={styles.ornament}>— ✦ —</div>
        <h2 className={styles.title}>{t.rulesTitle}</h2>

        <div className={styles.stepIndicator}>
          {Array(total).fill(0).map((_, i) => (
            <div
              key={i}
              className={`${styles.dot} ${i === step ? styles.activeDot : ''}`}
              onClick={() => setStep(i)}
            />
          ))}
        </div>

        <RulesVisual visual={visuals?.[step]} t={t} />

        <div className={styles.stepContent}>
          <div className={styles.stepCounter}>{t.stepOf(step + 1, total)}</div>
          <h3 className={styles.stepTitle}>{current.title}</h3>
          <p className={styles.stepText}>{current.text}</p>
        </div>

        <div className={styles.nav}>
          <button
            className={`${styles.navBtn} ${step === 0 ? styles.hidden : ''}`}
            onClick={() => setStep(s => s - 1)}
          >
            ← {t.prev}
          </button>
          <button
            className={styles.navBtn}
            onClick={() => step === total - 1 ? onClose() : setStep(s => s + 1)}
          >
            {step === total - 1 ? t.close : `${t.next} →`}
          </button>
        </div>
      </div>
    </div>
  );
}