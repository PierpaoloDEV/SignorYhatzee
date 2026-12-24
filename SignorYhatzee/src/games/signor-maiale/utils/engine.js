// Regole della corsa, senza grafica. Ogni funzione restituisce una nuova partita.
import { DEFAULT_FINISH, DISASTER_DEATHS, GRANNY_DEATH, PIGS, PLAGUE_DEATH, POLICE_DEATH, RANDOM_DEATHS } from '../constants';

export const DEATH_SIPS = 3;
export const WIN_SIPS = 3;
export const SHIFT = 2; // caselle di turbo, scivolone, doping e vendetta
const SAFE_ROUNDS = 2; // giri iniziali senza morti
const EVENT_CHANCE = 0.45;
const SHOT_CHANCE = 1 / 3; // che un arresto finisca male
const BLAST = 4; // caselle di volo col petardo
const DISASTER_CHANCE = 0.1; // a giro, dopo i giri sicuri
const LATE_DISASTER_CHANCE = 0.3; // quando più di metà dei maiali vivi ha passato metà pista, finché non ne capita una
const NUKE_KILLS = 0.75; // probabilità di morte per ogni maiale
const NEAR = 2; // caselle di raggio del meteorite e della puzza
const WAVE = 3; // caselle perse con tsunami e risse
const SLOT = 6; // caselle in palio alla slot machine
export const PLAGUE_ROUNDS = 3; // giri di vita con la peste
const CONTAGION = 1 / 3; // a giro, per chi è entro 1 casella da un malato
export const CURE_SIPS = 2;
const GRANNY_GAP = 3; // caselle di vantaggio sulla nonna
export const GRANNY_ROUNDS = 3;
export const REWIND_ROUNDS = 3;

// Un evento ogni tanto: quanto pesa ognuno rispetto agli altri
export const EVENTS = {
  death: 100,
  lane: 40, // va nella corsia di un altro e da lì ne condivide gli eventi
  drink: 130,
  give: 110,
  boost: 60,
  slip: 60,
  fart: 50, // scatta di 1, chi gli è vicino arretra ('stunk')
  bomb: 70, // vola avanti, ma chi lo ha scelto beve
  police: 60, // fermo un giro: poi lo rilasciano ('released') o gli sparano
  magnet: 30, // raggiunge chi ha davanti
  joint: 50, // fermo un giro ('stoned'), poi fame chimica ('munchies')
  mushroom: 50, // da 3 caselle indietro a 3 avanti
  fight: 50, // con un altro: chi perde arretra e beve ('beaten')
  ufo: 40, // spostato a caso, al massimo di ufoRange caselle
  portal: 30, // si scambia di posto con un altro
  love: 30, // lui e un altro: bevono tutti e due
  toast: 25, // bevono tutti quelli col maiale vivo
  star: 15, // raro: non può più morire
  plague: 35, // corre meno, contagia i vicini e muore, se chi lo ha scelto non lo cura
  granny: 45, // la nonna lo insegue per qualche giro: se lo prende finisce nel ragù
  slot: 45, // avanti, indietro o da bere per tutti
  reborn: 260, // solo ai randagi, quando qualcuno ha perso il suo maiale: passa a lui
};
const DRINK_EVENTS = ['drink', 'give', 'love', 'toast']; // servono solo a bere: da astemi non succede niente
const PAIR_EVENTS = ['portal', 'love', 'fight', 'fart', 'magnet', 'lane']; // coinvolgono altri maiali

// Peso di ogni catastrofe tra quelle possibili in quel momento
const DISASTER_WEIGHTS = {
  tsunami: 2, flip: 2, zombie: 2, nuke: 2, meteor: 3, wolves: 2, dragon: 2, snap: 1, tornado: 2, blackhole: 1, swap: 2, rewind: 2,
};

export const isAlive = (pig) => pig.death === null;
// Morto in questo giro, ma sulla pista non si è ancora visto
export const isDying = (game, pig, phase) =>
  ['run', 'disaster', 'event'].includes(phase) && game.log.some((l) => l.pig === pig && l.type === 'death');
