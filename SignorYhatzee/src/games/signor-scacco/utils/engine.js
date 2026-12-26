import * as chess from './chess';
import * as dama from './dama';

export { other } from './chess';

export const KINDS = { chess, dama };

// Sorsi per chi perde il pezzo
export const PIECE_SIPS = { P: 1, N: 2, B: 2, R: 3, Q: 4, M: 1, D: 2 };
export const CHECK_SIPS = 1;
export const CHECKS_PER_DRINK = 2; // si beve ogni 2 scacchi subiti
export const CASTLE_SIPS = 1;
export const EN_PASSANT_SIPS = 1; // in più, oltre al pedone
export const PROMOTION_SIPS = 2;
export const LOSE_SIPS = 5;
export const DRAW_SIPS = 2;
export const REFUSED_SIPS = 1;
export const RETHINK_SIPS = 2;

export const SETUP = { screen: 'setup', kind: 'chess', playerNames: ['', ''], white: 'random' };

const rulesOf = (game) => KINDS[game.kind];
export const sideOf = (game, player) => (player === game.whitePlayer ? 'w' : 'b');
export const playerOf = (game, side) => (side === 'w' ? game.whitePlayer : 1 - game.whitePlayer);
export const currentPlayer = (game) => playerOf(game, game.position.turn);
export const movesOf = (game) => (isOpen(game) ? rulesOf(game).legalMoves(game.position) : []);
export const isChecked = (game) => rulesOf(game).inCheck(game.position, game.position.turn);

/** Si può muovere: la partita non è finita e non c'è una patta da decidere */
export const isOpen = (game) => game.screen === 'game' && !game.result && game.offer === null;

/** white: di chi sono i bianchi, 0, 1 o 'random' */
export function newGame({ kind, playerNames, white, sober = false }, random = Math.random) {
  const players = playerNames.slice(0, 2);
  return {
    screen: 'game',
    kind,
    playerNames: players,
    white,
    sober,
    players,
    whitePlayer: white === 'random' ? Math.floor(random() * 2) : white,
    position: KINDS[kind].start(),
    drunk: [0, 0],
    taken: [[], []], // i pezzi che ha mangiato ciascuno
    checks: [0, 0], // scacchi subiti da ciascuno
    last: null, // ultima mossa: { from, path }
    event: null, // cosa è appena successo, vedi texts.js
    count: 0, // cambia a ogni novità
    before: null, // com'era prima dell'ultima mossa, per ripensarci
    rethought: [false, false], // ripensarci vale una volta a testa
    offer: null, // chi ha chiesto la patta
    result: null, // { winner: giocatore o null, reason }
  };
}

// Si scambiano i colori
export const rematch = (game) => newGame({ ...game, white: 1 - game.whitePlayer });

const sipsFor = (player, sips) => (player === 0 ? [sips, 0] : [0, sips]);

// Segna cosa è successo e chi beve; da astemi non beve nessuno
function happen(game, event, sips = [0, 0]) {
  const real = game.sober ? [0, 0] : sips;
  return { ...game, count: game.count + 1, drunk: game.drunk.map((n, i) => n + real[i]), event: { ...event, sips: real } };
}

function finish(game, result) {
  const sips = result.winner === null ? [DRAW_SIPS, DRAW_SIPS] : sipsFor(1 - result.winner, LOSE_SIPS);
  const real = game.sober ? [0, 0] : sips;
  return { ...game, before: null, offer: null, result: { ...result, sips: real }, drunk: game.drunk.map((n, i) => n + real[i]) };
}

const samePath = (a, b) => a.length === b.length && a.every((square, i) => square === b[i]);

/** La mossa può arrivare da un altro telefono: se non è valida non succede niente */
export function move(game, { from, path, promotion } = {}) {
  if (!Array.isArray(path)) return game;
  const chosen = movesOf(game).find((m) => m.from === from && samePath(m.path, path) && (game.kind === 'dama' || m.promotion === promotion));
  if (!chosen) return game;
  const rules = rulesOf(game);
  const player = currentPlayer(game);
  const { position, taken, checks, last } = game;
  const pieces = chosen.captured.map((square) => position.board[square][1]);
  const next = rules.play(position, chosen);
  const check = rules.inCheck(next, next.turn);
  const suffered = checks.map((n, i) => (check && i !== player ? n + 1 : n));
  const checkDrink = check && suffered[1 - player] % CHECKS_PER_DRINK === 0;
  const sips = pieces.reduce((sum, type) => sum + PIECE_SIPS[type], 0)
    + (chosen.enPassant ? EN_PASSANT_SIPS : 0)
    + (chosen.castle ? CASTLE_SIPS : 0)
    + (chosen.promotion ? PROMOTION_SIPS : 0)
    + (checkDrink ? CHECK_SIPS : 0);

  const moved = happen({
    ...game,
    position: next,
    last: { from, path: chosen.path },
    taken: taken.map((list, i) => (i === player ? [...list, ...pieces] : list)),
    checks: suffered,
    before: { position, taken, checks, last },
  }, {
    type: 'move',
    player,
    pieces,
    squares: chosen.captured,
    check,
    checkDrink,
    castle: !!chosen.castle,
    enPassant: !!chosen.enPassant,
    promotion: chosen.promotion ?? null,
  }, sipsFor(1 - player, sips));

  const end = rules.outcome(next);
  return end ? finish(moved, { reason: end.reason, winner: end.winner && playerOf(game, end.winner) }) : moved;
}

/** Chi ha appena mosso può ripensarci, finché l'altro non risponde */
export const canRethink = (game) => isOpen(game) && !!game.before && !game.rethought[1 - currentPlayer(game)];

export function rethink(game) {
  if (!canRethink(game)) return game;
  const player = 1 - currentPlayer(game);
  return happen({
    ...game,
    ...game.before, // i sorsi già bevuti restano bevuti
    before: null,
    rethought: game.rethought.map((done, i) => done || i === player),
  }, { type: 'rethink', player }, sipsFor(player, RETHINK_SIPS));
}

export const offerDraw = (game) => (isOpen(game) ? { ...game, offer: currentPlayer(game) } : game);

export function answerDraw(game, accepted) {
  if (game.offer === null || game.result) return game;
  if (accepted) return finish(game, { winner: null, reason: 'agreed' });
  return happen({ ...game, offer: null }, { type: 'refused', player: game.offer }, sipsFor(game.offer, REFUSED_SIPS));
}

export const resign = (game, player) =>
  (isOpen(game) && [0, 1].includes(player) ? finish(game, { winner: 1 - player, reason: 'resigned' }) : game);

/** Vista la fine sulla scacchiera, si passa alla classifica */
export const closeGame = (game) => (game.result && game.screen === 'game' ? { ...game, screen: 'over' } : game);
