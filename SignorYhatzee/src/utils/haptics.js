import { Haptics } from '@capacitor/haptics';

/** Vibrazione del telefono, in millesimi di secondo. Dove non si può non succede niente. */
export async function vibrate(ms) {
  try {
    if (window.Capacitor?.isNativePlatform()) await Haptics.vibrate({ duration: ms });
    else navigator.vibrate?.(ms);
  } catch (e) {
    console.warn('Vibrazione non disponibile:', e);
  }
}
