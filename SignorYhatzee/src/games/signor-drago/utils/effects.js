import { BOARD_SIZE } from '../constants';

const clamp = (pos) => Math.max(0, Math.min(BOARD_SIZE - 1, pos));

// Chi ha la Squama di Drago ("immune a tutto") non può essere mandato indietro
const SHIELD_CELL = 47;
export const shieldedPlayers = (lastingEffects) =>
  lastingEffects.filter((e) => e.cell === SHIELD_CELL).map((e) => e.player);

const lowestOther = (players, currentIdx) =>
  players.reduce((min, p, i) => (i !== currentIdx && (min === -1 || p.position < players[min].position) ? i : min), -1);
const leadingOther = (players, currentIdx) =>
  players.reduce((max, p, i) => (i !== currentIdx && (max === -1 || p.position > players[max].position) ? i : max), -1);

// Chi viene salvato dalla Squama se il giocatore corrente finisce su `landedIndex`
export function savedByShield(players, currentIdx, landedIndex, cell, shielded) {
  const { type, value } = cell?.effect ?? {};
  let pushedBack = [];
  if ((type === 'moveTo' && value - 1 < landedIndex) || (type === 'moveBy' && value < 0)) pushedBack = [currentIdx];
  if (type === 'swapWithLast' && players[lowestOther(players, currentIdx)]?.position < landedIndex) pushedBack = [currentIdx];
  if (type === 'stealFromLeader') pushedBack = [leadingOther(players, currentIdx)];
  if (type === 'allMoveBy' && value < 0) pushedBack = players.map((_, i) => i);
  return pushedBack.filter((i) => shielded.includes(i));
}

// Applica l'atterraggio del giocatore corrente sulla casella `landedIndex`
// (0-based) e, se quella casella ha un `effect` di spostamento, lo esegue.
export function applyLanding(players, currentIdx, landedIndex, cell, shielded = []) {
  const next = players.map((p, i) => (i === currentIdx ? { ...p, position: landedIndex } : { ...p }));
  const effect = cell?.effect;
  if (!effect) return next;
  const saved = savedByShield(players, currentIdx, landedIndex, cell, shielded);
  if (saved.length > 0 && effect.type !== 'allMoveBy') return next;

  switch (effect.type) {
    case 'moveTo':
      next[currentIdx] = { ...next[currentIdx], position: clamp(effect.value - 1) };
      return next;

    case 'moveBy':
      next[currentIdx] = { ...next[currentIdx], position: clamp(next[currentIdx].position + effect.value) };
      return next;

    case 'swapWithLast': {
      const lowest = lowestOther(next, currentIdx);
      const lowestPos = next[lowest]?.position;
      if (lowest === -1 || lowestPos >= landedIndex) return next; // è già il più indietro
      next[lowest] = { ...next[lowest], position: landedIndex };
      next[currentIdx] = { ...next[currentIdx], position: lowestPos };
      return next;
    }

    case 'stealFromLeader': {
      const leader = leadingOther(next, currentIdx);
      if (leader === -1) return next;
      next[leader] = { ...next[leader], position: clamp(next[leader].position - effect.value) };
      next[currentIdx] = { ...next[currentIdx], position: clamp(next[currentIdx].position + effect.value) };
      return next;
    }

    case 'allMoveBy':
      return next.map((p, i) => (saved.includes(i) ? p : { ...p, position: clamp(p.position + effect.value) }));

    default:
      return next;
  }
}

// ── Effetti che durano nel tempo: [{ player, cell, turnsLeft }] ──

export function addLastingEffect(effects, player, cell) {
  if (!cell.durata) return effects;
  const others = effects.filter((e) => e.player !== player || e.cell !== cell.numero);
  return [...others, { player, cell: cell.numero, turnsLeft: cell.durata }];
}

// Da chiamare quando inizia il turno di `player`.
export function startTurnEffects(effects, player) {
  return effects
    .map((e) => (e.player === player ? { ...e, turnsLeft: e.turnsLeft - 1 } : e))
    .filter((e) => e.turnsLeft > 0);
}
