import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { save } from '../../utils/storage';
import DragoScreen from './DragoScreen';
import { BOARD_SIZE } from './constants';
import { CELL_POINTS, MAP_HEIGHT, MAP_WIDTH } from './utils/dragonPath';

beforeEach(() => { vi.useFakeTimers(); localStorage.clear(); });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

const start = (...positions) => {
  save('drago', {
    phase: 'playing', playerNames: ['Ada', 'Bob'], currentPlayerIndex: 0,
    players: positions.map((position, i) => ({ name: ['Ada', 'Bob'][i], color: 'red', position })),
  });
  return render(<DragoScreen onExit={() => {}} />);
};
const wait = (ms) => { for (let t = 0; t < ms; t += 50) act(() => vi.advanceTimersByTime(50)); };
const roll = (value) => {
  vi.spyOn(Math, 'random').mockReturnValue((value - 0.5) / 6);
  fireEvent.click(screen.getByRole('button', { name: /Tira il dado/ }));
  wait(1200); // il dado gira e si ferma
};
const missing = () => Number(document.querySelector('.turn-banner').textContent.match(/a (\d+) casell/)?.[1]);

it('le caselle stanno tutte nella mappa, senza coprirsi', () => {
  expect(CELL_POINTS).toHaveLength(BOARD_SIZE);
  CELL_POINTS.forEach(({ x, y }, i) => {
    expect(x > 25 && x < MAP_WIDTH - 45 && y > 25 && y < MAP_HEIGHT - 25, `casella ${i + 1}`).toBe(true);
    CELL_POINTS.slice(0, i).forEach((p, k) => expect(Math.hypot(p.x - x, p.y - y), `${k + 1} e ${i + 1}`).toBeGreaterThan(40));
  });
});

it('la pedina cammina e la finestra si apre solo quando è arrivata', () => {
  start(0, 0);
  expect(missing()).toBe(69);
  roll(3);
  expect(missing()).toBe(69);
  wait(250);
  expect(missing()).toBe(68);
  wait(500);
  expect(missing()).toBe(66);
  expect(screen.queryByRole('dialog')).toBeNull();
  wait(400);
  expect(screen.getByRole('dialog').textContent).toContain('Casella 4');
});

it('se la casella la sposta, riparte quando si chiude la finestra', () => {
  start(3, 0);
  roll(1); // dalla 4 alla 5, che vola alla 10
  wait(700);
  expect(screen.getByRole('dialog').textContent).toContain('Casella 5');
  expect(missing()).toBe(65);
  fireEvent.click(screen.getByRole('button', { name: 'Continua' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  wait(5 * 250 + 500);
  expect(missing()).toBe(60);
  expect(screen.getByRole('dialog').textContent).toContain('Casella 10');
});

it('riprendendo una partita le pedine sono già al loro posto', () => {
  start(40, 12);
  expect(missing()).toBe(29);
  fireEvent.click(screen.getByRole('button', { name: /^12 · / })); // si può leggere una casella
  expect(screen.getByRole('dialog').textContent).toContain('Casella 12');
});
