import { describe, expect, it } from 'vitest';
import { END_OPTS, HAND_OPTS, LEVELS, MAX_PLAYERS } from '../constants';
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
  ...game, players: game.players.map((p, i) => (i === player ? { ...p, quests: [{ source: 'x', text: 'x', level }, ...p.quests.slice(1)] } : p)),
});
const points = (game) => game.players.map((p) => p.points);
const sources = (game) => game.players.flatMap((p) => p.quests.map((q) => q.source));
const drunk = (game) => game.players.map((p) => p.drunk);

describe('missioni', () => {
  it('sono almeno 150, tutte diverse e di un livello valido', () => {
    expect(QUESTS.length).toBeGreaterThanOrEqual(150);
    expect(new Set(QUESTS.map((q) => q.text)).size).toBe(QUESTS.length);
    expect(QUESTS.every((q) => q.level in LEVELS)).toBe(true);
  });

  it.each(HAND_OPTS.map((o) => o.v))('con %i a persona sono tutte diverse, di livelli diversi e non parlano mai di chi le ha', (hand) => {
    for (let i = 0; i < 200; i++) {
      const game = newGame({ playerNames: names, end: '60m', hand }, NOW);
      expect(game.toRead).toEqual([0, 1, 2]);
      expect(new Set(sources(game)).size).toBe(3 * hand);
      game.players.forEach((p) => {
        expect(new Set(p.quests.map((q) => q.level)).size).toBe(hand);
        p.quests.forEach((q) => {
          expect(q.text).not.toContain('{nome}');
          if (q.source.includes('{nome}')) expect(q.text).not.toContain(p.name);
        });
      });
    }
  });

  it('se non si sceglie sono 3', () => {
    expect(start().players.map((p) => p.quests.length)).toEqual([3, 3, 3]);
  });

  it('comprende quelle scritte dai giocatori', () => {
    const mine = { text: 'La mia missione', level: 3 };
    expect(newGame({ playerNames: names, end: '60m', customQuests: [mine] }, NOW).deck.length).toBe(QUESTS.length + 1 - 9);
  });

  it('quando finiscono si rimescolano senza doppioni in mano', () => {
    let game = start({ playerNames: Array.from({ length: MAX_PLAYERS }, (_, i) => `G${i}`) });
    for (let i = 0; i < 400; i++) {
      game = readAll(skip(game, i % MAX_PLAYERS, i % 3));
      expect(new Set(sources(game)).size).toBe(MAX_PLAYERS * 3);
      game.players.forEach((p) => expect(new Set(p.quests.map((q) => q.level)).size).toBe(3));
    }
  });
});

