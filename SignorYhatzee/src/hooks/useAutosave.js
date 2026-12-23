import { useEffect } from 'react';
import { clear, save } from '../utils/storage';

// Salva la partita a ogni cambiamento. Mentre `busy` è vero (dado che gira,
// mossa automatica in arrivo) non salva: ricaricando si riparte dall'ultimo
// stato stabile e non da uno che aspetta un timer ormai perso.
export function useAutosave(name, data, { playing, busy = false }) {
  useEffect(() => {
    if (busy) return;
    if (playing) save(name, data);
    else clear(name);
  });
}
