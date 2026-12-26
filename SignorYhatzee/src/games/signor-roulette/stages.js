// Le scene, una alla volta: il cartello della manche, i colpi in vista, la papera
// che punta e quello che è successo. I tempi sono quelli di signor-roulette.css.
export const SHELL_MS = 170; // tra un colpo e l'altro, mentre si caricano
export const LOOK_MS = 2100; // per contarli
const HIDE_MS = 900;
const AIM_MS = 1900;

const total = ({ loaded }) => loaded.live + loaded.blank;
export const hideAt = (game) => total(game) * SHELL_MS + LOOK_MS;

/** Qualcuno ha perso una vita: buio in sala e scossa del defibrillatore */
export const isWounded = ({ event }) => event.lost > 0;

export function stageMs({ type }, game) {
  if (type === 'round') return 1600;
  if (type === 'load') return hideAt(game) + HIDE_MS;
  if (type === 'aim') return AIM_MS;
  if (isWounded(game)) return 3000;
  if (game.event.type === 'shot') return 1300;
  // Chi guarda di nascosto ha già la sua finestra da chiudere
  if (['lens', 'phone'].includes(game.event.item)) return 300;
  return 1200;
}

// Cambia a ogni scena, anche se è dello stesso tipo
export const stageKey = (stage, game) => stage && `${stage.type}-${game.count}`;
