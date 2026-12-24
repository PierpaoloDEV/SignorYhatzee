import { forMode } from '../../utils/sober';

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
  { motion: 'drop', weapon: '☄️', remains: '🍖', scene: 'meteor', title: 'Meteorite!', text: 'fa la fine dei dinosauri' },
  { motion: 'side', weapon: '🐺', remains: '🦴', scene: 'wolves', title: 'Sbranato!', text: 'è rimasto indietro coi lupi' },
  { motion: 'side', weapon: '🐉', remains: '🍗', scene: 'dragon', title: 'Incenerito!', text: 'correva troppo per i gusti del drago' },
  { motion: 'drop', weapon: '🧤', remains: '💨', scene: 'snap', title: 'In polvere!', text: 'non si sente tanto bene' },
  { motion: 'side', weapon: '👵', remains: '🍝', scene: 'cooked', title: 'La nonna!', text: 'finisce nel ragù della domenica. Sei ore a fuoco lento' },
  { motion: 'rise', weapon: '🦠', remains: '⚰️', scene: 'sick', title: 'Peste suina!', text: 'aveva una brutta cera già da tre giri' },
];

// Sparo e catastrofi hanno il loro evento, le altre morti capitano a caso
const deathIndex = (title) => DEATHS.findIndex((d) => d.title === title);
export const POLICE_DEATH = deathIndex('Sparato!');
export const GRANNY_DEATH = deathIndex('La nonna!');
export const PLAGUE_DEATH = deathIndex('Peste suina!');
export const DISASTER_DEATHS = {
  nuke: deathIndex('Atomica!'),
  meteor: deathIndex('Meteorite!'),
  wolves: deathIndex('Sbranato!'),
  dragon: deathIndex('Incenerito!'),
  snap: deathIndex('In polvere!'),
};
const SPECIAL_DEATHS = [POLICE_DEATH, GRANNY_DEATH, PLAGUE_DEATH, ...Object.values(DISASTER_DEATHS)];
export const RANDOM_DEATHS = DEATHS.map((_, i) => i).filter((i) => !SPECIAL_DEATHS.includes(i));

// Catastrofi rare: prendono il posto di un giro e colpiscono tutta la pista
const ALL_DISASTERS = {
  nuke: { icon: '☢️', title: 'Bomba atomica!', text: 'Chi è sopravvissuto ora è verde, mutante e più veloce: 1 casella in più a giro.' },
  meteor: { icon: '☄️', title: 'Meteorite!', text: 'Ha preso in pieno un maiale e tutti quelli entro 2 caselle.' },
  wolves: { icon: '🐺', title: 'Branco di lupi!', text: 'I lupi hanno sbranato gli ultimi del gruppo.' },
  dragon: { icon: '🐉', title: 'Drago!', text: 'Il drago ha incenerito chi era in testa al gruppo.' },
  snap: { icon: '🧤', title: 'Lo schiocco!', text: 'Metà dei maiali, a caso, è finita in polvere.' },
  tornado: { icon: '🌪️', title: 'Tornado!', text: 'I maiali sono volati via e ricaduti uno al posto dell\'altro.' },
  blackhole: { icon: '🕳️', title: 'Buco nero!', text: 'Risucchiati tutti nella stessa casella: si riparte alla pari.' },
  tsunami: { icon: '🌊', title: 'Tsunami di birra!', text: 'Tutti i maiali indietro di 3 caselle. E bevono tutti.', sober: { title: 'Tsunami!', text: 'Tutti i maiali indietro di 3 caselle.' } },
  zombie: { icon: '🧟', title: 'Apocalisse zombie!', text: 'Tutti i maiali morti escono dalla tomba e ricominciano a correre.' },
  flip: { icon: '🙃', title: 'Mondo al contrario!', text: 'La classifica si ribalta: il primo è ultimo e l\'ultimo è primo.' },
  swap: { icon: '🎩', title: 'Scambio di padroni!', text: 'I maiali restano dove sono, ma ora sono di qualcun altro.' },
  rewind: { icon: '⏰', title: 'Viaggio nel tempo!', text: 'La gara torna a com\'era 3 giri fa, morti compresi. I sorsi bevuti restano bevuti.', sober: { text: 'La gara torna a com\'era 3 giri fa, morti compresi.' } },
};
export const disasterOf = (kind, sober) => forMode([ALL_DISASTERS[kind]], sober)[0];

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 10;
export const PAUSE_S = 5; // online, tra un giro e l'altro: il tempo per usare le abilità
export const DEFAULT_FINISH = 30;
export const FINISH_OPTS = [
  { v: 15, l: '15 · sprint' },
  { v: 20, l: '20 · corta' },
  { v: 30, l: '30 · media' },
  { v: 40, l: '40 · lunga' },
  { v: 50, l: '50 · maratona' },
];
export const PIG_COUNT_OPTS = [4, 5, 6, 7, 8, 9].map((v) => ({ v, l: v }));
