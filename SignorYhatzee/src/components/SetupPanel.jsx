import { useOnline } from '../online/context';

// Impostazioni di un gioco. Online le vedono tutti, ma le cambia solo l'host.
export default function SetupPanel({ subtitle, canStart, startLabel = '🚀 Inizia la partita', onStart, hint, children }) {
  const net = useOnline();
  const waiting = net && !net.isHost;
  return (
    <fieldset className="panel" disabled={!!waiting}>
      <p className="subtitle">{net ? 'Chi gioca?' : subtitle}</p>
      {children}
      {waiting
        ? <p className="subtitle">⏳ L'host sta preparando la partita…</p>
        : <button className="btn btn-primary btn-block" disabled={!canStart} onClick={onStart}>{startLabel}</button>}
      {hint && <p className="hint">{hint}</p>}
    </fieldset>
  );
}
