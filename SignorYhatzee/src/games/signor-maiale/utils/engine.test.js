import { describe, expect, it } from 'vitest';
import { DEFAULT_FINISH as FINISH, DISASTER_DEATHS, FINISH_OPTS, PIGS, POLICE_DEATH } from '../constants';
import {
  avenge, canAvenge, canDope, closePopup, dope, giveSip, isAlive, newRace, ownersOf, pickPig, playRound, ranking, runDisaster, runRound, ufoRange,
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

  it('un randagio non beve e non offre', () => {
    const game = runRound(start([0, 1]), seq(...QUIET, ...QUIET, 0, 0, 0.2, 0, 0, 0.35));
    expect(drunk(game)).toEqual([0, 0]);
    expect(game.log).toEqual([]);
    expect(game.queue).toEqual([]);
  });

  it('se schiattano dei randagi si beve 1 sorso in loro onore', () => {
    const game = runRound({ ...start([0, 1]), round: 5 }, seq(...QUIET, ...QUIET, 0, 0, 0, 0, 0, 0, 0, 0));
    expect(game.pigs.map(isAlive)).toEqual([true, true, false, false]);
    expect(drunk(game)).toEqual([1, 1]);
    expect(game.queue.map((q) => q.type)).toEqual(['death', 'death', 'drink']);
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

  it('la puzza fa arretrare chi è vicino', () => {
    const game = runRound(put(put(put(start(), 0, { pos: 5 }), 1, { pos: 6 }), 2, { pos: 12 }), seq(0, 0, 0.52, ...quiet3));
    expect(game.pigs.map((p) => p.pos)).toEqual([7, 5, 13, 1]);
  });

  it('la calamita porta da chi è davanti, e il primo ha un turbo', () => {
    const game = put(put(start(), 1, { pos: 9 }), 2, { pos: 14 });
    expect(runRound(game, seq(0, 0, 0.7, ...quiet3)).pigs[0].pos).toBe(10);
    expect(runRound(game, seq(...QUIET, ...QUIET, 0, 0, 0.7, ...QUIET)).pigs[2].pos).toBe(17);
  });

  it("l'UFO sposta al massimo di un terzo della pista", () => {
    expect([15, 20, 30, 50].map(ufoRange)).toEqual([5, 7, 10, 17]);
    const jump = (far, back) => runRound(put(start(), 0, { pos: 14 }), seq(0, 0, 0.88, far, back, ...quiet3)).pigs[0].pos;
    expect([jump(0.99, 0.9), jump(0.99, 0), jump(0, 0.9)]).toEqual([25, 5, 16]);
  });

  describe('cambio di corsia', () => {
    const guest = (game = start()) => put(put(game, 0, { pos: 5 }), 1, { pos: 8, lane: 0 });
    const quiet2 = [...QUIET, ...QUIET];

    it('finisce nella corsia di un altro', () => {
      const game = runRound(start(), seq(0, 0, 0.12, ...quiet3, 0));
      expect(game.pigs[0].lane).toBe(1);
      expect(game.log).toEqual([{ pig: 0, type: 'lane' }]);
    });

    it("all'ospite capita quello che capita al padrone di casa", () => {
      const slip = runRound(guest(), seq(0, 0, 0.45, 0, ...quiet2));
      expect(slip.pigs.map((p) => p.pos)).toEqual([4, 7, 1, 1]);
      const beer = runRound(guest(), seq(0, 0, 0.2, 0, ...quiet2));
      expect(drunk(beer)).toEqual([1, 1, 0]);
      const toast = runRound(guest(), seq(0, 0, 0.97, 0, ...quiet2));
      expect(drunk(toast)).toEqual([1, 1, 1]);
    });

    it('muoiono insieme, ma chi ha la stella si salva', () => {
      const late = guest({ ...start(), round: 5 });
      const dead = runRound(late, seq(0, 0, 0, 0, 0, ...quiet2));
      expect(dead.pigs.map(isAlive)).toEqual([false, false, true, true]);
      expect(drunk(dead)).toEqual([3, 3, 0]);
      expect(runRound(put(late, 1, { star: true }), seq(0, 0, 0, 0, 0, ...quiet2)).pigs[1].death).toBe(null);
    });

    it('fermati insieme, ripartono insieme', () => {
      const stopped = runRound(guest(), seq(0, 0, 0.65, 0, ...quiet2));
      expect(stopped.pigs[1].state).toBe('police');
      const free = runRound(stopped, seq(...quiet2));
      expect(free.pigs[1]).toMatchObject({ state: null, pos: stopped.pigs[1].pos });
      expect(free.log.map((l) => l.type)).toEqual(['released', 'released']);
    });

    it("con l'UFO condiviso non si taglia il traguardo", () => {
      const game = put(guest(), 1, { pos: 26 });
      const next = runRound(game, seq(0, 0, 0.88, 0.99, 0.9, 0, ...quiet2));
      expect(next.pigs[0].pos).toBe(16);
      expect(next.pigs[1].pos).toBe(29);
      expect(next.winners).toEqual([]);
    });

    it('morto il padrone di casa, torna ad avere i suoi eventi', () => {
      const game = put(guest(), 0, { death: 1, deathRound: 3 });
      expect(runRound(game, seq(0, 0, 0.45, ...quiet2)).pigs[1].pos).toBe(7);
    });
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
    expect(game.pigs.map((p) => p.death)).toEqual([null, ...Array(3).fill(DISASTER_DEATHS.nuke)]);
    expect(game.pigs[0].mutant).toBe(true);
    // 3 sorsi a chi perde, più 1 a tutti per il randagio
    expect(drunk(game)).toEqual([1, 4, 4]);
    expect(runRound(closePopup(game), seq(...QUIET)).pigs[0].pos).toBe(14);
  });

  const deadIn = (game) => game.pigs.flatMap((p, i) => (isAlive(p) ? [] : [i]));
  const spread = () => [12, 10, 6, 3].reduce((g, pos, i) => put(g, i, { pos }), { ...start(), round: 5 });

  it('il meteorite uccide il bersaglio e chi è entro 2 caselle', () => {
    const game = runDisaster(spread(), 'meteor', () => 0);
    expect(deadIn(game)).toEqual([0, 1]);
    expect(drunk(game)).toEqual([3, 3, 0]);
    // Anche se sono tutti vicini, uno si salva e non è il bersaglio
    expect(deadIn(runDisaster(start(), 'meteor', () => 0))).toEqual([0, 2, 3]);
  });

  it('i lupi mangiano la coda, il drago brucia la testa', () => {
    expect(deadIn(runDisaster(spread(), 'wolves'))).toEqual([2, 3]);
    expect(deadIn(runDisaster(spread(), 'dragon'))).toEqual([0, 1]);
    expect(deadIn(runDisaster(put(spread(), 0, { star: true }), 'dragon'))).toEqual([1]);
  });

  it('i lupi mangiano almeno gli ultimi due, ma mai chi è in testa da solo', () => {
    const at = (...list) => list.reduce((g, pos, i) => put(g, i, { pos }), { ...start(), round: 5 });
    expect(deadIn(runDisaster(at(20, 18, 17, 2), 'wolves'))).toEqual([2, 3]);
    expect(deadIn(runDisaster(at(9, 9, 9, 2), 'wolves', () => 0))).toEqual([1, 2, 3]);
    const duel = put(put(at(9, 5, 0, 0), 2, { death: 0 }), 3, { death: 0 });
    expect(isAlive(runDisaster(duel, 'wolves').pigs[0])).toBe(true);
  });

  it('oltre metà pista le catastrofi sono più frequenti', () => {
    const at = (...list) => list.reduce((g, pos, i) => put(g, i, { pos }), { ...start(), round: 5 });
    const strikes = (game) => playRound(game, seq(0.2)).disaster !== null;
    expect(strikes(at(20, 18, 16, 2))).toBe(true);
    expect(strikes(at(20, 18, 15, 2))).toBe(false);
  });

  it('capitata una catastrofe al 30%, si torna alla probabilità normale', () => {
    const at = (...list) => list.reduce((g, pos, i) => put(g, i, { pos }), { ...start(), round: 5 });
    const calm = (game) => ({ ...game, queue: [], pigs: game.pigs.map((p) => ({ ...p, pos: 20 })) });
    const struck = playRound(at(20, 18, 16, 2), seq(0.2));
    expect(struck.lateStruck).toBe(true);
    expect(playRound(calm(struck), seq(0.2)).disaster).toBe(null);
    expect(playRound(calm(struck), seq(0.05)).disaster).not.toBe(null);
    // Una capitata prima di metà pista non toglie il 30% al finale
    const early = playRound(at(6, 5, 4, 2), seq(0.05));
    expect(early.disaster).not.toBe(null);
    expect(early.lateStruck).toBe(false);
    expect(playRound(calm(early), seq(0.2)).disaster).not.toBe(null);
  });

  it('lo schiocco ne elimina metà', () => {
    expect(deadIn(runDisaster(spread(), 'snap'))).toHaveLength(2);
  });

  it('il tornado rimescola le posizioni, il buco nero le pareggia', () => {
    const at = (kind) => runDisaster(spread(), kind).pigs.map((p) => p.pos);
    expect(at('tornado').sort((a, b) => b - a)).toEqual([12, 10, 6, 3]);
    expect(at('blackhole')).toEqual([8, 8, 8, 8]);
  });

  it('lo tsunami fa arretrare e bere tutti', () => {
    const game = runDisaster(later(), 'tsunami');
    expect(game.pigs.map((p) => p.pos)).toEqual([9, 1, 0, 0]);
    expect(drunk(game)).toEqual([1, 1, 1]);
  });

  it('gli zombie tornano in corsa tutti', () => {
    const dead = { death: 2, deathRound: 3 };
    const game = runDisaster(put(put(later(), 1, dead), 2, dead), 'zombie');
    expect(game.pigs.every(isAlive)).toBe(true);
    expect(game.pigs.map((p) => p.zombie)).toEqual([false, true, true, false]);
    expect(game.pigs[1].pos).toBe(4);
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

  it('il traguardo è quello scelto', () => {
    const at = (finish) => runRound(put({ ...start(), finish }, 0, { pos: 19 }), seq(...QUIET, ...QUIET, ...QUIET, ...QUIET)).winners;
    expect(at(20)).toEqual([0]);
    expect(at(40)).toEqual([]);
  });

  it('nello stesso giro un maiale scelto batte un randagio, anche più lontano', () => {
    const at = (stray) => runRound(put(put(start(), 0, { pos: FINISH - 1 }), 3, { pos: FINISH - 1 }), seq(0, ...QUIET, ...QUIET, stray));
    expect(at(0).winners).toEqual([0]);
    expect(at(0.99).pigs[3].pos).toBeGreaterThan(at(0.99).pigs[0].pos);
    expect(at(0.99).winners).toEqual([0]);
    expect(at(0.99).queue).toEqual([{ type: 'give', from: 0, left: 3, win: true }]);
  });

  it('a pari distanza vince chi era davanti prima del giro', () => {
    const game = runRound(put(put(start(), 0, { pos: FINISH - 2 }), 1, { pos: FINISH - 1 }), seq(0.5, 0, ...QUIET, ...QUIET));
    expect(game.pigs[0].pos).toBe(game.pigs[1].pos);
    expect(game.winners).toEqual([1]);
  });

  it('pari in tutto, vincono insieme', () => {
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
    const finish = FINISH_OPTS[pick(FINISH_OPTS.length)].v;
    let game = newRace({ playerNames: Array.from({ length: count }, (_, j) => `G${j}`), pigCount, finish });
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
