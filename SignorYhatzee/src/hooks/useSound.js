import { useEffect, useEffectEvent, useRef } from 'react';
import { useOnline } from '../online/context';
import { playSound } from '../utils/sounds';

/**
 * Un suono quando cambia ciò che si vede: online parte così su tutti i telefoni.
 * soundOf(value, prima) dice quale: 'dice', { squeal: 0.2, explosion: 0.9 } coi
 * secondi d'attesa, [['tick', 0.2], ['tick', 0.5]] se si ripete, o niente.
 * - onMount: suona anche appena compare. Di solito no: riprendendo una partita
 *   salvata non è successo niente di nuovo.
 * - always: suona anche se nella stanza si sta guardando altro.
 */
export function useSound(value, soundOf, { onMount = false, always = false } = {}) {
  const visible = useOnline()?.visible ?? true;
  const before = useRef(onMount ? null : value);
  const cuesFor = useEffectEvent((now, previous) => {
    const cues = visible || always ? soundOf(now, previous) : null;
    if (!cues) return [];
    if (typeof cues === 'string') return [[cues, 0]];
    return Array.isArray(cues) ? cues : Object.entries(cues);
  });

  useEffect(() => {
    const previous = before.current;
    before.current = value;
    if (Object.is(previous, value)) return undefined;
    const timers = [];
    for (const [name, delay] of cuesFor(value, previous)) {
      if (delay > 0) timers.push(setTimeout(() => playSound(name), delay * 1000));
      else playSound(name);
    }
    return () => timers.forEach(clearTimeout);
  }, [value]);
}
