import { act, cleanup } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { openTestRoom } from '../../online/testRoom';
import { optionsFor } from './options';
import { TOTAL_MS } from './spin';
import WheelGame from './WheelGame';

const OPTIONS = optionsFor(false).length;

beforeEach(() => { vi.useFakeTimers(); localStorage.clear(); });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); document.body.innerHTML = ''; });

it('la cassa bonus la dà chi l\'ha trovata, e la apre dal suo telefono chi la riceve', () => {
  const r = openTestRoom(WheelGame, ['Ada', 'Bob', 'Carla']);
  r.tap('Ada', /Inizia/);
  const openCase = (name) => r.on(name).getByRole('button', { name: /Apri la cassa/ });
  const spin = (name, option, bonus) => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5).mockReturnValueOnce((option + 0.5) / OPTIONS).mockReturnValueOnce(bonus ? 0.999 : 0);
    r.tap(name, /Apri la cassa/);
    act(() => vi.advanceTimersByTime(TOTAL_MS));
    r.settle();
    r.tap(name, 'Continua');
  };

  spin('Ada', 0, true);
  expect(r.on('Bob').queryByRole('button', { name: 'Carla' })).toBeNull(); // sceglie solo Ada
  r.on('Bob').getByText(/Continua/);
  r.tap('Ada', 'Carla');
  expect(['Ada', 'Bob', 'Carla'].map((n) => openCase(n).disabled)).toEqual([true, true, false]);
  r.on('Bob').getByText(/Cassa regalata da/);

  spin('Carla', 1);
  expect(['Ada', 'Bob', 'Carla'].map((n) => openCase(n).disabled)).toEqual([true, false, true]);
});
