import GameHeader from '../../../components/GameHeader';
import PlayerNames from '../../../components/PlayerNames';
import SetupPanel from '../../../components/SetupPanel';
import { MAX_PLAYERS, MIN_PLAYERS } from '../constants';
import RulesInfo from './RulesInfo';

export default function SetupScreen({ state, onExit }) {
  const { game, setPlayerNames, startGame } = state;
  const canStart = game.playerNames.filter((n) => n.trim()).length >= MIN_PLAYERS;

  return (
    <div className="app">
      <GameHeader game="personaggio" onBack={onExit}><RulesInfo /></GameHeader>
      <SetupPanel
        subtitle={`Inserisci i giocatori (da ${MIN_PLAYERS} a ${MAX_PLAYERS})`}
        canStart={canStart}
        startLabel="✍️ Scegliete i personaggi"
        onStart={startGame}
        hint="Ognuno pensa un personaggio per un altro: tutti sanno chi sei, tranne te."
      >
        <PlayerNames names={game.playerNames} onChange={setPlayerNames} min={MIN_PLAYERS} max={MAX_PLAYERS} />
      </SetupPanel>
    </div>
  );
}
