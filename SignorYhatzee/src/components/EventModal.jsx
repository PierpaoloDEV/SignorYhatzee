import Modal from './Modal';

// Cosa è successo e chi beve: caselle del Drago e carte della ruota.
export default function EventModal({ icon, label, title, text, color, shake, closeLabel = 'Continua', onClose, children }) {
  return (
    <Modal
      className="modal--event"
      color={color}
      onClose={onClose}
      actions={<button className="btn btn-primary btn-block" onClick={onClose}>{closeLabel}</button>}
    >
      <div className={`event-icon ${shake ? 'event-icon--shake' : ''}`}>{icon}</div>
      {label && <p className="event-label">{label}</p>}
      <h2 className="event-title">{title}</h2>
      <p className="event-text">{text}</p>
      {children}
    </Modal>
  );
}
