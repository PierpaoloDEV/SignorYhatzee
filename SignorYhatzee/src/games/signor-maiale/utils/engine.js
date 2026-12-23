// Regole della corsa, senza grafica. Ogni funzione restituisce una nuova partita.
import { DEATHS } from '../constants';

export const FINISH = 20;
export const DEATH_SIPS = 3;
export const WIN_SIPS = 3;
export const SHIFT = 2; // caselle di turbo, scivolone, doping e vendetta
const SAFE_ROUNDS = 2; // giri iniziali senza morti
const EVENT_CHANCE = 0.35;

// Un evento ogni tanto: quote cumulate
const EVENTS = [
  [0.15, 'death'],
  [0.49, 'drink'],
  [0.745, 'give'],
  [0.8725, 'boost'],
  [1, 'slip'],
];

export const isAlive = (pig) => pig.death === null;
export const ownersOf = (game, pig) => game.players.flatMap((p, i) => (p.pig === pig ? [i] : []));
export const pickingPlayer = (game) => game.players.findIndex((p) => p.pig === null);
export const canAct = (game) => game.screen === 'race' && game.queue.length === 0;

export function newRace({ playerNames, pigCount }) {
  return {
    screen: 'pick',
    playerNames,
    pigCount,
    // doped e avenged: doping e vendetta valgono una volta per corsa
    players: playerNames.map((name) => ({ name, pig: null, doped: false, avenged: false, drunk: 0, given: 0 })),
    pigs: Array.from({ length: pigCount }, () => ({ pos: 0, death: null, deathRound: null })),
    round: 0,
    log: [], // cosa è successo ai maiali nell'ultimo giro: [{ pig, type }]
    queue: [], // finestre da mostrare, una alla volta
    winners: [],
  };
}

const patchAt = (list, index, patch) => list.map((item, i) => (i === index ? { ...item, ...patch } : item));

function drink(game, sips) {
  return { ...game, players: game.players.map((p, i) => ({ ...p, drunk: p.drunk + (sips[i] ?? 0) })) };
}

export function pickPig(game, pig) {
  const player = pickingPlayer(game);
  if (game.screen !== 'pick' || player < 0 || !game.pigs[pig]) return game;
  const next = { ...game, players: patchAt(game.players, player, { pig }) };
  return pickingPlayer(next) < 0 ? { ...next, screen: 'race' } : next;
}

export function undoPick(game) {
  const current = pickingPlayer(game);
  if (game.screen !== 'pick' || current < 1) return game;
  return { ...game, players: patchAt(game.players, current - 1, { pig: null }) };
}

