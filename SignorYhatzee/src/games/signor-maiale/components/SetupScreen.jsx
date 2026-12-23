import GameHeader from '../../../components/GameHeader';
import OptionPicker from '../../../components/OptionPicker';
import PlayerNames from '../../../components/PlayerNames';
import SetupPanel from '../../../components/SetupPanel';
import { useSober } from '../../../utils/sober';
import { FINISH_OPTS, MAX_PLAYERS, MIN_PLAYERS, PIG_COUNT_OPTS } from '../constants';

export default function SetupScreen({ state, onExit }) {
  const { game, setPlayerNames, setPigCount, setFinish, startGame } = state;
  const sober = useSober();
  const canStart = game.playerNames.filter((n) => n.trim()).length >= MIN_PLAYERS;

  return (
    <div className="app">
      <GameHeader game="maiale" onBack={onExit} />
      <SetupPanel
        subtitle={`Inserisci i giocatori (da ${MIN_PLAYERS} a ${MAX_PLAYERS})`}
        canStart={canStart}
        startLabel="🐷 Scegliete i maiali"
        onStart={startGame}
        hint={`I maiali che nessuno sceglie corrono lo stesso: sono randagi, e ${sober ? 'se ne vince uno perdete tutti' : 'quando schiattano si beve in loro onore'}.`}
      >
        <PlayerNames names={game.playerNames} onChange={setPlayerNames} max={MAX_PLAYERS} />
        <OptionPicker label="🐷 Maiali in gara" options={PIG_COUNT_OPTS} value={game.pigCount} onChange={setPigCount} />
        <OptionPicker label="🏁 Caselle da correre" options={FINISH_OPTS} value={game.finish} onChange={setFinish} />
      </SetupPanel>
    </div>
  );
}
