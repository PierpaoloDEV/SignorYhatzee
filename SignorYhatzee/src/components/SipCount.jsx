import { useState } from 'react';
import { useOnline } from '../online/context';
import { useSober } from '../utils/sober';
import Modal from './Modal';

/**
 * I sorsi di tutti, sempre in vista, per quelli decisi a voce. Online ognuno
 * segna i suoi con un tasto; su un telefono solo si tocca il nome di chi beve.
 * canChange(i): se si possono cambiare i sorsi di quel giocatore.
 * players: [{ name, color }], null per i posti vuoti
 */
export default function SipCount({ players, drunk, canChange, onChange }) {
  const [open, setOpen] = useState(null);
  const net = useOnline();
  if (useSober()) return null;
  const count = (i) => drunk[i] ?? 0;
  const player = players[open];
  const me = net ? players.findIndex((p) => p?.name === net.me.name) : -1;

  return (
    <div className="sip-count">
      {me >= 0 && (
        <div className="sip-mine">
          <button className="btn btn-outline" disabled={!canChange(me)} onClick={() => onChange(me, 1)}>🍺 Ho bevuto</button>
          <button className="icon-btn" aria-label="Togli un sorso" title="Togli un sorso" disabled={!canChange(me) || count(me) === 0} onClick={() => onChange(me, -1)}>−</button>
        </div>
      )}
      {!net && <p className="hint">🍺 Tocca chi ha bevuto</p>}
      <div className="sip-chips">
        {players.map((p, i) => p && (
          <button key={p.name} className="sip-chip" style={{ '--player-color': p.color }} disabled={!canChange(i)} aria-label={`Sorsi di ${p.name}: ${count(i)}`} onClick={() => setOpen(i)}>
            <span>{p.name}</span><b>🍺 {count(i)}</b>
          </button>
        ))}
      </div>
      {player && (
        <Modal
          top
          color={player.color}
          title={`🍺 Sorsi di ${player.name}`}
          onClose={() => setOpen(null)}
          actions={<button className="btn btn-primary btn-block" onClick={() => setOpen(null)}>Fatto</button>}
        >
          <div className="sip-edit">
            <button className="icon-btn" aria-label="Un sorso in meno" disabled={count(open) === 0} onClick={() => onChange(open, -1)}>−</button>
            <strong>{count(open)}</strong>
            <button className="icon-btn" aria-label="Un sorso in più" onClick={() => onChange(open, 1)}>+</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
