import OptionPicker from "../../../components/OptionPicker";
import { BET_OPTS, RULES_MODE_OPTS, TRAP_OPTS } from "../constants";

// Impostazioni della partita, in locale e nella stanza online (dove le cambia solo l'host).
export default function MatchOptions({ state, disabled }) {
  const { betMode, setBetMode, trapMode, setTrapMode, rulesMode, setRulesMode, betWithTrap, setBetWithTrap } = state;

  const changeTrapMode = (mode) => {
    setTrapMode(mode);
    if (mode === "NO") setBetWithTrap(false);
  };

  return (
    <div className="options">
      <OptionPicker label="🎰 Scommessa" options={BET_OPTS} value={betMode} onChange={setBetMode} disabled={disabled} />
      <OptionPicker label="💣 Trappola" options={TRAP_OPTS} value={trapMode} onChange={changeTrapMode} disabled={disabled} />
      <OptionPicker label="📜 Regole extra" options={RULES_MODE_OPTS} value={rulesMode} onChange={setRulesMode} disabled={disabled} />
      {trapMode !== "NO" && (
        <div className="option">
          <span className="option-label">💣 Scommessa con trappola</span>
          <button
            type="button"
            className={`option-control ${betWithTrap ? "option-control--on" : ""}`}
            aria-pressed={betWithTrap}
            disabled={disabled}
            onClick={() => setBetWithTrap(!betWithTrap)}
          >
            {betWithTrap ? "ATTIVA" : "DISATTIVA"}
          </button>
        </div>
      )}
    </div>
  );
}
