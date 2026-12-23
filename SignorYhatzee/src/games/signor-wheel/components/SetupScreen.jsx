import GameHeader from '../../../components/GameHeader';
import PlayerNames from '../../../components/PlayerNames';
import SetupPanel from '../../../components/SetupPanel';

export default function SetupScreen({ state, onExit }) {
  const { playerNames, setPlayerNames, startGame, MIN_PLAYERS, MAX_PLAYERS } = state;
  const canStart = playerNames.filter((n) => n.trim()).length >= MIN_PLAYERS;

  return (
    <div className="app">
      <GameHeader game="wheel" onBack={onExit} />
      <SetupPanel
        subtitle={`Inserisci i giocatori (da ${MIN_PLAYERS} a ${MAX_PLAYERS})`}
        canStart={canStart}
        onStart={startGame}
        hint="Gira la ruota e spera nella fortuna! 🍀"
      >
        <PlayerNames names={playerNames} onChange={setPlayerNames} min={MIN_PLAYERS} max={MAX_PLAYERS} />
      </SetupPanel>
    </div>
  );
}
