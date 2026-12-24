// Regole di Signor Quest, senza grafica. Ogni funzione restituisce una nuova partita.
import { shuffle } from '../../../utils/players';
import { COLORS, DEFAULT_END, DEFAULT_HAND, END_OPTS, MAX_PLAYERS } from '../constants';
import { questsFor } from '../quests';

export const WRONG_SIPS = 1; // chi accusa a torto
export const SKIP_SIPS = 1; // chi cambia missione
export const WIN_SIPS = 5; // che distribuisce chi vince
export const LAST_SIPS = 3; // che beve l'ultimo
export const ACCUSE_WAIT_MS = 10 * 60_000; // prima di riaccusare la stessa persona

const patchAt = (list, index, patch) => list.map((item, i) => (i === index ? { ...item, ...patch } : item));
const add = (game, player, sums) => ({
  ...game,
  players: patchAt(game.players, player, Object.fromEntries(Object.entries(sums).map(([k, n]) => [k, game.players[player][k] + n]))),
});

const drink = (game, player, sips) => (game.sober ? game : add(game, player, { drunk: sips }));
// Chi sbaglia beve o, da astemi, perde un punto se ne ha
const punish = (game, player, sips) => {
  if (!game.sober) return drink(game, player, sips);
  return add(game, player, { points: game.players[player].points > 0 ? -1 : 0 });
};
// Sorsi da distribuire: da astemi restano i punti
const gifts = (game, list) => (game.sober ? [] : list);

export const endOf = (game) => END_OPTS.find((o) => o.v === game.end) ?? END_OPTS.find((o) => o.v === DEFAULT_END);
// Si può agire solo quando non c'è niente da leggere o da bere
// (online: solo quando non ha lui qualcosa in sospeso, gli altri non lo bloccano)
const isAbout = (trial, player) => trial.player === player || trial.by === player;
export const isBusy = (game, player) =>
  game.queue.some((q) => q.from === player) || game.trials.some((t) => isAbout(t, player));
export const canAct = (game, player) => game.screen === 'play' && (game.remote
  ? !game.ending && !isBusy(game, player)
  : game.queue.length === 0 && game.toRead.length === 0);
export const isTimeUp = (game, now) => game.endsAt !== null && now >= game.endsAt;

// Online: avvisi che compaiono su tutti i telefoni, sopra a qualsiasi gioco
const NEWS_KEPT = 20;
const say = (game, item) => (game.remote
  ? { ...game, news: [...game.news, { ...item, id: game.newsCount }].slice(-NEWS_KEPT), newsCount: game.newsCount + 1 }
  : game);

// Nuova missione per un giocatore, al posto di quella in `slot`. È di un livello che non
// ha già in mano, così può sempre scegliere quanto rischiare. Finite quelle dei livelli
// che servono si rimescolano, tranne quelle in corso
function deal(game, player, slot) {
  const { quests } = game.players[player];
  const levels = quests.filter((_, i) => i !== slot).map((q) => q.level);
  const fits = (q) => !levels.includes(q.level);
  let { deck } = game;
  if (!deck.some(fits)) {
    const held = game.players.flatMap((p) => p.quests.map((q) => q.source));
    const all = [...questsFor(game.sober), ...game.customQuests];
    deck = [...deck, ...shuffle(all.filter((q) => fits(q) && !held.includes(q.text)))];
  }
  const drawn = deck.find(fits) ?? deck[0];
  const { text, level } = drawn;
  const others = game.players.filter((_, i) => i !== player).map((p) => p.name);
  const quest = { source: text, text: text.replaceAll('{nome}', shuffle(others)[0]), level };
  const hand = [...quests];
  hand[slot] = quest;
  return {
    ...game,
    deck: deck.filter((q) => q !== drawn),
    players: patchAt(game.players, player, { quests: hand, fresh: slot }),
    toRead: game.remote ? [] : [...game.toRead.filter((i) => i !== player), player], // online ognuno le legge sul suo telefono
  };
}

