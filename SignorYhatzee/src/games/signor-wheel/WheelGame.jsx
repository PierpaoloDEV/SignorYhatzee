import { useShared } from '../../online/useShared';
import { useWheelGame } from './hooks/useWheelGame';
import SetupScreen from './components/SetupScreen';
import WheelScreen from './components/WheelScreen';
import './signor-wheel.css';

// Online gioca chi è di turno
const RULES = {
  who: ({ players, currentPlayerIndex }, action) =>
    (['spinWheel', 'closeEventModal'].includes(action) ? players[currentPlayerIndex]?.name : undefined),
};

export default function WheelGame({ onExit }) {
  const state = useShared(useWheelGame(), RULES);

  if (state.phase === 'setup') {
    return <SetupScreen state={state} onExit={onExit} />;
  }
  return <WheelScreen state={state} onExit={onExit} />;
}
