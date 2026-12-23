// Di chi è il turno. Senza colore usa quello del gioco.
export default function TurnBanner({ name, color, children }) {
  return (
    <div className="turn-banner" style={color && { '--player-color': color }}>
      <span className="turn-banner-name"><span className="dot" />Turno di <strong>{name}</strong></span>
      {children}
    </div>
  );
}
