const MEDALS = ['🥇', '🥈', '🥉'];

// rows: [{ name, color, result, notes: [] }], dal primo all'ultimo
export default function Ranking({ rows }) {
  return (
    <div className="info-list">
      {rows.map((p, i) => (
        <div key={p.name} className="rank-row" style={p.color && { '--player-color': p.color }}>
          <span className="rank-medal">{MEDALS[i] ?? `${i + 1}°`}</span>
          {p.color && <span className="dot" />}
          <span className="rank-name">{p.name}</span>
          <span className="rank-result">
            {p.result}
            {p.notes?.map((note) => <small key={note}>{note}</small>)}
          </span>
        </div>
      ))}
    </div>
  );
}
