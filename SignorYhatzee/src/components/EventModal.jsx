import Modal from './Modal';

// Cosa è successo e chi beve: caselle del Drago e carte della ruota.
// waitFor: online, il nome di chi deve chiudere la finestra al posto nostro.
// Con closeLabel null non c'è il tasto: si chiude scegliendo qualcosa tra i children.
export default function EventModal({ icon, label, title, text, color, shake, closeLabel = 'Continua', waitFor, onClose, children }) {
  return (
    <Modal
      className="modal--event"
      color={color}
      onClose={waitFor || !closeLabel ? undefined : onClose}
      actions={waitFor
        ? <p className="hint">⏳ Continua <b>{waitFor}</b></p>
        : closeLabel && <button className="btn btn-primary btn-block" onClick={onClose}>{closeLabel}</button>}
    >
      <div className={`event-icon ${shake ? 'event-icon--shake' : ''}`}>{icon}</div>
      {label && <p className="event-label">{label}</p>}
      <h2 className="event-title">{title}</h2>
      <p className="event-text">{text}</p>
      {children}
    </Modal>
  );
}
