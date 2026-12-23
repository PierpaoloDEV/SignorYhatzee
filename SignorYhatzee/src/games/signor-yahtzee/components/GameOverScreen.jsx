import EndActions from "../../../components/EndActions";
import GameOver from "../../../components/GameOver";
import { useSober } from "../../../utils/sober";

export default function GameOverScreen({ state, onExit }) {
  const { getWinner, players, totalScore, restartGame, returnToSetup, drinkStats } = state;
  const sober = useSober();

  const ranking = players
    .map((name, i) => ({ name, score: totalScore(i) }))
    .sort((a, b) => b.score - a.score)
    .map(({ name, score }, i) => ({
      name,
      result: `${score} pt`,
      notes: sober ? [] : [`🍻 Sorsi bevuti: ${drinkStats?.[name] || 0}`, `🔴 Penalità: bevi ${i + 1}`],
    }));

  return (
    <GameOver winner={getWinner()} subtitle="È il nuovo Signor Yahtzee! 🎉" ranking={ranking}>
      <EndActions onRematch={restartGame} onChangePlayers={returnToSetup} onExit={onExit} />
    </GameOver>
  );
}
