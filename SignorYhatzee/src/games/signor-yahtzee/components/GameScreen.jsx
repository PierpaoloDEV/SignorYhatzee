import { useState } from "react";
import ConfirmModal from "../../../components/ConfirmModal";
import GameHeader from "../../../components/GameHeader";
import InfoList from "../../../components/InfoList";
import TurnBanner from "../../../components/TurnBanner";
import { CATEGORIES } from "../constants";
import { describeRule } from "../utils/gameHelpers";
import DiceArea from "./DiceArea";
import OfflineNotice from "./OfflineNotice";
import RulesInfo from "./RulesInfo";
import Scoreboard from "./Scoreboard";
import YahtzeeAnimation from "./YahtzeeAnimation";
import BetModal from "./modals/BetModal";
import DrinkPopup from "./modals/DrinkPopup";
import GameManagementModal from "./modals/GameManagementModal";
import PlayerPickerModal from "./modals/PlayerPickerModal";
import TrapModal from "./modals/TrapModal";
import YahtzeeRuleModal from "./modals/YahtzeeRuleModal";

// Giri che mancano alla prossima regola del Caos
function chaosCountdown(rulesMode, roundCount) {
  if (!rulesMode?.startsWith("CAOS")) return "";
  const interval = parseInt(rulesMode.split("_")[1]) || 4;
  const remaining = interval - (roundCount % interval);
  return remaining === 1 ? " · 🔥 Caos al prossimo giro!" : ` · 🔥 Caos tra ${remaining} giri`;
}

export default function GameScreen({ state, onLeave, onClose, onExit }) {
  const {
    players, player, rollsLeft, bet, betWithTrap, traps, trapMode, yahtzeeRoll, activeRules, totalScore,
    showManagementModal, setShowManagementModal, isMultiplayer, isHost, isMyTurn, currentIsOffline, roundCount, rulesMode,
  } = state;
  const [leaving, setLeaving] = useState(false);

  return (
    <div className="app game-screen">
      {/* In locale si esce subito: la partita resta salvata */}
      <GameHeader
        game="yahtzee"
        onBack={isMultiplayer ? () => setLeaving(true) : onExit}
        backLabel={isMultiplayer ? "Esci dalla stanza" : "Altri giochi"}
      >
        <RulesInfo state={state} />
        {(!isMultiplayer || isHost) && (
          <button className="icon-btn" onClick={() => setShowManagementModal(true)} aria-label="Gestione partita" title="Gestione partita">⚙️</button>
        )}
      </GameHeader>

      <div className="game-layout">
        <div className="game-left">
          <TurnBanner name={`${players[player]}${isMultiplayer && isMyTurn ? " (Tu)" : ""}`}>
            <small>Lanci rimasti: {rollsLeft} · Giro {roundCount + 1}{chaosCountdown(rulesMode, roundCount)}</small>
          </TurnBanner>
          <OfflineNotice state={state} />
          {!isMyTurn && !currentIsOffline && <p className="hint">⏳ In attesa di <b>{players[player]}</b>...</p>}

          <DiceArea state={state} />

          {bet && (
            <p className="game-notice">
              🎰 Scommessa: <b>{CATEGORIES.find((c) => c.key === bet)?.label}</b>{betWithTrap && " 💣"}
            </p>
          )}
          {traps.length > 0 && (
            <p className="game-notice game-notice--trap">
              🚨 Trappole {trapMode === "NASCOSTA" ? "segrete" : "attive"}: {"💣".repeat(traps.length)}
            </p>
          )}
          {activeRules.length > 0 && (
            <section className="active-rules">
              <h2 className="section-title">📜 Leggi in vigore</h2>
              <InfoList
                color="var(--gold)"
                items={activeRules.map((r, i) => ({ key: i, title: r.title, text: describeRule(r, players, totalScore) }))}
              />
            </section>
          )}
        </div>

        <Scoreboard state={state} />
      </div>

      <DrinkPopup state={state} />
      <BetModal state={state} />
      {state.showTrapModal && <TrapModal state={state} />}
      {state.showRuleModal && <YahtzeeRuleModal state={state} />}
      {showManagementModal && <GameManagementModal state={state} onClose={onClose} />}
      {state.showPlayerPicker && <PlayerPickerModal key={players.length} state={state} />}
      {leaving && (
        <ConfirmModal
          title="Uscire dalla stanza?"
          text="Gli altri continueranno senza di te."
          confirmLabel="Sì, esci"
          onConfirm={onLeave}
          onCancel={() => setLeaving(false)}
        />
      )}

      {yahtzeeRoll && <YahtzeeAnimation key={yahtzeeRoll} />}
    </div>
  );
}
