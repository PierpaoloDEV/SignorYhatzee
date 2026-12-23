import { useEffect } from 'react';
import { useOnline } from '../online/context';
import { saveName, useSober } from '../utils/sober';
import { clear, load, save } from '../utils/storage';

// Partita da riprendere: dal telefono, o dalla stanza quando si gioca online
export function useSaved(name) {
  const net = useOnline();
  const sober = useSober();
  return () => (net ? net.channel.save : load(saveName(name, sober)));
}

// Salva la partita a ogni cambiamento. Mentre `busy` è vero (dado che gira,
// mossa automatica in arrivo) non salva: ricaricando si riparte dall'ultimo
// stato stabile e non da uno che aspetta un timer ormai perso.
// Online il salvataggio va nella stanza, per chi diventasse host.
export function useAutosave(name, data, { playing, busy = false }) {
  const net = useOnline();
  const key = saveName(name, useSober());
  useEffect(() => {
    if (busy) return;
    if (net) net.keepSave(data);
    else if (playing) save(key, data);
    else clear(key);
  });
}
