import GameHeader from '../../../components/GameHeader';
import OptionPicker from '../../../components/OptionPicker';
import PlayerNames from '../../../components/PlayerNames';
import SetupPanel from '../../../components/SetupPanel';
import { useSober } from '../../../utils/sober';
import { MAX_PLAYERS, MODE_OPTS, YES_NO } from '../constants';
import { plural } from '../texts';
import { roundsFor } from '../utils/engine';

export default function SetupScreen({ state, onExit }) {
  const { game: { playerNames, mode, braveGives, missDrinks }, setPlayerNames, setMode, setBraveGives, setMissDrinks, startGame } = state;
  const sober = useSober();
  const count = playerNames.filter((n) => n.trim()).length;
  const rounds = roundsFor(mode, count);
  const hint = rounds.length === 1
    ? `Una manche, ${plural(rounds[0].lives, 'vita', 'vite')} e ${plural(rounds[0].items, 'oggetto', 'oggetti')} a ricarica`
    : `Tre manche: ${rounds.map((r) => r.lives).join(', ')} vite e ${rounds.map((r) => r.items).join(', ')} oggetti a ricarica`;

  return (
    <div className="app">
      <GameHeader game="roulette" onBack={onExit} />
      <SetupPanel subtitle="Una papera carica, e nessuna via d'uscita" canStart={count >= 2} onStart={startGame} hint={hint}>
        <PlayerNames names={playerNames} onChange={setPlayerNames} max={MAX_PLAYERS} />
        <OptionPicker label="Partita" options={MODE_OPTS} value={mode} onChange={setMode} />
        {!sober && (
          <>
            <OptionPicker label="A vuoto su di te: scegli chi beve" options={YES_NO} value={braveGives} onChange={setBraveGives} />
            <OptionPicker label="A vuoto su un altro: bevi" options={YES_NO} value={missDrinks} onChange={setMissDrinks} />
          </>
        )}
      </SetupPanel>
    </div>
  );
}
