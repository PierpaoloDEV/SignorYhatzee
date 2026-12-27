import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openTestRoom } from '../../online/testRoom';
import { load, save } from '../../utils/storage';
import RouletteGame from './RouletteGame';
import { newGame } from './utils/engine';

const NAMES = ['Ada', 'Bob', 'Carla', 'Dino']; // Dino guarda
const game = (shells, { items = {}, lives = {}, mode = 'quick', ...over } = {}) => {
  const g = newGame({ playerNames: NAMES.slice(0, 3), mode });
  return {
    ...g, turn: 0, shells, left: shells.length, loads: 1, loaded: { live: shells.filter(Boolean).length, blank: shells.filter((s) => !s).length },
    event: { type: 'load' }, players: g.players.map((p, i) => ({ ...p, items: items[i] ?? [], lives: lives[i] ?? p.lives })), ...over,
  };
};

beforeEach(() => { vi.useFakeTimers(); localStorage.clear(); });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); document.body.innerHTML = ''; });

describe('online', () => {
  const open = (...args) => {
    const r = openTestRoom(RouletteGame, NAMES, game(...args));
    const view = () => r.channel().view.game;
    const wait = (ms) => { act(() => vi.advanceTimersByTime(ms)); r.settle(); };
    const sees = (label) => NAMES.filter((n) => r.on(n).queryAllByRole('button', { name: label }).length > 0);
    return { ...r, view, wait, sees };
  };

  it('spara solo chi è di turno, e la scena si vede su tutti i telefoni', () => {
    const r = open([true, false, false]);
    expect(r.sees(/Su un altro/)).toEqual(['Ada']);
    r.tap('Ada', /Su un altro/);
    r.tap('Ada', /Bob/);
    NAMES.forEach((n) => r.on(n).getByText('🎯 Ada punta Bob…'));
    expect(r.view().players[1].lives).toBe(3); // ancora non si sa niente
    r.wait(1900);
    NAMES.forEach((n) => { r.on(n).getByText('BANG'); r.on(n).getByText('⚡ Bob perde una vita e beve 1 sorso'); });
    expect(r.sees(/Su un altro/)).toEqual([]);
    r.wait(3000);
    expect(r.sees(/Su un altro/)).toEqual(['Bob']);
    expect(r.view().players[1]).toMatchObject({ lives: 2, drunk: 1 });
  });

  it('l\'ordine dei colpi non arriva mai agli altri telefoni', () => {
    const r = open([true, false, false], { turn: 1, items: { 1: ['lens'] } });
    expect(r.view().shells).toEqual([]);
    r.tap('Bob', 'Lente');
    r.tap('Bob', 'Usa');
    r.wait(300);
    r.on('Bob').getByText('Il prossimo è carico');
    ['Ada', 'Carla', 'Dino'].forEach((n) => expect(r.on(n).queryByText(/Il prossimo è/)).toBe(null));
    expect(r.view().pending).not.toHaveProperty('live');
    expect(r.channel().secrets).toEqual({ Ada: null, Bob: { live: true, at: 0 }, Carla: null, Dino: null });
    expect(r.sees(/Su di me/)).toEqual([]);
    r.tap('Bob', 'Nascondi');
    expect(r.channel().secrets.Bob).toBe(null);
    expect(r.sees(/Su di me/)).toEqual(['Bob']);
  });

  it('chi si spara a vuoto sceglie chi beve, gli altri aspettano', () => {
    const r = open([false, true, true], { turn: 1 });
    r.tap('Bob', /Su di me/);
    r.wait(1900);
    r.wait(1300);
    ['Ada', 'Carla', 'Dino'].forEach((n) => within(r.on(n).getByRole('dialog')).getByText('Bob'));
    r.tap('Bob', /Carla/);
    expect(r.view().players.map((p) => p.drunk)).toEqual([0, 0, 1]);
    expect(r.sees(/Su di me/)).toEqual(['Carla']);
  });

  it('per chi non è collegato gioca l\'host, che vede anche quello che si guarda di nascosto', () => {
    const r = open([false, true], { turn: 1, items: { 1: ['lens'] } });
    r.disconnect('Bob');
    r.tap('Ada', 'Lente');
    r.tap('Ada', 'Usa');
    r.wait(300);
    r.on('Ada').getByText('Il prossimo è a vuoto');
    r.tap('Ada', 'Nascondi');
    r.on('Ada').getByRole('button', { name: /Su di me/ });
  });

  it('i colpi di una ricarica li contano tutti, poi spariscono', () => {
    const r = open([false], { turn: 0 });
    r.tap('Ada', /Su un altro/);
    r.tap('Ada', /Bob/);
    r.wait(1900);
    r.wait(1300);
    NAMES.forEach((n) => r.on(n).getByText(/Guardate bene: \d carichi e \d a vuoto/));
    r.wait(8 * 170 + 3000);
    NAMES.forEach((n) => r.on(n).getByText(/si va a memoria/));
    expect(r.view().players.map((p) => p.items.length)).toEqual([2, 2, 2]);
    expect(r.sees(/Su di me/)).toEqual(['Bob']);
  });
});

