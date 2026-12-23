import EndActions from '../../../components/EndActions';
import GameOver from '../../../components/GameOver';
import { BOARD_SIZE } from '../constants';

export default function GameOverScreen({ state, onExit }) {
  const { players, startGame, resetGame } = state;
  const ranking = [...players]
    .sort((a, b) => b.position - a.position)
    .map(({ name, color, position }) => ({ name, color, result: `${position + 1}/${BOARD_SIZE}` }));

  return (
    <GameOver winner={ranking[0].name} subtitle="Ha sconfitto il Drago: gli altri bevono in suo onore! 🍻" ranking={ranking}>
      <EndActions onRematch={startGame} onChangePlayers={resetGame} onExit={onExit} />
    </GameOver>
  );
}
