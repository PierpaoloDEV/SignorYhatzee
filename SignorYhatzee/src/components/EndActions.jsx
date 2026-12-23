import { useOnline } from '../online/context';

// Pulsanti di fine partita. Online decide l'host.
export default function EndActions({ onRematch, onChangePlayers, onExit }) {
  const net = useOnline();
  if (net && !net.isHost) return <p className="subtitle">⏳ L'host sceglie cosa fare adesso…</p>;
  return (
    <>
      <button className="btn btn-primary btn-block" onClick={onRematch}>🔄 Rivincita</button>
      <div className="btn-row">
        <button className="btn btn-outline" onClick={onChangePlayers}>👥 Giocatori</button>
        {net
          ? <button className="btn btn-outline" onClick={net.toRoom}>🎮 Altro gioco</button>
          // La partita è finita: uscendo non resta da riprendere
          : <button className="btn btn-outline" onClick={() => { onChangePlayers(); onExit(); }}>🏠 Home</button>}
      </div>
    </>
  );
}
