import { CATEGORIES } from "../constants";
import { calculateScore } from "../utils/gameHelpers";

const shorten = (name, max = 10) => (name.length > max ? `${name.slice(0, max)}…` : name);

export default function Scoreboard({ state }) {
  const { players, player, scores, dice, rollsLeft, traps, trapMode, selectCategory, totalScore, getUpperScore, isMyTurn } = state;
  const canSelect = rollsLeft < 3 && isMyTurn;

  const renderCell = (key, i) => {
    const score = scores[i]?.[key];
    if (score !== undefined) {
      const extra = key === "yahtzee" && scores[i]._yahtzeeCount > 1 && <small> x{scores[i]._yahtzeeCount}</small>;
      return <td key={i} className="score-used">{score}{extra}</td>;
    }
    if (i !== player) return <td key={i} className="score-empty">-</td>;
    return (
      <td key={i}>
        <button className="score-btn" disabled={!canSelect} onClick={() => selectCategory(key)}>+{calculateScore(dice, key)}</button>
      </td>
    );
  };

  const renderRow = ({ key, label }) => {
    const trapCount = trapMode === "VISIBILE" ? traps.filter((t) => t === key).length : 0;
    return (
      <tr key={key}>
        <th scope="row">{label}{trapCount > 0 && ` 💣${trapCount > 1 ? `x${trapCount}` : ""}`}</th>
        {players.map((_, i) => renderCell(key, i))}
      </tr>
    );
  };

  return (
    <div className="scoreboard">
      <table>
        <thead>
          <tr>
            <th>Combinazione</th>
            {players.map((name, i) => (
              <th key={name} className={i === player ? "score-active" : ""} title={name}>
                {shorten(name)}<small>{totalScore(i)} pt</small>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {CATEGORIES.slice(0, 6).map(renderRow)}
          <tr className="score-bonus">
            <th scope="row">🎯 Bonus (63 pt)</th>
            {players.map((_, i) => <td key={i}>{scores[i]?.bonus === 35 ? <b>+35 pt</b> : `${getUpperScore(i)}/63`}</td>)}
          </tr>
          {CATEGORIES.slice(6).map(renderRow)}
        </tbody>
      </table>
    </div>
  );
}
