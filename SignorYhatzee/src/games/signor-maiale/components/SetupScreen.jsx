import GameHeader from '../../../components/GameHeader';
import OptionPicker from '../../../components/OptionPicker';
import PlayerNames from '../../../components/PlayerNames';
import { FINISH_OPTS, MAX_PLAYERS, MIN_PLAYERS, PIG_COUNT_OPTS } from '../constants';

export default function SetupScreen({ state, onExit }) {
  const { game, setPlayerNames, setPigCount, setFinish, startGame } = state;
  const canStart = game.playerNames.filter((n) => n.trim()).length >= MIN_PLAYERS;

  return (
    <div className="app">
      <GameHeader game="maiale" onBack={onExit} />
      <div className="panel">
        <p className="subtitle">Inserisci i giocatori (da {MIN_PLAYERS} a {MAX_PLAYERS})</p>
        <PlayerNames names={game.playerNames} onChange={setPlayerNames} max={MAX_PLAYERS} />
        <OptionPicker label="🐷 Maiali in gara" options={PIG_COUNT_OPTS} value={game.pigCount} onChange={setPigCount} />
        <OptionPicker label="🏁 Caselle da correre" options={FINISH_OPTS} value={game.finish} onChange={setFinish} />
        <button className="btn btn-primary btn-block" disabled={!canStart} onClick={startGame}>🐷 Scegliete i maiali</button>
        <p className="hint">
          I maiali che nessuno sceglie corrono lo stesso: sono randagi, e quando schiattano si beve in loro onore.
        </p>
      </div>
    </div>
  );
}
