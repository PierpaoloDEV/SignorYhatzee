import { describe, expect, it } from 'vitest';
import { NUKE_DEATH, PIGS, POLICE_DEATH } from '../constants';
import {
  FINISH, avenge, canAvenge, canDope, closePopup, dope, giveSip, isAlive, newRace, ownersOf, pickPig, playRound, ranking, runDisaster, runRound,
  undoPick,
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
  it('sotto i 9 i maiali in gara sono estratti a caso, senza doppioni', () => {
    const seen = new Set();
    for (let i = 0; i < 200; i++) {
      const ids = newRace({ playerNames: NAMES, pigCount: 4 }).pigs.map((p) => p.id);
      expect(new Set(ids).size).toBe(4);
      ids.forEach((id) => seen.add(id));
    }
    expect(seen.size).toBe(PIGS.length);
    expect(newRace({ playerNames: NAMES, pigCount: 9 }).pigs.map((p) => p.id)).toEqual(PIGS.map((_, i) => i));
  });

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
    const game = runRound(start([0, 1]), seq(...QUIET, ...QUIET, 0, 0, 0.2, 0, 0, 0.2));
    expect(drunk(game)).toEqual([1, 1]);
    expect(game.log).toEqual([{ pig: 2, type: 'drink' }]);
  });

  it('non si va avanti con una finestra aperta', () => {
    const game = runRound(start(), seq(0, 0, 0.35, ...QUIET, ...QUIET, ...QUIET));
    expect(game.queue).toEqual([{ type: 'give', from: 0, left: 1 }]);
    expect(runRound(game)).toBe(game);
    expect(closePopup(game)).toBe(game);
    expect(giveSip(game, 0)).toBe(game); // non a sé stessi
    expect(drunk(giveSip(game, 2))).toEqual([0, 0, 1]);
  });
});

describe('follia', () => {
  const quiet3 = [...QUIET, ...QUIET, ...QUIET];
  const later = () => ({ ...start(), round: 5 });

  it('il petardo fa volare avanti di 4 e bere', () => {
    const game = runRound(later(), seq(0, 0, 0.6, ...quiet3));
    expect(game.pigs[0].pos).toBe(5);
    expect(game.runPos[0]).toBe(1);
    expect(drunk(game)).toEqual([1, 0, 0]);
  });

  it('la polizia ferma un giro, poi rilascia o spara', () => {
    const arrested = runRound(later(), seq(0, 0, 0.65, ...quiet3));
    expect(arrested.pigs[0].state).toBe('police');
    const free = runRound(arrested, seq(0.5, ...quiet3));
    expect(free.pigs[0]).toMatchObject({ pos: 1, state: null, death: null });
    const shot = runRound(arrested, seq(0, ...quiet3));
    expect(shot.pigs[0].death).toBe(POLICE_DEATH);
    expect(shot.queue[0]).toEqual({ type: 'death', pig: 0 });
    expect(drunk(shot)).toEqual([3, 0, 0]);
  });

  it('la polizia non spara all\'ultimo maiale vivo', () => {
    let game = put(later(), 0, { state: 'police' });
    for (const i of [1, 2, 3]) game = put(game, i, { death: 0, deathRound: 4 });
    expect(isAlive(runRound(game, seq(0)).pigs[0])).toBe(true);
  });

  it('la canna ferma un giro, poi la fame chimica dà 2 caselle in più', () => {
    let game = runRound(later(), seq(0, 0, 0.72, ...quiet3));
    game = runRound(game, seq(...quiet3));
    expect(game.pigs[0].pos).toBe(1);
    game = runRound(game, seq(0, ...quiet3));
    expect(game.pigs[0]).toMatchObject({ pos: 4, state: null });
  });

  it('il portale scambia due maiali, l\'amore fa bere entrambi', () => {
    const game = put(later(), 1, { pos: 9 });
    const swapped = runRound(game, seq(0, 0, 0.92, ...quiet3, 0));
    expect(swapped.pigs.map((p) => p.pos)).toEqual([10, 1, 1, 1]);
    expect(swapped.runPos).toEqual([1, 10, 1, 1]);
    expect(drunk(runRound(game, seq(0, 0, 0.95, ...quiet3, 0)))).toEqual([1, 1, 0]);
  });
});

