import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { save } from '../../utils/storage';
import { BOARD_SIZE } from './constants';
import { useDragoGame } from './hooks/useDragoGame';
import { CELLS } from './constants/cells';
import { plannedSips } from '../../utils/sips';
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

it('conta i sorsi segnati nella finestra e quelli corretti a mano', () => {
  const { result } = playFrom([3, 0], 1);
  act(() => result.current.closeEventModal([0, 2]));
  act(() => result.current.closeEventModal(['x', -4])); // da un altro telefono può arrivare di tutto
  act(() => result.current.changeSips(0, 50));
  act(() => result.current.changeSips(1, -1));
  expect(result.current.drunk).toEqual([1, 1]);
  act(() => result.current.changeSips(0, -1));
  act(() => result.current.changeSips(0, -1));
  expect(result.current.drunk).toEqual([0, 1]);
});

it('i sorsi già segnati sono quelli scritti nella casella', () => {
  const certain = CELLS.filter((c) => c.sips);
  expect(certain.length).toBeGreaterThan(15);
  for (const { numero, testo, sips } of certain) {
    const drinks = /bev|bere|sors|shot|brindisi/i.test(testo);
    expect(drinks, `casella ${numero}`).toBe(true);
    const written = testo.match(/(\d) sors/)?.[1];
    if (written && !sips.dice && numero !== 60) expect(Object.values(sips), `casella ${numero}`).toEqual([Number(written)]);
  }
  expect(plannedSips(CELLS[59].sips, 3, 1)).toEqual([4, 3, 4]);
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

it('una partita nuova non riceve il lancio della precedente', () => {
  const { result } = renderHook(() => useDragoGame());
  act(() => result.current.setPlayerNames(['Ada', 'Bob']));
  act(() => result.current.startGame());
  act(() => result.current.rollDice());
  act(() => result.current.resetGame());
  act(() => result.current.setPlayerNames(['Zoe', 'Ugo']));
  act(() => result.current.startGame());
  act(() => vi.advanceTimersByTime(5000));
  expect(result.current.players.map((p) => [p.name, p.position])).toEqual([['Zoe', 0], ['Ugo', 0]]);
  expect(result.current.eventModalOpen).toBe(false);
});

it('con la Squama di Drago non si torna indietro', () => {
  const at = (...positions) => positions.map((position) => ({ position }));
  const land = (positions, numero) => applyLanding(at(...positions), 0, numero - 1, CELLS[numero - 1], [0]).map((p) => p.position + 1);
  expect(land([49, 9], 64)).toEqual([64, 10]); // niente ritorno alla 55
  expect(land([49, 9], 17)).toEqual([17, 10]); // niente scambio
  expect(land([49, 59], 56)).toEqual([56, 57]); // gli altri arretrano
  expect(land([0, 9], 5)).toEqual([10, 10]); // in avanti si va comunque
  // Non si ruba a chi ha la Squama
  expect(applyLanding(at(49, 59), 0, 52, CELLS[52], [1])).toEqual(at(52, 59));
});

it('la Squama vale per i 2 lanci dopo e la finestra lo dice', () => {
  const player = (name, position) => ({ name, color: 'red', position });
  vi.spyOn(Math, 'random').mockReturnValue(0.5); // sempre 4
  save('drago', {
    phase: 'playing', playerNames: ['Ada', 'Bob'], currentPlayerIndex: 0,
    players: [player('Ada', 59), player('Bob', 0)], lastingEffects: [{ player: 0, cell: 47, turnsLeft: 1 }],
  });
  const { result } = renderHook(() => useDragoGame());
  act(() => result.current.rollDice());
  act(() => vi.advanceTimersByTime(5000));
  act(() => vi.advanceTimersByTime(5000));
  expect(result.current.activeCell.numero).toBe(64);
  expect(result.current.players[0].position).toBe(63);
  expect(result.current.saves).toEqual([0]);
});
