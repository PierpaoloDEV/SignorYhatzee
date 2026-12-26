import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { save } from '../../utils/storage';
import { CARDS_BEFORE, useWheelGame } from './hooks/useWheelGame';
import { BONUS_CHANCE, RARITIES, optionsFor } from './options';
import * as timing from './spin';

const SPIN_MS = timing.TOTAL_MS;
const OPTIONS = optionsFor(false).length;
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
// Prima si estrae la carta, poi se c'è anche la cassa bonus
const draw = (result, option, bonus) => {
  vi.spyOn(Math, 'random').mockReturnValue(0.5).mockReturnValueOnce((option + 0.5) / OPTIONS).mockReturnValueOnce(bonus ? 0.999 : 0);
  act(() => result.current.spinWheel());
  act(() => vi.advanceTimersByTime(SPIN_MS));
};
const spin = (result, option, giveTo) => {
  draw(result, option, giveTo !== undefined);
  act(() => result.current.closeEventModal());
  if (giveTo !== undefined) act(() => result.current.giveCase(giveTo));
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

it('la cassa bonus esce insieme alla carta: la apre subito chi la riceve, poi il giro riprende', () => {
  const result = start();
  spin(result, SNAKE, 2); // Ada prende la carta e dà la cassa a Carla
  expect(result.current.effects.snake).toEqual([0]);
  expect(result.current).toMatchObject({ opener: 2, currentPlayerIndex: 0, giving: false });
  spin(result, DRINK);
  expect(result.current).toMatchObject({ opener: 1, guest: null });
  spin(result, SNAKE, 1); // Bob la tiene per sé, e ne trova ancora una
  spin(result, DRINK, 0);
  expect(result.current.opener).toBe(0);
  spin(result, SNAKE);
  expect(result.current).toMatchObject({ opener: 2, effects: { snake: [0] } });
});

it('un effetto da una cassa bonus dura anche se poi tocca subito a chi l\'ha ricevuta', () => {
  const result = start();
  spin(result, DRINK, 1);
  spin(result, ZEN, 2); // Zen a Bob, che dà a Carla un'altra cassa
  spin(result, DRINK);
  expect(result.current).toMatchObject({ opener: 1, effects: { zen: [1] } }); // adesso è il turno di Bob
  spin(result, SNAKE); // Bob
  spin(result, DRINK); // Carla
  expect(result.current.effects.zen).toEqual([1]);
  spin(result, SNAKE); // Ada
  expect(result.current.effects.zen).toEqual([]);
});

it('finché non si sceglie a chi darla non si gioca, e chiudendo l\'app non si perde', () => {
  const result = start();
  draw(result, DRINK, true);
  act(() => result.current.closeEventModal());
  act(() => result.current.spinWheel());
  act(() => result.current.giveCase(9));
  expect(result.current).toMatchObject({ giving: true, spinning: false, opener: 0 });
  const again = renderHook(() => useWheelGame()).result;
  expect(again.current.giving).toBe(true);
  act(() => again.current.giveCase(1));
  expect(renderHook(() => useWheelGame()).result.current).toMatchObject({ giving: false, opener: 1 });
});

it('la cassa bonus esce con la probabilità scritta', () => {
  const result = start();
  let found = 0;
  const TRIES = 1500;
  for (let i = 0; i < TRIES; i++) {
    act(() => result.current.spinWheel());
    act(() => vi.advanceTimersByTime(SPIN_MS));
    act(() => result.current.closeEventModal());
    if (!result.current.giving) continue;
    found += 1;
    act(() => result.current.giveCase(0));
  }
  expect(Math.abs(found / TRIES - BONUS_CHANCE)).toBeLessThan(0.035);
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
    act(() => result.current.giveCase(0)); // se c'era la cassa bonus
  }
});

it('uno scatto per ogni carta che passa, sempre più lenti', () => {
  const from = timing.centerOf(15);
  const ticks = timing.tickTimes(from, timing.centerOf(80));
  expect(ticks).toHaveLength(65);
  expect(ticks[0]).toBeGreaterThan(timing.OPEN_MS / 1000); // prima si apre la cassa
  expect(ticks.at(-1)).toBeLessThan((timing.OPEN_MS + timing.SPIN_MS) / 1000);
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
