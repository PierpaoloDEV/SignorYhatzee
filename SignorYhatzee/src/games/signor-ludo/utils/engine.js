// Regole del Ludo come funzioni pure: ricevono una partita e ne restituiscono
// una nuova. Timer e animazioni stanno in hooks/useLudoState.js.

export const COLORS = ["red", "blue", "yellow", "green"];

export const COLOR_LABELS = {
  red: "Rosso 🔴",
  blue: "Blu 🔵",
  yellow: "Giallo 🟡",
  green: "Verde 🟢",
};

export const COLOR_HEX = { red: "#ef4444", blue: "#3b82f6", yellow: "#f59e0b", green: "#22c55e" };
export const COLOR_EMOJIS = { red: "🔴", blue: "🔵", yellow: "🟡", green: "🟢" };

// Il giro esterno ha 52 caselle (0–51); ogni colore entra in un punto diverso.
export const ENTRY_CELL = { red: 0, blue: 13, yellow: 26, green: 39 };
export const SAFE_CELLS = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

// Posizione di una pedina:
//   BASE (-1)  ancora in casa
//   0–51       sul giro esterno (assoluta)
//   100–104    nel corridoio finale
//   FINISH     al traguardo
export const BASE = -1;
export const LANE_START = 100;
export const FINISH = 105;
const TRACK_LENGTH = 52;

export function computeNewPos(color, pos, steps) {
  if (pos === BASE) return ENTRY_CELL[color];
  if (pos >= LANE_START) return pos + steps;

  const travelled = (pos - ENTRY_CELL[color] + TRACK_LENGTH) % TRACK_LENGTH + steps;
  if (travelled >= TRACK_LENGTH) return LANE_START + travelled - TRACK_LENGTH;
  return (ENTRY_CELL[color] + travelled) % TRACK_LENGTH;
}

export function isValidMove(token, die) {
  if (token.pos === FINISH) return false;
  if (token.pos === BASE) return die === 6;
  return computeNewPos(token.color, token.pos, die) <= FINISH; // il traguardo va centrato esatto
}

const movableTokens = (game, die) =>
  game.tokens[COLORS[game.currentPlayer]].filter((t) => isValidMove(t, die));

const allFinished = (tokens) => tokens.length > 0 && tokens.every((t) => t.pos === FINISH);
const isImmune = (tokens) => tokens.some((t) => SAFE_CELLS.has(t.pos));

export const activeColors = (game) => COLORS.filter((c) => game.tokens[c].length > 0);
export const nameOf = (game, color) => game.playerNames[COLORS.indexOf(color)] || COLOR_LABELS[color];

const addPopup = (game, ...messages) => ({
  ...game,
  popup: [game.popup, ...messages].filter(Boolean).join("\n\n") || null,
});

// Segna i sorsi: { colore: quanti }
const drink = (game, sips) => (game.sober ? game : {
  ...game, drunk: COLORS.map((c, i) => (game.drunk?.[i] ?? 0) + (sips[c] ?? 0)),
});

export function newGame({ playerNames, pawnsCount, diceCount, sober = false }) {
  // Online i posti vuoti possono mancare del tutto
  const plays = (i) => !!playerNames[i]?.trim();
  const tokens = Object.fromEntries(COLORS.map((color, i) => [
    color,
    plays(i) ? Array.from({ length: pawnsCount }, (_, n) => ({ id: `${color}-${n}`, color, pos: BASE })) : [],
  ]));

  return {
    screen: "game",
    playerNames,
    pawnsCount,
    diceCount,
    sober, // senza bevute né finestre che le annunciano
    tokens,
    currentPlayer: COLORS.findIndex((_, i) => plays(i)),
    diceValues: [],
    usedDice: [],
    activeDieIndex: 0,
    hasRolled: false,
    extraRoll: false,
    extraRolls: 0,
    sixesInARow: 0,
    capturedThisRoll: false,
    selectableTokens: [],
    captureMsg: null,
    finishOrder: [],
    inactiveTurns: [0, 0, 0, 0],
    popup: null,
    drunk: [0, 0, 0, 0], // sorsi di ogni colore
    giving: null, // chi ha fatto 6 e deve ancora scegliere chi beve
    ended: false,
  };
}

// Restituisce la partita e l'eventuale passo automatico che la segue:
//   { type: "advance", extra } oppure { type: "move", tokenId }
export function applyRoll(game, dice) {
  const hasSix = dice.includes(6);
  const name = nameOf(game, COLORS[game.currentPlayer]);
  let next = {
    ...game,
    diceValues: dice,
    usedDice: dice.map(() => false),
    activeDieIndex: 0,
    hasRolled: true,
    selectableTokens: [],
    captureMsg: null,
    capturedThisRoll: false,
    sixesInARow: hasSix ? game.sixesInARow + 1 : 0,
  };

  if (next.sixesInARow >= 3) {
    next = addPopup(
      { ...drink(next, { [COLORS[game.currentPlayer]]: 3 }), usedDice: dice.map(() => true) },
      `🎲🎲🎲 3 VOLTE 6!\n${name}, il tuo turno finisce immediatamente${game.sober ? "!" : " e BEVI x3! 🍺🍺🍺"}`,
    );
    return { game: next, auto: { type: "advance", extra: false } };
  }

  if (hasSix && !game.sober) next = { ...addPopup(next, `${name} ha fatto 6!\nScegli chi beve e ritira!`), giving: COLORS[game.currentPlayer] };

  const playable = dice.findIndex((die) => movableTokens(next, die).length > 0);
  if (playable === -1) return { game: next, auto: { type: "advance", extra: hasSix } };

  const movable = movableTokens(next, dice[playable]);
  if (dice.length === 1 && movable.length === 1) {
    return { game: next, auto: { type: "move", tokenId: movable[0].id } };
  }
  return {
    game: { ...next, activeDieIndex: playable, selectableTokens: movable.map((t) => t.id) },
    auto: null,
  };
}

