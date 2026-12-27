import { shuffle } from '../../../utils/players';
import {
  BEER_SIPS, BRAVE_SIPS, COLORS, DEATH_SIPS, HURT_SIPS, ITEM_IDS, MATCH_SIPS, MAX_ITEMS, MAX_PLAYERS, MEMORY_SIPS, MISS_SIPS, MODES, ROUND_SIPS,
} from '../constants';

/**
 * Regole sul modello di Buckshot Roulette. Ogni funzione restituisce una partita
 * nuova, o la stessa se la mossa non vale: può arrivare da un altro telefono.
 *
 * - shells: i colpi nell'ordine vero, true = carico. Lo sa solo il gioco
 * - loaded, spent: quello che hanno visto tutti, cioè quanti erano e quali sono usciti
 * - event: cosa è appena successo, vedi texts.js; count cambia a ogni novità
 * - pending: cosa si aspetta prima di andare avanti:
 *   { type: 'peek', from, item, live, at } uno sta guardando un colpo di nascosto
 *   { type: 'brave' | 'round' | 'match', from, sips } uno deve dare dei sorsi
 *
 * Regole a scelta, che da astemi non contano:
 * - braveGives: chi si spara addosso a vuoto sceglie chi beve
 * - missDrinks: chi spara a vuoto a un altro beve
 */
export const SETUP = { screen: 'setup', playerNames: ['', ''], mode: 'quick', braveGives: true, missDrinks: false };

const rnd = (n) => Math.floor(Math.random() * n);
const pick = (list) => list[rnd(list.length)];
const copy = (g) => ({
  ...g, shells: [...g.shells], spent: [...g.spent], fallen: [...g.fallen], players: g.players.map((p) => ({ ...p, items: [...p.items] })),
});

/** In 4 o più la Classica toglie una vita a manche, se no dura un'ora */
export const roundsFor = (mode, count) => MODES[mode].map((r) => ({ ...r, lives: r.lives - (mode === 'classic' && count > 3 ? 1 : 0) }));

const current = (g) => g.players[g.turn];
const livingOf = (g) => g.players.flatMap((p, i) => (p.lives > 0 ? [i] : []));
export const isAlive = (g, i) => g.players[i]?.lives > 0;
export const roundOf = (g) => g.rounds[g.round];
export const isLastRound = (g) => g.round === g.rounds.length - 1;
/** Nell'ultima manche della Classica con una vita sola non ci si cura più */
const canHeal = (g, p) => p.lives < p.max && !(g.rounds.length > 1 && isLastRound(g) && p.lives === 1);

/** Tocca a qualcuno: niente finestre in sospeso e papera carica */
export const isOpen = (g) => g.screen === 'game' && !g.pending && !needsLoad(g);
export const needsLoad = (g) => g.screen === 'game' && !g.pending && g.left === 0;

function happen(g, event) {
  g.event = event;
  g.count += 1;
  return g;
}
function drink(g, i, sips) {
  if (!g.sober) g.players[i].drunk += sips;
  return g.sober ? 0 : sips;
}

function startRound(g) {
  g.round += 1;
  const { lives } = roundOf(g);
  // Comincia chi è morto per primo
  g.turn = g.fallen[0] ?? rnd(g.players.length);
  Object.assign(g, { shells: [], left: 0, loaded: null, spent: [], fallen: [], dir: 1, saw: false, double: false, pending: null, loads: 0 });
  g.players.forEach((p) => Object.assign(p, { lives, max: lives, items: [], cuffed: false, rested: false, remembered: false }));
  return happen(g, { type: 'round' });
}

export function newGame({ playerNames, mode, braveGives = SETUP.braveGives, missDrinks = SETUP.missDrinks, sober = false }) {
  const names = playerNames.slice(0, MAX_PLAYERS);
  return startRound({
    screen: 'game',
    playerNames: names,
    mode,
    braveGives,
    missDrinks,
    sober,
    rounds: roundsFor(mode, names.length),
    round: -1,
    fallen: [], // i morti della manche, dal primo
    count: 0,
    // hits: vite tolte agli altri; brave: volte che si è sparato addosso a vuoto
    players: names.map((name, i) => ({ name, color: COLORS[i], wins: 0, drunk: 0, hits: 0, brave: 0 })),
  });
}

const giveItem = (g, p) => {
  if (p.items.length >= MAX_ITEMS) return null;
  const item = pick(ITEM_IDS.filter((id) => id !== 'remote' || livingOf(g).length > 2));
  p.items.push(item);
  return item;
};

