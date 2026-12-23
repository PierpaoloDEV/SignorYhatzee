import { useState } from "react";
import Modal from "../../../../components/Modal";
import { CATEGORIES } from "../../constants";
import CategoryGrid from "./CategoryGrid";
import WaitingFor from "./WaitingFor";

export default function TrapModal({ state }) {
  const { isMyTurn, scores, selectTrap } = state;
  const [minimized, setMinimized] = useState(false);

  if (minimized) {
    return <button className="btn btn-gold trap-reopen" onClick={() => setMinimized(false)}>🚨 Piazza la trappola</button>;
  }
  if (!isMyTurn) {
    return <Modal title="🚨 Trappola!" color="var(--red)"><WaitingFor state={state}>per scegliere la trappola</WaitingFor></Modal>;
  }

  // Solo la sezione bassa, dove almeno un giocatore deve ancora segnare
  const categories = CATEGORIES.slice(6).filter((c) => scores.some((s) => s[c.key] === undefined));
  return (
    <Modal
      title="🚨 Trappola!"
      color="var(--red)"
      actions={(
        <div className="btn-row">
          <button className="btn btn-outline btn-small" onClick={() => setMinimized(true)}>👀 Vedi tabellone</button>
          <button className="btn btn-outline btn-small" onClick={() => selectTrap(null)}>Nessuna trappola</button>
        </div>
      )}
    >
      <p className="subtitle modal-intro">Hai fatto Poker! Scegli una combinazione: il prossimo che ci farà punti berrà.</p>
      <CategoryGrid categories={categories} onSelect={selectTrap} />
    </Modal>
  );
}
