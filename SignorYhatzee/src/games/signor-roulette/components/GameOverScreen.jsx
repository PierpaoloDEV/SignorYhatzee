import EndActions from '../../../components/EndActions';
import GameOver from '../../../components/GameOver';
import { plural } from '../texts';
import { rankingOf } from '../utils/engine';
import Duck from './Duck';

// Chi ne ha di più, se qualcuno se lo merita
function award(players, field, { icon, title, note }) {
  const top = Math.max(...players.map((p) => p[field]));
  return top > 0 ? [{ icon, title, names: players.filter((p) => p[field] === top).map((p) => p.name), note: note(top) }] : [];
}

export default function GameOverScreen({ state, onExit }) {
  const { game, rematch, resetGame } = state;
  const { players, rounds, sober } = game;
  const order = rankingOf(game);
  const ranking = order.map((i) => {
    const { name, color, wins, drunk } = players[i];
    return {
      name, color,
      result: rounds.length > 1 ? plural(wins, 'manche vinta', 'manche vinte') : wins > 0 ? '🦆 Vivo' : '💀 Morto',
      notes: sober ? [] : [`🍻 Sorsi bevuti: ${drunk}`],
    };
  });
  const awards = [
    ...award(players, 'hits', { icon: '🎯', title: 'Grilletto facile', note: (n) => `${plural(n, 'vita tolta', 'vite tolte')} agli altri` }),
    ...award(players, 'brave', { icon: '😎', title: 'Il più coraggioso', note: (n) => `${plural(n, 'sparo', 'spari')} addosso, a vuoto` }),
  ];

  return (
    <GameOver picture={<div className="roulette-winner"><Duck /></div>} winner={players[order[0]].name} subtitle="L'ultima papera in piedi" awards={awards} ranking={ranking}>
      <EndActions onRematch={rematch} onChangePlayers={resetGame} onExit={onExit} />
    </GameOver>
  );
}
