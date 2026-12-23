import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CATEGORIES } from '../constants';
import { load } from '../../../utils/storage';
import { useGameState } from './useGameState';

let face; // faccia forzata per tutti i dadi

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  face = 5;
  vi.spyOn(Math, 'random').mockImplementation(() => (face - 0.5) / 6);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const baseMatch = (over = {}) => ({
  setup: false, players: ['Ada', 'Bob'], scores: [{}, {}], player: 0, rollsLeft: 3,
  betMode: 'SCELTA', trapMode: 'VISIBILE', rulesMode: 'SOLO_YAHTZEE', ...over,
});
const local = (over) => renderHook(() => useGameState(null, baseMatch(over)));
const roll = (hook) => {
  act(() => hook.result.current.rollDice());
  act(() => vi.advanceTimersByTime(400));
};
const settle = (hook) => {
  for (let i = 0; i < 10; i++) {
    const s = hook.result.current;
    if (s.popup) act(() => s.handleClosePopup());
    else if (s.showPlayerPicker) {
      const total = s.popupPickerEvents.reduce((sum, e) => sum + e.sips, 0);
      act(() => s.handlePickerDone(Array(total).fill('Bob')));
    } else if (s.showTrapModal) act(() => s.selectTrap(null));
    else if (s.showRuleModal) act(() => s.applyRule(null));
    else return;
  }
};
const scored = (...keys) => Object.fromEntries(keys.map((k) => [k, 0]));
const allBut = (key) => scored(...CATEGORIES.map((c) => c.key).filter((k) => k !== key));

