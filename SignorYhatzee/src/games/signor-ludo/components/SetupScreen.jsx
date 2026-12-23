import GameHeader from "../../../components/GameHeader";
import OptionPicker from "../../../components/OptionPicker";
import PlayerNames from "../../../components/PlayerNames";
import SetupPanel from "../../../components/SetupPanel";
import { useOnline } from "../../../online/context";
import { COLORS, COLOR_HEX, COLOR_LABELS } from "../utils/engine";

const PAWNS_OPTS = [1, 2, 3, 4].map((v) => ({ v, l: v }));
const DICE_OPTS = [1, 2].map((v) => ({ v, l: v }));

export default function SetupScreen({ state, onExit }) {
  const { playerNames, setPlayerNames, pawnsCount, setPawnsCount, diceCount, setDiceCount, startGame } = state;
  const net = useOnline();
  const setRoomNames = (names) => setPlayerNames(COLORS.map((_, i) => names[i] ?? ""));
  const canStart = playerNames.filter((n) => n.trim()).length >= 2;

  return (
    <div className="app">
      <GameHeader game="ludo" onBack={onExit} />
      <SetupPanel
        subtitle="Inserisci i giocatori (da 2 a 4): i colori senza nome non giocano"
        canStart={canStart}
        onStart={startGame}
        hint={`Con 6 esci di casa e ritiri. Se raggiungi un avversario lo rimandi a casa, tranne sulle ⭐. Vince chi porta per primo ${pawnsCount === 1 ? "la pedina" : `le ${pawnsCount} pedine`} al traguardo 🏁`}
      >
        {net ? <PlayerNames names={playerNames} onChange={setRoomNames} max={COLORS.length} /> : (
        <div className="player-names">
          {COLORS.map((color, i) => (
            <input
              key={color}
              className="text-input"
              style={{ "--field-color": COLOR_HEX[color] }}
              placeholder={COLOR_LABELS[color]}
              aria-label={COLOR_LABELS[color]}
              value={playerNames[i]}
              maxLength={16}
              onChange={(e) => setPlayerNames(playerNames.map((n, j) => (j === i ? e.target.value : n)))}
            />
          ))}
        </div>
        )}
        <div className="options">
          <OptionPicker label="♟️ Pedine" options={PAWNS_OPTS} value={pawnsCount} onChange={setPawnsCount} />
          <OptionPicker label="🎲 Dadi" options={DICE_OPTS} value={diceCount} onChange={setDiceCount} />
        </div>
      </SetupPanel>
    </div>
  );
}