describe('altri eventi', () => {
  const quiet3 = [...QUIET, ...QUIET, ...QUIET];

  it('nella rissa chi perde arretra e beve', () => {
    const game = runRound(put(start(), 1, { pos: 9 }), seq(0, 0, 0.85, ...quiet3, 0, 0));
    expect(game.pigs.map((p) => p.pos)).toEqual([2, 7, 1, 1]);
    expect(drunk(game)).toEqual([0, 1, 0]);
  });

  it('al brindisi beve chi ha il maiale vivo', () => {
    const game = put(start(), 1, { death: 0, deathRound: 3 });
    expect(drunk(runRound(game, seq(0, 0, 0.97, ...QUIET, ...QUIET)))).toEqual([1, 0, 1]);
  });

  it('chi ha la stella non muore', () => {
    const game = put({ ...start(), round: 5 }, 0, { star: true });
    expect(isAlive(runRound(game, seq(0, 0, 0, ...quiet3)).pigs[0])).toBe(true);
    expect(isAlive(runDisaster(game, 'nuke', () => 0).pigs[0])).toBe(true);
  });
});

describe('catastrofi', () => {
  const later = () => ({ ...put(put(start(), 0, { pos: 12 }), 1, { pos: 4 }), round: 5 });

  it("l'atomica lascia almeno un superstite, mutante e più veloce", () => {
    const game = runDisaster(later(), 'nuke', () => 0);
    expect(game.pigs.map((p) => p.death)).toEqual([null, NUKE_DEATH, NUKE_DEATH, NUKE_DEATH]);
    expect(game.pigs[0].mutant).toBe(true);
    expect(drunk(game)).toEqual([0, 3, 3]);
    expect(runRound(closePopup(game), seq(...QUIET)).pigs[0].pos).toBe(14);
  });

  it('lo tsunami fa arretrare e bere tutti', () => {
    const game = runDisaster(later(), 'tsunami');
    expect(game.pigs.map((p) => p.pos)).toEqual([9, 1, 0, 0]);
    expect(drunk(game)).toEqual([1, 1, 1]);
  });

  it('lo zombie torna in corsa', () => {
    const game = runDisaster(put(later(), 1, { death: 2, deathRound: 3 }), 'zombie', () => 0);
    expect(game.pigs[1]).toMatchObject({ death: null, zombie: true, pos: 4 });
  });

  it('il mondo al contrario ribalta la classifica', () => {
    expect(runDisaster(later(), 'flip').pigs.map((p) => p.pos)).toEqual([0, 8, 12, 12]);
  });

  it('nessuna catastrofe nei primi due giri', () => {
    expect(playRound(start(), () => 0).disaster).toBe(null);
    expect(playRound(later(), () => 0).disaster).toBe('tsunami');
  });
});

describe('arrivo', () => {
  it('vince chi va più lontano e distribuisce 3 sorsi', () => {
    let game = put(put(start(), 0, { pos: FINISH - 1 }), 1, { pos: FINISH - 1 });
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
    const game = runRound(put(put(start(), 0, { pos: FINISH - 1 }), 1, { pos: FINISH - 1 }), seq(0, 0, ...QUIET, ...QUIET));
    expect(game.winners).toEqual([0, 1]);
  });

  it('se vince un randagio bevono tutti', () => {
    const game = runRound(put(start(), 3, { pos: FINISH - 1 }), seq(...QUIET, ...QUIET, ...QUIET, 0));
    expect(drunk(game)).toEqual([1, 1, 1]);
    expect(closePopup(game).screen).toBe('over');
  });
});

describe('doping e vendetta', () => {
  it('il doping costa un sorso, vale una volta e non fa vincere', () => {
    const game = dope(put(start(), 0, { pos: FINISH - 2 }), 0);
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
    const pigCount = 4 + pick(6);
    let game = newRace({ playerNames: Array.from({ length: count }, (_, j) => `G${j}`), pigCount });
    while (game.screen === 'pick') game = pickPig(game, pick(pigCount));
    for (let step = 0; game.screen !== 'over'; step++) {
      expect(step).toBeLessThan(1000);
      const player = pick(count);
      if (game.queue[0]?.type === 'give') game = giveSip(game, pick(count));
      else if (game.queue.length > 0) game = closePopup(game);
      else if (Math.random() < 0.1) game = avenge(dope(game, player), player, pick(pigCount));
      else game = playRound(game);
    }
    expect(game.winners.length).toBeGreaterThan(0);
    expect(game.winners.every((w) => isAlive(game.pigs[w]))).toBe(true);
    expect(game.players.reduce((s, p) => s + p.drunk - p.given, 0)).toBeGreaterThanOrEqual(0);
  }
});
