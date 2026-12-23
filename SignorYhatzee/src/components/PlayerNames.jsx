// Nomi dei giocatori: riempiendo l'ultimo campo ne compare uno nuovo.
export default function PlayerNames({ names, onChange, min = 2, max }) {
  const handleChange = (i, value) => {
    const next = names.map((n, j) => (j === i ? value : n));
    if (i === names.length - 1 && value.trim() && names.length < max) next.push('');
    onChange(next);
  };

  return (
    <div className="player-names">
      {names.map((name, i) => (
        <div key={i} className="player-row">
          <input
            className="text-input"
            placeholder={`Giocatore ${i + 1}`}
            aria-label={`Giocatore ${i + 1}`}
            value={name}
            maxLength={16}
            onChange={(e) => handleChange(i, e.target.value)}
          />
          {names.length > min && (
            <button className="icon-btn" aria-label={`Rimuovi giocatore ${i + 1}`} onClick={() => onChange(names.filter((_, j) => j !== i))}>✕</button>
          )}
        </div>
      ))}
    </div>
  );
}
