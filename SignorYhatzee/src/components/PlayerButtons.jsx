// Griglia di giocatori da toccare. waitOf: perché un giocatore non si può scegliere, se c'è un motivo
export default function PlayerButtons({ players, except, noteOf, waitOf, onPick }) {
  return (
    <div className="player-cards">
      {players.map(({ name, color }, i) => {
        if (i === except) return null;
        const wait = waitOf?.(i);
        const note = wait ?? noteOf?.(i);
        return (
          <button key={name} className="player-card" style={{ '--player-color': color }} disabled={!!wait} onClick={() => onPick(i)}>
            <strong>{name}</strong>
            {note && <small>{note}</small>}
          </button>
        );
      })}
    </div>
  );
}
