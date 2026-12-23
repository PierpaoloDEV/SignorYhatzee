import EndActions from '../../../components/EndActions';
import GameOver from '../../../components/GameOver';
import InfoList from '../../../components/InfoList';
import { LEVELS } from '../constants';
import { ranking, standings } from '../utils/engine';

const OUTCOMES = {
  done: () => '✅ Compiuta',
  rejected: () => '👎 Non accettata dal gruppo',
  caught: (by) => `🚨 Scoperta da ${by}`,
  wrong: (by) => `😇 ${by} l'aveva accusato, ma ha sbagliato`,
  skipped: () => '🔄 Cambiata',
};

export default function GameOverScreen({ state, onExit }) {
  const { game, startGame, resetGame } = state;
  const { winners } = standings(game);
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

  // Ogni missione della serata, poi quelle rimaste in mano
  const all = [
    ...game.history.map(({ player, quests, outcome, by, guess }) => ({
      player,
      quests,
      note: OUTCOMES[outcome](game.players[by]?.name) + (guess ? `: «${guess}»` : ''),
    })),
    ...game.players.flatMap(({ quests }, player) => (quests.length > 0 ? [{ player, quests, note: `⌛ ${quests.length === 1 ? 'Non finita' : 'Non finite'}` }] : [])),
  ].map(({ player, quests, note }, i) => ({
    key: i,
    title: game.players[player].name,
    text: quests.map((q) => <span key={q.text} className="quest-line">{LEVELS[q.level].icon} {q.text}</span>),
    note,
    color: game.players[player].color,
  }));

  return (
    <GameOver
      winner={winners.map((i) => game.players[i].name).join(', ') || 'Nessuno'}
      subtitle={winners.length > 0 ? `con ${plural(game.players[winners[0]].points, 'punto', 'punti')}! 🎯` : 'Zero punti in tutta la serata: che vergogna! 🙈'}
      ranking={ranking(game).map((p) => ({
        name: p.name,
        color: p.color,
        result: plural(p.points, 'punto', 'punti'),
        notes: [plural(p.done, 'missione compiuta', 'missioni compiute'), ...(game.sober ? [] : [`🍻 Bevuti ${p.drunk} · offerti ${p.given}`])],
      }))}
    >
      <EndActions onRematch={startGame} onChangePlayers={resetGame} onExit={onExit} />
      <div>
        <h3 className="section-title">Tutte le missioni</h3>
        <InfoList items={all} />
      </div>
    </GameOver>
  );
}
