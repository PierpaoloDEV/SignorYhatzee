import { afterEach, describe, expect, it, vi } from 'vitest';
import { fixedRandom } from '../../../soberPlay';
import { MAX_ITEMS } from '../constants';
import * as e from './engine';

afterEach(() => vi.restoreAllMocks());

const names = (n) => ['Ada', 'Bob', 'Carla', 'Dino', 'Eva', 'Fio'].slice(0, n);
// Una partita già carica, con i colpi e gli oggetti che servono alla prova
function table(shells, { n = 3, items = {}, lives = {}, ...over } = {}) {
  const g = e.newGame({ playerNames: names(n), mode: 'quick', ...over });
  return {
    ...g, turn: 0, shells, left: shells.length, spent: [], loaded: { live: shells.filter(Boolean).length, blank: shells.filter((s) => !s).length },
    players: g.players.map((p, i) => ({ ...p, items: items[i] ?? [], lives: lives[i] ?? p.lives })), ...over,
  };
}
const lives = (g) => g.players.map((p) => p.lives);
const drunk = (g) => g.players.map((p) => p.drunk);

describe('partite e ricariche', () => {
  it('vite e oggetti dipendono da modalità e giocatori', () => {
    const shape = (mode, n) => e.roundsFor(mode, n).map((r) => `${r.lives}/${r.items}`);
    expect(shape('quick', 6)).toEqual(['3/2']);
    expect(shape('classic', 3)).toEqual(['3/1', '4/2', '5/3']);
    expect(shape('classic', 4)).toEqual(['2/1', '3/2', '4/3']);
  });

  it('da 5 a 8 colpi, almeno 2 carichi e mai più della metà; al massimo 8 oggetti', () => {
    vi.spyOn(Math, 'random').mockImplementation(fixedRandom(1));
    const seen = new Set();
    for (let i = 0; i < 400; i++) {
      const g = e.loadGun(table([], { items: { 0: Array(7).fill('beer') } }));
      const live = g.shells.filter(Boolean).length;
      seen.add(`${g.left}-${live}`);
      expect(g.shells).toHaveLength(g.left);
      expect(g.loaded).toEqual({ live, blank: g.left - live });
      expect(g.players.map((p) => p.items.length)).toEqual([MAX_ITEMS, 2, 2]);
    }
    expect([...seen].sort()).toEqual(['5-2', '6-2', '6-3', '7-2', '7-3', '8-2', '8-3', '8-4']);
  });

  it('in due il telecomando non esce, e i morti non ricevono niente', () => {
    vi.spyOn(Math, 'random').mockImplementation(fixedRandom(2));
    for (let i = 0; i < 200; i++) {
      const g = e.loadGun(table([], { lives: { 2: 0 } }));
      expect(g.players.flatMap((p) => p.items)).not.toContain('remote');
      expect(g.players[2].items).toEqual([]);
    }
  });
});

describe('sparare', () => {
  it('carico: chi è colpito perde una vita e beve, e il turno passa', () => {
    const g = e.shoot(table([true, false]), 1);
    expect([lives(g), drunk(g), g.turn, g.players[0].hits]).toEqual([[3, 2, 3], [0, 1, 0], 1, 1]);
  });

  it('a vuoto su un altro non succede niente, ma il turno passa', () => {
    const g = e.shoot(table([false, true]), 1);
    expect([lives(g), drunk(g), g.turn, g.pending]).toEqual([[3, 3, 3], [0, 0, 0], 1, null]);
  });

  it('a vuoto addosso: il turno passa e si fa bere un vivo a scelta', () => {
    const g = e.shoot(table([false, true], { n: 4, lives: { 3: 0 } }), 0);
    expect(g.turn).toBe(1);
    expect(g.pending).toMatchObject({ type: 'brave', from: 0 });
    expect(e.shoot(g, 0)).toBe(g); // prima si sceglie
    expect(e.proceed(g, 0)).toBe(g);
    expect(e.proceed(g, 3)).toBe(g);
    expect(drunk(e.proceed(g, 2))).toEqual([0, 0, 1, 0]);
  });

  it('regole a scelta: a vuoto addosso non si fa bere nessuno, a vuoto su un altro si beve', () => {
    const rules = { braveGives: false, missDrinks: true };
    const self = e.shoot(table([false, true], rules), 0);
    expect([self.pending, self.turn, drunk(self), self.players[0].brave]).toEqual([null, 1, [0, 0, 0], 1]);
    const miss = e.shoot(table([false, true], rules), 1);
    expect([drunk(miss), miss.event.sips, miss.turn, lives(miss)]).toEqual([[1, 0, 0], 1, 1, [3, 3, 3]]);
    expect(drunk(e.shoot(table([true, false], rules), 1))).toEqual([0, 1, 0]); // carico: beve solo chi è colpito
    // Da astemi non contano, e la rivincita se le ricorda
    const sober = { ...rules, sober: true };
    expect(e.shoot(table([false, true], sober), 0).players[0].items).toHaveLength(1);
    expect(drunk(e.shoot(table([false, true], sober), 1))).toEqual([0, 0, 0]);
    expect(e.newGame(miss)).toMatchObject(rules);
  });

  it('da astemi il coraggio porta un oggetto, e nessuno beve', () => {
    const g = e.shoot(table([false, true, true], { sober: true }), 0);
    expect([g.pending, g.players[0].items.length, drunk(e.shoot(g, 0))]).toEqual([null, 1, [0, 0, 0]]);
  });

  it('non si spara ai morti, né con la papera scarica', () => {
    const g = table([true], { lives: { 1: 0 } });
    expect(e.shoot(g, 1)).toBe(g);
    expect(e.shoot(g, 9)).toBe(g);
    const empty = table([]);
    expect([e.needsLoad(empty), e.shoot(empty, 1)]).toEqual([true, empty]);
  });

  it('chi muore beve di più, perde gli oggetti e non gioca più', () => {
    const g = e.shoot(table([true, false], { lives: { 1: 1 }, items: { 1: ['beer'] } }), 1);
    expect([lives(g), drunk(g), g.players[1].items, g.turn, g.fallen]).toEqual([[3, 0, 3], [0, 3, 0], [], 2, [1]]);
  });
});