/** Da 5 a 8 colpi: almeno 2 carichi, mai più della metà. E un po' di oggetti a chi è vivo */
export function loadGun(old) {
  if (!needsLoad(old)) return old;
  const g = copy(old);
  const total = 5 + rnd(4);
  const live = 2 + rnd(Math.floor(total / 2) - 1);
  g.shells = shuffle(Array.from({ length: total }, (_, i) => i < live));
  Object.assign(g, { left: total, loaded: { live, blank: total - live }, spent: [], saw: false, loads: g.loads + 1 });
  g.players.filter((p) => p.lives > 0).forEach((p) => {
    p.remembered = false;
    for (let i = 0; i < roundOf(g).items; i++) giveItem(g, p);
  });
  return happen(g, { type: 'load' });
}

function eject(g) {
  const live = g.shells.shift();
  g.left = g.shells.length;
  g.spent.push(live);
  return live;
}

function hurt(g, i, power) {
  const p = g.players[i];
  const lost = Math.min(p.lives, power);
  p.lives -= lost;
  const died = p.lives === 0;
  if (died) {
    Object.assign(p, { items: [], cuffed: false });
    g.fallen.push(i);
  }
  return { lost, died, sips: drink(g, i, lost * HURT_SIPS + (died ? DEATH_SIPS : 0)) };
}

// Passa il turno e dice chi è rimasto fermo per le manette
function pass(g) {
  current(g).rested = false;
  g.double = false;
  const skipped = [];
  const n = g.players.length;
  for (;;) {
    do g.turn = (g.turn + g.dir + n) % n; while (!isAlive(g, g.turn));
    const p = current(g);
    if (!p.cuffed) return skipped;
    Object.assign(p, { cuffed: false, rested: true }); // non si può ammanettare due volte di fila
    skipped.push(g.turn);
  }
}

/** Vale di più chi ha vinto più manche, e a pari merito chi è morto più tardi nell'ultima */
export const placeValue = (g, i) => {
  const at = g.fallen.indexOf(i);
  return g.players[i].wins * 100 + (at < 0 ? g.players.length : at);
};
export const rankingOf = (g) => g.players.map((_, i) => i).sort((a, b) => placeValue(g, b) - placeValue(g, a));

// Rimasto uno solo, la manche è sua
function closeRound(g) {
  const living = livingOf(g);
  if (living.length > 1) return false;
  g.players[living[0]].wins += 1;
  g.double = false;
  g.pending = isLastRound(g)
    ? { type: 'match', from: rankingOf(g)[0], sips: MATCH_SIPS }
    : { type: 'round', from: living[0], sips: ROUND_SIPS };
  return true;
}

export const canShoot = (g, target) => isOpen(g) && isAlive(g, target);

/** Dopo lo sparo il turno passa sempre, tranne che con la doppietta */
export function shoot(old, target) {
  if (!canShoot(old, target)) return old;
  const g = copy(old);
  const player = g.turn;
  const me = current(g);
  const live = eject(g);
  const hit = live ? hurt(g, target, g.saw ? 2 : 1) : { lost: 0, died: false, sips: 0 };
  g.saw = false;
  if (live && target !== player) me.hits += hit.lost;

  let gained = null;
  if (!live && target === player) {
    me.brave += 1;
    // Da astemi, al posto dei sorsi da dare, un oggetto
    if (g.sober) gained = giveItem(g, me);
    else if (g.braveGives) g.pending = { type: 'brave', from: player, sips: BRAVE_SIPS };
  }
  if (!live && target !== player && g.missDrinks) hit.sips = drink(g, player, MISS_SIPS);
  let skipped = [];
  if (!closeRound(g)) {
    if (g.double && me.lives > 0) g.double = false;
    else skipped = pass(g);
  }
  return happen(g, { type: 'shot', player, target, live, gained, skipped, ...hit });
}

/** Su chi si può usare: le manette e l'adrenalina vogliono un bersaglio */
const others = (g) => livingOf(g).filter((i) => i !== g.turn);
export const canCuff = (g, i) => others(g).includes(i) && !g.players[i].cuffed && !g.players[i].rested;
export const stealable = (g) => others(g).flatMap((from) => [...new Set(g.players[from].items)]
  .filter((item) => item !== 'steal' && canUse(g, item)).map((item) => ({ from, item })));

export function canUse(g, item) {
  switch (item) {
    case 'saw': return !g.saw;
    case 'double': return !g.double;
    case 'blend': return g.left > 1;
    case 'cuffs': return others(g).some((i) => canCuff(g, i));
    case 'steal': return stealable(g).length > 0;
    case 'smoke': return canHeal(g, current(g));
    case 'remote': return livingOf(g).length > 2;
    default: return true;
  }
}