describe('su un telefono solo', () => {
  const start = (...args) => { save('roulette', game(...args)); render(<RouletteGame onExit={() => {}} />); };
  const tap = (name) => fireEvent.click(screen.getAllByRole('button', { name }).at(-1));
  const wait = (ms) => act(() => vi.advanceTimersByTime(ms));

  it('si sceglie la partita, e in quattro la Classica ha una vita in meno', () => {
    render(<RouletteGame onExit={() => {}} />);
    NAMES.forEach((name, i) => fireEvent.change(document.querySelectorAll('.player-names input')[i], { target: { value: name } }));
    screen.getByText('Una manche, 3 vite e 2 oggetti a ricarica');
    tap('A vuoto su di te: scegli chi beve: successivo');
    tap('A vuoto su un altro: bevi: successivo');
    tap('Partita: successivo');
    screen.getByText('Tre manche: 2, 3, 4 vite e 1, 2, 3 oggetti a ricarica');
    tap(/Inizia/);
    screen.getByText('Manche 1');
    wait(1600);
    screen.getByText(/Guardate bene/);
    expect(screen.queryByRole('button', { name: /Su di me/ })).toBe(null);
    wait(8 * 170 + 3000);
    expect(screen.getByRole('button', { name: /Su di me/ }).textContent).toContain('Carico: perdi una vita');
    expect(screen.getByRole('button', { name: /Su un altro/ }).textContent).toContain('A vuoto: bevi 1');
    expect(load('roulette')).toMatchObject({ braveGives: false, missDrinks: true });
    tap('Nuova partita');
    tap('Sì, nuova partita');
    screen.getByText('✅ Sì'); // le scelte restano
    screen.getByText('❌ No');
  });

  it('se è a scelta, chi spara a vuoto a un altro beve', () => {
    start([false, true], { missDrinks: true });
    tap(/Su un altro/);
    tap(/Bob/);
    wait(1900);
    screen.getByText('🦆 A vuoto: Bob è ancora in piedi, e Ada beve 1 sorso');
    expect(load('roulette').players[0].drunk).toBe(0); // si salva a scena finita
    wait(1300);
    expect(load('roulette').players[0].drunk).toBe(1);
  });

  it('con la lente gli altri prima si girano', () => {
    start([true, false], { items: { 0: ['lens'] } });
    tap('Lente');
    tap('Usa');
    wait(300);
    screen.getByText('Può guardare solo Ada');
    expect(screen.queryByText(/Il prossimo è/)).toBe(null);
    tap(/Fammi vedere/);
    screen.getByText('Il prossimo è carico');
  });

  it('col telefono la nonna dice dov\'è un colpo carico, o che sono finiti', () => {
    const call = () => { tap('Telefono'); tap('Usa'); wait(300); tap(/Fammi vedere/); };
    start([false, false, true], { items: { 0: ['phone'] } });
    call();
    screen.getByText('Il 3° colpo da adesso è carico');
    cleanup();
    start([false, false], { items: { 0: ['phone'] } });
    call();
    screen.getByText(/di colpi carichi non ce ne sono più/);
  });

  it('frullatore e colpo in più si raccontano a tutti, e il colpo si vede rivedendo il caricatore', () => {
    start([false, false, true], { items: { 0: ['blend', 'extra'] } });
    tap('Frullatore'); tap('Usa');
    screen.getByText(/Tutto frullato/);
    wait(1300);
    tap('Colpo in più'); tap('Usa');
    screen.getByText('🧨 Ada ha infilato un colpo carico in più, chissà dove');
    wait(1300);
    tap(/Non ti ricordi i colpi/);
    expect(screen.getByRole('dialog').querySelectorAll('.roulette-shell--live')).toHaveLength(2);
  });

  it('l\'adrenalina ruba le manette e chiede chi ammanettare', () => {
    start([false, true], { items: { 0: ['steal'], 1: ['cuffs'] } });
    tap('Adrenalina');
    expect(screen.getByRole('button', { name: /Carla/ }).disabled).toBe(true); // non ha niente
    tap(/Bob/);
    tap(/Manette/);
    tap('Carla');
    screen.getByText(/Rubato a Bob! 🔗 Carla è in manette/);
  });

  it('chiudendo l\'app a metà di uno sparo si ritrova la partita di prima', () => {
    start([true, false]);
    tap(/Su di me/);
    wait(2500);
    expect(load('roulette').players[0].lives).toBe(3);
    wait(3000);
    expect(load('roulette').players[0].lives).toBe(2);
  });

  it('un doppio tocco spara una volta sola', () => {
    start([true, true, false, false]);
    const button = screen.getByRole('button', { name: /Su di me/ });
    fireEvent.click(button);
    fireEvent.click(button);
    wait(1900);
    wait(3000);
    expect(load('roulette').left).toBe(3);
  });

  it('l\'ultima papera dà i suoi sorsi, poi c\'è la classifica', () => {
    start([true, false], { lives: { 1: 1, 2: 0 }, fallen: [2] });
    tap(/Su un altro/); // è rimasto solo Bob, non serve scegliere
    wait(1900);
    wait(3000);
    screen.getByText('Vince Ada!');
    tap(/Bob/);
    screen.getByText('L\'ultima papera in piedi');
    screen.getByText('🍻 Sorsi bevuti: 8');
    tap(/Rivincita/);
    screen.getByText(/Guardate bene/);
  });
});