// Nome e colore. Senza id sono corse salvate prima dell'estrazione
export const pigOf = (game, pig) => PIGS[game.pigs[pig].id ?? pig];
export const ownersOf = (game, pig) => game.players.flatMap((p, i) => (p.pig === pig ? [i] : []));
// Quanto può spostare l'UFO, avanti o indietro: un terzo della pista
export const ufoRange = (finish) => Math.round(finish / 3);
// In che corsia corre: la sua, o quella di chi lo ospita
export const laneOf = (game, pig) => game.pigs[pig].lane ?? pig;
export const pickingPlayer = (game) => game.players.findIndex((p) => p.pig === null);
export const canAct = (game) => game.screen === 'race' && game.queue.length === 0;

// Quali maiali corrono, a caso ma nell'ordine dell'elenco
function drawPigs(count, random) {
  const ids = PIGS.map((_, i) => i);
  while (ids.length > count) ids.splice(Math.floor(random() * ids.length), 1);
  return ids;
}

export function newRace({ playerNames, pigCount, finish = DEFAULT_FINISH, sober = false }, random = Math.random) {
  return {
    screen: 'pick',
    playerNames,
    pigCount,
    finish, // caselle fino al traguardo
    sober, // nessuno beve e nessuno offre
    // doped e avenged: doping e vendetta valgono una volta per corsa
    players: playerNames.map((name) => ({ name, pig: null, doped: false, avenged: false, drunk: 0, given: 0 })),
    pigs: drawPigs(pigCount, random).map((id) => ({ id, pos: 0, death: null, deathRound: null, state: null, lane: null, skin: null, mutant: false, zombie: false, star: false, plague: null, cured: false, granny: null })),
    round: 0,
    disaster: null, // catastrofe dell'ultimo giro
    nuked: false, // al massimo un'atomica per corsa
    rewound: false, // e al massimo un viaggio nel tempo
    history: [], // com'era la gara prima degli ultimi giri, per tornare indietro
    lateStruck: false, // già capitata la catastrofe del finale: si torna alla probabilità normale
    log: [], // cosa è successo ai maiali nell'ultimo giro: [{ pig, type }]
    runPos: [], // dove erano arrivati correndo, prima degli eventi
    queue: [], // finestre da mostrare, una alla volta
    winners: [],
  };
}

const patchAt = (list, index, patch) => list.map((item, i) => (i === index ? { ...item, ...patch } : item));

function drink(game, sips) {
  if (game.sober) return game;
  return { ...game, players: game.players.map((p, i) => ({ ...p, drunk: p.drunk + (sips[i] ?? 0) })) };
}

// Chi arriva su un maiale già scelto da altri lo trova già vestito
export const isTaken = (game, pig, player) => {
  const owners = ownersOf(game, pig);
  return owners.length > 0 && !owners.includes(player);
};

// I maiali che non ha più nessuno tornano quelli base
const undressStrays = (game) => ({ ...game, pigs: game.pigs.map((p, i) => (p.skin && isStray(game, i) ? { ...p, skin: null } : p)) });

// Online ognuno sceglie per sé, e può cambiare idea finché non hanno scelto tutti.
// skin: vedi skins.js, null è il maiale base
export function pickPig(game, pig, player = pickingPlayer(game), skin = null) {
  if (game.screen !== 'pick' || !game.players[player] || !game.pigs[pig]) return game;
  const next = undressStrays({
    ...game,
    players: patchAt(game.players, player, { pig }),
    pigs: isTaken(game, pig, player) ? game.pigs : patchAt(game.pigs, pig, { skin }),
  });
  return pickingPlayer(next) < 0 ? { ...next, screen: 'race' } : next;
}

export function undoPick(game) {
  const current = pickingPlayer(game);
  if (game.screen !== 'pick' || current < 1) return game;
  return undressStrays({ ...game, players: patchAt(game.players, current - 1, { pig: null }) });
}

