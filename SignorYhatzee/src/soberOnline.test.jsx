import { act, cleanup, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { GAMES } from './games/catalog';
import { openTestRoom } from './online/testRoom';
import { NAMES, fixedRandom, playStep, playersOf, soberGame } from './soberPlay';

const START = /Inizia|Scegliete|Distribuisci/;

beforeEach(() => { vi.useFakeTimers(); localStorage.clear(); });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); document.body.innerHTML = ''; });

it.each(GAMES.map((g) => [g.name, g.id]))('%s: nessun telefono di una stanza astemia parla di alcol', async (_, id) => {
  const Game = await soberGame(id);
  vi.spyOn(Math, 'random').mockImplementation(fixedRandom(7));
  const room = openTestRoom(Game, NAMES, { playerNames: playersOf(id) });
  const setup = () => room.boxes[0].querySelector('.panel > .btn-primary');
  expect(setup().textContent).toMatch(START);
  fireEvent.click(setup());
  room.settle();
  expect(setup()?.textContent ?? '').not.toMatch(START); // si gioca davvero
  for (let i = 0; i < 40; i++) {
    room.boxes.forEach((box) => { playStep(box, id, i); room.settle(); });
    act(() => vi.advanceTimersByTime(4000));
    room.settle();
  }
}, 60_000);
