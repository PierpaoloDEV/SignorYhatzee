import GameHeader from '../../../components/GameHeader';
import PlayerNames from '../../../components/PlayerNames';
import SetupPanel from '../../../components/SetupPanel';
import { useSober } from '../../../utils/sober';
import { BASE_RULE, MAX_PLAYERS, MIN_PLAYERS, SOBER_BASE_RULE } from '../constants';

export default function SetupScreen({ state, onExit }) {
  const { playerNames, setPlayerNames, startGame } = state;
  const sober = useSober();
  const canStart = playerNames.filter((n) => n.trim()).length >= MIN_PLAYERS;

  return (
    <div className="app">
      <GameHeader game="drago" onBack={onExit} />
      <SetupPanel subtitle={`Inserisci i giocatori (da ${MIN_PLAYERS} a ${MAX_PLAYERS})`} canStart={canStart} onStart={startGame} hint={`📜 ${sober ? SOBER_BASE_RULE : BASE_RULE}`}>
        <PlayerNames names={playerNames} onChange={setPlayerNames} min={MIN_PLAYERS} max={MAX_PLAYERS} />
      </SetupPanel>
    </div>
  );
}
