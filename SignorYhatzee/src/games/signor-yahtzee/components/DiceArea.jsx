import Die from "../../../components/Die";

export default function DiceArea({ state }) {
  const { dice, held, rolling, toggleHold, rollsLeft, rollDice, betMode, bet, setShowBetModal, isMyTurn } = state;
  const canBet = betMode !== "NO" && rollsLeft === 3 && !bet;
  const mustBet = canBet && betMode === "OBBLIGATORIA";

  return (
    <>
      <div className="dice-row">
        {dice.map((value, i) => (
          <Die
            key={i}
            value={value}
            held={held[i]}
            rolling={rolling && !held[i]}
            disabled={!isMyTurn}
            onClick={() => toggleHold(i)}
            aria-label={`Dado ${i + 1}: ${value}${held[i] ? ", tenuto" : ""}`}
          />
        ))}
      </div>

      <button className="btn btn-primary btn-block" onClick={rollDice} disabled={rollsLeft === 0 || rolling || !isMyTurn || mustBet}>
        {rolling ? "⏳ Lancio..." : mustBet ? "⚠️ Prima scommetti" : "🎲 Lancia i dadi"}
      </button>
      {canBet && isMyTurn && (
        <button className="btn btn-gold btn-block" onClick={() => setShowBetModal(true)}>🎰 Piazza una scommessa</button>
      )}
    </>
  );
}
