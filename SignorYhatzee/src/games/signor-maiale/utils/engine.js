// Regole della corsa, senza grafica. Ogni funzione restituisce una nuova partita.
import { NUKE_DEATH, PIGS, POLICE_DEATH, RANDOM_DEATHS } from '../constants';

export const FINISH = 30;
export const DEATH_SIPS = 3;
export const WIN_SIPS = 3;
export const SHIFT = 2; // caselle di turbo, scivolone, doping e vendetta
const SAFE_ROUNDS = 2; // giri iniziali senza morti
const EVENT_CHANCE = 0.45;
const SHOT_CHANCE = 1 / 3; // che un arresto finisca male
const BLAST = 4; // caselle di volo col petardo
const DISASTER_CHANCE = 0.08; // a giro, dopo i giri sicuri
const NUKE_KILLS = 0.75; // probabilità di morte per ogni maiale
const WAVE = 3; // caselle perse con tsunami e risse

// Un evento ogni tanto: quote cumulate
const EVENTS = [
  [0.1, 'death'],
  [0.28, 'drink'],
  [0.42, 'give'],
  [0.49, 'boost'],
  [0.56, 'slip'],
  [0.63, 'bomb'], // vola avanti, ma chi lo ha scelto beve
  [0.7, 'police'], // fermo un giro: poi lo rilasciano ('released') o gli sparano
  [0.76, 'joint'], // fermo un giro ('stoned'), poi fame chimica ('munchies')
  [0.81, 'mushroom'], // da 3 caselle indietro a 3 avanti
  [0.86, 'fight'], // con un altro: chi perde arretra e beve ('beaten')
  [0.9, 'ufo'], // riappare in una casella a caso
  [0.93, 'portal'], // si scambia di posto con un altro
  [0.96, 'love'], // lui e un altro: bevono tutti e due
  [0.985, 'toast'], // bevono tutti quelli col maiale vivo
  [1, 'star'], // raro: non può più morire
];
const PAIR_EVENTS = ['portal', 'love', 'fight'];

export const isAlive = (pig) => pig.death === null;
// Morto in questo giro, ma sulla pista non si è ancora visto
export const isDying = (game, pig, phase) =>
  ['run', 'disaster', 'event'].includes(phase) && game.log.some((l) => l.pig === pig && l.type === 'death');
// Nome e colore. Senza id sono corse salvate prima dell'estrazione
export const pigOf = (game, pig) => PIGS[game.pigs[pig].id ?? pig];
export const ownersOf = (game, pig) => game.players.flatMap((p, i) => (p.pig === pig ? [i] : []));
export const pickingPlayer = (game) => game.players.findIndex((p) => p.pig === null);
export const canAct = (game) => game.screen === 'race' && game.queue.length === 0;

// Quali maiali corrono, a caso ma nell'ordine dell'elenco
function drawPigs(count, random) {
  const ids = PIGS.map((_, i) => i);
  while (ids.length > count) ids.splice(Math.floor(random() * ids.length), 1);
  return ids;
}

