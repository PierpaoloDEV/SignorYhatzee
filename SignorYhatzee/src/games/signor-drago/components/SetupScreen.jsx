import GameHeader from '../../../components/GameHeader';
import PlayerNames from '../../../components/PlayerNames';
import { BASE_RULE, MAX_PLAYERS, MIN_PLAYERS } from '../constants';

export default function SetupScreen({ state, onExit }) {
  const { playerNames, setPlayerNames, startGame } = state;
  const canStart = playerNames.filter((n) => n.trim()).length >= MIN_PLAYERS;

  return (
    <div className="app">
      <GameHeader game="drago" onBack={onExit} />
      <div className="panel">
        <p className="subtitle">Inserisci i giocatori (da {MIN_PLAYERS} a {MAX_PLAYERS})</p>
        <PlayerNames names={playerNames} onChange={setPlayerNames} min={MIN_PLAYERS} max={MAX_PLAYERS} />
        <button className="btn btn-primary btn-block" disabled={!canStart} onClick={startGame}>🚀 Inizia la partita</button>
        <p className="hint">📜 {BASE_RULE}</p>
      </div>
    </div>
  );
}