// Riempie la mano. fresh: la missione appena cambiata, qui nessuna in particolare
function dealHand(game, player) {
  let next = game;
  for (let slot = game.players[player].quests.length; slot < game.hand; slot++) next = deal(next, player, slot);
  return { ...next, players: patchAt(next.players, player, { fresh: null }) };
}

const newPlayer = (name, i) => ({ name, color: COLORS[i % COLORS.length], quests: [], fresh: null, points: 0, drunk: 0, given: 0, done: 0 });

export function newGame({ playerNames, end, hand = DEFAULT_HAND, customQuests = [], remote = false, sober = false }, now) {
  const { minutes } = endOf({ end });
  let game = {
    screen: 'play',
    remote, // ognuno col suo telefono
    sober, // si gioca solo per i punti
    playerNames,
    end,
    hand, // quante missioni ha ognuno
    customQuests,
    endsAt: minutes ? now + minutes * 60_000 : null,
    players: playerNames.map(newPlayer),
    deck: shuffle([...questsFor(sober), ...customQuests]),
    toRead: [], // chi deve ancora leggere le sue missioni, col telefono in mano
    queue: [], // finestre da mostrare, una alla volta
    // [{ player, quests, outcome: 'done' | 'rejected' | 'caught' | 'wrong' | 'skipped', by, guess }]
    // quests è una sola, tranne che per 'wrong': tutte quelle che aveva chi è stato accusato a torto
    history: [],
    accusedAt: {}, // 'chi-accusato' -> quando ha sbagliato ad accusarlo
    // Online, in attesa di risposta: { type: 'reveal', player, slot, quest, votes } o { type: 'accuse', by, player, guess }
    trials: [],
    news: [],
    newsCount: 0,
    ending: false, // chiuse le finestre, si passa alla classifica
  };
  playerNames.forEach((_, i) => { game = dealHand(game, i); });
  return game;
}

/** Le partite salvate quando la missione era sempre una sola */
export function upgrade(saved) {
  if (!saved?.players || saved.hand) return saved;
  return {
    ...saved,
    hand: 1,
    trials: [], // chi aspettava una risposta la richiede
    players: saved.players.map(({ quest, ...p }) => ({ ...p, quests: quest ? [quest] : [], fresh: null })),
    history: saved.history.map(({ quest, ...h }) => ({ ...h, quests: [quest] })),
  };
}

// text: online, la missione che si vedeva sul telefono. Se intanto è cambiata la mossa non vale
const has = (game, player, slot, text) => {
  const quest = game.players[player]?.quests[slot];
  return !!quest && (text === undefined || text === quest.text);
};
const log = (game, player, quests, outcome, by, guess) => ({
  ...game,
  history: [...game.history, { player, quests, outcome, ...(by !== undefined && { by }), ...(guess && { guess }) }],
});

// Il giocatore ha letto le missioni e nascosto il telefono
export const markRead = (game) => ({
  ...game, toRead: game.toRead.slice(1), players: patchAt(game.players, game.toRead[0], { fresh: null }),
});
// Rilegge le sue missioni
export const review = (game, player) => (canAct(game) ? { ...game, toRead: [player] } : game);

// Chi sta vincendo e chi è ultimo. A pari punti sono tutti in testa e nessuno è ultimo
export function standings({ players }) {
  const points = players.map((p) => p.points);
  const best = Math.max(...points);
  const worst = Math.min(...points);
  const at = (value) => players.flatMap((p, i) => (p.points === value ? [i] : []));
  return { winners: best > 0 ? at(best) : [], last: worst < best ? at(worst) : [] };
}

