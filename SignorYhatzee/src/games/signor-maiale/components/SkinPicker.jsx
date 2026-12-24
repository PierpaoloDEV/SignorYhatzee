import Modal from '../../../components/Modal';
import { SKINS, skinOf } from '../skins';
import Pig from './Pig';

// Come si veste il maiale appena scelto. Toccando una skin si conferma anche il maiale
export default function SkinPicker({ name, skin, onPick, onClose }) {
  const current = skinOf(skin).id;
  return (
    <Modal
      top
      title={`🎨 Vesti ${name}`}
      onClose={onClose}
      actions={(
        <div className="btn-row">
          <button className="btn btn-outline" onClick={onClose}>↩ Indietro</button>
          <button className="btn btn-outline" onClick={() => onPick(SKINS[Math.floor(Math.random() * SKINS.length)].id)}>🎲 A caso</button>
        </div>
      )}
    >
      <div className="skin-grid">
        {SKINS.map((s) => (
          <button key={s.name} className="skin-card" aria-pressed={s.id === current} onClick={() => onPick(s.id)}>
            <span className="skin-card-icon" aria-hidden="true"><Pig skin={s.id} base="🐷" /></span>
            <small>{s.name}</small>
          </button>
        ))}
      </div>
    </Modal>
  );
}
