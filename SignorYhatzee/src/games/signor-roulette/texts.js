import { forMode } from '../../utils/sober';
import {
  BEER_SIPS, BRAVE_SIPS, DEATH_SIPS, HURT_SIPS, MATCH_SIPS, MAX_ITEMS, MEMORY_SIPS, MISS_SIPS, MODES, ROUND_SIPS, itemsFor,
} from './constants';

export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
export const sipsText = (n) => plural(n, 'sorso', 'sorsi');
const livesText = (n) => plural(n, 'vita', 'vite');
export const shellText = (live) => (live ? 'carico' : 'a vuoto');

// Le due regole a scelta cambiano quella del colpo a vuoto
const blankText = ({ braveGives, missDrinks }) => `Su un altro ${missDrinks ? `bevi ${sipsText(MISS_SIPS)}` : 'non succede niente'}. Su di te ${braveGives ? `fai bere ${sipsText(BRAVE_SIPS)} a chi vuoi` : 'l\'hai scampata, e basta'}.`;

export const rulesFor = (game) => forMode([
  { title: 'Scopo', text: 'Restare vivi: vince l\'ultima papera in piedi.' },
  { title: 'Il caricatore', text: 'Parte con 5-8 colpi, mai più della metà carichi. All\'inizio li vedete tutti, poi si mescolano e si va a memoria. Quando finisce si ricarica, e arrivano oggetti nuovi.' },
  { title: 'Il turno', text: `Usi tutti gli oggetti che vuoi, poi spari: su di te o su un altro. Dopo lo sparo il turno passa. In mano si tengono al massimo ${MAX_ITEMS} oggetti.` },
  { title: 'Colpo carico', text: `Si perde una vita e si beve ${sipsText(HURT_SIPS)}. Chi muore ne beve altri ${DEATH_SIPS}.`, sober: 'Si perde una vita.' },
  { title: 'A vuoto', text: blankText(game), sober: 'Su un altro non succede niente. Su di te peschi un oggetto.' },
  { title: 'Memoria corta', text: `Per rivedere quanti colpi c'erano e quali sono usciti bevi ${sipsText(MEMORY_SIPS)}.`, sober: 'Una volta a ricarica puoi rivedere quanti colpi c\'erano e quali sono usciti.' },
  { title: 'Veloce', text: `Una manche sola, ${MODES.quick[0].lives} vite e ${MODES.quick[0].items} oggetti a ricarica.` },
  { title: 'Classica', text: `Tre manche, con ${MODES.classic.map((r) => r.lives).join(', ')} vite e ${MODES.classic.map((r) => r.items).join(', ')} oggetti a ricarica. In 4 o più c'è una vita in meno. Nell'ultima manche chi ha una vita sola non si cura più. Vince chi ha più manche, a pari merito chi ha vinto l'ultima.` },
  { title: 'Chi vince', text: `Una manche dà ${sipsText(ROUND_SIPS)}, la partita ${MATCH_SIPS}.`, sober: null },
], game.sober);

const skippedText = (players, skipped = []) => (skipped.length > 0
  ? ` · 🔗 ${skipped.map((i) => players[i].name).join(' e ')} in manette, salta il turno` : '');

const hurtText = (name, { lost, died, sips }) => `${died ? `💀 ${name} è morto stecchito` : `⚡ ${name} perde ${lost === 1 ? 'una vita' : livesText(lost)}`}${sips > 0 ? ` e beve ${sipsText(sips)}` : ''}`;

function shotText({ players }, event, items) {
  const { player, target, live, gained, sips } = event;
  if (live) return hurtText(players[target].name, event);
  if (player !== target) return `🦆 A vuoto: ${players[target].name} è ancora in piedi${sips > 0 ? `, e ${players[player].name} beve ${sipsText(sips)}` : ''}`;
  return `🦆 A vuoto! ${players[player].name} ha avuto coraggio${gained ? ` e pesca: ${items[gained].name}` : ''}`;
}

function itemText({ players }, event, items) {
  const { player, item, target, live, good, healed, sips } = event;
  const me = players[player].name;
  switch (item) {
    case 'lens': return `🔍 ${me} ha guardato il prossimo colpo`;
    case 'phone': return `📱 La nonna ha detto qualcosa a ${me}`;
    case 'beer': return `${items.beer.icon} ${me}${sips > 0 ? ` beve ${BEER_SIPS} e` : ''} scarta un colpo: era ${shellText(live)}`;
    case 'flip': return `🔄 ${me} ha ribaltato il prossimo colpo`;
    case 'blend': return '🌪️ Tutto frullato: l\'ordine dei colpi non è più quello';
    case 'extra': return `🧨 ${me} ha infilato un colpo carico in più, chissà dove`;
    case 'saw': return `Motosega: il prossimo colpo carico toglie ${livesText(2)}`;
    case 'double': return `✌️ ${me} in questo turno spara due volte`;
    case 'cuffs': return `🔗 ${players[target].name} è in manette: salta il prossimo turno`;
    case 'smoke': return `🚬 ${me} riprende ${livesText(1)}`;
    case 'remote': return '↩️ Il giro adesso va al contrario';
    default:
      if (!good) return `💊 Scaduta nel 1987. ${hurtText(me, event)}`;
      return `💊 Era ancora buona! ${me} riprende ${healed === 0 ? 'zero vite, ma ci credeva' : livesText(healed)}`;
  }
}

/** La riga sotto al tavolo: cosa sta succedendo, o cosa è appena successo */
export function messageText(game, stage) {
  const { players, event, loaded, sober } = game;
  const items = itemsFor(sober);
  if (stage?.type === 'aim') {
    const me = players[game.turn].name;
    return stage.target === game.turn ? `😰 ${me} si punta la papera in faccia…` : `🎯 ${me} punta ${players[stage.target].name}…`;
  }
  if (stage?.type === 'load') return `Guardate bene: ${plural(loaded.live, 'carico', 'carichi')} e ${loaded.blank} a vuoto`;
  switch (event.type) {
    case 'round': return `Comincia ${players[game.turn].name}`;
    case 'load': return '🤫 Mescolati e caricati: adesso si va a memoria';
    case 'shot': return shotText(game, event, items) + skippedText(players, event.skipped);
    case 'item': return `${event.victim === null ? '' : `💉 Rubato a ${players[event.victim].name}! `}${itemText(game, event, items)}${skippedText(players, event.skipped)}`;
    case 'memory': return `🧠 ${players[event.player].name} non si ricordava i colpi${event.sips > 0 ? ` e beve ${sipsText(event.sips)}` : ''}`;
    case 'give': return event.sips > 0 ? `🍺 ${players[event.target].name} beve ${sipsText(event.sips)}` : '';
    default: return '';
  }
}

/** Finestra di chi deve dare dei sorsi, o da astemi solo andare avanti */
export function pendingText({ pending: { type, from, sips }, players, sober }) {
  const { name } = players[from];
  const gift = sober ? '' : `${name}, a chi fai bere ${sipsText(sips)}?`;
  if (type === 'brave') return { icon: '😎', title: 'Che coraggio!', text: gift };
  if (type === 'round') return { icon: '🏆', title: `Manche a ${name}`, text: gift || 'Si passa alla prossima.' };
  return { icon: '🏆', title: `Vince ${name}!`, text: gift || 'È l\'ultima papera in piedi.' };
}
