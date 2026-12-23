// Finestra usata da tutta l'app. Con onClose si chiude anche toccando fuori;
// `actions` resta sempre visibile sotto al contenuto, che scorre.
// `top`: aperta dall'utente, sta sopra a tutto ciò che compare da solo.
export default function Modal({ title, color, className = '', top, onClose, actions, children }) {
  return (
    <div className={`modal-overlay ${top ? 'modal-overlay--top' : ''}`} onClick={onClose}>
      <div
        className={`modal ${className}`}
        role="dialog"
        aria-modal="true"
        style={color && { '--modal-color': color }}
        onClick={(e) => e.stopPropagation()}
      >
        {title && <h2 className="modal-title">{title}</h2>}
        {children && <div className="modal-body">{children}</div>}
        {actions}
      </div>
    </div>
  );
}
