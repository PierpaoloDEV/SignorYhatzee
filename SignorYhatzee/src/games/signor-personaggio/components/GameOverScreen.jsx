import EndActions from '../../../components/EndActions';
import GameOver from '../../../components/GameOver';
import { ranking } from '../utils/engine';

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const ENDS = {
  guessed: ({ questions }) => `🎉 In ${plural(questions, 'domanda', 'domande')}`,
  gaveUp: ({ questions }) => `🏳️ Resa dopo ${plural(questions, 'domanda', 'domande')}`,
  last: () => '🐌 Mai scoperto',
};

export default function GameOverScreen({ state, onExit }) {
  const { game, startGame, resetGame } = state;
  const rows = ranking(game);
  const [first] = rows;

  return (
    <GameOver
      winner={first.name}
      subtitle={first.end.type === 'guessed'
        ? `era ${first.character}, e l'ha scoperto per primo! 🎭`
        : 'Nessuno ha indovinato, ma tutti gli altri si sono arresi! 🎭'}
      ranking={rows.map((p) => ({ name: p.name, color: p.color, result: p.character, notes: [ENDS[p.end.type](p), ...(game.sober ? [] : [`🍻 Bevuti ${p.drunk}`])] }))}
    >
      <EndActions onRematch={startGame} onChangePlayers={resetGame} onExit={onExit} />
    </GameOver>
  );
}
