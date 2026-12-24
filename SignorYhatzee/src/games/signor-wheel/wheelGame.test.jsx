import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { save } from '../../utils/storage';
import { CARDS_BEFORE, useWheelGame } from './hooks/useWheelGame';
import { RARITIES, optionsFor } from './options';
import * as timing from './spin';

const SPIN_MS = timing.SPIN_MS + timing.REVEAL_MS;
const OPTIONS = 27;
const DRINK = 0;
const SNAKE = 8;
const ZEN = 18;

beforeEach(() => { vi.useFakeTimers(); localStorage.clear(); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

const start = () => {
  const { result } = renderHook(() => useWheelGame());
  act(() => result.current.setPlayerNames(['Ada', 'Bob', 'Carla']));
  act(() => result.current.startGame());
  return result;
};
const spin = (result, option) => {
  vi.spyOn(Math, 'random').mockReturnValue((option + 0.5) / OPTIONS);
  act(() => result.current.spinWheel());
  act(() => vi.advanceTimersByTime(SPIN_MS));
  act(() => result.current.closeEventModal());
};

it('un effetto fino al prossimo turno resta anche se esce a un altro', () => {
  const result = start();
  spin(result, ZEN); // Ada
  spin(result, DRINK); // Bob
  vi.spyOn(Math, 'random').mockReturnValue((ZEN + 0.5) / OPTIONS);
  act(() => result.current.spinWheel()); // Carla
  act(() => vi.advanceTimersByTime(SPIN_MS));
  expect(result.current.activeResult.type).toBe('zen');
  expect(result.current.effects.zen).toEqual([0, 2]);
  act(() => result.current.closeEventModal()); // tocca di nuovo ad Ada
  expect(result.current.effects.zen).toEqual([2]);
});

it('gli occhi di serpente passano a chi li riceve dopo', () => {
  const result = start();
  spin(result, SNAKE);
  spin(result, DRINK);
  spin(result, SNAKE);
  expect(result.current.effects.snake).toEqual([2]);
});

it('una partita nuova non riceve il risultato del giro precedente', () => {
  const result = start();
  act(() => result.current.spinWheel());
  act(() => result.current.resetGame());
  act(() => result.current.startGame());
  act(() => vi.advanceTimersByTime(SPIN_MS));
  expect(result.current).toMatchObject({ eventModalOpen: false, activeResult: null, spinning: false });
});

it('riprende le partite salvate con il vecchio formato degli effetti', () => {
  save('wheel', { phase: 'playing', players: [{ name: 'Ada' }, { name: 'Bob' }], effects: { zen: 1 } });
  expect(renderHook(() => useWheelGame()).result.current.effects).toEqual({ zen: [1] });
});

it('la carta sotto l\'indicatore è quella vinta, mentre si ferma e anche dopo', () => {
  const result = start();
  for (let i = 0; i < 20; i++) {
    act(() => result.current.spinWheel());
    const under = () => result.current.stripItems[Math.floor(result.current.rotation / timing.CARD_WIDTH)];
    const landing = under();
    expect(landing).toBe(result.current.stripItems.at(-CARDS_BEFORE));
    act(() => vi.advanceTimersByTime(SPIN_MS));
    expect(result.current.activeResult).toBe(landing);
    expect(under()).toBe(landing);
    expect(result.current.stripItems.at(-CARDS_BEFORE)).toBe(landing);
    act(() => result.current.closeEventModal());
  }
});

it('uno scatto per ogni carta che passa, sempre più lenti', () => {
  const from = timing.centerOf(15);
  const ticks = timing.tickTimes(from, timing.centerOf(80));
  expect(ticks).toHaveLength(65);
  expect(ticks[0]).toBeGreaterThan(0);
  expect(ticks.at(-1)).toBeLessThan(timing.SPIN_MS / 1000);
  const gap = (i) => ticks.at(i) - ticks.at(i - 1);
  expect(gap(-1)).toBeGreaterThan(gap(-10) * 3);
  expect(ticks).toEqual([...ticks].sort((a, b) => a - b));
});

it('riprende le partite salvate con le carte senza rarità', () => {
  const old = { label: 'Zen', color: '#2e8b57', icon: '🧘', text: '' };
  save('wheel', { phase: 'playing', players: [{ name: 'Ada' }, { name: 'Bob' }], stripItems: [old], activeResult: old, rotation: 2300 });
  const { current } = renderHook(() => useWheelGame()).result;
  expect(current.stripItems[0].rarity).toBe('epic');
  expect(current.activeResult.color).toBe(RARITIES.epic.color);
  expect(current.rotation).toBe(timing.centerOf(CARDS_BEFORE));
});

it('ogni carta ha una rarità, e le più rare sono di meno', () => {
  for (const sober of [false, true]) {
    const count = Object.keys(RARITIES).map((r) => optionsFor(sober).filter((o) => o.rarity === r).length);
    expect(count.reduce((a, b) => a + b)).toBe(optionsFor(sober).length);
    expect(count).toEqual([...count].sort((a, b) => b - a));
  }
});
