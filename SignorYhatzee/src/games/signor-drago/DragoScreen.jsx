import { useShared } from '../../online/useShared';
import { useDragoGame } from './hooks/useDragoGame';
import SetupScreen from './components/SetupScreen';
import BoardScreen from './components/BoardScreen';
import GameOverScreen from './components/GameOverScreen';
import './signor-drago.css';

// Online gioca chi è di turno
const RULES = {
  who: ({ players, currentPlayerIndex }, action) =>
    (['rollDice', 'closeEventModal'].includes(action) ? players[currentPlayerIndex]?.name : undefined),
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