describe('partita locale', () => {
  it('con Yahtzee extra si giocano comunque 13 caselle a testa e la partita finisce', () => {
    const hook = local();
    const order = ['yahtzee', ...CATEGORIES.map((c) => c.key).filter((k) => k !== 'yahtzee')];
    let moves = 0;
    while (!hook.result.current.isGameOver() && moves < 40) {
      const s = hook.result.current;
      face = s.player === 0 ? 5 : 1 + (moves % 6);
      roll(hook);
      const open = order.find((k) => hook.result.current.scores[s.player][k] === undefined);
      act(() => hook.result.current.selectCategory(open));
      settle(hook);
      moves++;
    }
    expect(moves).toBe(26);
    expect(hook.result.current.scores[0]._yahtzeeCount).toBeGreaterThan(1);
  });

  it('l\'ultima bevuta si vede prima della classifica', () => {
    const complete = scored(...CATEGORIES.map((c) => c.key));
    const hook = local({ player: 1, scores: [complete, allBut('fourKind')] });
    roll(hook);
    act(() => hook.result.current.selectCategory('fourKind'));
    expect(hook.result.current.popup).toContain('Scegli 2 che bevono');
    expect(hook.result.current.isGameOver()).toBe(false);
    act(() => hook.result.current.handleClosePopup());
    expect(hook.result.current.showPlayerPicker).toBe(true);
    act(() => hook.result.current.handlePickerDone(['Ada', 'Ada']));
    expect(hook.result.current.showTrapModal).toBe(false);
    expect(hook.result.current.isGameOver()).toBe(true);
    expect(hook.result.current.drinkStats.Ada).toBe(2);
  });

  it('le bevute a metà turno contano nelle statistiche e il turno continua', () => {
    const hook = local({ activeRules: [{ type: 'special', key: 'parity_rule' }] });
    roll(hook);
    expect(hook.result.current.popup).toContain('Pari o Dispari');
    expect(hook.result.current.drinkStats).toEqual({ Ada: 1 });
    act(() => hook.result.current.handleClosePopup());
    expect(hook.result.current).toMatchObject({ player: 0, rollsLeft: 2, popup: null });
  });

  it('la Regola Simo fa scegliere chi beve senza passare il turno', () => {
    const hook = local({ activeRules: [{ type: 'special', key: 'simo_rule' }] });
    let n = 0;
    Math.random.mockImplementation(() => ([1, 2, 3, 3, 1][n++ % 5] - 0.5) / 6);
    roll(hook);
    act(() => hook.result.current.handleClosePopup());
    expect(hook.result.current.showPlayerPicker).toBe(true);
    act(() => hook.result.current.handlePickerDone(['Bob']));
    expect(hook.result.current).toMatchObject({ player: 0, rollsLeft: 2, showPlayerPicker: false });
    expect(hook.result.current.drinkStats).toEqual({ Bob: 1 });
  });

  it('chiudere due volte lo stesso popup non salta un turno', () => {
    const hook = local({ players: ['Ada', 'Bob', 'Carlo'], scores: [{}, {}, {}] });
    roll(hook);
    act(() => hook.result.current.selectCategory('ones'));
    const { handleClosePopup } = hook.result.current;
    act(() => handleClosePopup());
    act(() => hook.result.current.handleClosePopup());
    expect(hook.result.current.player).toBe(1);
  });

  it('trappola e nuova regola nello stesso turno si fanno entrambe', () => {
    const hook = local({ scores: [{ yahtzee: 50 }, {}] });
    roll(hook);
    act(() => hook.result.current.selectCategory('fourKind'));
    act(() => hook.result.current.handleClosePopup());
    act(() => hook.result.current.handlePickerDone(Array(hook.result.current.popupPickerEvents.reduce((s, e) => s + e.sips, 0)).fill('Bob')));
    expect(hook.result.current.showTrapModal).toBe(true);
    act(() => hook.result.current.selectTrap('chance'));
    expect(hook.result.current.showRuleModal).toBe(true);
    act(() => hook.result.current.applyRule({ type: 'special', key: 'mirsi' }));
    expect(hook.result.current).toMatchObject({ player: 1, traps: ['chance'] });
    expect(hook.result.current.activeRules).toHaveLength(1);
  });

  it('in modalità Caos la regola appena creata non viene persa a fine giro', () => {
    const hook = local({ player: 1, showRuleModal: true, rulesMode: 'CAOS_1' });
    act(() => hook.result.current.applyRule({ type: 'special', key: 'mirsi' }));
    const keys = hook.result.current.activeRules.map((r) => r.key);
    expect(keys).toContain('mirsi');
    expect(new Set(keys).size).toBe(2);
  });

  it('si salva, si riprende e ricominciando azzera le statistiche', () => {
    const hook = local({ drinkStats: { Ada: 3 } });
    roll(hook);
    const saved = load('yahtzee');
    expect(saved).toMatchObject({ rollsLeft: 2, dice: [5, 5, 5, 5, 5] });
    const resumed = renderHook(() => useGameState(null, saved));
    expect(resumed.result.current).toMatchObject({ rollsLeft: 2, players: ['Ada', 'Bob'] });
    act(() => resumed.result.current.restartGame());
    expect(resumed.result.current.drinkStats).toEqual({});
    act(() => resumed.result.current.returnToSetup());
    expect(load('yahtzee')).toBeNull();
  });

  it('i nomi doppi vengono distinti', () => {
    const hook = renderHook(() => useGameState());
    act(() => hook.result.current.setPlayerNames(['Ada', 'ada ', '']));
    act(() => hook.result.current.startGame());
    expect([...hook.result.current.players].sort()).toEqual(['Ada', 'ada 2']);
  });
});

