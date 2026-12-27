import { useEffect, useState } from 'react';

const STEP_MS = 230;
const RUN_MS = 60; // quando la strada è lunga: un salto, un ritorno, uno scambio
const WALK = 6;
const STOP_MS = 350; // il tempo di posarsi sull'ultima casella

/**
 * Le pedine non compaiono sulla casella: ci arrivano una casella alla volta.
 * targets: dove devono stare, current: chi gioca, che cammina prima degli altri.
 * Ritorna dove si vedono adesso (at), quanto manca a chi gioca (left) e se è
 * ancora in cammino (walking), compreso l'attimo in cui si ferma.
 */
export function useWalk(targets, current) {
  const [shown, setShown] = useState(targets);
  const [moving, setMoving] = useState(false);
  const at = shown.length === targets.length ? shown : targets;
  const left = Math.abs(targets[current] - at[current]);
  const route = JSON.stringify([at, targets]);

  useEffect(() => {
    const [from, to] = JSON.parse(route);
    if (moving && from[current] === to[current]) {
      const timer = setTimeout(() => setMoving(false), STOP_MS);
      return () => clearTimeout(timer);
    }
    const far = (i) => Math.abs(to[i] - from[i]);
    const moves = (i) => (far(current) > 0 ? i === current : far(i) > 0);
    const distance = Math.max(...from.map((_, i) => (moves(i) ? far(i) : 0)));
    if (distance === 0) return undefined;
    const timer = setTimeout(
      () => {
        setShown(from.map((p, i) => (moves(i) ? p + Math.sign(to[i] - p) : p)));
        if (moves(current)) setMoving(true);
      },
      distance > WALK ? RUN_MS : STEP_MS,
    );
    return () => clearTimeout(timer);
  }, [route, current, moving]);

  return { at, left, running: left > WALK, walking: left > 0 || moving };
}
