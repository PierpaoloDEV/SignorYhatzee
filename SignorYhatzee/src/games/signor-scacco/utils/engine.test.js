import { describe, expect, it } from 'vitest';
import {
  DRAW_SIPS, LOSE_SIPS, PIECE_SIPS, REFUSED_SIPS, RETHINK_SIPS, answerDraw, canRethink, closeGame, currentPlayer, move, movesOf, newGame, offerDraw, rematch, resign, rethink,
} from './engine';

const NAMES = ['Ada', 'Bob'];
const open = (over) => newGame({ kind: 'chess', playerNames: NAMES, white: 0, ...over });
const square = (name) => (8 - Number(name[1])) * 8 + 'abcdefgh'.indexOf(name[0]);
const play = (game, moves) => moves.split(' ').reduce((g, m) => {
  const next = move(g, { from: square(m), path: [square(m.slice(2))], promotion: m[4] });
  expect(next, m).not.toBe(g);
  return next;
}, game);

describe('chi beve a scacchi', () => {
  it('chi perde il pezzo beve quanto vale, e ogni due scacchi subiti si beve 1', () => {
    let game = play(open(), 'e2e4 d7d5 e4d5');
    expect(game.drunk).toEqual([0, 1]);
    expect(game.taken).toEqual([['P'], []]);
    game = play(game, 'd8d5 b1c3 d5e5');
    expect(game.drunk).toEqual([1, 1]); // solo il pedone: è il primo scacco
    expect(game.event).toMatchObject({ check: true, checkDrink: false, player: 1 });
    const second = play(game, 'd1e2 e5e2');
    expect(second.drunk).toEqual([1 + PIECE_SIPS.Q + 1, 1]);
    expect(second.checks).toEqual([2, 0]);
    // Se chi l'ha dato ci ripensa, quello scacco non conta più
    expect(rethink(second).checks).toEqual([1, 0]);
  });

  it('en passant, arrocco e promozione', () => {
    expect(play(open(), 'e2e4 a7a6 e4e5 d7d5 e5d6').drunk).toEqual([0, 2]);
    expect(play(open(), 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 e1g1').drunk).toEqual([0, 1]);
    const game = play(open(), 'a2a4 b7b5 a4b5 a7a6 b5a6 b8c6 a6a7 c6b8');
    const before = game.drunk[1];
    const promoted = play(game, 'a7b8N'); // mangia il cavallo e diventa cavallo
    expect(promoted.drunk[1]).toBe(before + 2 + 2);
    expect(promoted.position.board[1]).toBe('wN');
    expect(move(game, { from: square('a7'), path: [square('b8')] })).toBe(game); // va detto in cosa
  });

  it('matto: chi perde beve ancora, poi la scacchiera resta ferma', () => {
    const game = play(open(), 'f2f3 e7e5 g2g4 d8h4');
    expect(game.result).toMatchObject({ winner: 1, reason: 'mate' });
    expect(game.drunk).toEqual([LOSE_SIPS, 0]);
    expect(movesOf(game)).toEqual([]);
    expect(canRethink(game)).toBe(false);
    expect([game.screen, closeGame(game).screen]).toEqual(['game', 'over']);
  });

  it('da astemi non beve nessuno', () => {
    expect(play(open({ sober: true }), 'e2e4 d7d5 e4d5 d8d5').drunk).toEqual([0, 0]);
  });
});

it('ci si ripensa una volta sola, bevendo, e solo prima della risposta', () => {
  let game = play(open(), 'e2e4 d7d5 e4d5');
  expect(currentPlayer(game)).toBe(1);
  game = rethink(game);
  expect(currentPlayer(game)).toBe(0);
  expect(game.drunk).toEqual([RETHINK_SIPS, 1]);
  expect(game.taken).toEqual([[], []]);
  expect(rethink(game)).toBe(game);
  game = play(game, 'e4d5');
  expect(canRethink(game)).toBe(false);
  game = play(game, 'd8d5');
  expect(rethink(game).rethought).toEqual([true, true]);
});

it('la patta si chiede e si accetta, chi riceve un no beve', () => {
  const asked = offerDraw(open());
  expect(movesOf(asked)).toEqual([]);
  expect(answerDraw(asked, false)).toMatchObject({ offer: null, result: null, drunk: [REFUSED_SIPS, 0] });
  expect(answerDraw(asked, true)).toMatchObject({ result: { winner: null }, drunk: [DRAW_SIPS, DRAW_SIPS] });
});

it('chi si arrende perde, e alla rivincita si scambiano i colori', () => {
  const game = resign(open(), 0);
  expect(game).toMatchObject({ result: { winner: 1, reason: 'resigned' }, drunk: [LOSE_SIPS, 0] });
  expect(rematch(game)).toMatchObject({ whitePlayer: 1, drunk: [0, 0], result: null, screen: 'game' });
});

it('mosse inventate da un altro telefono non fanno niente', () => {
  const game = open();
  [undefined, {}, { from: 52, path: [20] }, { from: 52, path: 'x' }, { from: 'a', path: [] }, { from: 12, path: [20] }].forEach((m) => expect(move(game, m)).toBe(game));
});

it.each(['chess', 'dama'])('%s: partite a caso, fino in fondo', (kind) => {
  for (let i = 0; i < 25; i++) {
    let game = open({ kind });
    let last = 0;
    while (!game.result) {
      const moves = movesOf(game);
      const chosen = moves[Math.floor(Math.random() * moves.length)];
      const count = game.position.board.filter(Boolean).length;
      game = move(game, chosen);
      expect(game.position.board.filter(Boolean)).toHaveLength(count - chosen.captured.length);
      last += 1;
      expect(last).toBeLessThan(2000);
    }
    expect(game.taken.flat()).toHaveLength((kind === 'chess' ? 32 : 24) - game.position.board.filter(Boolean).length);
  }
}, 30_000);