export function newRace({ playerNames, pigCount }, random = Math.random) {
  return {
    screen: 'pick',
    playerNames,
    pigCount,
    // doped e avenged: doping e vendetta valgono una volta per corsa
    players: playerNames.map((name) => ({ name, pig: null, doped: false, avenged: false, drunk: 0, given: 0 })),
    pigs: drawPigs(pigCount, random).map((id) => ({ id, pos: 0, death: null, deathRound: null, state: null, mutant: false, zombie: false, star: false })),
    round: 0,
    disaster: null, // catastrofe dell'ultimo giro
    nuked: false, // al massimo un'atomica per corsa
    log: [], // cosa è successo ai maiali nell'ultimo giro: [{ pig, type }]
    runPos: [], // dove erano arrivati correndo, prima degli eventi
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
  let log = [];

  const runPos = pigs.map((p) => p.pos);
  const pairs = []; // portali e amori, da risolvere quando si sa chi è ancora vivo
  const aliveCount = () => pigs.filter(isAlive).length;
  const canDie = (pig) => round > SAFE_ROUNDS && aliveCount() > 1 && !pig.star;
  const kill = (pig, death) => Object.assign(pig, { death, deathRound: round, state: null });

  pigs.forEach((pig, i) => {
    if (!isAlive(pig)) return;
    const add = (type) => log.push({ pig: i, type });

    if (pig.state === 'police') {
      pig.state = null;
      if (canDie(pig) && random() < SHOT_CHANCE) {
        kill(pig, POLICE_DEATH);
        add('death');
      } else add('released');
      return;
    }
    if (pig.state === 'joint') {
      pig.state = 'hungry';
      add('stoned');
      return;
    }

    pig.pos += 1 + Math.floor(random() * 3) + (pig.mutant ? 1 : 0);
    runPos[i] = pig.pos;
    const hungry = pig.state === 'hungry';
    pig.state = null;
    if (pig.pos >= FINISH) return;
    if (hungry) {
      pig.pos += SHIFT;
      add('munchies');
      return;
    }
    if (random() >= EVENT_CHANCE) return;

    const roll = random();
    let type = EVENTS.find(([limit]) => roll < limit)[1];
    if (type === 'death' && !canDie(pig)) type = 'drink';
    if (PAIR_EVENTS.includes(type) && aliveCount() === 1) type = 'boost';

    if (type === 'death') kill(pig, RANDOM_DEATHS[Math.floor(random() * RANDOM_DEATHS.length)]);
    if (type === 'boost') pig.pos += SHIFT;
    if (type === 'bomb') pig.pos += BLAST;
    if (type === 'slip') pig.pos = Math.max(0, pig.pos - SHIFT);
    if (type === 'ufo') pig.pos = 1 + Math.floor(random() * (FINISH - 3));
    if (type === 'mushroom') pig.pos = Math.max(0, pig.pos + Math.floor(random() * 7) - 3);
    if (type === 'star') pig.star = true;
    if (type === 'police' || type === 'joint') pig.state = type;
    if (PAIR_EVENTS.includes(type)) pairs.push({ pig: i, type });
    else add(type);
  });

  // Il compagno è un maiale vivo, non ancora arrivato e a cui non è successo altro
  for (const { pig, type } of pairs) {
    const free = pigs.flatMap((p, i) =>
      (i !== pig && isAlive(p) && p.pos < FINISH && !log.some((l) => l.pig === i) && !pairs.some((o) => o.pig === i) ? [i] : []));
    if (free.length === 0) continue;
    const other = free[Math.floor(random() * free.length)];
    if (type === 'portal') [pigs[pig].pos, pigs[other].pos] = [pigs[other].pos, pigs[pig].pos];
    if (type === 'fight') {
      const [winner, loser] = random() < 0.5 ? [pig, other] : [other, pig];
      pigs[winner].pos += 1;
      pigs[loser].pos = Math.max(0, pigs[loser].pos - WAVE);
      log.push({ pig: winner, type }, { pig: loser, type: 'beaten' });
    } else log.push({ pig, type }, { pig: other, type });
  }

  // I randagi non offrono, e fanno bere tutti al massimo una volta per giro:
  // altrimenti quando sono tanti si beve troppo
  const isStray = (pig) => ownersOf(game, pig).length === 0;
  const strayDrink = log.find((l) => l.type === 'drink' && isStray(l.pig));
  log = log.filter((l) => !isStray(l.pig) || l === strayDrink || !['drink', 'give'].includes(l.type));

  const queue = [];
  const everyone = game.players.map((_, i) => i);
  const penalties = {}; // sorsi per chi ha perso il maiale
  const sips = {}; // sorsi degli eventi "bevi"
  const gifts = [];

  for (const { pig, type } of log) {
    const owners = ownersOf(game, pig);
    if (type === 'death') {
      queue.push({ type: 'death', pig });
      owners.forEach((o) => { penalties[o] = DEATH_SIPS; });
    } else if (type === 'bomb' || type === 'love' || type === 'beaten') {
      owners.forEach((o) => { sips[o] = (sips[o] ?? 0) + 1; });
    } else if (type === 'drink') {
      (owners.length > 0 ? owners : everyone).forEach((o) => { sips[o] = (sips[o] ?? 0) + 1; });
    } else if (type === 'toast') {
      game.players.forEach((p, o) => { if (isAlive(pigs[p.pig])) sips[o] = (sips[o] ?? 0) + 1; });
    } else if (type === 'give') {
      owners.forEach((o) => gifts.push({ type: 'give', from: o, left: 1 }));
    }
  }
  if (Object.keys(sips).length > 0) queue.push({ type: 'drink', sips, stray: Boolean(strayDrink) });
  queue.push(...gifts);

  // Al traguardo in più di uno: vince chi è andato più lontano
  const best = Math.max(...pigs.filter(isAlive).map((p) => p.pos));
  const winners = best >= FINISH ? pigs.flatMap((p, i) => (isAlive(p) && p.pos === best ? [i] : [])) : [];
  let next = drink(drink({ ...game, pigs, round, log, runPos, winners, disaster: null }, penalties), sips);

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

export function runDisaster(game, kind, random = Math.random) {
  if (!canAct(game)) return game;
  const round = game.round + 1;
  const pigs = game.pigs.map((p) => ({ ...p }));
  const alive = pigs.flatMap((p, i) => (isAlive(p) ? [i] : []));
  const dead = pigs.flatMap((p, i) => (isAlive(p) ? [] : [i]));
  const log = [];
  const sips = {};
  const pick = (list) => list[Math.floor(random() * list.length)];

  if (kind === 'nuke') {
    // Ne resta sempre almeno uno, e ne muore almeno uno se non sono tutti immortali
    let victims = alive.filter((i) => !pigs[i].star && random() < NUKE_KILLS);
    const mortal = alive.filter((i) => !pigs[i].star);
    if (victims.length === 0 && mortal.length > 0) victims = [pick(mortal)];
    if (victims.length === alive.length) {
      const lucky = pick(victims);
      victims = victims.filter((i) => i !== lucky);
    }
    for (const i of alive) {
      if (victims.includes(i)) {
        Object.assign(pigs[i], { death: NUKE_DEATH, deathRound: round, state: null });
        log.push({ pig: i, type: 'death' });
        ownersOf(game, i).forEach((o) => { sips[o] = DEATH_SIPS; });
      } else {
        pigs[i].mutant = true;
        log.push({ pig: i, type: 'mutant' });
      }
    }
  }
  if (kind === 'tsunami') {
    for (const i of alive) {
      pigs[i].pos = Math.max(0, pigs[i].pos - WAVE);
      log.push({ pig: i, type: 'washed' });
    }
    game.players.forEach((_, o) => { sips[o] = 1; });
  }
  if (kind === 'zombie') {
    const back = pick(dead);
    Object.assign(pigs[back], { death: null, deathRound: null, zombie: true });
    log.push({ pig: back, type: 'zombie' });
  }
  if (kind === 'flip') {
    const all = alive.map((i) => pigs[i].pos);
    const sum = Math.max(...all) + Math.min(...all);
    for (const i of alive) {
      pigs[i].pos = sum - pigs[i].pos;
      log.push({ pig: i, type: 'flipped' });
    }
  }

  return {
    ...drink(game, sips),
    pigs,
    round,
    log,
    runPos: game.pigs.map((p) => p.pos),
    disaster: kind,
    nuked: game.nuked || kind === 'nuke',
    queue: [{ type: 'disaster', kind, sips }],
  };
}

// Un giro: quasi sempre si corre, ogni tanto succede una catastrofe
export function playRound(game, random = Math.random) {
  if (!canAct(game)) return game;
  if (game.round >= SAFE_ROUNDS && random() < DISASTER_CHANCE) {
    const alive = game.pigs.filter(isAlive).length;
    const kinds = ['tsunami'];
    if (alive > 1) kinds.push('flip');
    if (alive > 1 && !game.nuked) kinds.push('nuke');
    if (alive < game.pigs.length) kinds.push('zombie');
    return runDisaster(game, kinds[Math.floor(random() * kinds.length)], random);
  }
  return runRound(game, random);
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
