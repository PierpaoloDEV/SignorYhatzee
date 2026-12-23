import { lazy } from 'react';

export const LOADERS = {
  yahtzee: () => import('./signor-yahtzee/YahtzeeGame'),
  drago: () => import('./signor-drago/DragoScreen'),
  ludo: () => import('./signor-ludo/LudoGame'),
  wheel: () => import('./signor-wheel/WheelGame'),
  maiale: () => import('./signor-maiale/MaialeGame'),
  quest: () => import('./signor-quest/QuestGame'),
  personaggio: () => import('./signor-personaggio/PersonaggioGame'),
};
export const SCREENS = Object.fromEntries(Object.entries(LOADERS).map(([id, load]) => [id, lazy(load)]));
