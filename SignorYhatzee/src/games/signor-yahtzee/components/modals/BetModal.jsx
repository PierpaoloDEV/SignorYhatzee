import Modal from "../../../../components/Modal";
import { CATEGORIES } from "../../constants";
import CategoryGrid from "./CategoryGrid";

export default function BetModal({ state }) {
  const { showBetModal, setShowBetModal, scores, player, isMyTurn, placeBet } = state;
  if (!showBetModal || !isMyTurn) return null;

  const close = () => setShowBetModal(false);
  return (
    <Modal
      title="🎰 Su cosa vuoi scommettere?"
      onClose={close}
      actions={<button className="btn btn-outline btn-block" onClick={close}>Annulla</button>}
    >
      <CategoryGrid categories={CATEGORIES.filter((c) => scores[player]?.[c.key] === undefined)} onSelect={placeBet} />
    </Modal>
  );
}
