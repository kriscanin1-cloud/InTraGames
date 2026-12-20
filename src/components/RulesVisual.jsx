import styles from './RulesModal.module.css';
import GraphBoard from './board/GraphBoard';

function Row({ row = {}, t }) {
  const { values = [], source = [], landed = [], capture = [], tuz = [] } = row;
  return (
    <div className={styles.visualRow}>
      {values.map((n, i) => {
        const cls = [
          styles.visualPit,
          source.includes(i) && styles.source,
          landed.includes(i) && styles.landed,
          capture.includes(i) && styles.capture,
          tuz.includes(i) && styles.tuzPit,
        ].filter(Boolean).join(' ');
        return (
          <div key={i} className={cls}>
            <span>{n}</span>
            {capture.includes(i) && t.captionCapture && <div className={styles.pitNote}>{t.captionCapture}</div>}
            {tuz.includes(i) && t.captionTuz && <div className={styles.tuzNote}>{t.captionTuz}</div>}
          </div>
        );
      })}
    </div>
  );
}

/** Renders one rules illustration from plain data (see games/<slug>/rulesVisuals.js). */
export default function RulesVisual({ visual, t }) {
  if (!visual) return null;
  const caption = <div className={styles.visualCaption}>{t.captions?.[visual.caption]}</div>;

  if (visual.type === 'graph') {
    return (
      <div className={styles.visual}>
        <GraphBoard layout={visual.layout} pieces={visual.pieces} pieceText={visual.pieceText} pieceNames={t.pieceNames} marks={visual.marks} size="small" ariaLabel={t.captions?.[visual.caption]} />
        {caption}
      </div>
    );
  }

  if (visual.type === 'score') {
    return (
      <div className={styles.visual}>
        <div className={styles.scoreVisual}>
          <div className={styles.scoreBox} style={{ borderColor: 'var(--saffron)' }}>
            <div className={styles.scoreNum} style={{ color: 'var(--saffron)' }}>{visual.a}</div>
            <div className={styles.scoreLabel}>{t.player1} 🏆</div>
          </div>
          <div className={styles.scoreSep}>vs</div>
          <div className={styles.scoreBox}>
            <div className={styles.scoreNum}>{visual.b}</div>
            <div className={styles.scoreLabel}>{t.player2}</div>
          </div>
        </div>
        {caption}
      </div>
    );
  }

  // four rows of pits (Bao, Omweso): the opponent's two rows, a divider, your two rows
  if (visual.rows) {
    return (
      <div className={styles.visual}>
        <div className={styles.visualBoard}>
          <div className={styles.visualRows}>
            <Row row={visual.rows[0]} t={t} />
            <Row row={visual.rows[1]} t={t} />
            <div className={styles.visualDivider} />
            <Row row={visual.rows[2]} t={t} />
            <Row row={visual.rows[3]} t={t} />
          </div>
        </div>
        {caption}
      </div>
    );
  }

  // pit board; with `kazans` the treasures sit at the ends (the opponent's on the left, your own on the right,
  // where your sowing reaches it)
  const kazan = (p) => (
    <div className={`${styles.visualKazan} ${visual.kazanMark === p ? styles.landed : ''}`}><span>{visual.kazans[p]}</span></div>
  );
  return (
    <div className={styles.visual}>
      <div className={`${styles.visualBoard} ${visual.kazans ? styles.withKazans : ''}`}>
        {visual.kazans && kazan(1)}
        <div className={styles.visualRows}>
          <Row row={visual.top} t={t} />
          <div className={styles.visualDivider} />
          <Row row={visual.bottom} t={t} />
        </div>
        {visual.kazans && kazan(0)}
      </div>
      {caption}
    </div>
  );
}
