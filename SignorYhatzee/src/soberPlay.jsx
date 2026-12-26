import { fireEvent } from '@testing-library/react';
import { expect } from 'vitest';
import { getGame } from './games/catalog';
import { LOADERS } from './games/screens';
import { SoberContext } from './utils/sober';

// Solo per i test: gioca partite intere, e da astemi controlla che non si parli mai di alcol
export const ALCOHOL = /\bbev|\bber(e|rà|ranno)\b|sors[oi]|alcol|\bshot\b|birr|brind|ubriac|drink|🍺|🍻|🥂|🥃|🍷/i;
export const NAMES = ['Ada', 'Bob', 'Carla'];
// Nella stanza ci sono sempre tutti, ma se il gioco è per due la terza persona guarda
export const playersOf = (id) => NAMES.slice(0, getGame(id).maxPlayers);

export async function gameScreen(id, sober) {
  const { default: Screen } = await LOADERS[id]();
  return (props) => <SoberContext.Provider value={sober}><Screen {...props} /></SoberContext.Provider>;
}
export const soberGame = (id) => gameScreen(id, true);

// Le birre che volano in Maiale: jsdom non sa animare
export const fakeAnimations = () => { Element.prototype.animate = () => ({ cancel() {} }); };

// Partite sempre uguali: di solito si tocca il tasto principale, ogni tanto uno a caso
const LEAVES = /nuova partita|ricomincia|abbandona|giocatori|home|termina|altri giochi|altro gioco|rimuovi|arrendo|patta/i;
const labelOf = (b) => `${b.textContent} ${b.title} ${b.getAttribute('aria-label') ?? ''}`;

export function fixedRandom(seed) { // mulberry32
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

// Legge tutto quello che c'è sullo schermo, poi tocca qualcosa
export function playStep(box, id, step) {
  // In Yahtzee anche scommesse e trappole servono solo a far bere
  const banned = id === 'yahtzee' ? new RegExp(`${ALCOHOL.source}|scommess[ae](?!,)|trappol[ae](?! o)|💣|🎰`, 'i') : ALCOHOL;
  const words = [box.textContent, ...[...box.querySelectorAll('[title], [aria-label], [placeholder]')].map((e) => `${e.title} ${e.getAttribute('aria-label')} ${e.placeholder}`)];
  expect(words.filter((w) => banned.test(w)).map((w) => w.slice(Math.max(0, w.search(banned) - 60), w.search(banned) + 60))).toEqual([]);
  tapSomething(box, step);
}

export function tapSomething(box, step) {
  const field = box.querySelector('.pass-phone input, .personaggio-turn input, .panel input[type="text"], .panel input:not([type])');
  if (field && !field.value) fireEvent.change(field, { target: { value: `Tizio ${step}` } });
  // Se c'è una finestra aperta si tocca solo lì, come farebbe un dito
  const layer = [...box.querySelectorAll('.modal')].at(-1) ?? box;
  const buttons = [...layer.querySelectorAll('button:not(:disabled)')].filter((b) => !b.closest('fieldset:disabled') && !LEAVES.test(labelOf(b)));
  const main = [...buttons.filter((b) => b.classList.contains('btn-primary')), ...layer.querySelectorAll('.ludo-token--selectable')];
  const choices = main.length > 0 && Math.random() < 0.85 ? main : buttons;
  if (choices.length > 0) fireEvent.click(choices[Math.floor(Math.random() * choices.length)]);
}
