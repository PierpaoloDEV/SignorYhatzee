import { describe, expect, it } from 'vitest';
import {
  FINISH, avenge, canAvenge, canDope, closePopup, dope, giveSip, isAlive, newRace, ownersOf, pickPig, ranking, runRound, undoPick,
} from './engine';

const NAMES = ['Ada', 'Bob', 'Carla'];
const start = (picks = [0, 1, 2], pigCount = 4) =>
  picks.reduce(pickPig, newRace({ playerNames: NAMES.slice(0, picks.length), pigCount }));
// Valori "casuali" in ordine: per ogni maiale vivo passo, evento sì/no, quale (e che morte)
const seq = (...values) => () => values.shift() ?? 0.99;
const QUIET = [0, 0.99]; // avanza di 1, nessun evento
const put = (game, pig, patch) => ({ ...game, pigs: game.pigs.map((p, i) => (i === pig ? { ...p, ...patch } : p)) });
const drunk = (game) => game.players.map((p) => p.drunk);

describe('scelta dei maiali', () => {
  it('parte solo quando hanno scelto tutti e si può condividere un maiale', () => {
    let game = newRace({ playerNames: ['Ada', 'Bob'], pigCount: 4 });
    game = pickPig(game, 2);
    expect(game.screen).toBe('pick');
    game = pickPig(undoPick(game), 1);
    game = pickPig(game, 1);
    expect(game.screen).toBe('race');
    expect(ownersOf(game, 1)).toEqual([0, 1]);
  });
});

describe('giro', () => {
  it('senza eventi si avanza e basta', () => {
    const game = runRound(start(), seq(...QUIET, ...QUIET, 0.5, 0.99, 0.99, 0.99));
    expect(game.pigs.map((p) => p.pos)).toEqual([1, 1, 2, 3]);
    expect(game.queue).toEqual([]);
  });

  it('nei primi due giri non muore nessuno', () => {
    const game = runRound(start(), seq(0, 0, 0));
    expect(game.pigs.every(isAlive)).toBe(true);
    expect(drunk(game)).toEqual([1, 0, 0]);
  });

  it('chi perde il maiale beve 3 e il maiale si ferma', () => {
    let game = runRound({ ...start(), round: 5 }, seq(0, 0, 0, 0, ...QUIET, ...QUIET, ...QUIET));
    expect(isAlive(game.pigs[0])).toBe(false);
    expect(drunk(game)).toEqual([3, 0, 0]);
    expect(game.queue).toEqual([{ type: 'death', pig: 0 }]);
    game = runRound(closePopup(game), seq(...QUIET, ...QUIET, ...QUIET));
    expect(game.pigs.map((p) => p.pos)).toEqual([1, 2, 2, 2]);
  });

  it("l'ultimo maiale vivo non può morire", () => {
    let game = { ...start(), round: 5 };
    for (const i of [1, 2, 3]) game = put(game, i, { death: 0, deathRound: 4 });
    game = runRound(game, seq(0, 0, 0));
    expect(isAlive(game.pigs[0])).toBe(true);
  });

  it('un randagio fa bere tutti, al massimo una volta per giro', () => {
    const game = runRound(start([0, 1]), seq(...QUIET, ...QUIET, 0, 0, 0.3, 0, 0, 0.3));
    expect(drunk(game)).toEqual([1, 1]);
  });

  it('non si va avanti con una finestra aperta', () => {
    const game = runRound(start(), seq(0, 0, 0.6, ...QUIET, ...QUIET, ...QUIET));
    expect(game.queue).toEqual([{ type: 'give', from: 0, left: 1 }]);
    expect(runRound(game)).toBe(game);
    expect(closePopup(game)).toBe(game);
    expect(giveSip(game, 0)).toBe(game); // non a sé stessi
    expect(drunk(giveSip(game, 2))).toEqual([0, 0, 1]);
  });
});

describe('arrivo', () => {
  it('vince chi va più lontano e distribuisce 3 sorsi', () => {
    let game = put(put(start(), 0, { pos: 19 }), 1, { pos: 19 });
    game = runRound(game, seq(0, 0.99, ...QUIET, ...QUIET));
    expect(game.winners).toEqual([1]);
    for (const to of [0, 0, 2]) {
      expect(game.screen).toBe('race');
      game = giveSip(game, to);
    }
    expect(game.screen).toBe('over');
    expect(drunk(game)).toEqual([2, 0, 1]);
    expect(ranking(game)[0].name).toBe('Bob');
  });

  it('a pari distanza vincono insieme', () => {
    const game = runRound(put(put(start(), 0, { pos: 19 }), 1, { pos: 19 }), seq(0, 0, ...QUIET, ...QUIET));
    expect(game.winners).toEqual([0, 1]);
  });

  it('se vince un randagio bevono tutti', () => {
    const game = runRound(put(start(), 3, { pos: 19 }), seq(...QUIET, ...QUIET, ...QUIET, 0));
    expect(drunk(game)).toEqual([1, 1, 1]);
    expect(closePopup(game).screen).toBe('over');
  });
});

describe('doping e vendetta', () => {
  it('il doping costa un sorso, vale una volta e non fa vincere', () => {
    const game = dope(put(start(), 0, { pos: 18 }), 0);
    expect(game.pigs[0].pos).toBe(FINISH - 1);
    expect(drunk(game)).toEqual([1, 0, 0]);
    expect(canDope(game, 0)).toBe(false);
  });

  it('la vendetta spetta solo a chi ha perso il maiale, una volta', () => {
    let game = put(put(start(), 0, { death: 1, deathRound: 3 }), 1, { pos: 7 });
    expect(canDope(game, 0)).toBe(false);
    expect(canAvenge(game, 1)).toBe(false);
    game = avenge(game, 0, 1);
    expect(game.pigs[1].pos).toBe(5);
    expect(canAvenge(game, 0)).toBe(false);
  });
});

it('ogni corsa casuale finisce, con sorsi coerenti', () => {
  const pick = (n) => Math.floor(Math.random() * n);
  for (let i = 0; i < 2000; i++) {
    const count = 2 + pick(9);
    const pigCount = 4 + pick(5);
    let game = newRace({ playerNames: Array.from({ length: count }, (_, j) => `G${j}`), pigCount });
    while (game.screen === 'pick') game = pickPig(game, pick(pigCount));
    for (let step = 0; game.screen !== 'over'; step++) {
      expect(step).toBeLessThan(1000);
      const player = pick(count);
      if (game.queue[0]?.type === 'give') game = giveSip(game, pick(count));
      else if (game.queue.length > 0) game = closePopup(game);
      else if (Math.random() < 0.1) game = avenge(dope(game, player), player, pick(pigCount));
      else game = runRound(game);
    }
    expect(game.winners.length).toBeGreaterThan(0);
    expect(game.winners.every((w) => isAlive(game.pigs[w]))).toBe(true);
    expect(game.players.reduce((s, p) => s + p.drunk - p.given, 0)).toBeGreaterThanOrEqual(0);
  }
});
