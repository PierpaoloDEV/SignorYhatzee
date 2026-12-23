import EndActions from "../../../components/EndActions";
import GameOver from "../../../components/GameOver";
import { COLOR_HEX, FINISH, activeColors, nameOf } from "../utils/engine";

export default function GameOverScreen({ state, onExit }) {
  const { finishOrder, tokens, pawnsCount, startGame, resetGame } = state;
  const colors = [...finishOrder, ...activeColors(state).filter((c) => !finishOrder.includes(c))];
  const ranking = colors.map((color) => ({
    name: nameOf(state, color),
    color: COLOR_HEX[color],
    result: `${tokens[color].filter((t) => t.pos === FINISH).length}/${pawnsCount} 🏁`,
  }));

  return (
    <GameOver winner={ranking[0].name} subtitle="Tutte le pedine al traguardo! 🎉" ranking={ranking}>
      <EndActions onRematch={startGame} onChangePlayers={resetGame} onExit={onExit} />
    </GameOver>
  );
}
