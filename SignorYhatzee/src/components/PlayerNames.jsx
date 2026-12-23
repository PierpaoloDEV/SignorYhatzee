import { useOnline } from '../online/context';

// Online i nomi sono quelli della stanza: si sceglie solo chi gioca.
function RoomNames({ names, members, onChange, max }) {
  const chosen = names.filter((n) => n.trim());
  const everyone = [...members.map((m) => m.name), ...chosen.filter((n) => !members.some((m) => m.name === n))];
  const toggle = (name) => onChange(chosen.includes(name) ? chosen.filter((n) => n !== name) : [...chosen, name]);
  return (
    <>
      <div className="room-names">
        {everyone.map((name) => {
          const playing = chosen.includes(name);
          const offline = !members.find((m) => m.name === name)?.connected;
          return (
            <button
              key={name}
              type="button"
              className={`room-name ${playing ? 'room-name--on' : ''}`}
              aria-pressed={playing}
              disabled={!playing && chosen.length >= max}
              onClick={() => toggle(name)}
            >
              {playing ? '✅' : '👀'} {name}{offline && ' 📡'}
            </button>
          );
        })}
      </div>
      <p className="hint">Al massimo {max}: gli altri guardano 👀</p>
    </>
  );
}

// Nomi dei giocatori: riempiendo l'ultimo campo ne compare uno nuovo.
export default function PlayerNames({ names, onChange, min = 2, max }) {
  const net = useOnline();
  if (net) return <RoomNames names={names} members={net.members} onChange={onChange} max={max} />;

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