describe('partita', () => {
  it('prima di giocare tutti leggono la propria missione', () => {
    const game = newGame({ playerNames: names, end: '60m' }, NOW);
    expect(canAct(game)).toBe(false);
    expect(skip(game, 0, 0)).toBe(game);
    expect(canAct(readAll(game))).toBe(true);
  });

  it('missione riuscita: punti, sorsi da distribuire e una missione nuova', () => {
    let game = complete(withQuest(start(), 0, 2), 0, 0, true);
    expect(points(game)).toEqual([2, 0, 0]);
    expect(giveSip(game, 0)).toBe(game); // non a se stesso
    game = giveSip(giveSip(game, 1), 2);
    expect(drunk(game)).toEqual([0, 1, 1]);
    expect(game).toMatchObject({ queue: [], toRead: [0] });
    expect(game.players[0].quests[0].source).not.toBe('x');
    expect(game.players[0].fresh).toBe(0);
  });

  it('se il gruppo non la accetta si cambia missione senza premio', () => {
    const game = complete(withQuest(start(), 0, 5), 0, 0, false);
    expect(points(game)).toEqual([0, 0, 0]);
    expect(game).toMatchObject({ queue: [], toRead: [0] });
  });

  it('accusa giusta: beve l\'accusato e cambia missione, chi accusa guadagna un punto', () => {
    const game = accuse(withQuest(start(), 1, 3), 2, 1, 0, NOW);
    expect(drunk(game)).toEqual([0, 3, 0]);
    expect(points(game)).toEqual([0, 0, 1]);
    expect(closePopup(game)).toMatchObject({ queue: [], toRead: [1] });
  });

  it('accusa sbagliata: beve chi accusa e deve aspettare per riprovarci', () => {
    const before = start();
    const game = closePopup(accuse(before, 2, 1, null, NOW));
    expect(drunk(game)).toEqual([0, 0, 1]);
    expect(game.players[1].quests).toEqual(before.players[1].quests);
    expect(game.history[0].quests).toEqual(before.players[1].quests); // a fine partita si vede se ha mentito
    expect(accuse(game, 2, 1, 0, NOW + 1000)).toBe(game);
    expect(accuseWait(game, 2, 0, NOW + 1000)).toBe(0);
    expect(accuse(game, 2, 1, 0, NOW + ACCUSE_WAIT_MS)).not.toBe(game);
  });

  it('cambiare missione costa un sorso, rileggerla niente', () => {
    const game = start();
    expect(drunk(skip(game, 1, 0))).toEqual([0, 1, 0]);
    expect(review(game, 1)).toEqual({ ...game, toRead: [1] });
  });

  it('si cambia solo la missione scelta', () => {
    const game = start();
    const [a, b, c] = game.players[1].quests;
    const next = skip(game, 1, 1);
    expect([next.players[1].quests[0], next.players[1].quests[2]]).toEqual([a, c]);
    expect(next.players[1].quests[1].source).not.toBe(b.source);
    expect(next.history).toEqual([{ player: 1, quests: [b], outcome: 'skipped' }]);
    expect([next.players[1].fresh, markRead(next).players[1].fresh]).toEqual([1, null]);
    expect(skip(game, 1, 3)).toBe(game);
  });

  it('una partita salvata quando la missione era una sola si riprende così com\'era', () => {
    const { hand, ...now } = start({ hand: 1 });
    const old = { ...now, players: now.players.map(({ quests, fresh: _fresh, ...p }) => ({ ...p, quest: quests[0] })), history: [{ player: 0, quest: { text: 'a', level: 1 }, outcome: 'done' }] };
    const game = engine.upgrade(old);
    expect([hand, game.hand, game.players]).toEqual([1, 1, now.players]);
    expect(game.history[0].quests).toEqual([{ text: 'a', level: 1 }]);
    expect(readAll(skip(game, 0, 0)).players[0].quests).toHaveLength(1);
    expect(engine.upgrade(game)).toBe(game);
    expect(engine.upgrade({ screen: 'setup' })).toEqual({ screen: 'setup' });
  });
});

