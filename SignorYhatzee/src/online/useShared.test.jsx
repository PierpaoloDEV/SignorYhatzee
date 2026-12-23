import { useState } from 'react';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { OnlineContext } from './context';
import { useShared } from './useShared';

// Un gioco minimo: a turno si aggiunge 1, solo l'host azzera
const RULES = {
  who: ({ turn }, action) => (action === 'add' ? ['Ada', 'Bob'][turn] : undefined),
  publicView: ({ total, turn }) => ({ total, turn }),
  secretOf: ({ secrets }, name) => secrets[name],
};
function useGame() {
  const [{ total, turn }, set] = useState({ total: 0, turn: 0 });
  return {
    total, turn, secrets: { Ada: 'a', Bob: 'b' },
    add: (n = 1) => set((s) => ({ total: s.total + n, turn: 1 - s.turn })),
    reset: () => set({ total: 0, turn: 0 }),
  };
}
const members = [{ id: '1', name: 'Ada', connected: true }, { id: '2', name: 'Bob', connected: true }];
const setup = (over) => {
  let net = {
    me: members[0], members, isHost: true, isConnected: true, channel: { view: null, seq: 0, secret: null, save: null },
    publish: vi.fn(), send: vi.fn(), consume: vi.fn(), nextAction: null, ...over,
  };
  const hook = renderHook(() => useShared(useGame(), RULES), {
    wrapper: ({ children }) => <OnlineContext.Provider value={net}>{children}</OnlineContext.Provider>,
  });
  return { hook, net: () => net, change: (patch) => { net = { ...net, ...patch }; hook.rerender(); } };
};

describe('useShared', () => {
  it('offline lascia il gioco com\'è', () => {
    const { result } = renderHook(() => useShared(useGame(), RULES));
    act(() => result.current.add(2));
    expect(result.current).toMatchObject({ total: 2, online: null });
    expect(result.current.can('reset')).toBe(true);
  });

  it('l\'host pubblica la vista comune e i segreti separati', () => {
    const { net } = setup();
    expect(net().publish).toHaveBeenCalledTimes(1);
    expect(net().publish.mock.calls[0][0]).toMatchObject({ view: { total: 0, turn: 0 }, secrets: { 1: 'a', 2: 'b' } });
  });

  it('l\'host esegue solo le mosse di chi è di turno, e una sola volta', () => {
    const { hook, net, change } = setup();
    const seqNow = () => net().publish.mock.calls.at(-1)[0].seq;
    const remote = (from, action, seq = seqNow(), args = []) => change({ nextAction: { from, action, args, seq } });
    remote('2', 'add');
    expect(hook.result.current.total).toBe(0);
    act(() => hook.result.current.add());
    const seq = seqNow();
    remote('2', 'add', seq);
    expect(hook.result.current).toMatchObject({ total: 2, turn: 0 });
    act(() => hook.result.current.add());
    remote('2', 'add', seq); // vecchia: lo stato nel frattempo è cambiato
    remote('2', 'reset');
    remote('2', 'constructor');
    remote('9', 'add');
    expect(hook.result.current.total).toBe(3);
  });

  it('l\'host gioca per chi è scollegato', () => {
    const { hook, change } = setup();
    act(() => hook.result.current.add());
    expect(hook.result.current.can('add')).toBe(false);
    change({ members: [members[0], { ...members[1], connected: false }] });
    act(() => hook.result.current.add());
    expect(hook.result.current.total).toBe(2);
  });

  it('gli altri vedono lo stato ricevuto e mandano le mosse, senza l\'evento del tocco', () => {
    const { hook, net, change } = setup({ isHost: false, me: members[1], channel: { view: { total: 5, turn: 0 }, seq: 9, secret: 'b' } });
    expect(hook.result.current).toMatchObject({ total: 5, secret: 'b' });
    act(() => hook.result.current.add());
    expect(net().send).not.toHaveBeenCalled();
    change({ channel: { view: { total: 6, turn: 1 }, seq: 10, secret: 'b' } });
    act(() => { hook.result.current.add({ nativeEvent: {} }); hook.result.current.reset(); });
    expect(net().send.mock.calls).toEqual([['add', [], 10]]);
    expect(net().publish).not.toHaveBeenCalled();
    change({ isConnected: false });
    expect(hook.result.current.can('add')).toBe(false);
  });
});
