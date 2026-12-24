import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openTestRoom } from '../../online/testRoom';
import { NAMES, fakeAnimations, fixedRandom } from '../../soberPlay';
import { save } from '../../utils/storage';
import { PAUSE_S } from './constants';
import MaialeGame from './MaialeGame';
import { SKINS } from './skins';

const [HOST, ...GUESTS] = NAMES;

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  fakeAnimations();
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); document.body.innerHTML = ''; });

// Una corsa già iniziata: Ada ha perso il maiale, quello di Bob ha la peste, il quarto è un randagio
const race = (over) => {
  const pig = (id, more) => ({ id, pos: 5, death: null, deathRound: null, state: null, lane: null, plague: null, granny: null, ...more });
  const player = (name, pigIndex) => ({ name, pig: pigIndex, doped: false, avenged: false, drunk: 0, given: 0 });
  return {
    screen: 'race', playerNames: NAMES, pigCount: 4, finish: 30, sober: false, round: 4, queue: [], log: [], runPos: [], winners: [], history: [], disaster: null,
    players: NAMES.map(player),
    pigs: [pig(0, { death: 0, deathRound: 3 }), pig(1, { plague: 2 }), pig(2), pig(3)],
    ...over,
  };
};

describe('Signor Maiale online', () => {
  const open = (seed) => {
    vi.spyOn(Math, 'random').mockImplementation(fixedRandom(seed));
    const room = openTestRoom(MaialeGame, NAMES, { playerNames: NAMES, pigCount: 6 });
    const boxOf = (name) => room.boxes[NAMES.indexOf(name)];
    const click = (button) => { fireEvent.click(button); room.settle(); };
    const wait = (ms) => { act(() => vi.advanceTimersByTime(ms)); room.settle(); };
    const view = () => room.channel().view;
    const go = () => boxOf(HOST).querySelector('.race-btn');
    // Aspetta le animazioni e chiude le finestre, controllando chi può farlo
    const settleRound = () => {
      for (let i = 0; i < 60 && (view().phase || view().game.queue.length > 0) && view().game.screen === 'race'; i++) {
        const popup = view().phase ? null : view().game.queue[0];
        if (!popup) { wait(500); continue; }
        const chooser = popup.type === 'give' ? view().game.players[popup.from].name : HOST;
        NAMES.forEach((name) => expect(!!boxOf(name).querySelector('.modal button'), `${name}: ${popup.type}`).toBe(name === chooser));
        click(boxOf(chooser).querySelector('.modal button'));
      }
    };
    click(boxOf(HOST).querySelector('.panel > .btn-primary'));
    // Un maiale a testa, ognuno con la sua skin; il primo tiene quello base
    NAMES.forEach((name, i) => {
      click(boxOf(name).querySelectorAll('.pig-card')[i]);
      click(boxOf(name).querySelectorAll('.skin-card')[i]);
    });
    return { room, boxOf, click, wait, view, go, settleRound };
  };

  it.each([1, 2, 3, 4, 5])('giri e finestre li manda avanti solo l\'host, fino in fondo (partita %i)', (seed) => {
    const { boxOf, click, wait, view, go, settleRound } = open(seed);
    let rounds = 0;
    while (view().game.screen === 'race' && rounds < 60) {
      GUESTS.forEach((name) => expect(boxOf(name).querySelector('.race-btn')).toBeNull());
      if (view().pausing) wait(PAUSE_S * 1000);
      click(go());
      rounds += 1;
      expect(view().game.round).toBe(rounds);
      settleRound();
    }
    wait(3000);
    expect(view().game.screen).toBe('over');
  }, 20000); // una gara intera su tre telefoni: a computer occupato ci mette un po'

  it('la skin scelta la vedono tutti, in pista', () => {
    const { boxOf, view } = open(1);
    expect(view().game.pigs.map((p) => p.skin)).toEqual([...NAMES.map((_, i) => SKINS[i].id), null, null, null]);
    NAMES.forEach((name) => {
      const pigs = [...boxOf(name).querySelectorAll('.pig')].slice(0, 3);
      expect(pigs.map((p) => p.querySelector('img')?.getAttribute('src') ?? p.textContent)).toEqual(['🐖', SKINS[1].image, SKINS[2].image]);
    });
  });

  it('dopo ogni giro l\'host aspetta, e se qualcuno usa la sua abilità la pausa riparte', () => {
    const { room, click, wait, view, go, settleRound } = open(1);
    expect(go().disabled).toBe(false); // il via non si fa aspettare
    click(go());
    settleRound();
    expect([view().pausing, go().disabled]).toEqual([true, true]);
    NAMES.forEach((name) => room.on(name).getByText(`💉 Tempo per le abilità: ${PAUSE_S}`));
    wait((PAUSE_S - 1) * 1000);
    expect(go().disabled).toBe(true);
    room.tap(GUESTS[0], new RegExp(`${GUESTS[0]}: doping`));
    room.tap(GUESTS[0], /Bevo!/);
    expect(view().game.players[1].doped).toBe(true);
    wait(1300);
    expect(view().phase).toBeNull();
    wait((PAUSE_S - 1) * 1000);
    expect(go().disabled).toBe(true);
    wait(1000);
    expect([view().pausing, go().disabled]).toEqual([false, false]);
    room.on(GUESTS[0]).getByText(HOST, { selector: 'b' });
  });

  it('se agli altri non resta niente da usare non si aspetta', () => {
    const { room, click, wait, view, go, settleRound } = open(1);
    click(go());
    settleRound();
    GUESTS.forEach((name) => {
      room.tap(name, new RegExp(`${name}: doping`));
      room.tap(name, /Bevo!/);
      wait(1300);
    });
    expect(view().game.players.map((p) => p.doped)).toEqual([false, true, true]);
    expect([view().pausing, go().disabled]).toEqual([false, false]);
  });

  it('il maiale con la peste lo cura solo chi lo ha scelto, dal suo telefono', () => {
    const room = openTestRoom(MaialeGame, NAMES, race());
    const cureOn = (name) => room.on(name).getByRole('button', { name: 'Bob: cura' });
    expect([cureOn(HOST).disabled, cureOn('Bob').disabled]).toEqual([true, false]);
    room.tap('Bob', 'Bob: cura');
    room.on('Bob').getByText(/gli restano 2 giri/);
    room.tap('Bob', /Bevo!/);
    const { game } = room.channel().view;
    expect(game.pigs[1]).toMatchObject({ plague: null, cured: true });
    expect(game.players[1].drunk).toBe(2);
    expect(room.on('Bob').queryByRole('button', { name: 'Bob: cura' })).toBeNull();
  });

  it('il doping confermato mentre i maiali corrono non va perso, e vale una volta sola', () => {
    const { room, click, wait, view, go, settleRound } = open(1);
    click(go());
    settleRound();
    wait(PAUSE_S * 1000);
    const [bob] = GUESTS;
    const before = view().game.players[1].drunk;
    room.tap(bob, new RegExp(`${bob}: doping`));
    // La mossa di Bob è in viaggio mentre l'host fa partire il giro
    fireEvent.click(room.on(bob).getByRole('button', { name: /Bevo!/ }));
    click(go());
    expect(view().phase).not.toBeNull();
    settleRound();
    wait(3000);
    settleRound();
    expect(view().game.players[1].doped).toBe(true);
    expect(view().game.players[1].drunk).toBeGreaterThan(before);
    expect(room.on(bob).getByRole('button', { name: `${bob}: doping` }).disabled).toBe(true);
  });

  it('chi è scollegato non fa aspettare', () => {
    const { room, click, view, go, settleRound } = open(1);
    GUESTS.forEach((name) => room.disconnect(name));
    click(go());
    settleRound();
    expect(view().pausing).toBe(false);
  });

});

