export const PIGS = [
  { name: 'Porkasio', color: '#f472b6' },
  { name: 'Usain Bacon', color: '#38bdf8' },
  { name: 'Lardo di Vinci', color: '#fbbf24' },
  { name: 'Sir Prosciutto', color: '#4ade80' },
  { name: 'Peppa Tosta', color: '#fb923c' },
  { name: 'Cotenna Turner', color: '#c084fc' },
  { name: 'Salsiccio', color: '#f87171' },
  { name: 'Mortadello', color: '#2dd4bf' },
];

// motion: da dove arriva l'arma (vedi .death-weapon--* nel CSS)
export const DEATHS = [
  { motion: 'side', weapon: '⚙️', remains: '🌭', title: 'Tritacarne!', text: 'entra maiale ed esce una fila di salsicce' },
  { motion: 'drop', weapon: '🎹', remains: '🥓', title: 'Pianoforte!', text: 'finisce spiaccicato sotto un pianoforte a coda' },
  { motion: 'side', weapon: '🚜', remains: '🥓', title: 'Trattore!', text: 'viene arrotato dal trattore, andata e ritorno' },
  { motion: 'drop', weapon: '⚡', remains: '🍖', title: 'Fulminato!', text: 'si prende un fulmine ed è cotto al punto giusto' },
  { motion: 'drop', weapon: '🛸', remains: '👽', title: 'Rapito!', text: 'viene risucchiato dagli alieni, che avevano fame' },
  { motion: 'rise', weapon: '💣', remains: '🥓', title: 'Mina!', text: 'esplode su una mina: piove pancetta' },
  { motion: 'side', weapon: '🔪', remains: '🥩', title: 'Il macellaio!', text: 'incontra il macellaio, che era in pausa. Era' },
  { motion: 'rise', weapon: '🔥', remains: '🍗', title: 'Griglia!', text: 'scivola sulla griglia e nessuno lo gira' },
];

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 10;
export const PIG_COUNT_OPTS = [4, 5, 6, 7, 8].map((v) => ({ v, l: v }));
