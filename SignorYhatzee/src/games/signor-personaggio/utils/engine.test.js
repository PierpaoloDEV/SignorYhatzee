import { describe, expect, it } from 'vitest';
import { IDEAS, MAX_PLAYERS } from '../constants';
import * as engine from './engine';

const { answer, answererOf, ask, closePopup, giveUp, knownBy, newGame, publicGame, ranking, skip, targetOf, write, writeRandom } = engine;
const NAMES = ['Ada', 'Bob', 'Carla'];

// In fila, senza il mescolamento, e con i personaggi già scritti
function start(names = NAMES) {
  let game = newGame(names);
  game = { ...game, players: names.map((name, i) => ({ ...game.players[i], name })) };
  names.forEach((name, i) => { game = write(game, i, `Scelto da ${name}`); });
  return game;
}
const play = (game, ...replies) => replies.reduce((g, r) => answer(closePopup(g), r), game);
const col = (game, key) => game.players.map((p) => p[key]);

describe('preparazione', () => {
  it("l'ordine è a caso e nessuno si perde", () => {
    const orders = new Set(Array.from({ length: 60 }, () => col(newGame(NAMES), 'name').join()));
    expect(orders.size).toBeGreaterThan(2);
    orders.forEach((order) => expect(order.split(',').sort()).toEqual(NAMES));
    expect(newGame(Array.from({ length: 15 }, (_, i) => `G${i}`)).players).toHaveLength(MAX_PLAYERS);
  });

  it('ognuno scrive per chi viene prima, il primo per l\'ultimo', () => {
    const game = start();
    expect(col(game, 'character')).toEqual(['Scelto da Bob', 'Scelto da Carla', 'Scelto da Ada']);
    expect(game.screen).toBe('play');
  });

  it('si comincia solo quando hanno scritto tutti, e fino ad allora si può cambiare', () => {
    let game = write(write(newGame(NAMES), 0, 'Zorro'), 1, '   ');
    expect(col(game, 'ready')).toEqual([true, false, false]);
    game = write(write(game, 0, ' Batman '), 1, 'Pelé');
    expect(game.players[targetOf(game, 0)].character).toBe('Batman');
    expect(game.screen).toBe('write');
    game = writeRandom(game, 2);
    expect(IDEAS).toContain(game.players[1].character);
    expect(game.screen).toBe('play');
    expect(write(game, 0, 'Shrek')).toBe(game);
  });

  it('le idee sono tutte diverse', () => expect(new Set(IDEAS).size).toBe(IDEAS.length));
});

describe('domande', () => {
  it('col sì si continua, col no si beve e tocca al prossimo', () => {
    let game = play(start(), 'yes', 'yes');
    expect([game.turn, ...col(game, 'drunk')]).toEqual([0, 0, 0, 0]);
    game = play(game, 'no');
    expect([game.turn, ...col(game, 'drunk')]).toEqual([1, 1, 0, 0]);
    expect(col(game, 'questions')).toEqual([3, 0, 0]);
    expect(play(game, 'no', 'no').turn).toBe(0);
  });

  it("risponde chi ha pensato il personaggio, o chi c'è", () => {
    const game = start();
    expect(answererOf(game)).toBe(1);
    expect(answererOf({ ...game, turn: 2 })).toBe(0);
    expect(answererOf(game, (name) => name !== 'Bob')).toBe(2);
    expect(answererOf(game, (name) => name === 'Ada')).toBe(1);
  });

  it('chi indovina vince e gli altri continuano senza di lui', () => {
    let game = play(start(), 'guessed');
    expect(game).toMatchObject({ screen: 'play', turn: 1, popup: { player: 0 } });
    expect(answer(game, 'no')).toBe(game); // prima si chiude la finestra
    game = play(game, 'no', 'no');
    expect(game.turn).toBe(1);
    // Ha finito, ma risponde ancora per il personaggio che ha pensato
    expect(answererOf({ ...game, turn: 2 })).toBe(0);
  });

  it("rimasto uno solo si finisce, e l'ultimo beve", () => {
    const game = play(start(), 'no', 'guessed', 'guessed');
    expect(game.screen).toBe('over');
    expect(ranking(game).map((p) => p.name)).toEqual(['Bob', 'Carla', 'Ada']);
    expect(col(game, 'drunk')).toEqual([1 + engine.LAST_SIPS, 0, 0]);
  });

  it('chi si arrende beve ed è ultimo; arresi tutti gli altri, chi resta vince', () => {
    const one = giveUp(start());
    expect(one.players[0].drunk).toBe(engine.GIVE_UP_SIPS);
    expect(ranking(play(one, 'guessed')).map((p) => p.name)).toEqual(['Bob', 'Carla', 'Ada']);
    const all = giveUp(closePopup(one));
    expect(all.screen).toBe('over');
    expect(ranking(all).map((p) => p.name)).toEqual(['Carla', 'Bob', 'Ada']);
    expect(all.players[2].drunk).toBe(0);
  });

  it('si salta il turno di chi non c\'è, senza bere', () => {
    const game = skip(ask(start(), 'Sono vivo?'));
    expect(game).toMatchObject({ turn: 1, question: '' });
    expect(col(game, 'drunk')).toEqual([0, 0, 0]);
  });

  it('le domande scritte restano con la loro risposta', () => {
    let game = answer(ask(start(), '  Sono reale? '), 'yes');
    game = answer(game, 'yes'); // detta a voce
    game = answer(ask(game, 'Sono morto?'), 'no');
    expect(game.log).toEqual([
      { player: 0, text: 'Sono reale?', reply: 'yes' },
      { player: 0, text: 'Sono morto?', reply: 'no' },
    ]);
  });

  it('le partite a caso finiscono sempre', () => {
    for (let n = 2; n <= MAX_PLAYERS; n++) {
      let game = start(Array.from({ length: n }, (_, i) => `G${i}`));
      for (let i = 0; game.screen === 'play' && i < 5000; i++) {
        const dice = Math.random();
        game = closePopup(dice < 0.05 ? giveUp(game) : answer(game, dice < 0.15 ? 'guessed' : dice < 0.5 ? 'yes' : 'no'));
      }
      expect(game.screen).toBe('over');
      expect(new Set(ranking(game).map((p) => p.name)).size).toBe(n);
    }
  });
});

describe('segreti', () => {
  it('ognuno vede tutti i personaggi tranne il suo', () => {
    const game = start();
    expect(knownBy(game, 'Ada')).toEqual([null, 'Scelto da Carla', 'Scelto da Ada']);
    expect(knownBy(game, 'Uno che guarda').every(Boolean)).toBe(true);
  });

  it('mentre si scrive vede solo quello che ha scelto lui', () => {
    const game = write(write(newGame(NAMES), 0, 'Zorro'), 1, 'Pelé');
    expect(knownBy(game, game.players[0].name)).toEqual([null, null, 'Zorro']);
    expect(knownBy(game, game.players[2].name)).toEqual([null, null, null]);
    expect(knownBy(game, 'Uno che guarda')).toEqual([null, null, null]);
  });

  it('a tutti arrivano solo quelli già scoperti', () => {
    const game = play(start(), 'guessed');
    expect(col(publicGame(game), 'character')).toEqual(['Scelto da Bob', '', '']);
    expect(knownBy(game, 'Ada')[0]).toBe('Scelto da Bob');
    expect(col(publicGame(play(game, 'guessed')), 'character').every(Boolean)).toBe(true);
    expect(publicGame({ screen: 'setup' })).toEqual({ screen: 'setup' });
  });
});
