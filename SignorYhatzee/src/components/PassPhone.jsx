import { useSound } from '../hooks/useSound';

// Il telefono passa a un giocatore, che poi vede da solo qualcosa di segreto
export default function PassPhone({ player: { name, color }, hint, label, onReady }) {
  useSound(name, () => 'psst', { onMount: true });
  return (
    <div className="panel pass-phone" style={{ '--player-color': color }}>
      <div className="event-icon">🤫</div>
      <p className="subtitle">Passate il telefono a</p>
      <p className="pass-phone-name">{name}</p>
      <p className="hint">{hint}</p>
      <button className="btn btn-primary btn-block" onClick={onReady}>{label}</button>
    </div>
  );
}
