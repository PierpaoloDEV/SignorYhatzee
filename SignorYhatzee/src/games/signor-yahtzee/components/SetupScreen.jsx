import GameHeader from "../../../components/GameHeader";
import PlayerNames from "../../../components/PlayerNames";
import MatchOptions from "./MatchOptions";

export default function SetupScreen({ state, onBack }) {
  const { playerNames, setPlayerNames, startGame } = state;
  const canStart = playerNames.filter((n) => n.trim()).length >= 2;

  return (
    <div className="app">
      <GameHeader game="yahtzee" onBack={onBack} backLabel="Indietro" />
      <div className="panel">
        <p className="subtitle">Inserisci i giocatori (da 2 a 8)</p>
        <PlayerNames names={playerNames} onChange={setPlayerNames} max={8} />
        <MatchOptions state={state} />
        <button className="btn btn-primary btn-block" disabled={!canStart} onClick={() => startGame()}>🚀 Inizia la partita</button>
      </div>
    </div>
  );
}
