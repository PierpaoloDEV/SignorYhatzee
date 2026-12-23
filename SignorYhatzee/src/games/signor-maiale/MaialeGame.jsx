import { useShared } from '../../online/useShared';
import { starterOf } from './utils/engine';
import { useMaialeGame } from './hooks/useMaialeGame';
import { useMaialeSounds } from './hooks/useMaialeSounds';
import SetupScreen from './components/SetupScreen';
import PickScreen from './components/PickScreen';
import RaceScreen from './components/RaceScreen';
import GameOverScreen from './components/GameOverScreen';
import './signor-maiale.css';

const SCREENS = { setup: SetupScreen, pick: PickScreen, race: RaceScreen, over: GameOverScreen };

const RULES = {
  loose: ['pickPig', 'dope', 'avenge'],
  who: ({ game }, action, args) => {
    switch (action) {
      case 'pickPig': return game.players?.[args[1]]?.name;
      case 'dope':
      case 'avenge': return game.players?.[args[0]]?.name;
      case 'giveSip': return game.players?.[game.queue[0]?.from]?.name;
      case 'run':
      case 'closePopup': return game.players && starterOf(game).name;
      default: return undefined;
    }
  },
};

export default function MaialeGame({ onExit }) {
  const state = useShared(useMaialeGame(), RULES);
  useMaialeSounds(state);
  // La classifica aspetta che l'ultima birra sia arrivata
  const Screen = SCREENS[state.phase && state.game.screen === 'over' ? 'race' : state.game.screen];
  return <Screen state={state} onExit={onExit} />;
}
