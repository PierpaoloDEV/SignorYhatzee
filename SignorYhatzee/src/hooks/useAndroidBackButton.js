import { useEffect } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';

// Il tasto indietro di Android segue la cronologia del browser, che App.jsx usa
// per passare dalla home ai giochi. Dalla home chiude l'app.
export function useAndroidBackButton() {
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return undefined;
    const listener = CapacitorApp.addListener('backButton', ({ canGoBack }) => {
      if (canGoBack) window.history.back();
      else CapacitorApp.exitApp();
    });
    return () => { listener.then((l) => l.remove()); };
  }, []);
}
