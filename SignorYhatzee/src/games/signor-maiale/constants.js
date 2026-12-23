export const PIGS = [
  { name: 'Porkasio', color: '#f472b6' },
  { name: 'Usain Bacon', color: '#38bdf8' },
  { name: 'Lardo di Vinci', color: '#fbbf24' },
  { name: 'Sir Prosciutto', color: '#4ade80' },
  { name: 'Peppa Tosta', color: '#fb923c' },
  { name: 'Cotenna Turner', color: '#c084fc' },
  { name: 'Salsiccio', color: '#f87171' },
  { name: 'Mortadello', color: '#2dd4bf' },
  { name: 'Umpa', color: '#bef264' },
];

// motion: da dove arriva l'arma nella finestra (.death-weapon--* nel CSS)
// scene: come muore sulla pista (.fx--* e .pig--* nel CSS)
export const DEATHS = [
  { motion: 'side', weapon: '⚙️', remains: '🌭', scene: 'grinder', title: 'Tritacarne!', text: 'entra maiale ed esce una fila di salsicce' },
  { motion: 'drop', weapon: '🎹', remains: '🥓', scene: 'piano', title: 'Pianoforte!', text: 'finisce spiaccicato sotto un pianoforte a coda' },
  { motion: 'side', weapon: '🚜', remains: '🥓', scene: 'tractor', title: 'Trattore!', text: 'viene arrotato dal trattore, andata e ritorno' },
  { motion: 'drop', weapon: '⚡', remains: '🍖', scene: 'bolt', title: 'Fulminato!', text: 'si prende un fulmine ed è cotto al punto giusto' },
  { motion: 'drop', weapon: '🛸', remains: '👽', scene: 'abduct', title: 'Rapito!', text: 'viene risucchiato dagli alieni, che avevano fame' },
  { motion: 'rise', weapon: '💣', remains: '🥓', scene: 'mine', title: 'Mina!', text: 'esplode su una mina: piove pancetta' },
  { motion: 'side', weapon: '🔪', remains: '🥩', scene: 'butcher', title: 'Il macellaio!', text: 'incontra il macellaio, che era in pausa. Era' },
  { motion: 'rise', weapon: '🔥', remains: '🍗', scene: 'grill', title: 'Griglia!', text: 'scivola sulla griglia e nessuno lo gira' },
  { motion: 'side', weapon: '🔫', remains: '🥓', scene: 'shot', title: 'Sparato!', text: 'fa una mossa sospetta e la polizia non chiede due volte' },
  { motion: 'side', weapon: '🦖', remains: '🍖', scene: 'dino', title: 'Dinosauro!', text: 'viene sbranato da un T-Rex, estinto solo sulla carta' },
  { motion: 'side', weapon: '🦈', remains: '🥩', scene: 'shark', title: 'Squalo!', text: 'viene divorato da uno squalo. Sulla terraferma' },
  { motion: 'drop', weapon: '🚽', remains: '🌭', scene: 'toilet', title: 'Gabinetto!', text: 'viene centrato da un gabinetto caduto da un aereo' },
  { motion: 'drop', weapon: '🚀', remains: '🍗', scene: 'missile', title: 'Missile!', text: 'era sulla traiettoria di un missile terra-maiale' },
  { motion: 'drop', weapon: '☢️', remains: '🍗', scene: 'nuked', title: 'Atomica!', text: 'evapora' },
];

// Sparo e atomica hanno il loro evento, le altre morti capitano a caso
const deathIndex = (title) => DEATHS.findIndex((d) => d.title === title);
export const POLICE_DEATH = deathIndex('Sparato!');
export const NUKE_DEATH = deathIndex('Atomica!');
export const RANDOM_DEATHS = DEATHS.map((_, i) => i).filter((i) => i !== POLICE_DEATH && i !== NUKE_DEATH);

// Catastrofi rare: prendono il posto di un giro e colpiscono tutta la pista
export const DISASTERS = {
  nuke: { icon: '☢️', title: 'Bomba atomica!', text: 'Chi è sopravvissuto ora è verde, mutante e più veloce: 1 casella in più a giro.' },
  tsunami: { icon: '🌊', title: 'Tsunami di birra!', text: 'Tutti i maiali indietro di 3 caselle. E bevono tutti.' },
  zombie: { icon: '🧟', title: 'Apocalisse zombie!', text: 'torna dalla tomba e ricomincia a correre.' },
  flip: { icon: '🙃', title: 'Mondo al contrario!', text: 'La classifica si ribalta: il primo è ultimo e l\'ultimo è primo.' },
};

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 10;
export const PIG_COUNT_OPTS = [4, 5, 6, 7, 8, 9].map((v) => ({ v, l: v }));
