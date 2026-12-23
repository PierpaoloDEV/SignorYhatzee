const FACES = ['🎲', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

// Dado: senza valore mostra 🎲. Con onClick diventa un pulsante.
export default function Die({ value = 0, rolling, held, active, color, onClick, ...props }) {
  const Tag = onClick ? 'button' : 'div';
  const className = ['die', rolling && 'die--rolling', held && 'die--held', active && 'die--active'].filter(Boolean).join(' ');
  return (
    <Tag className={className} style={color && { '--die-color': color }} onClick={onClick} {...props}>
      {FACES[value ?? 0]}
    </Tag>
  );
}
