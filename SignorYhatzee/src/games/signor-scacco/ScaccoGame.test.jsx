import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openTestRoom } from '../../online/testRoom';
import { save } from '../../utils/storage';
import ScaccoGame from './ScaccoGame';
import { newGame } from './utils/engine';

const NAMES = ['Ada', 'Bob', 'Carla'];
const open = (over) => newGame({ kind: 'chess', playerNames: ['Ada', 'Bob'], white: 0, ...over });

beforeEach(() => { vi.useFakeTimers(); localStorage.clear(); });
afterEach(() => { cleanup(); vi.useRealTimers(); document.body.innerHTML = ''; });

describe('online', () => {
  const room = (over) => openTestRoom(ScaccoGame, NAMES, open(over));
  const square = (r, name, at) => r.on(name).getByRole('button', { name: new RegExp(`^${at}`) });
  const play = (r, name, from, to) => { [from, to].forEach((at) => { fireEvent.click(square(r, name, at)); r.settle(); }); };
  const game = (r) => r.channel().view.game;

  it('muove solo chi è di turno, dal suo telefono, e chi guarda non tocca niente', () => {
    const r = room();
    expect(NAMES.map((n) => square(r, n, 'e2').disabled)).toEqual([false, true, true]);
    play(r, 'Ada', 'e2', 'e4');
    expect(NAMES.map((n) => square(r, n, 'd7').disabled)).toEqual([true, false, true]);
    play(r, 'Bob', 'd7', 'd5');
    play(r, 'Ada', 'e4', 'd5');
    NAMES.forEach((n) => r.on(n).getByText(/Bob beve 1 sorso/));
    expect(game(r).drunk).toEqual([0, 1]);
  });

  it('ognuno vede i suoi pezzi in basso', () => {
    const r = room();
    const last = (i) => [...r.boxes[i].querySelectorAll('.scacco-square')].at(-1).getAttribute('aria-label');
    expect([0, 1, 2].map(last)).toEqual(['h1, torre bianca', 'a8, torre nera', 'h1, torre bianca']);
  });

  it('ci ripensa solo chi ha mosso, e la patta la decide l\'altro', () => {
    const r = room();
    play(r, 'Ada', 'e2', 'e4');
    const button = (name, label) => r.on(name).getByRole('button', { name: label });
    expect(NAMES.map((n) => button(n, /Ci ripenso/).disabled)).toEqual([false, true, true]);
    r.tap('Ada', /Ci ripenso/);
    r.tap('Ada', 'Bevo!');
    expect(game(r)).toMatchObject({ drunk: [2, 0], position: { turn: 'w' } });
    r.tap('Ada', /Patta/);
    r.tap('Ada', 'Chiedi la patta');
    expect(r.on('Ada').queryByRole('button', { name: /Accetto/ })).toBeNull();
    r.tap('Bob', /No, si gioca/);
    expect(game(r)).toMatchObject({ offer: null, drunk: [3, 0] });
  });

  it('ci si arrende anche quando non è il proprio turno, e non per gli altri', () => {
    const r = room();
    expect(r.on('Carla').getByRole('button', { name: /Mi arrendo/ }).disabled).toBe(true);
    r.tap('Bob', /Mi arrendo/);
    r.tap('Bob', 'Mi arrendo');
    expect(game(r).result).toMatchObject({ winner: 0, reason: 'resigned' });
    r.on('Bob').getByText(/Continua/);
    r.tap('Ada', /Continua/);
    NAMES.forEach((n) => r.on(n).getByText('Rivincita', { exact: false, selector: n === 'Ada' ? 'button' : 'p' }));
  });

  it('per chi non è collegato muove l\'host', () => {
    const r = room();
    play(r, 'Ada', 'e2', 'e4');
    r.disconnect('Bob');
    play(r, 'Ada', 'e7', 'e5');
    expect(game(r).position.turn).toBe('w');
  });
});

describe('su un telefono solo', () => {
  const tap = (at) => fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${at}`) }));
  const start = (game) => { save('scacco', game); render(<ScaccoGame onExit={() => {}} />); };
  const empty = (pieces) => Array.from({ length: 64 }, (_, i) => pieces[i] ?? null);

  it('si sceglie il gioco e chi ha i bianchi', () => {
    render(<ScaccoGame onExit={() => {}} />);
    [...document.querySelectorAll('.player-names input')].forEach((input, i) => fireEvent.change(input, { target: { value: NAMES[i] } }));
    fireEvent.click(screen.getByRole('button', { name: 'Gioco: successivo' }));
    fireEvent.click(screen.getByRole('button', { name: 'Ha i bianchi e inizia: precedente' }));
    fireEvent.click(screen.getByRole('button', { name: /Inizia/ }));
    screen.getByText('Muove Bob');
    expect(document.querySelectorAll('.scacco-board--dama .piece')).toHaveLength(24);
  });

  it('la scacchiera non si gira quando tocca ai neri', () => {
    start(open());
    const labels = () => [...document.querySelectorAll('.scacco-square')].map((b) => b.getAttribute('aria-label').slice(0, 2));
    const before = labels();
    tap('e2');
    tap('e4');
    screen.getByText('Muove Bob');
    expect(labels()).toEqual(before);
  });

  it('il pedone che arriva in fondo diventa quello che si sceglie', () => {
    const position = { board: empty({ 8: 'wP', 60: 'wK', 7: 'bK' }), turn: 'w', castling: '', ep: null, quiet: 0, seen: {} };
    start({ ...open(), position });
    tap('a7');
    tap('a8');
    fireEvent.click(screen.getByRole('button', { name: 'torre' }));
    screen.getByRole('button', { name: 'a8, torre bianca' });
    screen.getByText(/Promozione: torre · ⚠️ Scacco! Al prossimo si beve/);
  });

  it('a dama la presa con più strade si tocca un salto alla volta', () => {
    // Dalla stessa pedina due prese doppie: a sinistra poi a sinistra, o a destra
    const board = empty({ 52: 'wM', 43: 'bM', 25: 'bM', 27: 'bM', 0: 'bM' });
    start({ ...open({ kind: 'dama' }), position: { board, turn: 'w', quiet: 0, seen: {} } });
    screen.getByText('👊 Ada, devi mangiare');
    tap('e2');
    tap('c4');
    screen.getByRole('button', { name: 'c4, pedina bianca' });
    tap('e6');
    screen.getByText(/2 pedine mangiate/);
    screen.getByText(/Bob beve 2 sorsi/);
  });

  it('scacco matto: la scacchiera resta in vista, poi la classifica', () => {
    const position = { board: empty({ 0: 'bK', 17: 'wK', 10: null, 63: 'wR' }), turn: 'w', castling: '', ep: null, quiet: 0, seen: {} };
    start({ ...open(), position });
    tap('h1');
    tap('h8');
    screen.getByText(/Scacco matto/);
    expect(document.querySelectorAll('.scacco-square:not(:disabled)')).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: /Continua/ }));
    expect(document.querySelector('.winner-name').textContent).toBe('Ada');
    fireEvent.click(screen.getByRole('button', { name: /Rivincita/ }));
    screen.getByText('Muove Bob'); // ci si scambia i colori
  });
});
