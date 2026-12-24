// Regole di Signor Personaggio, senza grafica. Ogni funzione restituisce una nuova partita.
import { shuffle } from '../../../utils/players';
import { COLORS, IDEAS, MAX_LENGTH, MAX_PLAYERS, MAX_QUESTION } from '../constants';

export const NO_SIPS = 1; // a ogni "no"
export const LAST_SIPS = 3; // chi resta ultimo
export const GIVE_UP_SIPS = 3; // chi si arrende

const patchAt = (list, index, patch) => list.map((item, i) => (i === index ? { ...item, ...patch } : item));
const drink = (game, player, sips) => (game.sober ? game : {
  ...game, players: patchAt(game.players, player, { drunk: game.players[player].drunk + sips }),
});

// I giocatori sono in cerchio: ognuno pensa il personaggio di chi viene prima
// di lui, e nel gioco è lui a rispondergli
export const targetOf = ({ players }, author) => (author - 1 + players.length) % players.length;
const isPlaying = (player) => player.end === null;

/** Chi risponde: l'autore del personaggio o, se non c'è, il primo dopo di lui */
export function answererOf({ players, turn }, isHere = () => true) {
  const others = players.slice(1).map((_, i) => (turn + 1 + i) % players.length);
  return others.find((i) => isHere(players[i].name)) ?? others[0];
}

/**
 * character: il personaggio da indovinare; ready: ha già scritto quello di un altro;
 * end: null finché gioca, poi { type: 'guessed' | 'gaveUp' | 'last', order }
 */
export function newGame(playerNames, sober = false) {
  return {
    screen: 'write',
    sober, // un no fa solo passare il turno
    playerNames,
    players: shuffle(playerNames.slice(0, MAX_PLAYERS)).map((name, i) => ({
      name, color: COLORS[i], character: '', ready: false, questions: 0, drunk: 0, end: null,
    })),
    turn: 0,
    question: '', // online si può anche scrivere
    log: [], // le domande scritte: { player, text, reply }
    last: null, // ultima risposta: { player, reply }
    popup: null, // chi ha appena finito
  };
}

export const nextWriter = (game) => game.players.findIndex((p) => !p.ready);

export function write(game, author, text) {
  const character = String(text ?? '').trim().slice(0, MAX_LENGTH);
  if (game.screen !== 'write' || !game.players[author] || !character) return game;
  const players = patchAt(patchAt(game.players, targetOf(game, author), { character }), author, { ready: true });
  return { ...game, players, screen: players.every((p) => p.ready) ? 'play' : 'write' };
}

// Al posto di chi si è scollegato
export function writeRandom(game, author) {
  const used = game.players.map((p) => p.character);
  return write(game, author, shuffle(IDEAS.filter((idea) => !used.includes(idea)))[0]);
}

const canPlay = (game) => game.screen === 'play' && !game.popup;

function passTurn(game) {
  const { players } = game;
  let turn = game.turn;
  do turn = (turn + 1) % players.length; while (!isPlaying(players[turn]));
  return { ...game, turn, question: '' };
}

// Un giocatore ha finito. Rimasto uno solo, la partita è chiusa
function finish(game, type) {
  const order = game.players.filter((p) => !isPlaying(p)).length;
  let next = { ...game, players: patchAt(game.players, game.turn, { end: { type, order } }) };
  const left = next.players.flatMap((p, i) => (isPlaying(p) ? [i] : []));
  if (left.length > 1) return passTurn({ ...next, last: null, popup: { player: game.turn } });
  // Se si sono arresi tutti gli altri ha vinto lui, e non beve
  if (next.players.some((p) => p.end?.type === 'guessed')) next = drink(next, left[0], LAST_SIPS);
  return { ...next, question: '', screen: 'over', players: patchAt(next.players, left[0], { end: { type: 'last', order: order + 1 } }) };
}

export function ask(game, text) {
  const question = String(text ?? '').trim().slice(0, MAX_QUESTION);
  return canPlay(game) && question ? { ...game, question } : game;
}

// reply: 'yes' continua, 'no' beve e passa, 'guessed' ha detto il nome giusto
export function answer(game, reply) {
  if (!canPlay(game)) return game;
  const { turn: player, question } = game;
  const next = {
    ...game,
    players: patchAt(game.players, player, { questions: game.players[player].questions + 1 }),
    log: question ? [...game.log, { player, text: question, reply }] : game.log,
    question: '',
    last: { player, reply },
  };
  if (reply === 'yes') return next;
  if (reply === 'no') return passTurn(drink(next, player, NO_SIPS));
  return reply === 'guessed' ? finish(next, 'guessed') : game;
}

export const giveUp = (game) => (canPlay(game) ? finish(drink(game, game.turn, GIVE_UP_SIPS), 'gaveUp') : game);
export const skip = (game) => (canPlay(game) ? { ...passTurn(game), last: null } : game);
export const closePopup = (game) => ({ ...game, popup: null });

// ── Chi sa cosa ──
const isRevealed = (game, player) => game.screen === 'over' || !isPlaying(player);

/** I personaggi che quel nome può vedere: tutti tranne il suo, null se è segreto */
export function knownBy(game, name) {
  const me = game.players.findIndex((p) => p.name === name);
  return game.players.map((p, i) => {
    const allowed = game.screen === 'write' ? me >= 0 && i === targetOf(game, me) : i !== me || isRevealed(game, p);
    return (allowed && p.character) || null;
  });
}

/** Ciò che arriva a tutti i telefoni: mai un personaggio ancora da indovinare */
export const publicGame = (game) => (game.players
  ? { ...game, players: game.players.map((p) => (isRevealed(game, p) ? p : { ...p, character: '' })) }
  : game);

// Chi ha indovinato dal primo all'ultimo, chi è rimasto, poi gli arresi: chi ha resistito di più sta davanti
export const placeValue = ({ end: { type, order } }) => ({ guessed: 1000 - order, last: 500, gaveUp: order })[type];
export const ranking = (game) => [...game.players].sort((a, b) => placeValue(b) - placeValue(a));
