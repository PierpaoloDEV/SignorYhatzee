// Pulsanti di fine partita sullo stesso telefono.
export default function EndActions({ onRematch, onChangePlayers, onExit }) {
  return (
    <>
      <button className="btn btn-primary btn-block" onClick={onRematch}>🔄 Rivincita</button>
      <div className="btn-row">
        <button className="btn btn-outline" onClick={onChangePlayers}>👥 Giocatori</button>
        {/* La partita è finita: uscendo non resta da riprendere */}
        <button className="btn btn-outline" onClick={() => { onChangePlayers(); onExit(); }}>🏠 Home</button>
      </div>
    </>
  );
}
