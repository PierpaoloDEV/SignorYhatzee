import { describe, expect, it } from 'vitest';
import * as chess from './chess';
import * as dama from './dama';

const square = (name) => (8 - Number(name[1])) * 8 + 'abcdefgh'.indexOf(name[0]);
const nameOf = (s) => 'abcdefgh'[s & 7] + (8 - (s >> 3));

function fromFen(fen) {
  const [rows, turn, castling, ep] = fen.split(' ');
  const board = [...rows.replaceAll('/', '')].flatMap((c) => (/\d/.test(c) ? Array(Number(c)).fill(null) : [`${c === c.toUpperCase() ? 'w' : 'b'}${c.toUpperCase()}`]));
  return { board, turn, castling: castling.replace('-', ''), ep: ep === '-' ? null : square(ep), quiet: 0, seen: {} };
}
const playAll = (position, moves) => moves.split(' ').reduce((pos, name) => {
  const move = chess.legalMoves(pos).find((m) => nameOf(m.from) + nameOf(m.path[0]) + (m.promotion ?? '') === name);
  if (!move) throw new Error(`non valida: ${name}`);
  return chess.play(pos, move);
}, position);

describe('scacchi', () => {
  // Quante partite diverse si possono fare in n mosse: numeri noti, basta una regola sbagliata per mancarli
  const countAll = (position, depth) => {
    const moves = chess.legalMoves(position);
    return depth === 1 ? moves.length : moves.reduce((sum, m) => sum + countAll(chess.play(position, m), depth - 1), 0);
  };
  it.each([
    ['inizio', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -', [20, 400, 8902]],
    ['arrocchi e inchiodature', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -', [48, 2039]],
    ['en passant', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -', [14, 191, 2812]],
    ['promozioni', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq -', [6, 264, 9467]],
    ['promozioni con scacco', 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ -', [44, 1486]],
  ])('mosse possibili: %s', (_, fen, counts) => {
    expect(counts.map((_c, i) => countAll(fromFen(fen), i + 1))).toEqual(counts);
  }, 30_000);

  it('la posizione di partenza è quella vera', () => {
    expect(chess.start()).toMatchObject({ ...fromFen('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -'), seen: expect.anything() });
    expect([chess.isDark(square('a1')), chess.isDark(square('h1'))]).toEqual([true, false]);
  });

  it('come finisce', () => {
    const end = (fen) => chess.outcome(fromFen(fen));
    expect(chess.outcome(chess.start())).toBeNull();
    expect(chess.outcome(playAll(chess.start(), 'f2f3 e7e5 g2g4 d8h4'))).toEqual({ winner: 'b', reason: 'mate' });
    expect(end('7k/5Q2/6K1/8/8/8/8/8 b - -')).toEqual({ winner: null, reason: 'stalemate' });
    expect(end('7k/8/6K1/8/8/8/8/6N1 w - -')).toEqual({ winner: null, reason: 'dead' });
    expect(end('7k/8/6K1/8/8/8/8/6R1 w - -')).toBeNull();
    expect(chess.outcome({ ...fromFen('7k/8/6K1/8/8/8/8/6R1 w - -'), quiet: 100 })).toEqual({ winner: null, reason: 'quiet' });
    const dance = 'g1f3 g8f6 f3g1 f6g8';
    expect(chess.outcome(playAll(chess.start(), dance))).toBeNull();
    expect(chess.outcome(playAll(chess.start(), `${dance} ${dance}`))).toEqual({ winner: null, reason: 'repeat' });
  });
});

describe('dama', () => {
  // I pezzi per casella, da 0 in alto a sinistra a 63: { 27: 'wM' }
  const set = (pieces, turn = 'w') => {
    Object.keys(pieces).forEach((s) => expect(dama.isDark(Number(s)), `casella ${s}`).toBe(true));
    return { board: Array.from({ length: 64 }, (_, s) => pieces[s] ?? null), turn, quiet: 0, seen: {} };
  };
  const list = (position) => dama.legalMoves(position).map((m) => [m.from, ...m.path].join('>')).sort();

  it('si parte con 12 pedine a testa, 7 mosse e la casella scura in basso a destra', () => {
    const position = dama.start();
    expect(['wM', 'bM'].map((p) => position.board.filter((x) => x === p).length)).toEqual([12, 12]);
    expect(dama.isDark(63)).toBe(true);
    expect(list(position)).toHaveLength(7);
  });

  it('la pedina va solo avanti, la dama ovunque ma di un passo', () => {
    expect(list(set({ 27: 'wM' }))).toEqual(['27>18', '27>20']);
    expect(list(set({ 27: 'bM' }, 'b'))).toEqual(['27>34', '27>36']);
    expect(list(set({ 27: 'wD' }))).toEqual(['27>18', '27>20', '27>34', '27>36']);
  });

  it('mangiare è obbligatorio, ma la pedina non mangia indietro né le dame', () => {
    expect(list(set({ 27: 'wM', 54: 'wM', 18: 'bM' }))).toEqual(['27>9']);
    expect(list(set({ 27: 'wM', 36: 'bM' }))).toEqual(['27>18', '27>20']);
    expect(list(set({ 27: 'wM', 18: 'bD' }))).toEqual(['27>20']);
    expect(list(set({ 27: 'wD', 18: 'bD' }))).toEqual(['27>9']);
    expect(list(set({ 27: 'wD', 18: 'bM', 9: 'bM' }))).toEqual(['27>20', '27>34', '27>36']); // dietro è occupato
  });

  it('si deve scegliere la presa migliore', () => {
    // Due pezzi battono uno
    expect(list(set({ 48: 'wM', 41: 'bM', 27: 'bM', 38: 'wM', 29: 'bM' }))).toEqual(['48>34>20']);
    // A pari pezzi si mangia con la dama
    expect(list(set({ 34: 'wM', 25: 'bM', 38: 'wD', 29: 'bM' }))).toEqual(['38>20']);
    // Poi conta quante dame si mangiano
    expect(list(set({ 34: 'wD', 25: 'bM', 38: 'wD', 29: 'bD' }))).toEqual(['38>20']);
    // E infine chi ne incontra una prima
    expect(list(set({ 48: 'wD', 41: 'bD', 27: 'bM', 63: 'wD', 54: 'bM', 38: 'bD' }))).toEqual(['48>34>20']);
  });

  it('nessun pezzo si salta due volte, e la dama può tornare da dove è partita', () => {
    const ring = set({ 52: 'wD', 45: 'bM', 29: 'bM', 27: 'bM', 43: 'bM' });
    expect(list(ring)).toEqual(['52>34>20>38>52', '52>38>20>34>52']);
    const next = dama.play(ring, dama.legalMoves(ring)[0]);
    expect(next.board.filter(Boolean)).toEqual(['wD']);
    expect(next.board[52]).toBe('wD');
    expect(dama.outcome(next)).toEqual({ winner: 'w', reason: 'eaten' });
  });

  it('in fondo diventa dama, e chi non può muovere perde', () => {
    const position = set({ 9: 'wM', 63: 'bM' });
    const [move] = dama.legalMoves(position);
    expect(move.promotion).toBe('D');
    expect(dama.play(position, move).board[move.path[0]]).toBe('wD');
    expect(dama.outcome(set({ 48: 'bM', 57: 'wM' }, 'b'))).toEqual({ winner: 'w', reason: 'blocked' });
  });
});
