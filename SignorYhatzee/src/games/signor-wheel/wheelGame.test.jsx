import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { save } from '../../utils/storage';
import { useWheelGame } from './hooks/useWheelGame';

const SPIN_MS = 4000;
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
