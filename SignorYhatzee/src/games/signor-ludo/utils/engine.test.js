import { describe, expect, it } from 'vitest';
import { BASE, COLORS, FINISH, activeColors, advanceTurn, applyMove, applyRoll, closePopup, computeNewPos, isValidMove, newGame } from './engine';

const start = (over = {}) => newGame({ playerNames: ['Ada', '', 'Bob', ''], pawnsCount: 1, diceCount: 1, ...over });
// Chiude la finestra; dopo un 6 fa bere il primo degli altri
const close = (game) => closePopup(game, activeColors(game).find((c) => c !== game.giving));
const place = (game, color, ...positions) => ({
  ...game,
  tokens: { ...game.tokens, [color]: positions.map((pos, i) => ({ id: `${color}-${i}`, color, pos })) },
});
const rollAndMove = (game, dice) => {
  const { game: rolled, auto } = applyRoll(game, dice);
  if (auto?.type === 'move') return applyMove(rolled, auto.tokenId);
  if (auto?.type === 'advance') return advanceTurn(rolled, auto.extra);
  return rolled;
};

describe('movimento', () => {
  it.each(COLORS)('%s avanza nel corridoio finale senza tornare sul giro', (color) => {
    for (let pos = 100; pos < FINISH; pos++) {
      for (let die = 1; die <= 6; die++) {
        expect(isValidMove({ color, pos }, die)).toBe(pos + die <= FINISH);
        expect(computeNewPos(color, pos, die)).toBe(pos + die);
      }
    }
  });

  it.each(COLORS)('%s raggiunge il traguardo dopo 57 passi', (color) => {
    let pos = computeNewPos(color, BASE, 6);
    for (let i = 0; i < 57; i++) pos = computeNewPos(color, pos, 1);
    expect(pos).toBe(FINISH);
  });

  it('si esce di casa solo con 6', () => {
    expect([1, 2, 3, 4, 5, 6].filter((die) => isValidMove({ color: 'red', pos: BASE }, die))).toEqual([6]);
  });
});

describe('turni', () => {
  it('giocano solo i colori con un nome', () => {
    let game = start();
    expect(game.tokens.blue).toEqual([]);
    game = advanceTurn(game, false);
    expect(game.currentPlayer).toBe(2);
    expect(advanceTurn(game, false).currentPlayer).toBe(0);
  });

  it('tre 6 di fila chiudono il turno, i rilanci per cattura non contano', () => {
    let game = place(start(), 'red', 1);
    game = rollAndMove(game, [6]);
    game = rollAndMove(close(game), [6]);
    expect(game.currentPlayer).toBe(0);
    game = rollAndMove(close(game), [6]);
    expect(game.popup).toContain('3 VOLTE 6');
    expect(game.currentPlayer).toBe(2);

    const afterCaptures = { ...place(start(), 'red', 1), extraRolls: 2, sixesInARow: 0 };
    expect(applyRoll(afterCaptures, [6]).game.popup).not.toContain('3 VOLTE 6');
  });

  it('chi esce di casa non è inattivo; dopo tre turni fermo beve', () => {
    let game = { ...start(), inactiveTurns: [2, 0, 0, 0] };
    const out = rollAndMove(game, [6]);
    expect(advanceTurn(out, false).popup).not.toContain('inattivo');
    game = rollAndMove(game, [3]);
    expect(game.popup).toContain('Ada è inattivo');
  });

  it('la cattura rimanda in casa e concede un altro lancio', () => {
    let game = place(place(start(), 'red', 1), 'yellow', 4);
    game = rollAndMove(game, [3]);
    expect(game.tokens.yellow[0].pos).toBe(BASE);
    expect(game.currentPlayer).toBe(0);
    expect(game.popup).toContain('Bob è stato mangiato');
  });
});

describe('fine partita', () => {
  it('conta i sorsi: il 6 a chi si sceglie, 3 ai tre 6, 2 a chi è mangiato, 1 agli altri al traguardo', () => {
    let game = rollAndMove(place(start(), 'red', 1), [6]);
    expect(game.giving).toBe('red');
    expect(closePopup(game, 'red')).toBe(game); // non a sé stessi
    expect(closePopup(game, 'green')).toBe(game); // né a chi non gioca
    game = closePopup(game, 'yellow');
    expect(game).toMatchObject({ popup: null, giving: null, drunk: [0, 0, 1, 0] });
    game = rollAndMove(close(rollAndMove(game, [6])), [6]);
    expect(game.drunk).toEqual([3, 0, 2, 0]);

    const finished = applyMove(rollAndMove(place(start({ pawnsCount: 2 }), 'red', 104, 104), [1]), 'red-0');
    expect(finished.drunk).toEqual([0, 0, 1, 0]);
    expect(rollAndMove(place(start({ sober: true }), 'red', 104), [1]).drunk).toEqual([0, 0, 0, 0]);
  });

  it('la classifica arriva solo dopo l\'ultimo popup', () => {
    const game = rollAndMove(place(start(), 'red', 104), [1]);
    expect(game).toMatchObject({ ended: true, screen: 'game', finishOrder: ['red'] });
    expect(game.popup).toContain('traguardo');
    expect(closePopup(game).screen).toBe('over');
  });

  it('chi porta una sola pedina al traguardo non ha ancora finito', () => {
    const game = rollAndMove(place(start({ pawnsCount: 2 }), 'red', 104, 104), [1]);
    const moved = applyMove(game, 'red-0');
    expect(moved.finishOrder).toEqual([]);
    expect(moved.ended).toBe(false);
  });

  it.each([[2, 1, 1], [2, 4, 2], [4, 4, 1], [3, 2, 2]])('%i giocatori, %i pedine, %i dadi: finisce sempre', (n, pawnsCount, diceCount) => {
    for (let run = 0; run < 20; run++) {
      let game = newGame({ playerNames: COLORS.map((_, i) => (i < n ? `G${i}` : '')), pawnsCount, diceCount });
      let steps = 0;
      while (game.screen !== 'over') {
        expect(++steps).toBeLessThan(20_000);
        game = close(game);
        if (game.screen === 'over') break;
        if (game.selectableTokens.length > 0) {
          game = applyMove(game, game.selectableTokens[Math.floor(Math.random() * game.selectableTokens.length)]);
        } else {
          expect(game.hasRolled).toBe(false);
          game = rollAndMove(game, Array.from({ length: diceCount }, () => 1 + Math.floor(Math.random() * 6)));
        }
      }
      expect(new Set(game.finishOrder).size).toBe(n - 1);
    }
  });
});

it('online i posti vuoti possono mancare: gioca solo chi c\'è', () => {
  const game = start({ playerNames: ['Ada', 'Bob'] });
  expect(COLORS.filter((c) => game.tokens[c].length > 0)).toEqual(COLORS.slice(0, 2));
});