const isStray = (game, pig) => ownersOf(game, pig).length === 0;
// Chi ha tagliato il traguardo
export const crossedBy = ({ finish }, pigs) => pigs.flatMap((p, i) => (isAlive(p) && p.pos >= finish ? [i] : []));

// Se arrivano in più nello stesso giro: prima i maiali scelti, poi chi è andato
// più lontano, poi chi era davanti prima del giro. Pari in tutto, vincono insieme.
function photoFinish(game, pigs) {
  const criteria = [(i) => (isStray(game, i) ? 0 : 1), (i) => pigs[i].pos, (i) => game.pigs[i].pos];
  return criteria.reduce((left, score) => {
    const best = Math.max(...left.map(score));
    return left.filter((i) => score(i) === best);
  }, crossedBy(game, pigs));
}

export const deadStrays = (game, log = game.log) => log.filter((l) => l.type === 'death' && isStray(game, l.pig)).map((l) => l.pig);

// Quando schiatta un randagio bevono tutti 1 sorso in suo onore, uno solo anche se sono di più
function honorStrays(game, log, sips) {
  if (deadStrays(game, log).length === 0) return;
  game.players.forEach((_, o) => { sips[o] = (sips[o] ?? 0) + 1; });
}

function drawEvent(roll, skip) {
  const options = Object.entries(EVENTS).filter(([type]) => !skip.includes(type));
  let left = roll * options.reduce((sum, [, weight]) => sum + weight, 0);
  return options.find(([, weight]) => (left -= weight) < 0)[0];
}

// Da ricordare prima di ogni giro. Dopo il viaggio nel tempo non serve più
const remember = (game) => (game.rewound
  ? []
  : [...(game.history ?? []), { pigs: game.pigs, picks: game.players.map((p) => p.pig) }].slice(-REWIND_ROUNDS));

const DEAD = { state: null, plague: null };

