import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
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
