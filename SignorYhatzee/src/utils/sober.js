import { createContext, useContext, useEffect } from 'react';
import { load, save } from './storage';

// Modalità astemio: gli stessi giochi senza le regole sul bere.
// Si sceglie dalla home; online vale quella della stanza, uguale per tutti.
export const SoberContext = createContext(false);
export const useSober = () => useContext(SoberContext);

const SETTING = 'sober';
export const loadSober = () => load(SETTING) === true;
export const saveSober = (sober) => save(SETTING, sober);

// Le due modalità hanno partite salvate separate: cambiando non se ne perde nessuna
export const saveName = (game, sober) => (sober ? `${game}-sober` : game);

/**
 * Regole, caselle e carte nella versione giusta. Da astemi conta il campo `sober`:
 * una stringa sostituisce `text`, un oggetto i campi che contiene, null toglie la voce.
 */
export const forMode = (items, sober) => items.flatMap(({ sober: changes, ...item }) => {
  if (!sober || changes === undefined) return [item];
  if (changes === null) return [];
  return [{ ...item, ...(typeof changes === 'string' ? { text: changes } : changes) }];
});

// Solo per la home e la lobby online, non nei giochi: colori spenti e pioggia, vedi [data-sober] in App.css
export function useSoberTheme(sober) {
  useEffect(() => {
    const root = document.documentElement;
    const before = root.hasAttribute('data-sober');
    root.toggleAttribute('data-sober', sober);
    return () => { root.toggleAttribute('data-sober', before); };
  }, [sober]);
}
