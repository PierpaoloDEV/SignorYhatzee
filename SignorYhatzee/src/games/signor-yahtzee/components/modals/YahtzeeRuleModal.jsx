import { useState } from "react";
import Modal from "../../../../components/Modal";
import { shuffle } from "../../../../utils/players";
import { CUSTOM_PART_1, CUSTOM_PART_2, CUSTOM_PART_3, SPECIAL_RULES } from "../../constants";
import WaitingFor from "./WaitingFor";

// Opzioni estratte a caso ogni volta che si apre il modale
const drawOptions = (activeRules) => ({
  part1: shuffle(CUSTOM_PART_1).slice(0, 3),
  part2: shuffle(CUSTOM_PART_2)[0],
  part3: shuffle(CUSTOM_PART_3).slice(0, 3),
  special: shuffle(SPECIAL_RULES.filter((r) => !activeRules.some((a) => a.key === r.key))).slice(0, 3),
});

export default function YahtzeeRuleModal({ state }) {
  const { activeRules, isMyTurn, applyRule } = state;
  const [tab, setTab] = useState("custom");
  const [options] = useState(() => drawOptions(activeRules));
  const [draft, setDraft] = useState({ part1: options.part1[0], part2: options.part2, part3: options.part3[0].key });

  if (!isMyTurn) {
    return <Modal title="📜 Nuova regola"><WaitingFor state={state}>per creare la regola</WaitingFor></Modal>;
  }

  const tabButton = (id, label) => (
    <button className={`btn btn-small ${tab === id ? "btn-primary" : "btn-outline"}`} aria-pressed={tab === id} onClick={() => setTab(id)}>{label}</button>
  );

  return (
    <Modal
      title="📜 Nuova regola"
      actions={tab === "custom" && (
        <button className="btn btn-primary btn-block" onClick={() => applyRule({ type: "custom", ...draft })}>Applica la regola</button>
      )}
    >
      <div className="btn-row modal-intro">{tabButton("custom", "Componi")}{tabButton("special", "Speciali")}</div>

      {tab === "custom" ? (
        <div className="rule-form">
          <label>
            <span className="option-label">Chi</span>
            <select className="text-input" value={draft.part1} onChange={(e) => setDraft({ ...draft, part1: e.target.value })}>
              {options.part1.map((p) => <option key={p}>{p}</option>)}
            </select>
          </label>
          <label>
            <span className="option-label">{options.part2}</span>
            <select className="text-input" value={draft.part3} onChange={(e) => setDraft({ ...draft, part3: e.target.value })}>
              {options.part3.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
            </select>
          </label>
        </div>
      ) : (
        <div className="info-list">
          {options.special.length === 0 && <p className="subtitle">Tutte le regole speciali sono già attive! 🏆</p>}
          {options.special.map((r) => (
            <button key={r.key} className="choice-btn choice-btn--rule" onClick={() => applyRule({ type: "special", key: r.key })}>
              <strong>{r.title}</strong>
              <small>{r.desc}</small>
            </button>
          ))}
        </div>
      )}
    </Modal>
  );
}
