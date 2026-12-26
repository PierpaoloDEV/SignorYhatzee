import { useShared } from '../../online/useShared';
import { useWheelGame } from './hooks/useWheelGame';
import SetupScreen from './components/SetupScreen';
import WheelScreen from './components/WheelScreen';
import './signor-wheel.css';

// Online gioca chi è di turno, o chi ha ricevuto la cassa bonus
const RULES = {
  loose: ['changeSips'],
  who: ({ players, opener }, action, args) =>
    (action === 'changeSips' ? players[args[0]]?.name : ['spinWheel', 'closeEventModal', 'giveCase'].includes(action) ? players[opener]?.name : undefined),
  // Non finisce mai: alla serata porta solo i sorsi
  result: ({ phase, players, drunk }) =>
    (phase === 'setup' ? null : { over: false, players: players.map(({ name }, i) => ({ name, sips: drunk[i] ?? 0 })) }),
};

export default function WheelGame({ onExit }) {
  const state = useShared(useWheelGame(), RULES);

  if (state.phase === 'setup') {
    return <SetupScreen state={state} onExit={onExit} />;
  }
  return <WheelScreen state={state} onExit={onExit} />;
}
