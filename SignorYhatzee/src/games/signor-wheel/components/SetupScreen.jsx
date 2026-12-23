import GameHeader from '../../../components/GameHeader';
import PlayerNames from '../../../components/PlayerNames';

export default function SetupScreen({ state, onExit }) {
  const { playerNames, setPlayerNames, startGame, MIN_PLAYERS, MAX_PLAYERS } = state;
  const canStart = playerNames.filter((n) => n.trim()).length >= MIN_PLAYERS;

  return (
    <div className="app">
      <GameHeader game="wheel" onBack={onExit} />
      <div className="panel">
        <p className="subtitle">Inserisci i giocatori (da {MIN_PLAYERS} a {MAX_PLAYERS})</p>
        <PlayerNames names={playerNames} onChange={setPlayerNames} min={MIN_PLAYERS} max={MAX_PLAYERS} />
        <button className="btn btn-primary btn-block" disabled={!canStart} onClick={startGame}>🚀 Inizia la partita</button>
        <p className="hint">Gira la ruota e spera nella fortuna! 🍀</p>
      </div>
    </div>
  );
}