it('su un telefono solo Signor Maiale non fa aspettare tra un giro e l\'altro', () => {
  vi.spyOn(Math, 'random').mockImplementation(fixedRandom(1));
  save('maiale', { screen: 'setup', playerNames: NAMES, pigCount: 6 });
  render(<MaialeGame onExit={() => {}} />);
  const click = (css, i = 0) => fireEvent.click(document.querySelectorAll(css)[i]);
  click('.panel > .btn-primary');
  NAMES.forEach((_, i) => { click('.pig-card', i); click('.skin-card', i); });
  click('.race-btn');
  for (let i = 0; i < 20 && !/Giro 2/.test(document.querySelector('.race-btn:not(:disabled)')?.textContent); i++) {
    act(() => vi.advanceTimersByTime(500));
    if (document.querySelector('.modal button')) click('.modal button');
  }
  screen.getByRole('button', { name: /Giro 2/ });
  expect(screen.queryByText(/Tempo per le abilità/)).toBeNull();
});

it('la skin si sceglie dopo il maiale, tornando indietro non si è scelto niente', () => {
  save('maiale', { screen: 'setup', playerNames: NAMES, pigCount: 4 });
  render(<MaialeGame onExit={() => {}} />);
  const click = (css, i = 0) => fireEvent.click(document.querySelectorAll(css)[i]);
  const cards = () => [...document.querySelectorAll('.pig-card small')].map((e) => e.textContent);
  click('.panel > .btn-primary');
  click('.pig-card');
  expect(document.querySelectorAll('.skin-card')).toHaveLength(SKINS.length);
  fireEvent.click(screen.getByRole('button', { name: '↩ Indietro' }));
  expect(cards()).toEqual(['libero', 'libero', 'libero', 'libero']);
  click('.pig-card');
  fireEvent.click(screen.getByRole('button', { name: 'Spiderpork' }));
  expect(cards()[0]).toBe(NAMES[0]);
  expect(document.querySelector('.pig-card img').getAttribute('src')).toBe(SKINS.find((s) => s.name === 'Spiderpork').image);
  click('.pig-card'); // già vestito: non si sceglie la skin
  expect(document.querySelector('.skin-card')).toBeNull();
  expect(cards()[0]).toBe(`${NAMES[0]}, ${NAMES[1]}`);
});