describe('online', () => {
  const room = (over = {}) => ({
    isConnected: true, isHost: true, playerId: 'a', lastReceivedState: null,
    players: ['a', 'b', 'c'].map((id) => ({ id, name: id, connected: true })),
    syncState: vi.fn(), sendAction: vi.fn(), kickPlayer: vi.fn(), ...over,
  });
  const state = (over) => ({ ...baseMatch({ players: ['Ada', 'Bob', 'Carlo'], scores: [{}, {}, {}] }), playerIds: ['a', 'b', 'c'], ...over });

  it('l\'host esegue solo mosse valide del giocatore di turno', () => {
    const mp = room({ lastReceivedState: state({ player: 1 }) });
    const hook = renderHook(() => useGameState(mp));
    const remote = (from, action, payload) => act(() => hook.result.current.handleRemoteAction({ from, action, payload }));
    remote('c', 'ROLL_DICE');
    expect(hook.result.current.rolling).toBe(false);
    remote('b', 'ROLL_DICE');
    act(() => vi.advanceTimersByTime(400));
    expect(hook.result.current.rollsLeft).toBe(2);
    remote('b', 'SELECT_CATEGORY', { cat: '__proto__' });
    remote('b', 'TOGGLE_HOLD', { index: 99 });
    remote('b', 'APPLY_RULE', { rule: { type: 'custom', part1: 'x' } });
    remote('b', 'SELECT_CATEGORY');
    expect(hook.result.current).toMatchObject({ player: 1, held: [false, false, false, false, false], activeRules: [] });
    expect(hook.result.current.scores[1]).toEqual({});
  });

  it('chi rientra come host non invia mai uno stato vuoto', () => {
    const mp = room({ isHost: false, playerId: null, players: [] });
    const hook = renderHook((props) => useGameState(props), { initialProps: mp });
    const syncState = vi.fn();
    hook.rerender(room({ syncState, lastReceivedState: state({ rollsLeft: 1, rolling: true }) }));
    expect(syncState).toHaveBeenCalled();
    syncState.mock.calls.forEach(([sent]) => expect(sent).toMatchObject({ setup: false, rollsLeft: 1, rolling: false }));
  });

  it('il guest manda le mosse all\'host solo nel suo turno', () => {
    const mp = room({ isHost: false, playerId: 'b', lastReceivedState: state({ player: 0 }) });
    const hook = renderHook((props) => useGameState(props), { initialProps: mp });
    act(() => hook.result.current.rollDice());
    expect(mp.sendAction).not.toHaveBeenCalled();
    hook.rerender({ ...mp, lastReceivedState: state({ player: 1 }) });
    act(() => hook.result.current.rollDice());
    expect(mp.sendAction).toHaveBeenCalledWith('ROLL_DICE', undefined);
    hook.rerender({ ...mp, isConnected: false });
    expect(hook.result.current.isMyTurn).toBe(false);
  });

  it('animazione Yahtzee e avviso di disconnessione arrivano anche al guest', () => {
    const mp = room({ isHost: false, playerId: 'b', lastReceivedState: state({ player: 0, rollsLeft: 2, dice: [4, 4, 4, 4, 4] }) });
    const hook = renderHook((props) => useGameState(props), { initialProps: mp });
    expect(hook.result.current.yahtzeeRoll).not.toBeNull();
    expect(hook.result.current.currentIsOffline).toBe(false);
    hook.rerender({ ...mp, players: mp.players.map((p) => ({ ...p, connected: p.id !== 'a' })) });
    expect(hook.result.current.currentIsOffline).toBe(true);
  });

  it('chi lascia la stanza esce dalla partita senza spostare il turno degli altri', () => {
    const mp = room({ lastReceivedState: state({ player: 2, rollsLeft: 1 }) });
    const hook = renderHook((props) => useGameState(props), { initialProps: mp });
    hook.rerender({ ...mp, players: mp.players.filter((p) => p.id !== 'a' && p.id !== 'b').concat(mp.players[0]) });
    expect(hook.result.current).toMatchObject({ players: ['Ada', 'Carlo'], player: 1, rollsLeft: 1 });
    hook.rerender({ ...mp, players: [mp.players[0]] });
    expect(hook.result.current.setup).toBe(true);
  });
});

describe('casi limite', () => {
  it('la trappola della scommessa vinta resta anche se ne scatta una vecchia', () => {
    const hook = local({ bet: 'fullHouse', betWithTrap: true, traps: ['fullHouse'], dice: [3, 3, 3, 4, 4], rollsLeft: 1 });
    act(() => hook.result.current.selectCategory('fullHouse'));
    expect(hook.result.current.popup).toContain('CADUTO NELLA TRAPPOLA');
    expect(hook.result.current.traps).toEqual(['fullHouse']);
  });

  it("se esce l'ultimo del giro durante il suo turno, il giro si conta", () => {
    const hook = local({
      players: ['Ada', 'Bob', 'Carlo'], scores: [{}, {}, {}], player: 2, roundCount: 3, rulesMode: 'CAOS_4',
    });
    act(() => hook.result.current.removePlayer(2));
    expect(hook.result.current).toMatchObject({ player: 0, roundCount: 4 });
    expect(hook.result.current.activeRules).toHaveLength(1);
    expect(hook.result.current.popup).toContain('MODALITÀ CAOS');
  });
});
