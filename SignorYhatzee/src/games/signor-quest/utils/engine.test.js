import { describe, expect, it } from 'vitest';
import { END_OPTS, LEVELS, MAX_PLAYERS } from '../constants';
import { QUESTS } from '../quests';
import * as engine from './engine';
import {
  ACCUSE_WAIT_MS, accuse, accuseWait, canAct, closePopup, complete, finish, giveSip, isTimeUp, markRead, newGame, ranking, review, skip,
} from './engine';

const NOW = 1_000_000;
const names = ['Ada', 'Bob', 'Carla'];
const readAll = (game) => { let g = game; while (g.toRead.length > 0) g = markRead(g); return g; };
const start = (over) => readAll(newGame({ playerNames: names, end: '60m', ...over }, NOW));
const withQuest = (game, player, level) => ({
  ...game, players: game.players.map((p, i) => (i === player ? { ...p, quest: { source: 'x', text: 'x', level } } : p)),
});
const points = (game) => game.players.map((p) => p.points);
const drunk = (game) => game.players.map((p) => p.drunk);

describe('missioni', () => {
  it('sono almeno 80, tutte diverse e di un livello valido', () => {
    expect(QUESTS.length).toBeGreaterThanOrEqual(80);
    expect(new Set(QUESTS.map((q) => q.text)).size).toBe(QUESTS.length);
    expect(QUESTS.every((q) => q.level in LEVELS)).toBe(true);
  });

  it('ognuno ne riceve una diversa, che non parla mai di lui', () => {
    for (let i = 0; i < 200; i++) {
      const game = newGame({ playerNames: names, end: '60m' }, NOW);
      expect(game.toRead).toEqual([0, 1, 2]);
      expect(new Set(game.players.map((p) => p.quest.source)).size).toBe(3);
      game.players.forEach((p) => {
        expect(p.quest.text).not.toContain('{nome}');
        if (p.quest.source.includes('{nome}')) expect(p.quest.text).not.toContain(p.name);
      });
    }
  });

  it('comprende quelle scritte dai giocatori', () => {
    const mine = { text: 'La mia missione', level: 3 };
    expect(newGame({ playerNames: names, end: '60m', customQuests: [mine] }, NOW).deck.length).toBe(QUESTS.length + 1 - 3);
  });

  it('quando finiscono si rimescolano senza doppioni in mano', () => {
    let game = start({ playerNames: Array.from({ length: MAX_PLAYERS }, (_, i) => `G${i}`) });
    for (let i = 0; i < 200; i++) {
      game = readAll(skip(game, i % MAX_PLAYERS));
      expect(new Set(game.players.map((p) => p.quest.source)).size).toBe(MAX_PLAYERS);
    }
  });
});

describe('partita', () => {
  it('prima di giocare tutti leggono la propria missione', () => {
    const game = newGame({ playerNames: names, end: '60m' }, NOW);
    expect(canAct(game)).toBe(false);
    expect(skip(game, 0)).toBe(game);
    expect(canAct(readAll(game))).toBe(true);
  });

  it('missione riuscita: punti, sorsi da distribuire e una missione nuova', () => {
    let game = complete(withQuest(start(), 0, 2), 0, true);
    expect(points(game)).toEqual([2, 0, 0]);
    expect(giveSip(game, 0)).toBe(game); // non a se stesso
    game = giveSip(giveSip(game, 1), 2);
    expect(drunk(game)).toEqual([0, 1, 1]);
    expect(game).toMatchObject({ queue: [], toRead: [0] });
    expect(game.players[0].quest.source).not.toBe('x');
  });

  it('se il gruppo non la accetta si cambia missione senza premio', () => {
    const game = complete(withQuest(start(), 0, 5), 0, false);
    expect(points(game)).toEqual([0, 0, 0]);
    expect(game).toMatchObject({ queue: [], toRead: [0] });
  });

  it('accusa giusta: beve l\'accusato e cambia missione, chi accusa guadagna un punto', () => {
    const game = accuse(withQuest(start(), 1, 3), 2, 1, true, NOW);
    expect(drunk(game)).toEqual([0, 3, 0]);
    expect(points(game)).toEqual([0, 0, 1]);
    expect(closePopup(game)).toMatchObject({ queue: [], toRead: [1] });
  });

  it('accusa sbagliata: beve chi accusa e deve aspettare per riprovarci', () => {
    const before = start();
    const game = closePopup(accuse(before, 2, 1, false, NOW));
    expect(drunk(game)).toEqual([0, 0, 1]);
    expect(game.players[1].quest).toEqual(before.players[1].quest);
    expect(accuse(game, 2, 1, true, NOW + 1000)).toBe(game);
    expect(accuseWait(game, 2, 0, NOW + 1000)).toBe(0);
    expect(accuse(game, 2, 1, true, NOW + ACCUSE_WAIT_MS)).not.toBe(game);
  });

  it('cambiare missione costa un sorso, rileggerla niente', () => {
    const game = start();
    expect(drunk(skip(game, 1))).toEqual([0, 1, 0]);
    expect(review(game, 1)).toEqual({ ...game, toRead: [1] });
  });
});

