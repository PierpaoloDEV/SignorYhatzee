import { BOARD_SIZE } from '../constants';

const clamp = (pos) => Math.max(0, Math.min(BOARD_SIZE - 1, pos));

// Applica l'atterraggio del giocatore corrente sulla casella `landedIndex`
// (0-based) e, se quella casella ha un `effect` di spostamento, lo esegue.
export function applyLanding(players, currentIdx, landedIndex, cell) {
  const next = players.map((p, i) => (i === currentIdx ? { ...p, position: landedIndex } : { ...p }));
  const effect = cell?.effect;
  if (!effect) return next;

  switch (effect.type) {
    case 'moveTo':
      next[currentIdx] = { ...next[currentIdx], position: clamp(effect.value - 1) };
      return next;

    case 'moveBy':
      next[currentIdx] = { ...next[currentIdx], position: clamp(next[currentIdx].position + effect.value) };
      return next;

    case 'swapWithLast': {
      const others = next.map((p, i) => ({ p, i })).filter((o) => o.i !== currentIdx);
      if (others.length === 0) return next;
      const lowest = others.reduce((min, o) => (o.p.position < min.p.position ? o : min), others[0]);
      const selfPos = next[currentIdx].position;
      if (lowest.p.position >= selfPos) return next; // è già il più indietro
      next[lowest.i] = { ...next[lowest.i], position: selfPos };
      next[currentIdx] = { ...next[currentIdx], position: lowest.p.position };
      return next;
    }

    case 'stealFromLeader': {
      const others = next.map((p, i) => ({ p, i })).filter((o) => o.i !== currentIdx);
      if (others.length === 0) return next;
      const leader = others.reduce((max, o) => (o.p.position > max.p.position ? o : max), others[0]);
      next[leader.i] = { ...next[leader.i], position: clamp(next[leader.i].position - effect.value) };
      next[currentIdx] = { ...next[currentIdx], position: clamp(next[currentIdx].position + effect.value) };
      return next;
    }

    case 'allMoveBy':
      return next.map((p) => ({ ...p, position: clamp(p.position + effect.value) }));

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
