// sound: quando ci si atterra. Le altre fanno solo il passo della pedina
const CELL_TYPES = {
  inizio: { label: 'Partenza', icon: '🚩', color: '#22c55e' },
  fine: { label: 'Vittoria', icon: '🏆', color: '#fbbf24', sound: 'finish' },
  drago: { label: 'Drago', icon: '🐉', color: '#ef4444', sound: 'roar' },
  sfortuna: { label: 'Sfortuna', icon: '💀', color: '#7c3aed', sound: 'trombone' },
  sorso: { label: 'Sorso', icon: '🍺', color: '#f97316', sound: 'drink' },
  sfida: { label: 'Sfida', icon: '⚔️', color: '#3b82f6' },
  penitenza: { label: 'Penitenza', icon: '🎭', color: '#ec4899' },
  gruppo: { label: 'Gruppo', icon: '👥', color: '#06b6d4' },
  imprevisto: { label: 'Imprevisto', icon: '❓', color: '#14b8a6' },
  regola: { label: 'Regola', icon: '📜', color: '#84cc16' },
  special: { label: 'Speciale', icon: '⭐', color: '#eab308' },
};

const SOBER_TYPES = { ...CELL_TYPES, sorso: { label: 'Tappa', icon: '👣', color: '#f97316' } };
export const typeOf = ({ tipo }, sober) => (sober ? SOBER_TYPES : CELL_TYPES)[tipo] ?? CELL_TYPES.special;

export const EVENT_TITLES = {
  inizio: 'SI PARTE!',
  fine: 'VITTORIA!',
  drago: 'IL DRAGO!',
  sfortuna: 'SFORTUNA!',
};
