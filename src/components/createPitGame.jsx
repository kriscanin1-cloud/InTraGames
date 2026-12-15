import GameShell from './GameShell';
import Pit from './Pit';
import { boardRows, pitLabelOf } from '../games/boardLayout';

/**
 * Builds the page for any two-row "pits and kazans" game (Toguz Korgool, Mangala, Oware, Bao, ...).
 * The board is derived from the rules module: pits per side from initialState(), tuz markers if the state has `tuz`.
 *
 * @param {object} cfg
 * @param {string} cfg.prefix        online room key, e.g. 'toguz' (a-z, 0-9, dash)
 * @param {object} cfg.translations  { en, ru, de } from i18n.js
 * @param {object} cfg.logic         the game's logic.js namespace
 * @param {Array}  cfg.rulesVisuals  data from rulesVisuals.js
 */
export default function createPitGame({ prefix, translations, logic, rulesVisuals }) {
  const perSide = logic.initialState().pits.length / 2;

  function PitBoard({ state, seat = 0, onPitClick, isClickable, animatingPits, landedPits, name1, name2, t }) {
    const tuz = state.tuz || [];
    const names = [name1, name2];
    const labelOf = (idx) => pitLabelOf(idx, perSide);
    const renderPit = (idx) => (
      <Pit
        key={idx}
        count={state.pits[idx]}
        index={idx}
        label={labelOf(idx)}
        playerOwner={idx < perSide ? 0 : 1}
        clickable={isClickable(idx)}
        tuz={tuz.includes(idx)}
        tuzOwner={tuz[0] === idx ? 0 : 1}
        tuzLabel={tuz[0] === idx ? 'T1' : 'T2'}
        animating={animatingPits.includes(idx)}
        landed={landedPits.includes(idx)}
        onClick={() => onPitClick(idx)}
      />
    );
    const rows = boardRows(perSide, seat); // your row is at the bottom
    const opp = 1 - seat;
    return (
      <>
        <div className="kazanRow">
          <div className="kazan">
            <span className="kazanLabel">{t.kazanOf(names[opp])}</span>
            <span className="kazanVal">{state.kazans[opp]}</span>
          </div>
          <div className="kazanLine" />
          <div className="kazan">
            <span className="kazanLabel">{t.kazanOf(names[seat])}</span>
            <span className="kazanVal">{state.kazans[seat]}</span>
          </div>
        </div>
        <div className="pitRow">{rows.top.map(renderPit)}</div>
        <div className="boardDivider" />
        <div className="pitRow">{rows.bottom.map(renderPit)}</div>
      </>
    );
  }

  return function PitGame({ lang = 'en' }) {
    return (
      <GameShell
        lang={lang}
        gameTranslations={translations}
        gamePrefix={prefix}
        initialState={logic.initialState}
        applyMove={logic.applyMove}
        aiChooseMove={logic.aiChooseMove}
        pitOwner={logic.pitOwner}
        totalStones={logic.TOTAL_STONES}
        isLegalMove={logic.isLegalMove}
        getScores={(st) => st.kazans}
        rulesVisuals={rulesVisuals}
        renderBoard={(props) => <PitBoard {...props} />}
      />
    );
  };
}
