import EndActions from "../../../components/EndActions";
import GameOver from "../../../components/GameOver";

export default function GameOverScreen({ state, onLeave, onExit }) {
  const { getWinner, players, totalScore, restartGame, returnToSetup, drinkStats, isMultiplayer, isHost } = state;

  const ranking = players
    .map((name, i) => ({ name, score: totalScore(i) }))
    .sort((a, b) => b.score - a.score)
    .map(({ name, score }, i) => ({
      name,
      result: `${score} pt`,
      notes: [`🍻 Sorsi bevuti: ${drinkStats?.[name] || 0}`, `🔴 Penalità: bevi ${i + 1}`],
    }));

  return (
    <GameOver winner={getWinner()} subtitle="È il nuovo Signor Yahtzee! 🎉" ranking={ranking}>
      {!isMultiplayer && <EndActions onRematch={restartGame} onChangePlayers={returnToSetup} onExit={onExit} />}
      {isMultiplayer && isHost && <button className="btn btn-primary btn-block" onClick={returnToSetup}>🔄 Torna alla stanza</button>}
      {isMultiplayer && !isHost && <button className="btn btn-outline btn-block" onClick={onLeave}>🚪 Esci dalla stanza</button>}
    </GameOver>
  );
}
