// Nella finestra di un evento: chi ha bevuto e quanto. Un tocco è un sorso in più.
export default function SipPicker({ players, sips, onChange }) {
  return (
    <div className="sip-picker">
      <p className="option-label">🍺 Chi ha bevuto? Tocca per aggiungere un sorso</p>
      <div className="sip-chips">
        {players.map(({ name, color }, i) => (
          <button
            key={name}
            className={`sip-chip ${sips[i] > 0 ? 'sip-chip--on' : ''}`}
            style={{ '--player-color': color }}
            aria-label={`${name}: ${sips[i]}, aggiungi un sorso`}
            onClick={() => onChange(sips.map((n, j) => (j === i ? n + 1 : n)))}
          >
            <span>{name}</span><b>{sips[i]}</b>
          </button>
        ))}
        {sips.some((n) => n > 0) && <button className="sip-chip" onClick={() => onChange(sips.map(() => 0))}>↺ Azzera</button>}
      </div>
    </div>
  );
}
