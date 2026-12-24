import { useCallback, useRef, useState } from 'react';

/**
 * Lo stato di una partita, da cambiare solo con `change`. Ogni mossa parte dal
 * risultato della precedente anche se sullo schermo non si è ancora vista:
 * online un tocco dell'host e la mossa di un altro possono arrivare insieme, e
 * con un semplice useState la seconda cancellerebbe la prima.
 */
export function useGame(initial) {
  const [game, show] = useState(initial);
  const latest = useRef(game);
  const change = useCallback((next) => {
    latest.current = typeof next === 'function' ? next(latest.current) : next;
    show(latest.current);
    return latest.current;
  }, []);
  return [game, change, latest];
}
