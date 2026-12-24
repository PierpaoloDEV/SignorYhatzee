import { useState } from 'react';
import Modal from '../../../components/Modal';
import QuestCard from './QuestCard';

// Le missioni di un giocatore, dalla più facile. Con onPick se ne tocca una per sceglierla
export function QuestHand({ quests, fresh, picked, onPick }) {
  const slots = quests.map((_, slot) => slot).sort((a, b) => quests[a].level - quests[b].level);
  return (
    <div className="quest-hand">
      {slots.map((slot) => {
        const card = <QuestCard quest={quests[slot]} isNew={quests.length > 1 && slot === fresh} />;
        if (!onPick) return <div key={slot}>{card}</div>;
        return <button key={slot} type="button" className="quest-pick" aria-pressed={slot === picked} onClick={() => onPick(slot)}>{card}</button>;
      })}
    </div>
  );
}

/**
 * Il giocatore sceglie una delle sue missioni; se ne ha una sola è già scelta.
 * - hidden: su un telefono solo, prima di vederle si assicura che nessuno guardi
 * - locked: i tasti non rispondono ancora
 * - onNone, noneLabel: risposta per "nessuna di queste"
 */
export function PickQuest({ player: { name, color, quests }, title, text, hint, hidden, locked = false, confirmLabel, noneLabel, onConfirm, onNone, onClose }) {
  const [shown, setShown] = useState(!hidden);
  const [picked, setPicked] = useState(quests.length === 1 ? 0 : null);
  const cancel = onClose && <button className="btn btn-outline btn-block" onClick={onClose}>Annulla</button>;

  if (!shown) {
    return (
      <Modal
        top
        color={color}
        title={title}
        onClose={onClose}
        actions={<><button className="btn btn-primary btn-block" onClick={() => setShown(true)}>👀 Sono {name}, mostra</button>{cancel}</>}
      >
        {text && <p className="modal-text">{text}</p>}
        <p className="hint">Telefono a <strong>{name}</strong>: gli altri non guardino!</p>
      </Modal>
    );
  }

  const confirm = <button className="btn btn-primary btn-block" disabled={locked || picked === null} onClick={() => onConfirm(picked)}>{confirmLabel}</button>;
  return (
    <Modal
      top
      color={color}
      title={title}
      onClose={onClose}
      actions={(
        <>
          {onNone ? (
            <div className="btn-row">
              <button className="btn btn-outline" disabled={locked} onClick={onNone}>{noneLabel}</button>
              {confirm}
            </div>
          ) : confirm}
          {cancel}
        </>
      )}
    >
      {!hidden && text && <p className="modal-text">{text}</p>}
      <QuestHand quests={quests} picked={picked} onPick={quests.length > 1 ? setPicked : undefined} />
      {hint && <p className="hint">{hint}</p>}
    </Modal>
  );
}
