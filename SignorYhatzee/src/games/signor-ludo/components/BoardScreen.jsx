import Die from "../../../components/Die";
import GameHeader from "../../../components/GameHeader";
import InfoButton from "../../../components/InfoButton";
import InfoList from "../../../components/InfoList";
import Modal from "../../../components/Modal";
import PlayerButtons from "../../../components/PlayerButtons";
import SipCount from "../../../components/SipCount";
import TurnBanner from "../../../components/TurnBanner";
import TurnNote from "../../../components/TurnNote";
import { useSound } from "../../../hooks/useSound";
import { forMode, useSober } from "../../../utils/sober";
import { COLORS, COLOR_EMOJIS, COLOR_HEX, activeColors, nameOf } from "../utils/engine";
import { moveSound, popupSound } from "../utils/sounds";
import Board from "./Board";

const RULES = [
  { title: "Turni passivi", text: "Ogni tre turni senza pedine in campo (quindi solo in casa o nel traguardo): BEVI! 🍺", sober: null },
  { title: "Dado 6", text: "Scegli chi beve e ritiri il dado! 🍻", sober: "Serve per far uscire una pedina di casa, e ritiri il dado." },
  { title: "Tre volte 6", text: "Se fai 6 per 3 volte di fila, il tuo turno termina immediatamente e BEVI x3! 🍺🍺🍺", sober: "Se fai 6 per 3 volte di fila, il tuo turno termina immediatamente." },
  { title: "Mangiare", text: "Se mangi qualcuno lo fai bere x2! 🍺🍺", sober: "Se finisci sulla casella di un avversario, la sua pedina torna a casa e tu ritiri il dado, se in questo turno non hai già rilanciato due volte." },
  { title: "Casella Sicura (⭐)", text: "Se vai su una casella sicura sei immune alle bevute.", sober: "Su una casella sicura nessuno può mangiarti." },
  { title: "Traguardo (🏁)", text: "Se una pedina arriva al traguardo bevono tutti tranne te! 🥂", sober: "Va centrato con il numero esatto. Vince chi ci porta per primo tutte le pedine." },
];

export default function BoardScreen({ state, onExit }) {
  const {
    color, tokens, diceValues, usedDice, activeDieIndex, setActiveDie, rolling, hasRolled, extraRoll,
    selectableTokens, captureMsg, finishOrder, rollDice, handleTokenClick, resetGame, popup, handleClosePopup,
    giving, drunk, changeSips, can,
  } = state;
  const sober = useSober();
  const hex = COLOR_HEX[color];
  useSound(rolling, (on) => on && "dice");
  useSound(tokens, moveSound);
  useSound(popup, popupSound);
  const mine = can("rollDice");
  const colors = activeColors(state);
  const playerOf = (c) => ({ name: nameOf(state, c), color: COLOR_HEX[c] });
  const others = colors.filter((c) => c !== giving);
  const canClose = can("handleClosePopup");
  const choosing = selectableTokens.length > 0 && hasRolled && mine;

  return (
    <div className="app">
      <GameHeader game="ludo" onBack={onExit} onNewGame={resetGame}>
        <InfoButton title="Regole di gioco"><InfoList items={forMode(RULES, sober)} /></InfoButton>
      </GameHeader>

      <main className="app-main">
        <TurnBanner name={nameOf(state, color)} color={hex}>
          {extraRoll && <span className="ludo-badge">🎲 Rilancia!</span>}
          {finishOrder.length > 0 && <small>Arrivati: {finishOrder.map((c) => COLOR_EMOJIS[c]).join(" ")}</small>}
        </TurnBanner>
        <TurnNote who={nameOf(state, color)} />

        <Board tokens={tokens} selectableTokens={mine ? selectableTokens : []} onTokenClick={handleTokenClick} />

        <p className="hint ludo-message">
          {choosing ? "👆 Tocca una pedina evidenziata per muoverla" : captureMsg}
        </p>

        <div className="roll-row">
          <div className="dice-row">
            {rolling || diceValues.length === 0 ? <Die rolling={rolling} color={hex} /> : diceValues.map((value, i) => {
              const active = activeDieIndex === i && !usedDice[i];
              return (
                <Die
                  key={i}
                  value={value}
                  active={active}
                  color={active ? hex : undefined}
                  disabled={usedDice[i]}
                  onClick={() => setActiveDie(i)}
                />
              );
            })}
          </div>
          <button className="btn btn-primary" disabled={rolling || hasRolled || !mine} onClick={rollDice}>
            {rolling ? "⏳ Lancio..." : "🎲 Tira il dado"}
          </button>
        </div>
        <SipCount players={COLORS.map((c) => (colors.includes(c) ? playerOf(c) : null))} drunk={drunk ?? []} canChange={(i) => can("changeSips", i)} onChange={changeSips} />
      </main>

      {popup && (
        <Modal
          actions={(!canClose && <p className="hint">⏳ {giving ? "Sceglie" : "Continua"} <b>{nameOf(state, giving ?? color)}</b></p>)
            || (!giving && <button className="btn btn-gold btn-block" onClick={() => handleClosePopup()}>✅ Continua</button>)}
        >
          <p className="modal-text">{!sober && "🍻 "}{popup}</p>
          {giving && canClose && <PlayerButtons players={others.map(playerOf)} onPick={(i) => handleClosePopup(others[i])} />}
        </Modal>
      )}
    </div>
  );
}
