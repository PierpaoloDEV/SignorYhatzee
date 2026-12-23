import { isPresent, useOnline } from '../online/context';

// Online, sotto al turno: chi si aspetta, e chi gioca per chi è scollegato.
export default function TurnNote({ who }) {
  const net = useOnline();
  if (!net) return null;
  if (!net.isConnected) return <p className="hint">📡 Connessione persa, sto rientrando…</p>;
  if (who === net.me.name) return <p className="turn-note">👉 Tocca a te!</p>;
  if (isPresent(net, who)) return <p className="hint">⏳ Aspettiamo <b>{who}</b></p>;
  return <p className="hint">📡 <b>{who}</b> non è collegato: {net.isHost ? 'gioca tu al posto suo' : "gioca l'host al posto suo"}</p>;
}