export function runRound(current, random = Math.random) {
  if (!canAct(current)) return current;
  let game = current;
  const round = game.round + 1;
  // La nonna che ha mollato si vede fino alla fine del giro
  const pigs = game.pigs.map((p) => ({ ...p, granny: p.granny && !p.granny.lost ? { ...p.granny } : null }));
  let log = [];

  const runPos = pigs.map((p) => p.pos);
  const pairs = []; // eventi con altri maiali, da risolvere quando si sa chi è ancora vivo
  const aliveCount = () => pigs.filter(isAlive).length;
  const canDie = (pig) => round > SAFE_ROUNDS && aliveCount() > 1 && !pig.star;
  const stride = (pig) => 1 + Math.floor(random() * 3) + (pig.mutant ? 1 : 0) - (pig.plague ? 1 : 0);
  const loseGranny = (pig) => { if (pig.granny) pig.granny = { ...pig.granny, lost: true }; };
  const kill = (pig, death) => { Object.assign(pig, { ...DEAD, death, deathRound: round }); loseGranny(pig); };

  const canCatch = (pig) => !pig.star && !pig.plague && !pig.cured;
  const infect = (pig) => { pig.plague = PLAGUE_ROUNDS; };
  const canChase = (pig) => round > SAFE_ROUNDS && !pig.star && !pig.granny;
  const chase = (pig) => { pig.granny = { pos: pig.pos - GRANNY_GAP, left: GRANNY_ROUNDS }; };

  // Nonna e peste vanno avanti a ogni giro. Restituisce cosa è successo, se è successo qualcosa
  const doom = (pig) => {
    const { granny } = pig;
    if (granny) {
      granny.pos += 2 + Math.floor(random() * 3);
      granny.left -= 1;
      const caught = granny.pos >= pig.pos;
      if (caught && canDie(pig)) {
        kill(pig, GRANNY_DEATH);
        return 'death';
      }
      if (caught || granny.left === 0) {
        loseGranny(pig);
        return 'escaped';
      }
    }
    if (pig.plague) {
      pig.plague -= 1;
      if (pig.plague === 0 && canDie(pig)) {
        kill(pig, PLAGUE_DEATH);
        return 'death';
      }
    }
    return null;
  };

  // Chi ha perso il maiale e può riceverne un altro
  const picks = game.players.map((p) => p.pig);
  const losers = () => picks.flatMap((pig, o) => (!isAlive(pigs[pig]) && pigs[pig].deathRound < round ? [o] : []));

  // Gli ospiti corrono per conto loro, ma gli succede quello che succede a chi li ospita
  const guests = pigs.flatMap((p, i) => (isAlive(p) && p.lane != null && isAlive(pigs[p.lane]) ? [{ pig: i, host: p.lane, wasStuck: ['police', 'joint'].includes(p.state) }] : []));
  const isGuest = (i) => guests.some((g) => g.pig === i);
  const isHost = (i) => pigs.some((p) => p.lane === i);

  pigs.forEach((pig, i) => {
    if (!isAlive(pig)) return;
    if (isGuest(i)) {
      const { wasStuck } = guests.find((g) => g.pig === i);
      pig.state = pig.state === 'joint' ? 'hungry' : null;
      if (!wasStuck) pig.pos += stride(pig);
      runPos[i] = pig.pos;
      if (pig.pos < game.finish && doom(pig) === 'death') log.push({ pig: i, type: 'death' });
      return;
    }
    const add = (type, more) => log.push({ pig: i, type, ...more });

    if (['police', 'joint'].includes(pig.state) && doom(pig) === 'death') {
      add('death');
      return;
    }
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

    pig.pos += stride(pig);
    runPos[i] = pig.pos;
    const hungry = pig.state === 'hungry';
    pig.state = null;
    if (pig.pos >= game.finish) return;
    const fate = doom(pig);
    if (fate) {
      add(fate);
      return;
    }
    if (hungry) {
      pig.pos += SHIFT;
      add('munchies');
      return;
    }
    if (random() >= EVENT_CHANCE) return;

    const lost = isStray(game, i) ? losers() : [];
    let type = drawEvent(random(), lost.length > 0 ? [] : ['reborn']);
    if (type === 'death' && !canDie(pig)) type = 'drink';
    if (game.sober && DRINK_EVENTS.includes(type)) return;
    if (PAIR_EVENTS.includes(type) && aliveCount() === 1) type = 'boost';
    if (type === 'lane' && isHost(i)) type = 'boost'; // ha già un ospite
    if (type === 'plague' && (!canCatch(pig) || aliveCount() === 1)) type = 'boost';
    if (type === 'granny' && (!canChase(pig) || aliveCount() === 1)) type = 'boost';

    if (type === 'death') kill(pig, RANDOM_DEATHS[Math.floor(random() * RANDOM_DEATHS.length)]);
    if (type === 'boost') pig.pos += SHIFT;
    if (type === 'bomb') pig.pos += BLAST;
    if (type === 'slip') pig.pos = Math.max(0, pig.pos - SHIFT);
    if (type === 'ufo') {
      const jump = 1 + Math.floor(random() * ufoRange(game.finish));
      pig.pos = Math.min(game.finish - 1, Math.max(0, pig.pos + (random() < 0.5 ? -jump : jump)));
    }
    if (type === 'mushroom') pig.pos = Math.max(0, pig.pos + Math.floor(random() * 7) - 3);
    if (type === 'star') pig.star = true;
    if (type === 'police' || type === 'joint') pig.state = type;
    if (type === 'plague') infect(pig);
    if (type === 'granny') chase(pig);
    if (type === 'slot') {
      const wins = game.sober ? ['up', 'down'] : ['up', 'down', 'beer'];
      const win = wins[Math.floor(random() * wins.length)];
      if (win === 'up') pig.pos += SLOT;
      if (win === 'down') pig.pos = Math.max(0, pig.pos - SLOT);
      add(type, { win });
      return;
    }
    if (type === 'reborn') {
      const player = lost[Math.floor(random() * lost.length)];
      picks[player] = i;
      add(type, { player });
      return;
    }
    if (PAIR_EVENTS.includes(type)) pairs.push({ pig: i, type });
    else add(type);
  });

  // Il compagno è un maiale vivo, non ancora arrivato e a cui non è successo altro
  for (const { pig, type } of pairs) {
    const free = pigs.flatMap((p, i) =>
      (i !== pig && !isGuest(i) && isAlive(p) && p.pos < game.finish && !log.some((l) => l.pig === i) && !pairs.some((o) => o.pig === i) ? [i] : []));
    if (type === 'lane') {
      // Una corsia ospita un solo maiale, e chi è ospite non ospita
      const lanes = pigs.flatMap((p, i) =>
        (i !== pig && isAlive(p) && p.pos < game.finish && p.lane == null && !isHost(i) ? [i] : []));
      if (lanes.length === 0 || isHost(pig)) continue;
      pigs[pig].lane = lanes[Math.floor(random() * lanes.length)];
      log.push({ pig, type });
      continue;
    }
    if (type === 'fart') {
      const near = free.filter((i) => Math.abs(pigs[i].pos - pigs[pig].pos) <= NEAR);
      pigs[pig].pos += 1;
      log.push({ pig, type });
      for (const i of near) {
        pigs[i].pos = Math.max(0, pigs[i].pos - SHIFT);
        log.push({ pig: i, type: 'stunk' });
      }
      continue;
    }
    if (type === 'magnet') {
      const ahead = pigs.filter((p) => isAlive(p) && p.pos > pigs[pig].pos && p.pos < game.finish).map((p) => p.pos);
      // Il primo non ha nessuno da raggiungere: per lui è un turbo
      pigs[pig].pos = ahead.length > 0 ? Math.min(...ahead) : pigs[pig].pos + SHIFT;
      log.push({ pig, type: ahead.length > 0 ? type : 'boost' });
      continue;
    }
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

  for (const { pig: i, host, wasStuck } of guests) {
    const pig = pigs[i];
    const { type, win } = log.find((l) => l.pig === host) ?? {};
    if (!type || pig.pos >= game.finish || !isAlive(pig) || ['escaped', 'reborn'].includes(type)) continue;
    if ((type === 'plague' && !canCatch(pig)) || (type === 'granny' && !canChase(pig))) continue;
    if (type === 'death' && canDie(pig)) {
      kill(pig, pigs[host].death);
      log.push({ pig: i, type, shared: true });
    } else if (['death', 'released', 'stoned'].includes(type)) {
      // Chi era fermo insieme riparte insieme, chi non può morire se la cava
      if (wasStuck) log.push({ pig: i, type: type === 'death' ? 'released' : type, shared: true });
    } else {
      pig.pos = Math.max(0, pig.pos + pigs[host].pos - runPos[host]);
      // Con UFO e portale non si taglia il traguardo
      if (['ufo', 'portal'].includes(type)) pig.pos = Math.min(game.finish - 1, pig.pos);
      pig.state = pigs[host].state;
      if (type === 'star') pig.star = true;
      if (type === 'plague') infect(pig);
      if (type === 'granny') chase(pig);
      log.push({ pig: i, type, shared: true, ...(win && { win }) });
    }
  }

  // Chi sparisce da una parte e ricompare dall'altra semina la nonna
  log.filter((l) => ['ufo', 'portal'].includes(l.type)).forEach((l) => loseGranny(pigs[l.pig]));

  // La peste passa a chi è vicino, se in questo giro non gli è successo altro
  const sick = pigs.filter((p) => isAlive(p) && p.plague && p.plague < PLAGUE_ROUNDS);
  pigs.forEach((pig, i) => {
    if (!isAlive(pig) || !canCatch(pig) || pig.pos >= game.finish || log.some((l) => l.pig === i)) return;
    if (!sick.some((s) => Math.abs(s.pos - pig.pos) <= 1) || random() >= CONTAGION) return;
    infect(pig);
    log.push({ pig: i, type: 'plague' });
  });

  game = { ...game, players: game.players.map((p, o) => (p.pig === picks[o] ? p : { ...p, pig: picks[o] })) };

  // I randagi non bevono e non offrono: a loro quegli eventi non capitano
  log = log.filter((l) => !isStray(game, l.pig) || !['drink', 'give'].includes(l.type));

  const queue = [];
  const everyone = game.players.map((_, i) => i);
  const penalties = {}; // sorsi per chi ha perso il maiale
  const sips = {}; // sorsi degli eventi "bevi"
  const gifts = [];

  for (const { pig, type, shared, win, player } of log) {
    const owners = ownersOf(game, pig);
    if (type === 'death') {
      queue.push({ type: 'death', pig });
      owners.forEach((o) => { penalties[o] = DEATH_SIPS; });
    } else if (type === 'bomb' || type === 'love' || type === 'beaten') {
      owners.forEach((o) => { sips[o] = (sips[o] ?? 0) + 1; });
    } else if (type === 'drink') {
      owners.forEach((o) => { sips[o] = (sips[o] ?? 0) + 1; });
    } else if (type === 'reborn') {
      queue.push({ type, pig, player });
    } else if (win === 'beer' && !shared) {
      everyone.forEach((o) => { sips[o] = (sips[o] ?? 0) + 1; });
    } else if (type === 'toast' && !shared) {
      game.players.forEach((p, o) => { if (isAlive(pigs[p.pig])) sips[o] = (sips[o] ?? 0) + 1; });
    } else if (type === 'give') {
      owners.forEach((o) => gifts.push({ type: 'give', from: o, left: 1 }));
    }
  }
  honorStrays(game, log, sips);
  if (!game.sober && Object.keys(sips).length > 0) queue.push({ type: 'drink', sips });
  queue.push(...gifts);

  const winners = photoFinish(game, pigs);
  let next = drink(drink({ ...game, pigs, round, log, runPos, winners, disaster: null, history: remember(current) }, penalties), sips);

  if (winners.length > 0) {
    const champions = winners.flatMap((pig) => ownersOf(game, pig));
    if (champions.length > 0) {
      if (!game.sober) queue.push(...champions.map((from) => ({ type: 'give', from, left: WIN_SIPS, win: true })));
    } else {
      const all = Object.fromEntries(everyone.map((i) => [i, 1]));
      queue.push({ type: 'strayWin' });
      next = drink(next, all);
    }
  }
  // Senza sorsi da assegnare può non restare nessuna finestra prima della classifica
  return { ...next, queue, screen: queue.length === 0 && winners.length > 0 ? 'over' : next.screen };
}

function shuffle(list, random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Fin dove arrivano i lupi: il terzo di coda del gruppo, e almeno gli ultimi due
function wolvesReach(positions) {
  const sorted = [...positions].sort((a, b) => a - b);
  return Math.max(sorted[0] + (sorted.at(-1) - sorted[0]) / 3, sorted[1]);
}

// Chi muore in una catastrofe. Gli immortali mai, e almeno un maiale si salva sempre
function victimsOf({ pigs }, kind, random) {
  const alive = pigs.flatMap((p, i) => (isAlive(p) ? [i] : []));
  const mortal = alive.filter((i) => !pigs[i].star);
  if (alive.length < 2 || mortal.length === 0) return [];
  const pick = (list) => list[Math.floor(random() * list.length)];
  const all = alive.map((i) => pigs[i].pos);
  const first = Math.max(...all);
  const last = Math.min(...all);
  const third = (first - last) / 3;

  if (kind === 'dragon' && first > last) return mortal.filter((i) => pigs[i].pos >= first - third);
  if (kind === 'snap') return shuffle(mortal, random).slice(0, Math.floor(alive.length / 2));

  let victims = [];
  if (kind === 'wolves') victims = mortal.filter((i) => pigs[i].pos <= wolvesReach(all));
  if (kind === 'meteor') {
    const target = pick(mortal);
    victims = [target, ...mortal.filter((i) => i !== target && Math.abs(pigs[i].pos - pigs[target].pos) <= NEAR)];
  }
  if (kind === 'nuke') {
    victims = mortal.filter(() => random() < NUKE_KILLS);
    if (victims.length === 0) victims = [pick(mortal)];
  }
  if (victims.length === alive.length) {
    // Non si salva il bersaglio del meteorite, e coi lupi si salva solo chi è in testa
    let candidates = victims;
    if (kind === 'meteor') candidates = victims.slice(1);
    if (kind === 'wolves') candidates = victims.filter((i) => pigs[i].pos === first);
    const lucky = pick(candidates);
    victims = victims.filter((i) => i !== lucky);
  }
  return victims;
}

// I giocatori col maiale vivo se li scambiano: nessuno tiene il suo, a meno che
// più di metà non abbia scelto lo stesso
function swapPicks({ players, pigs }, random) {
  const picks = players.map((p) => p.pig);
  const inGame = shuffle(picks.flatMap((pig, o) => (isAlive(pigs[pig]) ? [o] : [])), random);
  const groups = [...new Set(inGame.map((o) => picks[o]))].map((pig) => inGame.filter((o) => picks[o] === pig));
  const inOrder = groups.flat();
  const shift = Math.max(...groups.map((g) => g.length));
  const next = [...picks];
  inOrder.forEach((o, k) => { next[o] = picks[inOrder[(k + shift) % inOrder.length]]; });
  return next;
}

export function runDisaster(game, kind, random = Math.random) {
  if (!canAct(game)) return game;
  const round = game.round + 1;
  let pigs = game.pigs.map((p) => ({ ...p }));
  let picks = game.players.map((p) => p.pig);
  const alive = pigs.flatMap((p, i) => (isAlive(p) ? [i] : []));
  const dead = pigs.flatMap((p, i) => (isAlive(p) ? [] : [i]));
  const log = [];
  const sips = {};

  if (kind in DISASTER_DEATHS) {
    const victims = victimsOf(game, kind, random);
    for (const i of victims) {
      Object.assign(pigs[i], { ...DEAD, granny: null, death: DISASTER_DEATHS[kind], deathRound: round });
      log.push({ pig: i, type: 'death' });
      ownersOf(game, i).forEach((o) => { sips[o] = DEATH_SIPS; });
    }
    if (kind === 'nuke') {
      for (const i of alive.filter((a) => !victims.includes(a))) {
        pigs[i].mutant = true;
        log.push({ pig: i, type: 'mutant' });
      }
    }
  }
  honorStrays(game, log, sips);
  if (kind === 'tornado') {
    const spots = shuffle(alive.map((i) => pigs[i].pos), random);
    alive.forEach((i, k) => {
      pigs[i].pos = spots[k];
      log.push({ pig: i, type: kind });
    });
  }
  if (kind === 'blackhole') {
    const middle = Math.round(alive.reduce((sum, i) => sum + pigs[i].pos, 0) / alive.length);
    for (const i of alive) {
      pigs[i].pos = middle;
      log.push({ pig: i, type: kind });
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
    for (const i of dead) {
      Object.assign(pigs[i], { death: null, deathRound: null, zombie: true, granny: null });
      log.push({ pig: i, type: 'zombie' });
    }
  }
  if (kind === 'flip') {
    const all = alive.map((i) => pigs[i].pos);
    const sum = Math.max(...all) + Math.min(...all);
    for (const i of alive) {
      pigs[i].pos = sum - pigs[i].pos;
      log.push({ pig: i, type: 'flipped' });
    }
  }
  if (kind === 'swap') {
    picks = swapPicks(game, random);
    new Set(picks.filter((pig, o) => pig !== game.players[o].pig)).forEach((pig) => log.push({ pig, type: 'swapped' }));
  }
  // La nonna finisce dove finisce il maiale che insegue
  pigs.forEach((p, i) => { if (p.granny) p.granny = { ...p.granny, pos: p.granny.pos + p.pos - game.pigs[i].pos }; });
  if (kind === 'rewind') {
    const [past] = game.history;
    pigs = past.pigs.map((p) => ({ ...p }));
    picks = past.picks;
    pigs.forEach((p, i) => {
      const rose = isAlive(p) && !isAlive(game.pigs[i]);
      if (isAlive(p) || isAlive(game.pigs[i])) log.push({ pig: i, type: 'rewind', ...(rose && { rose }) });
    });
  }

  const next = drink(game, sips);
  return {
    ...next,
    players: next.players.map((p, o) => (p.pig === picks[o] ? p : { ...p, pig: picks[o] })),
    history: kind === 'rewind' ? [] : remember(game),
    rewound: game.rewound || kind === 'rewind',
    pigs,
    round,
    log,
    runPos: game.pigs.map((p) => p.pos),
    disaster: kind,
    nuked: game.nuked || kind === 'nuke',
    queue: [{ type: 'disaster', kind, sips: game.sober ? {} : sips }],
  };
}

// Le catastrofi che adesso avrebbero effetto, ognuna ripetuta secondo il suo peso
function possibleDisasters({ players, pigs, nuked, rewound, history = [] }) {
  const alive = pigs.filter(isAlive);
  const mortal = alive.filter((p) => !p.star);
  const all = alive.map((p) => p.pos);
  const first = Math.max(...all);
  const last = Math.min(...all);
  const third = (first - last) / 3;
  const spread = first > last;
  const deadly = alive.length > 1 && mortal.length > 0;
  const possible = {
    tsunami: true,
    flip: spread,
    zombie: alive.length < pigs.length,
    nuke: deadly && !nuked,
    meteor: deadly,
    wolves: spread && mortal.some((p) => p.pos <= wolvesReach(all)),
    dragon: spread && mortal.some((p) => p.pos >= first - third),
    snap: deadly,
    tornado: spread,
    blackhole: spread,
    swap: new Set(players.map((p) => p.pig).filter((pig) => isAlive(pigs[pig]))).size > 1,
    rewind: !rewound && history.length === REWIND_ROUNDS,
  };
  return Object.keys(possible).flatMap((kind) => (possible[kind] ? Array(DISASTER_WEIGHTS[kind]).fill(kind) : []));
}

// Catastrofi più frequenti nel finale, fino alla prima che capita
function isLate({ pigs, finish, lateStruck }) {
  const alive = pigs.filter(isAlive);
  return !lateStruck && alive.filter((p) => p.pos > finish / 2).length > alive.length / 2;
}

function disasterChance(game) {
  if (game.round < SAFE_ROUNDS) return 0;
  return isLate(game) ? LATE_DISASTER_CHANCE : DISASTER_CHANCE;
}

// Un giro: quasi sempre si corre, ogni tanto succede una catastrofe
export function playRound(game, random = Math.random) {
  if (!canAct(game)) return game;
  if (random() < disasterChance(game)) {
    const kinds = possibleDisasters(game);
    const next = runDisaster(game, kinds[Math.floor(random() * kinds.length)], random);
    return isLate(game) ? { ...next, lateStruck: true } : next;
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

export const canCure = (game, player) => canAct(game) && !!game.pigs[game.players[player].pig].plague;

export const hasPower = (game, player) => canDope(game, player) || canAvenge(game, player);

// La medicina la beve chi lo ha scelto. Da astemi il maiale perde tempo in farmacia
export function cure(game, player) {
  if (!canCure(game, player)) return game;
  const { pig } = game.players[player];
  const { pos } = game.pigs[pig];
  return {
    ...drink(game, { [player]: CURE_SIPS }),
    pigs: patchAt(game.pigs, pig, { plague: null, cured: true, pos: game.sober ? Math.max(0, pos - CURE_SIPS) : pos }),
    log: [{ pig, type: 'cure' }],
  };
}

// Un sorso e il maiale scatta, ma il traguardo si taglia solo correndo
export function dope(game, player) {
  if (!canDope(game, player)) return game;
  const { pig } = game.players[player];
  const pos = Math.min(game.finish - 1, game.pigs[pig].pos + SHIFT);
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
export function placeValue(game, { pig }) {
  const { pos, deathRound } = game.pigs[pig];
  if (game.winners.includes(pig)) return 10000;
  return deathRound === null ? 1000 + pos : deathRound;
}
export const ranking = (game) => [...game.players].sort((a, b) => placeValue(game, b) - placeValue(game, a));
