import { forMode } from '../../utils/sober';

export const MAX_PLAYERS = 6;
export const MAX_ITEMS = 8;
export const COLORS = ['#f87171', '#60a5fa', '#4ade80', '#fbbf24', '#c084fc', '#f472b6'];

// Vite a testa e oggetti a ogni ricarica, manche per manche
export const MODES = {
  quick: [{ lives: 3, items: 2 }],
  classic: [{ lives: 3, items: 1 }, { lives: 4, items: 2 }, { lives: 5, items: 3 }],
};
export const MODE_OPTS = [{ v: 'quick', l: '⚡ Veloce' }, { v: 'classic', l: '💀 Classica' }];

export const YES_NO = [{ v: true, l: '✅ Sì' }, { v: false, l: '❌ No' }];

export const HURT_SIPS = 1; // per ogni vita persa
export const DEATH_SIPS = 2; // in più, quando si muore
export const BEER_SIPS = 1;
export const MEMORY_SIPS = 1;
export const BRAVE_SIPS = 1; // da dare: ti sei sparato addosso, ed era a vuoto
export const MISS_SIPS = 1; // hai sparato a un altro, ed era a vuoto
export const ROUND_SIPS = 3; // da dare, chi vince una manche
export const MATCH_SIPS = 5; // da dare, chi vince la partita

// La motosega è disegnata in ItemIcon: non tutti i telefoni e PC ne hanno l'emoji
const ITEMS = [
  { id: 'lens', icon: '🔍', name: 'Lente', text: 'Guardi di nascosto il prossimo colpo.' },
  { id: 'phone', icon: '📱', name: 'Telefono', text: 'La nonna ti dice di nascosto dov\'è un colpo carico, a caso tra quelli rimasti.' },
  { id: 'beer', icon: '🍺', name: 'Birra', text: `Bevi ${BEER_SIPS} e scarti il prossimo colpo, che vedono tutti.`, sober: { icon: '🥤', name: 'Aranciata', text: 'Scarti il prossimo colpo, che vedono tutti.' } },
  { id: 'flip', icon: '🔄', name: 'Invertitore', text: 'Il prossimo colpo si ribalta: da carico a vuoto, o viceversa.' },
  { id: 'blend', icon: '🌪️', name: 'Frullatore', text: 'Rimescola i colpi rimasti: chi teneva il conto o li aveva guardati è fregato.' },
  { id: 'extra', icon: '🧨', name: 'Colpo in più', text: 'Infili un colpo carico in un punto a caso. Tutti sanno che c\'è, nessuno sa dove.' },
  { id: 'saw', icon: null, name: 'Motosega', text: 'Il prossimo sparo toglie 2 vite. Se è a vuoto, l\'hai sprecata.' },
  { id: 'double', icon: '✌️', name: 'Doppietta', text: 'In questo turno spari due volte.' },
  { id: 'cuffs', icon: '🔗', name: 'Manette', text: 'Chi scegli salta il prossimo turno. Mai due volte di fila.' },
  { id: 'steal', icon: '💉', name: 'Adrenalina', text: 'Rubi un oggetto a un altro e lo usi subito.' },
  { id: 'smoke', icon: '🚬', name: 'Sigaretta', text: 'Riprendi 1 vita.' },
  { id: 'pill', icon: '💊', name: 'Medicina', text: 'Scaduta: metà delle volte riprendi 2 vite, metà ne perdi 1.' },
  { id: 'remote', icon: '↩️', name: 'Telecomando', text: 'Il giro va al contrario.' },
];
export const ITEM_IDS = ITEMS.map((i) => i.id);

const byId = (items) => Object.fromEntries(items.map((i) => [i.id, i]));
const NORMAL = byId(forMode(ITEMS, false));
const SOBER = byId(forMode(ITEMS, true));
export const itemsFor = (sober) => (sober ? SOBER : NORMAL);
