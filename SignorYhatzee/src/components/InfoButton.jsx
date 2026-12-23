import { useState } from 'react';
import Modal from './Modal';

// Pulsante tondo della barra che apre una finestra informativa.
export default function InfoButton({ icon = '📋', title, count = 0, children }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      <button className="icon-btn" onClick={() => setOpen(true)} aria-label={title} title={title}>
        {icon}{count > 0 && <span className="icon-btn-count">{count}</span>}
      </button>
      {open && (
        <Modal
          top
          title={`${icon} ${title}`}
          onClose={close}
          actions={<button className="btn btn-outline btn-block" onClick={close}>Chiudi</button>}
        >
          {children}
        </Modal>
      )}
    </>
  );
}