export function runRound(game, random = Math.random) {
  if (!canAct(game)) return game;
  const round = game.round + 1;
  const pigs = game.pigs.map((p) => ({ ...p }));
  const log = [];

  pigs.forEach((pig, i) => {
    if (!isAlive(pig)) return;
    pig.pos += 1 + Math.floor(random() * 3);
    if (pig.pos >= FINISH || random() >= EVENT_CHANCE) return;

    const roll = random();
    let type = EVENTS.find(([limit]) => roll < limit)[1];
    if (type === 'death' && (round <= SAFE_ROUNDS || pigs.filter(isAlive).length === 1)) type = 'drink';

    if (type === 'death') {
      pig.death = Math.floor(random() * DEATHS.length);
      pig.deathRound = round;
    }
    if (type === 'boost') pig.pos += SHIFT;
    if (type === 'slip') pig.pos = Math.max(0, pig.pos - SHIFT);
    log.push({ pig: i, type });
  });

  const queue = [];
  const everyone = game.players.map((_, i) => i);
  const penalties = {}; // sorsi per chi ha perso il maiale
  const sips = {}; // sorsi degli eventi "bevi"
  const gifts = [];
  let strayDrink = false;

  for (const { pig, type } of log) {
    const owners = ownersOf(game, pig);
    if (type === 'death') {
      queue.push({ type: 'death', pig });
      owners.forEach((o) => { penalties[o] = DEATH_SIPS; });
    } else if (type === 'drink' && owners.length > 0) {
      owners.forEach((o) => { sips[o] = (sips[o] ?? 0) + 1; });
    } else if (type === 'drink' && !strayDrink) {
      // Al massimo una volta per giro, altrimenti con tanti randagi si beve troppo
      strayDrink = true;
      everyone.forEach((o) => { sips[o] = (sips[o] ?? 0) + 1; });
    } else if (type === 'give') {
      owners.forEach((o) => gifts.push({ type: 'give', from: o, left: 1 }));
    }
  }
  if (Object.keys(sips).length > 0) queue.push({ type: 'drink', sips, stray: strayDrink });
  queue.push(...gifts);

  // Al traguardo in più di uno: vince chi è andato più lontano
  const best = Math.max(...pigs.filter(isAlive).map((p) => p.pos));
  const winners = best >= FINISH ? pigs.flatMap((p, i) => (isAlive(p) && p.pos === best ? [i] : [])) : [];
  let next = drink(drink({ ...game, pigs, round, log, winners }, penalties), sips);

  if (winners.length > 0) {
    const champions = winners.flatMap((pig) => ownersOf(game, pig));
    if (champions.length > 0) {
      queue.push(...champions.map((from) => ({ type: 'give', from, left: WIN_SIPS, win: true })));
    } else {
      const all = Object.fromEntries(everyone.map((i) => [i, 1]));
      queue.push({ type: 'strayWin' });
      next = drink(next, all);
    }
  }
  return { ...next, queue };
}

function popQueue(game) {
  const queue = game.queue.slice(1);
  return { ...game, queue, screen: queue.length === 0 && game.winners.length > 0 ? 'over' : game.screen };
}

// Chiude una finestra che non chiede scelte
export function closePopup(game) {
  return game.queue.length > 0 && game.queue[0].type !== 'give' ? popQueue(game) : game;
}

export function giveSip(game, to) {
  const popup = game.queue[0];
  if (popup?.type !== 'give' || to === popup.from || !game.players[to]) return game;
  let next = drink(game, { [to]: 1 });
  next = { ...next, players: patchAt(next.players, popup.from, { given: next.players[popup.from].given + 1 }) };
  if (popup.left === 1) return popQueue(next);
  return { ...next, queue: [{ ...popup, left: popup.left - 1 }, ...next.queue.slice(1)] };
}

export const canDope = (game, player) => canAct(game) && !game.players[player].doped && isAlive(game.pigs[game.players[player].pig]);
export const canAvenge = (game, player) => canAct(game) && !game.players[player].avenged && !isAlive(game.pigs[game.players[player].pig]);

// Un sorso e il maiale scatta, ma il traguardo si taglia solo correndo
export function dope(game, player) {
  if (!canDope(game, player)) return game;
  const { pig } = game.players[player];
  const pos = Math.min(FINISH - 1, game.pigs[pig].pos + SHIFT);
  const next = drink(game, { [player]: 1 });
  return {
    ...next,
    players: patchAt(next.players, player, { doped: true }),
    pigs: patchAt(game.pigs, pig, { pos }),
    log: [{ pig, type: 'dope' }],
  };
}

// Chi ha perso il maiale ne fa scivolare un altro
export function avenge(game, player, pig) {
  if (!canAvenge(game, player) || !game.pigs[pig] || !isAlive(game.pigs[pig])) return game;
  return {
    ...game,
    players: patchAt(game.players, player, { avenged: true }),
    pigs: patchAt(game.pigs, pig, { pos: Math.max(0, game.pigs[pig].pos - SHIFT) }),
    log: [{ pig, type: 'revenge' }],
  };
}

// Vincitori, poi i vivi dal più avanti, poi i morti dall'ultimo caduto
export function ranking(game) {
  const value = ({ pig }) => {
    const { pos, deathRound } = game.pigs[pig];
    if (game.winners.includes(pig)) return 10000;
    return deathRound === null ? 1000 + pos : deathRound;
  };
  return [...game.players].sort((a, b) => value(b) - value(a));
}
