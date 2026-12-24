import EndActions from "../../../components/EndActions";
import GameOver from "../../../components/GameOver";
import { COLORS, COLOR_HEX, finishedTokens, nameOf, ranking as rankingOf } from "../utils/engine";

export default function GameOverScreen({ state, onExit }) {
  const { pawnsCount, drunk, sober, startGame, resetGame } = state;
  const ranking = rankingOf(state).map((color) => ({
    name: nameOf(state, color),
    color: COLOR_HEX[color],
    result: `${finishedTokens(state, color)}/${pawnsCount} 🏁`,
    notes: sober ? [] : [`🍻 Sorsi bevuti: ${drunk?.[COLORS.indexOf(color)] ?? 0}`],
  }));

  return (
    <GameOver winner={ranking[0].name} subtitle="Tutte le pedine al traguardo! 🎉" ranking={ranking}>
      <EndActions onRematch={startGame} onChangePlayers={resetGame} onExit={onExit} />
    </GameOver>
  );
}
