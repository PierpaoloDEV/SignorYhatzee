import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { GAMES } from './games/catalog';
import { NAMES, fakeAnimations, fixedRandom, gameScreen, tapSomething } from './soberPlay';
import { SOUND_NAMES, playSound } from './utils/sounds';

vi.mock('./utils/sounds', async (original) => ({ ...(await original()), playSound: vi.fn() }));

beforeEach(() => { vi.useFakeTimers(); localStorage.clear(); playSound.mockClear(); fakeAnimations(); });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

// Quello che si deve sentire, giocando al massimo qualche partita
const EXPECTED = {
  yahtzee: ['dice', 'drink', 'win'],
  drago: ['dice', 'roar', 'trombone', 'drink', 'step', 'finish', 'win'],
  ludo: ['dice', 'step', 'pop', 'finish', 'drink', 'win'],
  wheel: ['unlock', 'tick', 'ding', 'yahtzee'],
  maiale: ['oink', 'start', 'gallop', 'squeal', 'trombone', 'drink', 'finish', 'win'],
  quest: ['psst', 'gong', 'yes', 'drink', 'win'],
  personaggio: ['psst', 'yes', 'no', 'drink', 'finish', 'win'],
  scacco: ['step', 'pop', 'ding', 'drink'],
  roulette: ['tick', 'unlock', 'pop', 'shot', 'bolt', 'gong', 'drink', 'win'],
};
const MATCHES = 8;
const STEPS = 1500;

it.each(GAMES.map((g) => [g.name, g.id]))('%s suona per tutta la partita', async (_, id) => {
  const Game = await gameScreen(id, false);
  const missing = () => {
    const heard = new Set(playSound.mock.calls.map(([name]) => name));
    expect([...heard].filter((name) => !SOUND_NAMES.includes(name))).toEqual([]);
    return EXPECTED[id].filter((name) => !heard.has(name));
  };
  for (let match = 0; match < MATCHES && missing().length > 0; match++) {
    vi.spyOn(Math, 'random').mockImplementation(fixedRandom(match));
    localStorage.clear();
    const { container, unmount } = render(<Game onExit={() => {}} />);
    [...container.querySelectorAll('.player-names input')].forEach((input, i) => fireEvent.change(input, { target: { value: NAMES[i] ?? '' } }));
    fireEvent.click(container.querySelector('.panel > .btn-primary'));
    for (let i = 0; i < STEPS && missing().length > 0 && !container.textContent.includes('Rivincita'); i++) {
      tapSomething(container, i);
      // A passi, se no le scene brevi passano senza mai comparire
      for (let s = 0; s < 4; s++) act(() => vi.advanceTimersByTime(1000));
    }
    unmount();
  }
  expect(missing()).toEqual([]);
}, 60_000);

it('cinque dadi uguali: jingle dello Yahtzee dopo il rumore dei dadi', async () => {
  const Game = await gameScreen('yahtzee', true);
  vi.spyOn(Math, 'random').mockReturnValue(0.5);
  const { container, getByRole } = render(<Game onExit={() => {}} />);
  [...container.querySelectorAll('.player-names input')].forEach((input, i) => fireEvent.change(input, { target: { value: NAMES[i] ?? '' } }));
  fireEvent.click(container.querySelector('.panel > .btn-primary'));
  fireEvent.click(getByRole('button', { name: /Lancia i dadi/ }));
  expect(playSound.mock.calls).toEqual([['dice']]);
  act(() => vi.advanceTimersByTime(700));
  expect(playSound.mock.calls).toEqual([['dice'], ['yahtzee']]);
});
