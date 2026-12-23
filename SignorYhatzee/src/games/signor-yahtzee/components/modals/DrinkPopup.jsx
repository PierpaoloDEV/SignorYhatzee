import Modal from "../../../../components/Modal";
import { useSober } from "../../../../utils/sober";
import WaitingFor from "./WaitingFor";

export default function DrinkPopup({ state }) {
  const { popup, popupDrinkers, handleClosePopup, isMyTurn } = state;
  const sober = useSober();
  if (!popup) return null;

  const drinkers = Object.entries(popupDrinkers ?? {});
  const names = drinkers.map(([name, count]) => (count > 1 ? `${name} x${count}` : name)).join(", ");

  return (
    <Modal
      actions={isMyTurn
        ? <button className="btn btn-gold btn-block" onClick={handleClosePopup}>✅ Continua</button>
        : <WaitingFor state={state}>per continuare</WaitingFor>}
    >
      {names && <p className="drinkers">🍻 {drinkers.length === 1 ? "Beve" : "Bevono"}: {names}</p>}
      <p className="modal-text">{!sober && "🍻 "}{popup}</p>
    </Modal>
  );
}