describe('fine', () => {
  it('a punti finisce quando qualcuno ci arriva', () => {
    let game = complete(withQuest(start({ end: '5p' }), 0, 5), 0, 0, true);
    for (let i = 0; i < 10; i++) game = giveSip(game, 1); // 5 della missione e 5 della vittoria
    expect(game.queue).toEqual([{ type: 'last', players: [1, 2] }]);
    game = closePopup(game);
    expect(game).toMatchObject({ screen: 'over', toRead: [] });
    expect(game.players.map((p) => p.quests.length)).toEqual([2, 3, 3]); // quella compiuta non resta tra le non finite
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
      let game = newGame({ playerNames: names.concat('DEFGHIJ'.split('')).slice(0, n), end, hand: 1 + pick(3) }, NOW);
      let steps = 0;
      while (game.screen === 'play' && steps++ < 5000) {
        const a = pick(n);
        if (game.queue[0]?.type === 'give') game = giveSip(game, a);
        else if (game.queue.length > 0) game = closePopup(game);
        else if (game.toRead.length > 0) game = markRead(game);
        else game = [() => complete(game, a, pick(3), pick(4) > 0), () => accuse(game, a, pick(n), pick(2) > 0 ? pick(3) : null, NOW + steps * 60_000), () => skip(game, a, pick(3))][pick(3)]();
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
    const texts = g.players.flatMap((p) => p.quests.map((q) => q.text));
    g = engine.startAccuse(g, 0, 1, 'ballare', 0);
    g = engine.judge(g, 1, null, 0);
    const shown = JSON.stringify(engine.publicGame(g));
    texts.forEach((t) => expect(shown).not.toContain(t));
    expect(engine.publicGame({ ...g, screen: 'over' }).players[1].quests).toEqual(g.players[1].quests);
    expect(g.toRead).toEqual([]);
  });

  it('l\'accusa la risolve l\'accusato, e chi è in attesa non blocca gli altri', () => {
    let g = engine.startAccuse(start(), 0, 1, '  far cantare  ', 0);
    expect(g.trials).toEqual([{ type: 'accuse', by: 0, player: 1, guess: 'far cantare' }]);
    expect([0, 1, 2].map((i) => engine.canAct(g, i))).toEqual([false, false, true]);
    expect(engine.startAccuse(g, 2, 1, 'x', 0)).toBe(g);
    expect(engine.skip(g, 1, 0)).toBe(g);
    expect(engine.judge(g, 1, 7, 0)).toBe(g);
    const [kept, { level }] = g.players[1].quests;
    g = engine.judge(g, 1, 1, 0);
    expect(g.players[1].quests[0]).toEqual(kept);
    expect(g.players[1].drunk).toBe(level);
    expect(g.players[0].points).toBe(1);
    expect(g.trials).toEqual([]);
    expect(g.queue).toEqual([]);
    expect(types(g)).toEqual(['caught']);
    expect(g.history[0].guess).toBe('far cantare');
  });

  it('una mossa partita su una missione che intanto è cambiata non vale', () => {
    const g = start();
    const [{ text }] = g.players[0].quests;
    expect(engine.skip(g, 0, 0, 'un\'altra')).toBe(g);
    expect(engine.reveal(g, 0, 0, 'un\'altra')).toBe(g);
    const shown = engine.reveal(g, 0, 0, text);
    expect(shown.trials).toHaveLength(1);
    expect(engine.vote(shown, 1, 0, false, [0, 1], 'un\'altra')).toBe(shown);
    expect(engine.vote(shown, 1, 0, true, [0, 1], text).history[0].outcome).toBe('done');
    expect(engine.skip(g, 0, 0, text).history[0].outcome).toBe('skipped');
  });

  it('la missione mostrata vale a maggioranza dei presenti, in parità vince chi l\'ha fatta', () => {
    const shown = engine.reveal(start(), 0, 2);
    expect(engine.publicGame(shown).trials[0].quest).toEqual(shown.players[0].quests[2]);
    expect(engine.vote(shown, 0, 0, true, [0, 1, 2, 3])).toBe(shown);
    let g = engine.vote(shown, 1, 0, false, [0, 1, 2, 3]);
    expect(g.trials).toHaveLength(1);
    expect(engine.vote(g, 2, 0, false, [0, 1, 2, 3]).history[0].outcome).toBe('rejected');
    g = engine.vote(shown, 1, 0, true, [0, 1, 2]);
    expect(g.history[0].outcome).toBe('done');
    expect(g.queue).toEqual([{ type: 'give', from: 0, left: shown.players[0].quests[2].level }]);
    expect(g.players[0].quests.slice(0, 2)).toEqual(shown.players[0].quests.slice(0, 2));
  });

  it('due persone possono distribuire sorsi insieme', () => {
    let g = { ...start(), queue: [{ type: 'give', from: 0, left: 2 }, { type: 'give', from: 1, left: 1 }] };
    g = engine.giveSip(g, 2, 1);
    expect(g.queue).toEqual([{ type: 'give', from: 0, left: 2 }]);
    expect(engine.giveSip(g, 2, 1)).toBe(g);
    expect(g.players[2].drunk).toBe(1);
  });

  it('chi arriva tardi riceve le sue missioni, e a fine partita si chiude tutto', () => {
    let g = engine.join(start(), 'Eva');
    expect(g.players[4]).toMatchObject({ name: 'Eva', points: 0 });
    expect(g.players[4].quests).toHaveLength(3);
    expect(engine.join(g, 'Eva')).toBe(g);
    g = engine.finish(engine.reveal(g, 0, 0));
    expect(g).toMatchObject({ screen: 'over', trials: [] });
    expect(types(g)).toEqual(['join', 'end']);
    expect(engine.withdraw(engine.reveal(start(), 0, 0), 0).trials).toEqual([]);
  });
});
