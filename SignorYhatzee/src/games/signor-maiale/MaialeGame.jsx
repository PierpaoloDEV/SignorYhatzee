import { useMaialeGame } from './hooks/useMaialeGame';
import SetupScreen from './components/SetupScreen';
import PickScreen from './components/PickScreen';
import RaceScreen from './components/RaceScreen';
import GameOverScreen from './components/GameOverScreen';
import './signor-maiale.css';

const SCREENS = { setup: SetupScreen, pick: PickScreen, race: RaceScreen, over: GameOverScreen };

export default function MaialeGame({ onExit }) {
  const state = useMaialeGame();
  // La classifica aspetta che l'ultima birra sia arrivata
  const Screen = SCREENS[state.phase && state.game.screen === 'over' ? 'race' : state.game.screen];
  return <Screen state={state} onExit={onExit} />;
}
