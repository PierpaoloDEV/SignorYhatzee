import EndActions from '../../../components/EndActions';
import GameOver from '../../../components/GameOver';
import { DEATHS } from '../constants';
import { crossedBy, ownersOf, pigOf, ranking } from '../utils/engine';
import Pig from './Pig';

export default function GameOverScreen({ state, onExit }) {
  const { game, startGame, resetGame } = state;
  const pigNames = game.winners.map((w) => pigOf(game, w).name).join(' e ');
  const beaten = crossedBy(game, game.pigs).filter((i) => !game.winners.includes(i)).map((i) => pigOf(game, i).name);
  const photo = beaten.length > 0 ? `, al fotofinish su ${beaten.join(' e ')}! 📸` : '! 🐷';
  const champions = game.winners.flatMap((w) => ownersOf(game, w)).map((i) => game.players[i].name);

  const rows = ranking(game).map(({ name, pig, drunk, given }) => {
    const { death, deathRound, pos } = game.pigs[pig];
    return {
      name,
      color: pigOf(game, pig).color,
      result: pigOf(game, pig).name,
      notes: [
        ...(death === null ? [] : [`💀 ${DEATHS[death].title.replace('!', '')}, giro ${deathRound}`]),
        game.sober ? `📍 Casella ${Math.min(pos, game.finish)} di ${game.finish}` : `🍻 Bevuti ${drunk} · offerti ${given}`,
      ],
    };
  });

  const dressed = game.winners.filter((w) => game.pigs[w].skin);

  return (
    <GameOver
      picture={dressed.length > 0 && dressed.map((w) => <Pig key={w} skin={game.pigs[w].skin} />)}
      winner={champions.join(', ') || pigNames}
      subtitle={champions.length > 0 ? `${pigNames} ${game.winners.length > 1 ? 'tagliano' : 'taglia'} il traguardo${photo}` : 'Era un randagio: avete perso tutti! 🐗'}
      ranking={rows}
    >
      <EndActions onRematch={startGame} onChangePlayers={resetGame} onExit={onExit} />
    </GameOver>
  );
}