describe('oggetti', () => {
  const use = (g, item, more) => e.playItem(g, { item, ...more });

  it('si usa solo quello che si ha in mano', () => {
    const g = table([true], { items: { 1: ['lens'] } });
    expect(use(g, 'lens')).toBe(g);
    expect(e.playItem(g)).toBe(g);
  });

  it('la lente e il telefono li vede solo chi li usa', () => {
    const lens = use(table([true, false], { items: { 0: ['lens'] } }), 'lens');
    expect(e.secretFor(lens, 'Ada')).toEqual({ live: true, at: 0 });
    expect(e.secretFor(lens, 'Bob')).toBe(null);
    expect(JSON.parse(JSON.stringify(e.publicGame(lens)))).toMatchObject({ shells: [], pending: { type: 'peek', from: 0, item: 'lens' } });
    expect(JSON.stringify(e.publicGame(lens).pending)).not.toMatch(/live|at/);
    expect(e.closePeek(lens)).toMatchObject({ pending: null, turn: 0 });

  });

  it('il telefono dice dov\'è un colpo carico, a caso tra quelli rimasti', () => {
    const call = (shells) => e.secretFor(e.playItem(table(shells, { items: { 0: ['phone'] } }), { item: 'phone' }), 'Ada');
    vi.spyOn(Math, 'random').mockImplementation(fixedRandom(3));
    const heard = Array.from({ length: 60 }, () => call([true, false, true, false, true]));
    expect(heard.every((h) => h.live)).toBe(true);
    expect([...new Set(heard.map((h) => h.at))].sort()).toEqual([0, 2, 4]); // anche il prossimo
    expect(call([false, false])).toEqual({ live: false, at: null }); // carichi finiti
  });

  it('la birra scarta un colpo e il turno resta', () => {
    const g = use(table([true, false], { items: { 0: ['beer'] } }), 'beer');
    expect([g.left, g.spent, g.turn, drunk(g), g.event.live]).toEqual([1, [true], 0, [1, 0, 0], true]);
    expect(e.needsLoad(use(table([true], { items: { 0: ['beer'] } }), 'beer'))).toBe(true);
  });

  it('invertitore e motosega: a vuoto diventa carico e toglie due vite', () => {
    const g = e.shoot(use(use(table([false, true], { items: { 0: ['flip', 'saw'] } }), 'flip'), 'saw'), 1);
    expect([lives(g), drunk(g), g.saw]).toEqual([[3, 1, 3], [0, 2, 0], false]);
  });

  it('la motosega si spreca con un colpo a vuoto, e non si usa due volte insieme', () => {
    const g = use(table([false, true], { items: { 0: ['saw', 'saw'] } }), 'saw');
    expect(use(g, 'saw')).toBe(g);
    expect(e.shoot(g, 1).saw).toBe(false);
  });

  it('con la doppietta si spara due volte, anche a cavallo di una ricarica', () => {
    let g = e.shoot(use(table([true], { items: { 0: ['double'] } }), 'double'), 1);
    expect([g.turn, g.double, e.needsLoad(g)]).toEqual([0, false, true]);
    g = e.shoot({ ...g, shells: [false, false], left: 2 }, 1);
    expect(g.turn).toBe(1);
  });

  it('chi si ammazza con la doppietta non spara più', () => {
    const g = e.shoot(use(table([true, true], { items: { 0: ['double'] }, lives: { 0: 1 } }), 'double'), 0);
    expect([g.turn, g.double]).toEqual([1, false]);
  });

  it('frullatore: gli stessi colpi in un ordine nuovo, e serve più di un colpo', () => {
    vi.spyOn(Math, 'random').mockImplementation(fixedRandom(4));
    const shells = [true, true, false, false, false];
    const mixed = Array.from({ length: 40 }, () => use(table(shells, { items: { 0: ['blend'] } }), 'blend'));
    expect(mixed.every((g) => g.left === 5 && g.shells.filter(Boolean).length === 2 && g.turn === 0)).toBe(true);
    expect(new Set(mixed.map((g) => g.shells.join())).size).toBeGreaterThan(6);
    expect(e.canUse(table([true]), 'blend')).toBe(false);
  });

  it('colpo in più: un carico in un punto qualsiasi, che tutti possono contare', () => {
    vi.spyOn(Math, 'random').mockImplementation(fixedRandom(4));
    const after = Array.from({ length: 60 }, () => use(table([false, false, false], { items: { 0: ['extra'] } }), 'extra'));
    expect([...new Set(after.map((g) => g.shells.indexOf(true)))].sort()).toEqual([0, 1, 2, 3]);
    expect(after[0]).toMatchObject({ left: 4, loaded: { live: 1, blank: 3 }, turn: 0 });
    expect(JSON.stringify(e.publicGame(after[0]).event)).not.toMatch(/live|at"/); // dove sia non si dice
  });

  it('manette: salta un turno, ma non due volte di fila', () => {
    let g = use(table([false, false, false, false, false], { n: 2, items: { 0: ['cuffs', 'cuffs'] } }), 'cuffs', { target: 1 });
    expect(use(g, 'cuffs', { target: 1 })).toBe(g);
    g = e.shoot(g, 1);
    expect([g.turn, g.event.skipped, e.canUse(g, 'cuffs')]).toEqual([0, [1], false]);
    g = e.shoot(e.shoot(g, 1), 0);
    expect([g.turn, e.canUse(g, 'cuffs')]).toEqual([0, true]);
  });

  it('manette: serve un bersaglio valido, se no restano in mano', () => {
    const g = table([true], { items: { 0: ['cuffs'] }, lives: { 2: 0 } });
    [undefined, 0, 2, 7].forEach((target) => expect(use(g, 'cuffs', { target })).toBe(g));
  });

  it('adrenalina: ruba e usa subito, ma non un\'altra adrenalina', () => {
    const g = table([true, false], { items: { 0: ['steal'], 1: ['cuffs', 'steal'], 2: ['beer'] } });
    expect(e.stealable(g)).toEqual([{ from: 1, item: 'cuffs' }, { from: 2, item: 'beer' }]);
    expect(use(g, 'steal', { from: 1, stolen: 'steal' })).toBe(g);
    expect(use(g, 'steal', { from: 1, stolen: 'cuffs' })).toBe(g); // manca chi ammanettare
    const after = use(g, 'steal', { from: 1, stolen: 'cuffs', target: 2 });
    expect([after.players.map((p) => p.items), after.players[2].cuffed]).toEqual([[[], ['steal'], ['beer']], true]);
    expect(e.canUse(table([true], { items: { 0: ['steal'], 1: ['steal'] } }), 'steal')).toBe(false);
  });

  it('sigaretta: una vita, mai oltre quelle iniziali', () => {
    const g = table([true], { items: { 0: ['smoke'] }, lives: { 0: 2 } });
    expect(lives(use(g, 'smoke'))[0]).toBe(3);
    expect(e.canUse(table([true], { items: { 0: ['smoke'] } }), 'smoke')).toBe(false);
  });

  it('nell\'ultima manche della Classica con una vita sola non ci si cura', () => {
    const last = { ...table([true], { mode: 'classic', items: { 0: ['pill', 'smoke'] }, lives: { 0: 1 } }), round: 2 };
    expect(e.canUse(last, 'smoke')).toBe(false);
    vi.spyOn(Math, 'random').mockReturnValue(0);
    expect(use(last, 'pill')).toMatchObject({ event: { good: true, healed: 0 } });
    expect(e.canUse({ ...last, round: 1 }, 'smoke')).toBe(true);
  });

  it('medicina: due vite, o una in meno. E può anche ammazzare', () => {
    const g = table([true, true], { items: { 0: ['pill'] }, lives: { 0: 1 } });
    vi.spyOn(Math, 'random').mockReturnValue(0);
    expect([lives(use(g, 'pill'))[0], use(g, 'pill').turn]).toEqual([3, 0]);
    Math.random.mockReturnValue(0.9);
    const dead = use(g, 'pill');
    expect([lives(dead)[0], dead.turn, drunk(dead)[0], dead.event.died]).toEqual([0, 1, 3, true]);
  });

  it('telecomando: il giro si ribalta, solo se si è in almeno tre', () => {
    expect(e.shoot(use(table([false, true], { items: { 0: ['remote'] } }), 'remote'), 1).turn).toBe(2);
    expect(e.canUse(table([true], { n: 2 }), 'remote')).toBe(false);
  });

  it('rivedere i colpi costa un sorso, da astemi si può una volta a ricarica', () => {
    const g = e.remember(e.remember(table([true])));
    expect(drunk(g)).toEqual([2, 0, 0]);
    const sober = e.remember(table([true], { sober: true }));
    expect(e.remember(sober)).toBe(sober);
    expect(drunk(sober)).toEqual([0, 0, 0]);
  });
});

describe('fine', () => {
  it('Classica: chi vince la manche dà 3 sorsi e comincia chi è morto per primo', () => {
    const g = e.shoot({ ...table([true], { mode: 'classic', lives: { 1: 1, 2: 0 } }), fallen: [2] }, 1);
    expect(g.pending).toEqual({ type: 'round', from: 0, sips: 3 });
    const next = e.proceed(g, 1);
    expect(next).toMatchObject({ round: 1, turn: 2, pending: null, left: 0 });
    expect([lives(next), drunk(next), next.players[0].wins]).toEqual([[4, 4, 4], [0, 6, 0], 1]);
  });

  it('a pari manche vince chi ha vinto l\'ultima', () => {
    const start = table([true], { mode: 'classic', lives: { 1: 1, 2: 0 } });
    const g = e.shoot({ ...start, round: 2, fallen: [2], players: start.players.map((p, i) => ({ ...p, wins: i > 0 ? 1 : 0 })) }, 1);
    expect(g.pending).toEqual({ type: 'match', from: 0, sips: 5 });
    expect(e.rankingOf(g)).toEqual([0, 1, 2]);
    expect(e.proceed(g, 2)).toMatchObject({ screen: 'over' });
  });

  it('partite intere a caso, da 2 a 6: finiscono sempre e i conti tornano', () => {
    vi.spyOn(Math, 'random').mockImplementation(fixedRandom(5));
    const any = (list) => list[Math.floor(Math.random() * list.length)];
    for (let match = 0; match < 120; match++) {
      const n = 2 + (match % 5);
      let g = e.newGame({ playerNames: names(n), mode: match % 2 ? 'classic' : 'quick', sober: match % 3 === 0 });
      let steps = 0;
      const wrong = []; // un solo expect a partita: a ogni mossa sarebbero decine di migliaia
      while (g.screen !== 'over' && wrong.length === 0) {
        if (++steps >= 6000) wrong.push('non finisce');
        const before = g;
        const living = g.players.map((_, i) => i).filter((i) => e.isAlive(g, i));
        if (g.pending?.type === 'peek') g = e.closePeek(g);
        else if (g.pending) g = e.proceed(g, g.sober ? undefined : any(g.players.map((_, i) => i).filter((i) => e.canGive(before, i))));
        else if (e.needsLoad(g)) g = e.loadGun(g);
        else {
          const usable = g.players[g.turn].items.filter((i) => e.canUse(before, i));
          if (usable.length > 0 && Math.random() < 0.6) {
            const item = any(usable);
            const theft = item === 'steal' ? any(e.stealable(g)) : null;
            g = e.playItem(g, { item, from: theft?.from, stolen: theft?.item, target: living.find((i) => e.canCuff(before, i)) });
          } else g = e.shoot(g, any(living));
        }
        if (g === before) wrong.push('mossa ignorata');
        if (g.left !== g.shells.length) wrong.push('colpi contati male');
        if (g.loaded && g.left + g.spent.length !== g.loaded.live + g.loaded.blank) wrong.push('i colpi in vista non tornano');
        if (!g.players.every((p) => p.lives >= 0 && p.lives <= p.max && p.items.length <= MAX_ITEMS)) wrong.push('vite o oggetti fuori dai limiti');
        if (g.screen === 'game' && !e.isAlive(g, g.turn) && !g.pending) wrong.push('tocca a un morto');
      }
      expect(wrong).toEqual([]);
      expect(g.players.reduce((sum, p) => sum + p.wins, 0)).toBe(g.rounds.length);
      expect(g.players.some((p) => p.drunk > 0)).toBe(!g.sober);
    }
  });
});
