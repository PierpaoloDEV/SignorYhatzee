import { act, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { savedRoomCode } from './session';
import { useRoom } from './useRoom';

const server = vi.hoisted(() => ({ handlers: {} }));
vi.mock('socket.io-client', () => ({
  default: () => ({
    on: (event, handler) => { server.handlers[event] = handler; },
    off: () => {}, connect: () => {}, disconnect: () => {}, emit: () => {},
  }),
}));
const answer = (event, data) => act(() => server.handlers[event](data));

afterEach(() => localStorage.clear());

it('entra nella stanza e la ricorda', () => {
  const { result } = renderHook(() => useRoom());
  answer('room_created', { code: '123456', playerId: 'a', token: 't', hostId: 'a', players: [{ id: 'a', name: 'Ada' }], channels: { game: null, quest: null } });
  expect([result.current.code, result.current.error, savedRoomCode()]).toEqual(['123456', null, '123456']);
});

it('con un server vecchio lo dice, senza entrare a metà', () => {
  const { result } = renderHook(() => useRoom());
  answer('room_created', { code: '1234' });
  expect([result.current.code, savedRoomCode()]).toEqual([null, null]);
  expect(result.current.error).toMatch(/server online va aggiornato/);
});
