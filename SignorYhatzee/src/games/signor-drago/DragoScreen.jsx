import { withPlaces } from '../../online/evening';
import { useShared } from '../../online/useShared';
import { useDragoGame } from './hooks/useDragoGame';
import SetupScreen from './components/SetupScreen';
import BoardScreen from './components/BoardScreen';
import GameOverScreen from './components/GameOverScreen';
import './signor-drago.css';

// Online gioca chi è di turno
const RULES = {
  loose: ['changeSips'],
  who: ({ players, currentPlayerIndex }, action, args) =>
    (action === 'changeSips' ? players[args[0]]?.name : ['rollDice', 'closeEventModal'].includes(action) ? players[currentPlayerIndex]?.name : undefined),
  result: ({ phase, players, drunk }) => {
    if (phase === 'setup') return null;
    const rows = players.map(({ name }, i) => ({ name, sips: drunk[i] ?? 0 }));
    return phase === 'over' ? { over: true, players: withPlaces(rows, players.map((p) => p.position)) } : { over: false, players: rows };
  },
};

export default function DragoScreen({ onExit }) {
  const state = useShared(useDragoGame(), RULES);

  if (state.phase === 'setup') {
    return <SetupScreen state={state} onExit={onExit} />;
  }
  if (state.phase === 'over') {
    return <GameOverScreen state={state} onExit={onExit} />;
  }
  return <BoardScreen state={state} onExit={onExit} />;
}
