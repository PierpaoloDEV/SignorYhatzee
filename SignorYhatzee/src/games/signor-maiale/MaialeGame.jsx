import { withPlaces } from '../../online/evening';
import { useShared } from '../../online/useShared';
import { useMaialeGame } from './hooks/useMaialeGame';
import { useMaialeSounds } from './hooks/useMaialeSounds';
import { placeValue } from './utils/engine';
import SetupScreen from './components/SetupScreen';
import PickScreen from './components/PickScreen';
import RaceScreen from './components/RaceScreen';
import GameOverScreen from './components/GameOverScreen';
import './signor-maiale.css';

const SCREENS = { setup: SetupScreen, pick: PickScreen, race: RaceScreen, over: GameOverScreen };

// Online i giri e le finestre li manda avanti solo l'host
const RULES = {
  loose: ['pickPig', 'dope', 'avenge', 'cure'],
  who: ({ game }, action, args) => {
    switch (action) {
      case 'pickPig': return game.players?.[args[1]]?.name;
      case 'dope':
      case 'cure':
      case 'avenge': return game.players?.[args[0]]?.name;
      case 'giveSip': return game.players?.[game.queue[0]?.from]?.name;
      default: return undefined;
    }
  },
  result: ({ game }) => {
    if (!['race', 'over'].includes(game.screen)) return null;
    const rows = game.players.map(({ name, drunk }) => ({ name, sips: drunk }));
    // Se vince un randagio perdono tutti
    const ranked = game.screen === 'over' && game.players.some((p) => game.winners.includes(p.pig));
    return { over: game.screen === 'over', players: ranked ? withPlaces(rows, game.players.map((p) => placeValue(game, p))) : rows };
  },
};

export default function MaialeGame({ onExit }) {
  const state = useShared(useMaialeGame(), RULES);
  useMaialeSounds(state);
  // La classifica aspetta che l'ultima birra sia arrivata
  const Screen = SCREENS[state.phase && state.game.screen === 'over' ? 'race' : state.game.screen];
  return <Screen state={state} onExit={onExit} />;
}
