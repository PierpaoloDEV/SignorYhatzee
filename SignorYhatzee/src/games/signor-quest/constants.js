export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 12;

export const COLORS = [
  '#f87171', '#60a5fa', '#4ade80', '#fbbf24', '#c084fc', '#fb923c',
  '#f472b6', '#22d3ee', '#a3e635', '#818cf8', '#e879f9', '#94a3b8',
];

// Il livello di una missione è anche quanto vale, in sorsi e punti
export const LEVELS = {
  1: { icon: '🟢', name: 'Facile', color: '#4ade80' },
  2: { icon: '🟡', name: 'Media', color: '#fbbf24' },
  3: { icon: '🔴', name: 'Difficile', color: '#f87171' },
  5: { icon: '💀', name: 'Leggendaria', color: '#c084fc' },
};
export const LEVEL_OPTS = Object.entries(LEVELS).map(([v, { icon, name }]) => ({ v: Number(v), l: `${icon} ${name}` }));

// Quando finisce la partita: a tempo o a punti
export const END_OPTS = [
  { v: '30m', l: '30 minuti', minutes: 30 },
  { v: '60m', l: '1 ora', minutes: 60 },
  { v: '120m', l: '2 ore', minutes: 120 },
  { v: '180m', l: '3 ore', minutes: 180 },
  { v: '5p', l: 'A 5 punti', points: 5 },
  { v: '10p', l: 'A 10 punti', points: 10 },
  { v: '15p', l: 'A 15 punti', points: 15 },
];
export const DEFAULT_END = '60m';

// Quante missioni ha in mano ognuno, valide tutte insieme
export const HAND_OPTS = [1, 2, 3].map((v) => ({ v, l: `${v}` }));
export const DEFAULT_HAND = 3;