function applyItem(g, item, target) {
  const me = current(g);
  switch (item) {
    case 'lens': g.pending = { type: 'peek', from: g.turn, item, live: g.shells[0], at: 0 }; return {};
    case 'phone': {
      // at resta null se di carichi non ce ne sono più
      const at = pick(g.shells.flatMap((live, i) => (live ? [i] : []))) ?? null;
      g.pending = { type: 'peek', from: g.turn, item, live: at !== null, at };
      return {};
    }
    case 'beer': return { sips: drink(g, g.turn, BEER_SIPS), live: eject(g) };
    case 'flip': g.shells[0] = !g.shells[0]; return {};
    case 'blend': g.shells = shuffle(g.shells); return {};
    case 'extra':
      g.shells.splice(rnd(g.shells.length + 1), 0, true); // può finire ovunque, anche primo o ultimo
      g.left = g.shells.length;
      g.loaded = { ...g.loaded, live: g.loaded.live + 1 };
      return {};
    case 'saw': g.saw = true; return {};
    case 'double': g.double = true; return {};
    case 'cuffs': g.players[target].cuffed = true; return {};
    case 'smoke': me.lives += 1; return {};
    case 'remote': g.dir = -g.dir; return {};
    default: {
      if (Math.random() < 0.5) {
        const healed = canHeal(g, me) ? Math.min(2, me.max - me.lives) : 0;
        me.lives += healed;
        return { good: true, healed };
      }
      const hit = hurt(g, g.turn, 1);
      return { good: false, ...hit, skipped: hit.died && !closeRound(g) ? pass(g) : [] };
    }
  }
}

/** target: chi ammanettare. from, stolen: con l'adrenalina, a chi si ruba e cosa */
export function playItem(old, { item, target, from, stolen } = {}) {
  if (!isOpen(old) || !current(old).items.includes(item) || !canUse(old, item)) return old;
  const stealing = item === 'steal';
  if (stealing && !stealable(old).some((s) => s.from === from && s.item === stolen)) return old;
  const used = stealing ? stolen : item;
  if (used === 'cuffs' && !canCuff(old, target)) return old;

  const g = copy(old);
  const player = g.turn;
  const take = (p, id) => p.items.splice(p.items.indexOf(id), 1);
  take(current(g), item);
  if (stealing) take(g.players[from], stolen);
  const effect = applyItem(g, used, target);
  return happen(g, {
    type: 'item', player, item: used, victim: stealing ? from : null, target: used === 'cuffs' ? target : null, ...effect,
  });
}

/** Rivedere quanti colpi c'erano e quali sono usciti: costa un sorso, da astemi si può una volta a ricarica */
export const canRemember = (g) => isOpen(g) && !(g.sober && current(g).remembered);
export function remember(old) {
  if (!canRemember(old)) return old;
  const g = copy(old);
  current(g).remembered = true;
  return happen(g, { type: 'memory', player: g.turn, sips: drink(g, g.turn, MEMORY_SIPS) });
}

export function closePeek(old) {
  if (old.pending?.type !== 'peek') return old;
  return { ...old, pending: null };
}

export const canGive = (g, to) => ['brave', 'round', 'match'].includes(g.pending?.type) && to !== g.pending.from
  && !!g.players[to] && (g.pending.type !== 'brave' || isAlive(g, to));

/** Chi ha vinto dà i suoi sorsi (da astemi si va solo avanti) e la partita continua */
export function proceed(old, to) {
  const { pending } = old;
  if (!pending || pending.type === 'peek' || (!old.sober && !canGive(old, to))) return old;
  const g = copy(old);
  g.pending = null;
  const sips = g.sober ? 0 : drink(g, to, pending.sips);
  if (pending.type === 'match') g.screen = 'over';
  if (pending.type === 'round') startRound(g);
  return happen(g, { type: pending.type === 'round' ? 'round' : 'give', player: pending.from, target: to, sips });
}

/** Quello che possono sapere tutti: non l'ordine dei colpi, né cosa ha visto chi guarda */
export function publicGame(g) {
  if (!g.players) return g;
  return { ...g, shells: [], pending: g.pending && { ...g.pending, live: undefined, at: undefined } };
}
export const secretFor = (g, name) => (g.pending?.type === 'peek' && g.players[g.pending.from].name === name ? { live: g.pending.live, at: g.pending.at } : null);