describe('fine', () => {
  it('a punti finisce quando qualcuno ci arriva', () => {
    let game = complete(withQuest(start({ end: '5p' }), 0, 5), 0, true);
    for (let i = 0; i < 10; i++) game = giveSip(game, 1); // 5 della missione e 5 della vittoria
    expect(game.queue).toEqual([{ type: 'last', players: [1, 2] }]);
    game = closePopup(game);
    expect(game).toMatchObject({ screen: 'over', toRead: [] });
    expect(drunk(game)).toEqual([0, 13, 3]);
    expect(ranking(game)[0].name).toBe('Ada');
  });

  it('a tempo scade all\'ora giusta', () => {
    const game = start({ end: '30m' });
    expect(isTimeUp(game, NOW + 29 * 60_000)).toBe(false);
    expect(isTimeUp(game, NOW + 30 * 60_000)).toBe(true);
    expect(isTimeUp(start({ end: '10p' }), NOW * 1e6)).toBe(false);
  });

  it('se nessuno ha fatto punti non vince nessuno', () => {
    expect(finish(start())).toMatchObject({ screen: 'over', queue: [] });
  });

  it('partite a caso: finiscono sempre', () => {
    const pick = (n) => Math.floor(Math.random() * n);
    for (let i = 0; i < 300; i++) {
      const n = 3 + pick(8);
      const end = END_OPTS.filter((o) => o.points)[pick(3)].v;
      let game = newGame({ playerNames: names.concat('DEFGHIJ'.split('')).slice(0, n), end }, NOW);
      let steps = 0;
      while (game.screen === 'play' && steps++ < 5000) {
        const a = pick(n);
        if (game.queue[0]?.type === 'give') game = giveSip(game, a);
        else if (game.queue.length > 0) game = closePopup(game);
        else if (game.toRead.length > 0) game = markRead(game);
        else game = [() => complete(game, a, pick(4) > 0), () => accuse(game, a, pick(n), pick(2) > 0, NOW + steps * 60_000), () => skip(game, a)][pick(3)]();
      }
      expect(game.screen).toBe('over');
    }
  });
});

describe('online', () => {
  const start = (over) => engine.newGame({ playerNames: ['Ada', 'Bob', 'Carla', 'Dino'], end: '60m', remote: true, ...over }, 0);
  const types = (g) => g.news.map((n) => n.type);

  it('le missioni in corso non finiscono mai in ciò che vedono tutti', () => {
    let g = start();
    const texts = g.players.map((p) => p.quest.text);
    g = engine.startAccuse(g, 0, 1, 'ballare', 0);
    g = engine.judge(g, 1, false, 0);
    const shown = JSON.stringify(engine.publicGame(g));
    texts.forEach((t) => expect(shown).not.toContain(t));
    expect(engine.publicGame({ ...g, screen: 'over' }).players[1].quest.text).toBe(texts[1]);
    expect(g.toRead).toEqual([]);
  });

  it('l\'accusa la risolve l\'accusato, e chi è in attesa non blocca gli altri', () => {
    let g = engine.startAccuse(start(), 0, 1, '  far cantare  ', 0);
    expect(g.trials).toEqual([{ type: 'accuse', by: 0, player: 1, guess: 'far cantare' }]);
    expect([0, 1, 2].map((i) => engine.canAct(g, i))).toEqual([false, false, true]);
    expect(engine.startAccuse(g, 2, 1, 'x', 0)).toBe(g);
    expect(engine.skip(g, 1)).toBe(g);
    const { level } = g.players[1].quest;
    g = engine.judge(g, 1, true, 0);
    expect(g.players[1].drunk).toBe(level);
    expect(g.players[0].points).toBe(1);
    expect(g.trials).toEqual([]);
    expect(g.queue).toEqual([]);
    expect(types(g)).toEqual(['caught']);
    expect(g.history[0].guess).toBe('far cantare');
  });

  it('la missione mostrata vale a maggioranza dei presenti, in parità vince chi l\'ha fatta', () => {
    const shown = engine.reveal(start(), 0);
    expect(engine.publicGame(shown).trials[0].quest).toEqual(shown.players[0].quest);
    expect(engine.vote(shown, 0, 0, true, [0, 1, 2, 3])).toBe(shown);
    let g = engine.vote(shown, 1, 0, false, [0, 1, 2, 3]);
    expect(g.trials).toHaveLength(1);
    expect(engine.vote(g, 2, 0, false, [0, 1, 2, 3]).history[0].outcome).toBe('rejected');
    g = engine.vote(shown, 1, 0, true, [0, 1, 2]);
    expect(g.history[0].outcome).toBe('done');
    expect(g.queue).toEqual([{ type: 'give', from: 0, left: shown.players[0].quest.level }]);
  });

  it('due persone possono distribuire sorsi insieme', () => {
    let g = { ...start(), queue: [{ type: 'give', from: 0, left: 2 }, { type: 'give', from: 1, left: 1 }] };
    g = engine.giveSip(g, 2, 1);
    expect(g.queue).toEqual([{ type: 'give', from: 0, left: 2 }]);
    expect(engine.giveSip(g, 2, 1)).toBe(g);
    expect(g.players[2].drunk).toBe(1);
  });

  it('chi arriva tardi riceve una missione, e a fine partita si chiude tutto', () => {
    let g = engine.join(start(), 'Eva');
    expect(g.players[4]).toMatchObject({ name: 'Eva', points: 0 });
    expect(g.players[4].quest.text).toBeTruthy();
    expect(engine.join(g, 'Eva')).toBe(g);
    g = engine.finish(engine.reveal(g, 0));
    expect(g).toMatchObject({ screen: 'over', trials: [] });
    expect(types(g)).toEqual(['join', 'end']);
    expect(engine.withdraw(engine.reveal(start(), 0), 0).trials).toEqual([]);
  });
});