export function finish(game) {
  if (game.screen !== 'play' || game.ending) return game;
  const { winners, last } = standings(game);
  let next = { ...game, ending: true, toRead: [], trials: [] };
  last.forEach((i) => { next = drink(next, i, LAST_SIPS); });
  next.queue = [
    ...game.queue,
    ...gifts(game, winners.map((from) => ({ type: 'give', from, left: WIN_SIPS, win: true }))),
    ...gifts(game, last.length > 0 && !game.remote ? [{ type: 'last', players: last }] : []),
  ];
  next = say(next, { type: 'end', players: last });
  return next.queue.length > 0 ? next : { ...next, screen: 'over' };
}

// Dopo aver segnato punti: o la partita finisce, o serve una nuova missione
function proceed(game, player, slot) {
  const { points } = endOf(game);
  if (points && game.players.some((p) => p.points >= points)) {
    return finish({ ...game, players: patchAt(game.players, player, { quests: game.players[player].quests.filter((_, i) => i !== slot) }) });
  }
  return deal(game, player, slot);
}

// Missione rivelata a tutti: se il gruppo non la accetta si cambia senza premio
export function complete(game, player, slot, accepted) {
  return canAct(game, player) && has(game, player, slot) ? settleReveal(game, player, slot, accepted) : game;
}

function settleReveal(game, player, slot, accepted) {
  const quest = game.players[player].quests[slot];
  const told = log(say(game, { type: accepted ? 'done' : 'rejected', player, quest }), player, [quest], accepted ? 'done' : 'rejected');
  if (!accepted) return deal(told, player, slot);
  const { level } = quest;
  const next = add(told, player, { points: level, done: 1 });
  return proceed({ ...next, queue: [...game.queue, ...gifts(game, [{ type: 'give', from: player, left: level }])] }, player, slot);
}

export const accuseWait = (game, by, player, now) =>
  Math.max(0, (game.accusedAt[`${by}-${player}`] ?? -Infinity) + ACCUSE_WAIT_MS - now);

const canAccuse = (game, by, player, now) =>
  canAct(game, by) && by !== player && !!game.players[by] && !!game.players[player] && accuseWait(game, by, player, now) === 0;

// found: quale missione è stata scoperta, null se l'accusa è sbagliata
export function accuse(game, by, player, found, now) {
  if (!canAccuse(game, by, player, now)) return game;
  return settleAccuse(game, { by, player }, found, now);
}

function settleAccuse(before, { by, player, guess }, found, now) {
  const right = found !== null;
  if (right && !has(before, player, found)) return before;
  const { quests } = before.players[player];
  const quest = quests[found];
  // Le missioni di chi è accusato a torto restano segrete
  const game = say(before, right ? { type: 'caught', by, player, quest } : { type: 'wrong', by, player });
  const popup = (item) => (game.remote ? game.queue : [item]);
  if (!right) {
    const next = punish(log(game, player, quests, 'wrong', by, guess), by, WRONG_SIPS);
    return { ...next, accusedAt: { ...game.accusedAt, [`${by}-${player}`]: now }, queue: popup({ type: 'wrong', by, player }) };
  }
  const next = add(drink(log(game, player, [quest], 'caught', by, guess), player, quest.level), by, { points: 1 });
  return proceed({ ...next, queue: popup({ type: 'caught', by, player, quest }) }, player, found);
}

// Cambia una missione, scelta da lui
export function skip(game, player, slot, text) {
  if (!canAct(game, player) || !has(game, player, slot, text)) return game;
  const told = log(say(game, { type: 'skipped', player }), player, [game.players[player].quests[slot]], 'skipped');
  return deal(punish(told, player, SKIP_SIPS), player, slot);
}

function popQueue(game, at = 0) {
  const queue = game.queue.filter((_, i) => i !== at);
  return { ...game, queue, screen: game.ending && queue.length === 0 ? 'over' : game.screen };
}

// Chiude una finestra che non chiede scelte
export const closePopup = (game) => (game.queue.length > 0 && game.queue[0].type !== 'give' ? popQueue(game) : game);

