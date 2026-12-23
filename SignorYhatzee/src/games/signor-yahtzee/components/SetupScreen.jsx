import GameHeader from "../../../components/GameHeader";
import PlayerNames from "../../../components/PlayerNames";
import SetupPanel from "../../../components/SetupPanel";
import { useSober } from "../../../utils/sober";
import MatchOptions from "./MatchOptions";

export default function SetupScreen({ state, onStart, onExit }) {
  const { playerNames, setPlayerNames } = state;
  const sober = useSober();
  const canStart = playerNames.filter((n) => n.trim()).length >= 2;

  return (
    <div className="app">
      <GameHeader game="yahtzee" onBack={onExit} />
      <SetupPanel
        subtitle="Inserisci i giocatori (da 2 a 8)"
        canStart={canStart}
        onStart={onStart}
        hint={sober ? "Yahtzee classico: niente scommesse, trappole o regole speciali." : undefined}
      >
        <PlayerNames names={playerNames} onChange={setPlayerNames} max={8} />
        {!sober && <MatchOptions state={state} />}
      </SetupPanel>
    </div>
  );
}
