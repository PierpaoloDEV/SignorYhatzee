import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import App from './App';
import { GAMES } from './games/catalog';
import { CELLS, SOBER_CELLS } from './games/signor-drago/constants/cells';
import { questsFor } from './games/signor-quest/quests';
import { optionsFor } from './games/signor-wheel/options';
import { ALCOHOL, NAMES, fixedRandom, playStep, soberGame } from './soberPlay';
import { forMode } from './utils/sober';
import { playSound } from './utils/sounds';
import { load, save } from './utils/storage';

vi.mock('./utils/sounds', async (original) => ({ ...(await original()), playSound: vi.fn() }));

// `tipo` è un nome interno, non si vede
const mentions = (list) => list.map((item) => JSON.stringify({ ...item, tipo: undefined })).filter((text) => ALCOHOL.test(text));

beforeEach(() => { vi.useFakeTimers(); localStorage.clear(); });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); document.body.innerHTML = ''; });

it('`sober` cambia il testo, i campi indicati o toglie la voce', () => {
  const items = [{ text: 'a' }, { text: 'b', sober: 'B' }, { title: 'c', text: 'c', sober: { title: 'C' } }, { text: 'd', sober: null }];
  expect(forMode(items, true)).toEqual([{ text: 'a' }, { text: 'B' }, { title: 'C', text: 'c' }]);
  expect(forMode(items, false)).toEqual([{ text: 'a' }, { text: 'b' }, { title: 'c', text: 'c' }, { text: 'd' }]);
});

it('caselle, carte e missioni per astemi non parlano di alcol e sono tante quante le altre', () => {
  expect(mentions([...SOBER_CELLS, ...optionsFor(true), ...questsFor(true)])).toEqual([]);
  expect(mentions(CELLS).length).toBeGreaterThan(40);
  expect(SOBER_CELLS.map((c) => c.numero)).toEqual(CELLS.map((c) => c.numero));
  expect(optionsFor(true)).toHaveLength(optionsFor(false).length);
  expect(questsFor(true)).toHaveLength(questsFor(false).length);
});

it.each([['normali', CELLS], ['per astemi', SOBER_CELLS]])('nel Drago le caselle %s non rimandano in tondo', (_, cells) => {
  for (const { numero } of cells) {
    const seen = [];
    let at = numero;
    while (!seen.includes(at)) {
      seen.push(at);
      const { type, value } = cells[at - 1].effect ?? {};
      if (type === 'moveTo') at = value;
      else if (type === 'moveBy' || type === 'allMoveBy' || type === 'stealFromLeader') at += value;
      else break;
    }
    expect(seen.filter((n) => n === at), `dalla casella ${numero}`).toHaveLength(1);
    expect(cells[at - 1].effect === null || cells[at - 1].effect === undefined || cells[at - 1].effect.type === 'swapWithLast', `dalla casella ${numero}`).toBe(true);
  }
});

it('dalla home si accende e si spegne, e ogni modalità ritrova le sue partite', () => {
  save('drago', { game: 1 });
  const sad = () => document.documentElement.hasAttribute('data-sober');
  const { unmount } = render(<App />);
  const toggle = () => fireEvent.click(screen.getByRole('switch', { name: /astemio/ }));
  const saved = () => screen.queryAllByText(/Riprendi/).length;
  expect([sad(), saved()]).toEqual([false, 1]);
  toggle();
  expect([sad(), saved()]).toEqual([true, 0]);
  unmount(); // la tristezza resta nella home, la scelta resta salvata
  expect(sad()).toBe(false);
  render(<App />);
  expect(sad()).toBe(true);
  toggle();
  expect([sad(), saved()]).toEqual([false, 1]);
});

it.each(GAMES.map((g) => [g.name, g.id]))('%s: una partita intera da astemi, che si salva a parte', async (_, id) => {
  const Game = await soberGame(id);
  vi.spyOn(Math, 'random').mockImplementation(fixedRandom(7));
  const { container } = render(<Game onExit={() => {}} />);
  [...container.querySelectorAll('.player-names input')].forEach((input, i) => fireEvent.change(input, { target: { value: NAMES[i] ?? '' } }));
  fireEvent.click(container.querySelector('.panel > .btn-primary'));

  playSound.mockClear();
  const steps = id === 'wheel' ? 300 : 4000; // la ruota non ha una fine
  let ended = false;
  for (let i = 0; i < steps && !ended; i++) {
    ended = container.textContent.includes('Rivincita');
    playStep(container, id, i);
    act(() => vi.advanceTimersByTime(4000));
  }
  expect(ended).toBe(id !== 'wheel');
  expect(load(id)).toBe(null);
  const heard = playSound.mock.calls.map(([name]) => name);
  expect(heard.length).toBeGreaterThan(10);
  expect(heard).not.toContain('drink');
}, 60_000);