// Online possono distribuire in più di uno insieme: conta chi è `from`
export function giveSip(game, to, from = game.queue[0]?.from) {
  const at = game.queue.findIndex((q) => q.type === 'give' && q.from === from);
  const popup = game.queue[at];
  if (popup?.type !== 'give' || to === popup.from || !game.players[to]) return game;
  const next = add(add(say(game, { type: 'sip', player: to, by: from }), to, { drunk: 1 }), popup.from, { given: 1 });
  if (popup.left === 1) return popQueue(next, at);
  return { ...next, queue: patchAt(game.queue, at, { left: popup.left - 1 }) };
}

// ── Solo online ────────────────────────────────────────────

const withoutTrial = (game, trial) => ({ ...game, trials: game.trials.filter((t) => t !== trial) });

// Il giocatore mostra a tutti una missione e chiede se vale
export function reveal(game, player, slot, text) {
  if (!game.remote || !canAct(game, player) || !has(game, player, slot, text)) return game;
  return { ...game, trials: [...game.trials, { type: 'reveal', player, slot, quest: game.players[player].quests[slot], votes: {} }] };
}

// Decide la maggioranza di chi è collegato; in parità vince chi ha la missione
export function vote(game, voter, player, ok, present = [], text) {
  const trial = game.trials.find((t) => t.type === 'reveal' && t.player === player);
  if (!trial || voter === player || !game.players[voter] || (text !== undefined && text !== trial.quest.text)) return game;
  const votes = { ...trial.votes, [voter]: !!ok };
  const voters = new Set([...present, ...Object.keys(votes).map(Number)]);
  voters.delete(player);
  const yes = Object.values(votes).filter(Boolean).length;
  const no = Object.values(votes).length - yes;
  if (yes * 2 >= voters.size) return settleReveal(withoutTrial(game, trial), player, trial.slot, true);
  if (no * 2 > voters.size) return settleReveal(withoutTrial(game, trial), player, trial.slot, false);
  return { ...game, trials: game.trials.map((t) => (t === trial ? { ...t, votes } : t)) };
}

const MAX_GUESS = 140;
export const isAccused = (game, player) => game.trials.some((t) => t.player === player);

// Accusa scritta: l'accusato risponde dal suo telefono con judge()
export function startAccuse(game, by, player, guess, now) {
  const text = typeof guess === 'string' ? guess.trim().slice(0, MAX_GUESS) : '';
  if (!game.remote || !text || !canAccuse(game, by, player, now) || isAccused(game, player)) return game;
  return { ...game, trials: [...game.trials, { type: 'accuse', by, player, guess: text }] };
}

export function judge(game, player, found, now) {
  const trial = game.trials.find((t) => t.type === 'accuse' && t.player === player);
  if (!trial || (found !== null && !has(game, player, found))) return game;
  return settleAccuse(withoutTrial(game, trial), trial, found, now);
}

// Ritira la propria accusa o la missione mostrata, se nessuno risponde
export function withdraw(game, player) {
  return { ...game, trials: game.trials.filter((t) => (t.type === 'accuse' ? t.by : t.player) !== player) };
}

// Chi arriva a serata iniziata
export function join(game, name) {
  if (!game.remote || game.screen !== 'play' || game.ending || game.players.length >= MAX_PLAYERS) return game;
  if (game.players.some((p) => p.name === name)) return game;
  const players = [...game.players, newPlayer(name, game.players.length)];
  return say(dealHand({ ...game, players, playerNames: players.map((p) => p.name) }, players.length - 1), { type: 'join', player: players.length - 1 });
}

// Quello che possono vedere tutti: niente missioni in corso fino alla fine
export function publicGame(game) {
  if (!game.players) return game;
  const over = game.screen === 'over';
  return {
    ...game,
    deck: [],
    customQuests: [],
    history: over ? game.history : [],
    players: over ? game.players : game.players.map((p) => ({ ...p, quests: [] })),
  };
}

export const ranking = (game) => [...game.players].sort((a, b) => b.points - a.points || b.done - a.done);
