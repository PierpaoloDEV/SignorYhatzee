import EndActions from '../../../components/EndActions';
import GameOver from '../../../components/GameOver';
import { COLOR_NAMES, resultText } from '../texts';
import { sideOf } from '../utils/engine';

export default function GameOverScreen({ state, onExit }) {
  const { game, rematch, resetGame } = state;
  const { players, result, drunk, taken, sober } = game;
  const { icon, title, text } = resultText(game);
  const order = result.winner === 1 ? [1, 0] : [0, 1];
  const ranking = order.map((i) => ({
    name: players[i],
    result: COLOR_NAMES[sideOf(game, i)],
    notes: [`💥 Pezzi mangiati: ${taken[i].length}`, ...(sober ? [] : [`🍻 Sorsi bevuti: ${drunk[i]}`])],
  }));

  return (
    <GameOver winner={result.winner === null ? 'Nessuno' : players[result.winner]} subtitle={`${icon} ${title} ${text}`} ranking={ranking}>
      <EndActions onRematch={rematch} onChangePlayers={resetGame} onExit={onExit} />
      <p className="hint">Alla rivincita vi scambiate i colori</p>
    </GameOver>
  );
}
