import EndActions from '../../../components/EndActions';
import GameOver from '../../../components/GameOver';
import { useSober } from '../../../utils/sober';
import { BOARD_SIZE } from '../constants';

export default function GameOverScreen({ state, onExit }) {
  const { players, drunk, startGame, resetGame } = state;
  const sober = useSober();
  const ranking = players
    .map((p, i) => ({ ...p, drunk: drunk[i] ?? 0 }))
    .sort((a, b) => b.position - a.position)
    .map(({ name, color, position, drunk: sips }) => ({ name, color, result: `${position + 1}/${BOARD_SIZE}`, notes: sober ? [] : [`🍻 Sorsi bevuti: ${sips}`] }));

  return (
    <GameOver winner={ranking[0].name} subtitle={sober ? 'Ha sconfitto il Drago! 🐉' : 'Ha sconfitto il Drago: gli altri bevono in suo onore! 🍻'} ranking={ranking}>
      <EndActions onRematch={startGame} onChangePlayers={resetGame} onExit={onExit} />
    </GameOver>
  );
}
