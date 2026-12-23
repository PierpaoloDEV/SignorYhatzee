import Modal from './Modal';

export default function ConfirmModal({ title, text, confirmLabel = 'Conferma', cancelLabel = 'Annulla', onConfirm, onCancel }) {
  return (
    <Modal
      top
      title={title}
      onClose={onCancel}
      actions={(
        <div className="btn-row">
          <button className="btn btn-outline" onClick={onCancel}>{cancelLabel}</button>
          <button className="btn btn-primary" onClick={onConfirm}>{confirmLabel}</button>
        </div>
      )}
    >
      {text && <p className="subtitle">{text}</p>}
    </Modal>
  );
}
