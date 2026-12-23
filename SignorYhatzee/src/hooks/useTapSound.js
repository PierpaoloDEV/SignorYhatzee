import { useEffect } from 'react';
import { playSound } from '../utils/sounds';

// Un tocco leggero su tutti i pulsanti principali dell'app
export function useTapSound() {
  useEffect(() => {
    const onClick = (e) => { if (e.target.closest?.('.btn')) playSound('tap'); };
    // In cattura: il tocco parte prima del suono di ciò che il pulsante fa succedere
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);
}
