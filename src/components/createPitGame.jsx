import GameShell from './GameShell';
import Pit from './Pit';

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

  function PitBoard({ state, onPitClick, isClickable, animatingPits, landedPits, name1, name2, t }) {
    const tuz = state.tuz || [];
    const renderPit = (idx, owner) => (
      <Pit
        key={idx}
        count={state.pits[idx]}
        index={idx}
        playerOwner={owner}
        clickable={isClickable(idx)}
        tuz={tuz.includes(idx)}
        tuzOwner={tuz[0] === idx ? 0 : 1}
        tuzLabel={tuz[0] === idx ? 'T1' : 'T2'}
        animating={animatingPits.includes(idx)}
        landed={landedPits.includes(idx)}
        onClick={() => onPitClick(idx)}
      />
    );
    // opponent's row runs right to left, so both players sow "toward the right" on their own side
    const top = Array.from({ length: perSide }, (_, i) => 2 * perSide - 1 - i);
    const bottom = Array.from({ length: perSide }, (_, i) => i);
    return (
      <>
        <div className="kazanRow">
          <div className="kazan">
            <span className="kazanLabel">{t.kazanOf(name2)}</span>
            <span className="kazanVal">{state.kazans[1]}</span>
          </div>
          <div className="kazanLine" />
          <div className="kazan">
            <span className="kazanLabel">{t.kazanOf(name1)}</span>
            <span className="kazanVal">{state.kazans[0]}</span>
          </div>
        </div>
        <div className="pitRow">{top.map((idx) => renderPit(idx, 1))}</div>
        <div className="boardDivider" />
        <div className="pitRow">{bottom.map((idx) => renderPit(idx, 0))}</div>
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
        rulesVisuals={rulesVisuals}
        renderBoard={(props) => <PitBoard {...props} />}
      />
    );
  };
}
