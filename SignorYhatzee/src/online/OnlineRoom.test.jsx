import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ALCOHOL } from '../soberPlay';
import { SoberContext } from '../utils/sober';
import OnlineRoom from './OnlineRoom';
import { useRoom } from './useRoom';

vi.mock('./useRoom', () => ({ useRoom: vi.fn() }));
afterEach(cleanup);

const me = { id: 'a', name: 'Ada', connected: true };
const ROOM = { code: '123456', members: [me], me, hostId: 'a', isHost: true, isConnected: true, sober: true, channels: { game: null, quest: null }, actions: [], publish: () => {} };
const channel = (game) => ({ game, view: null, seq: 0, secret: null, save: { playerNames: ['Ada', 'Bob'] } });
const sad = () => document.documentElement.hasAttribute('data-sober');
const show = (room, sober) => {
  cleanup();
  useRoom.mockReturnValue(room);
  render(<SoberContext.Provider value={sober}><OnlineRoom onExit={() => {}} /></SoberContext.Provider>);
  return sad();
};

const EVENING = { totals: [{ name: 'Ada', points: 3, wins: 1, lasts: 0, sips: 4 }, { name: 'Bob', points: 0, wins: 0, lasts: 1, sips: 9 }], live: {}, games: 1, awards: false };
const text = () => document.body.textContent;

it('la stanza mostra la classifica e l\'host fa partire la premiazione per tutti', () => {
  const changeEvening = vi.fn();
  const room = { ...ROOM, sober: false, sharesEvening: true, changeEvening, evening: EVENING };
  show(room, false);
  expect(text()).toContain('1 partita finita');
  fireEvent.click(screen.getByRole('button', { name: /i premi/ }));
  const awarded = changeEvening.mock.calls[0][0](EVENING);
  expect(awarded.awards).toBe(true);

  show({ ...room, isHost: false, evening: awarded }, false);
  expect(text()).toMatch(/Chi ha bevuto di piùBob9 sorsi/);
  expect(text()).toMatch(/Il più sfortunatoBob/);
  expect(screen.queryByRole('button', { name: /Giocate ancora/ })).toBe(null);
  show({ ...room, sober: true, evening: awarded }, false);
  expect(text()).not.toMatch(ALCOHOL);
  show({ ...room, sober: true }, false);
  expect(text().replace('Gioca senza alcol', '')).not.toMatch(/sorsi|🍺/);
});

it('se il server non passa la classifica l\'host lo sa', () => {
  show({ ...ROOM, sharesEvening: false, evening: EVENING }, false);
  expect(text()).toContain('va aggiornato il server');
});

it('da astemi la lobby online è triste, i giochi no', () => {
  expect(show({ code: null }, true)).toBe(true);
  expect(show({ code: null }, false)).toBe(false);
  // Nella stanza conta la scelta dell'host, non la propria
  expect(show(ROOM, false)).toBe(true);
  expect(show({ ...ROOM, sober: false }, true)).toBe(false);
  expect(show({ ...ROOM, channels: { game: channel('drago'), quest: null } }, true)).toBe(false);
  expect(show({ ...ROOM, channels: { game: null, quest: channel('quest') } }, true)).toBe(false);
  cleanup();
  expect(sad()).toBe(false);
});