export function selectDie(game, index) {
  if (!game.hasRolled || game.usedDice[index] !== false) return game;
  return {
    ...game,
    activeDieIndex: index,
    selectableTokens: movableTokens(game, game.diceValues[index]).map((t) => t.id),
  };
}

export function applyMove(game, tokenId) {
  const color = COLORS[game.currentPlayer];
  const die = game.diceValues[game.activeDieIndex];
  const token = game.tokens[color].find((t) => t.id === tokenId);
  if (!token || !isValidMove(token, die)) return game;

  const newPos = computeNewPos(color, token.pos, die);
  const tokens = {
    ...game.tokens,
    [color]: game.tokens[color].map((t) => (t.id === tokenId ? { ...t, pos: newPos } : t)),
  };

  let captured = null;
  if (newPos < LANE_START && !SAFE_CELLS.has(newPos)) {
    COLORS.filter((c) => c !== color).forEach((c) => {
      if (!tokens[c].some((t) => t.pos === newPos)) return;
      captured = c;
      tokens[c] = tokens[c].map((t) => (t.pos === newPos ? { ...t, pos: BASE } : t));
    });
  }

  const usedDice = game.usedDice.map((used, i) => used || i === game.activeDieIndex);
  let next = {
    ...game,
    tokens,
    usedDice,
    selectableTokens: [],
    capturedThisRoll: game.capturedThisRoll || captured !== null,
  };

  if (captured) {
    const victim = nameOf(game, captured);
    next.captureMsg = `💥 ${COLOR_LABELS[color]} ha catturato una pedina di ${COLOR_LABELS[captured]}!`;
    if (!game.sober) {
      if (!isImmune(tokens[captured])) next = drink(next, { [captured]: 2 });
      next = addPopup(next, isImmune(tokens[captured])
        ? `💥 ${victim} è stato mangiato, ma ha un'altra pedina su una casella sicura: è immune!`
        : `💥 ${victim} è stato mangiato! Beve 2 sorsi!`);
    }
  }

  if (newPos === FINISH) {
    const immune = activeColors(game).filter((c) => c !== color && isImmune(tokens[c]));
    next = drink(next, Object.fromEntries(activeColors(game).filter((c) => c !== color && !immune.includes(c)).map((c) => [c, 1])));
    const drinks = "\nTutti gli altri bevono!"
      + (immune.length > 0 ? `\n(Immuni: ${immune.map((c) => nameOf(game, c)).join(", ")})` : "");
    next = addPopup(next, `🏁 ${nameOf(game, color)} ha portato una pedina al traguardo!${game.sober ? "" : drinks}`);

    if (allFinished(tokens[color])) {
      next.finishOrder = [...game.finishOrder, color];
      if (next.finishOrder.length >= activeColors(game).length - 1) return { ...next, ended: true };
      return advanceTurn(next, false);
    }
  }

  const nextDie = usedDice.findIndex((used, i) => !used && movableTokens(next, game.diceValues[i]).length > 0);
  if (nextDie !== -1) return selectDie(next, nextDie);

  const extra = game.diceValues.includes(6) || (next.capturedThisRoll && game.extraRolls < 2);
  return advanceTurn(next, extra);
}

export function advanceTurn(game, extra) {
  const base = { ...game, hasRolled: false, selectableTokens: [], extraRoll: extra };
  if (extra) return { ...base, extraRolls: game.extraRolls + 1 };

  const color = COLORS[game.currentPlayer];
  let next = { ...base, extraRolls: 0, sixesInARow: 0 };

  // Chi non ha pedine in campo per tre turni di fila beve.
  const idle = !allFinished(game.tokens[color])
    && game.tokens[color].every((t) => t.pos === BASE || t.pos === FINISH);
  const idleTurns = idle ? game.inactiveTurns[game.currentPlayer] + 1 : 0;
  if (idleTurns >= 3 && !game.sober) next = addPopup(drink(next, { [color]: 1 }), `💤 ${nameOf(game, color)} è inattivo da 3 turni! Beve!`);
  next.inactiveTurns = game.inactiveTurns.map((n, i) => (i === game.currentPlayer ? idleTurns % 3 : n));

  let player = game.currentPlayer;
  do {
    player = (player + 1) % COLORS.length;
  } while (game.tokens[COLORS[player]].length === 0 || allFinished(game.tokens[COLORS[player]]));
  next.currentPlayer = player;
  return next;
}

export const finishedTokens = (game, color) => game.tokens[color].filter((t) => t.pos === FINISH).length;

/** I colori dal primo all'ultimo: chi è arrivato, poi chi ha più pedine al traguardo */
export const ranking = (game) => [
  ...game.finishOrder,
  ...activeColors(game).filter((c) => !game.finishOrder.includes(c)).sort((a, b) => finishedTokens(game, b) - finishedTokens(game, a)),
];

// La classifica si apre solo dopo aver letto l'ultimo popup. Chi ha fatto 6 lo
// chiude scegliendo chi beve (to)
export function closePopup(game, to) {
  let next = game;
  if (game.giving) {
    if (to === game.giving || !activeColors(game).includes(to)) return game;
    next = { ...drink(game, { [to]: 1 }), giving: null };
  }
  return { ...next, popup: null, screen: game.ended ? "over" : game.screen };
}
