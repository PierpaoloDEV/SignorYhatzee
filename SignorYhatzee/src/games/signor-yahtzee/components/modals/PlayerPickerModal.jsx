import { useState } from "react";
import Modal from "../../../../components/Modal";
import WaitingFor from "./WaitingFor";

// Distribuisce i sorsi, uno alla volta, per ogni evento in coda.
export default function PlayerPickerModal({ state }) {
  const { popupPickerEvents: events, players, player, isMyTurn, handlePickerDone } = state;
  const [picks, setPicks] = useState([]); // nomi, nell'ordine in cui sono stati scelti

  if (events.length === 0) return null;
  if (!isMyTurn) {
    return <Modal title="🥂 Chi beve?"><WaitingFor state={state}>per scegliere</WaitingFor></Modal>;
  }

  // Un sorso per voce: il prossimo da assegnare è quello dopo gli ultimi scelti
  const sips = events.flatMap((e) => Array(e.sips).fill(e));
  const current = sips[picks.length];
  const remaining = sips.slice(picks.length).filter((e) => e === current).length;

  return (
    <Modal
      title="🥂 Chi beve?"
      actions={!current && <button className="btn btn-gold btn-block" onClick={() => handlePickerDone(picks)}>✅ Conferma</button>}
    >
      {current && (
        <>
          <p className="modal-text">{current.label}</p>
          <p className="subtitle modal-intro">Sorsi da assegnare: <b>{remaining}</b></p>
          <div className="choice-grid">
            {players.map((name, i) => (
              <button key={name} className="choice-btn" onClick={() => setPicks([...picks, name])}>
                {name}{i === player && " 😬"}
              </button>
            ))}
          </div>
        </>
      )}
      {picks.length > 0 && <p className="drinkers">🍺 {picks.join(", ")}</p>}
    </Modal>
  );
}
