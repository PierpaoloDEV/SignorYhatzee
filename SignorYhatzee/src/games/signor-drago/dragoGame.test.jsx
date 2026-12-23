import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { save } from '../../utils/storage';
import { BOARD_SIZE } from './constants';
import { useDragoGame } from './hooks/useDragoGame';
import { CELLS } from './constants/cells';
import { addLastingEffect, applyLanding, startTurnEffects } from './utils/effects';

beforeEach(() => { vi.useFakeTimers(); localStorage.clear(); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

it('chi arriva all\'ultima casella vince e la partita finisce', () => {
  save('drago', {
    phase: 'playing', playerNames: ['Ada', 'Bob'], currentPlayerIndex: 0,
    players: [{ name: 'Ada', color: 'red', position: BOARD_SIZE - 2 }, { name: 'Bob', color: 'blue', position: 3 }],
  });
  const { result } = renderHook(() => useDragoGame());
  act(() => result.current.rollDice());
  act(() => vi.advanceTimersByTime(5000));
  act(() => vi.advanceTimersByTime(5000));
  expect(result.current.activeCell.tipo).toBe('fine');
  act(() => result.current.closeEventModal());
  expect(result.current.phase).toBe('over');
  act(() => result.current.startGame());
  expect(result.current).toMatchObject({ phase: 'playing', currentPlayerIndex: 0 });
  expect(result.current.players.every((p) => p.position === 0)).toBe(true);
});

const playFrom = (positions, roll) => {
  vi.spyOn(Math, 'random').mockReturnValue((roll - 0.5) / 6);
  save('drago', {
    phase: 'playing', playerNames: ['Ada', 'Bob'], currentPlayerIndex: 0,
    players: positions.map((position, i) => ({ name: ['Ada', 'Bob'][i], color: 'red', position })),
  });
  const hook = renderHook(() => useDragoGame());
  act(() => hook.result.current.rollDice());
  act(() => vi.advanceTimersByTime(5000));
  act(() => vi.advanceTimersByTime(5000));
  return hook;
};

it('se una casella sposta il giocatore si attiva anche quella d\'arrivo', () => {
  const { result } = playFrom([3, 0], 1); // dalla 4 alla 5, che vola alla 10
  expect(result.current.activeCell.numero).toBe(5);
  act(() => result.current.closeEventModal());
  expect(result.current).toMatchObject({ eventModalOpen: true, currentPlayerIndex: 0 });
  expect(result.current.activeCell.numero).toBe(10);
  act(() => result.current.closeEventModal());
  expect(result.current).toMatchObject({ eventModalOpen: false, currentPlayerIndex: 1 });
});

it('le catene di caselle finiscono sempre', () => {
  for (let other = 0; other < BOARD_SIZE - 1; other++) {
    for (let start = 0; start < BOARD_SIZE; start++) {
      let players = [{ position: 0 }, { position: other }];
      let index = start;
      let steps = 0;
      do {
        expect(++steps).toBeLessThan(6);
        players = applyLanding(players, 0, index, CELLS[index]);
        if (players[0].position === index) break;
        index = players[0].position;
      } while (true); // eslint-disable-line no-constant-condition
    }
  }
});

it('gli effetti durano quanto dice la casella', () => {
  const turnsActive = (numero) => {
    let effects = addLastingEffect([], 0, CELLS[numero - 1]);
    let turns = 0;
    while ((effects = startTurnEffects(startTurnEffects(effects, 1), 0)).length > 0) turns++;
    return turns;
  };
  expect(turnsActive(19)).toBe(0); // fino all'inizio del prossimo turno
  expect(turnsActive(47)).toBe(2); // per i prossimi 2 lanci
  expect(turnsActive(22)).toBe(3); // per i prossimi 3 turni
  expect(addLastingEffect([], 0, CELLS[1])).toEqual([]);
});

it('lo scambio con il più indietro non fa avanzare chi è già ultimo', () => {
  const swap = { effect: { type: 'swapWithLast' } };
  const at = (...positions) => positions.map((position) => ({ position }));
  expect(applyLanding(at(0, 30), 0, 16, swap)).toEqual(at(16, 30));
  expect(applyLanding(at(0, 5), 0, 16, swap)).toEqual(at(5, 16));
});