it('i disegni delle skin sono SVG validi, con nomi e id tutti diversi', () => {
  expect(new Set(SKINS.map((s) => s.id)).size).toBe(SKINS.length);
  expect(new Set(SKINS.map((s) => s.name)).size).toBe(SKINS.length);
  SKINS.filter((s) => s.id).forEach((s) => {
    const svg = decodeURIComponent(s.image.replace('data:image/svg+xml,', ''));
    expect(svg, s.id).not.toMatch(/undefined|NaN/);
    expect(new DOMParser().parseFromString(svg, 'image/svg+xml').querySelector('parsererror'), s.id).toBeNull();
  });
});

it('nella vendetta si legge di chi è ogni maiale vivo', () => {
  const { players } = race();
  save('maiale', race({ players: [players[0], players[1], { ...players[2], pig: 1 }] }));
  render(<MaialeGame onExit={() => {}} />);
  fireEvent.click(screen.getByRole('button', { name: 'Ada: vendetta' }));
  const cards = [...document.querySelectorAll('.modal .player-card')];
  expect(cards.map((c) => c.querySelector('small').textContent)).toEqual(['Bob, Carla', 'randagio', 'randagio']);
  fireEvent.click(cards[0]);
  expect(document.querySelector('.modal')).toBeNull();
  expect(screen.getByRole('button', { name: 'Ada: vendetta' }).disabled).toBe(true);
});

it('una corsa salvata prima di peste, nonna e viaggio nel tempo si finisce lo stesso', () => {
  vi.spyOn(Math, 'random').mockImplementation(fixedRandom(3));
  const old = race();
  delete old.history;
  old.pigs = old.pigs.map(({ id, pos, death, deathRound, state }) => ({ id, pos, death, deathRound, state }));
  save('maiale', old);
  render(<MaialeGame onExit={() => {}} />);
  for (let i = 0; i < 400 && document.querySelector('.race-screen'); i++) {
    act(() => vi.advanceTimersByTime(500));
    const button = document.querySelector('.modal button') ?? document.querySelector('.race-btn:not(:disabled)');
    if (button) fireEvent.click(button);
  }
  expect(document.querySelector('.race-screen')).toBeNull();
});

it('le finestre di reincarnazione e scambio dicono chi ha quale maiale', () => {
  save('maiale', race({ queue: [{ type: 'reborn', pig: 3, player: 0 }, { type: 'disaster', kind: 'swap', sips: {} }], disaster: 'swap' }));
  render(<MaialeGame onExit={() => {}} />);
  screen.getByText('Ada torna in gara!');
  fireEvent.click(document.querySelector('.modal button'));
  expect([...document.querySelectorAll('.modal .sip')].map((s) => s.textContent)).toEqual(['Bob → Usain Bacon', 'Carla → Lardo di Vinci']);
});
