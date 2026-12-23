import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import SoundToggle from './components/SoundToggle';
import { DEATHS } from './games/signor-maiale/constants';
import { DEATH_SOUNDS, DISASTER_SOUNDS, EVENT_SOUNDS, phaseSounds } from './games/signor-maiale/sounds';
import { moveSound } from './games/signor-ludo/utils/sounds';
import { newsSound, popupSound } from './games/signor-quest/sounds';
import { useSound } from './hooks/useSound';
import { OnlineContext } from './online/context';
import { openTestRoom } from './online/testRoom';
import { NAMES, fakeAnimations, fixedRandom, gameScreen } from './soberPlay';
import { SOUND_NAMES, isMuted, playSound, setMuted } from './utils/sounds';

vi.mock('./utils/sounds', async (original) => {
  const real = await original();
  return { ...real, playSound: vi.fn(), realPlaySound: real.playSound };
});
const played = () => playSound.mock.calls.map(([name]) => name);

beforeEach(() => { vi.useFakeTimers(); localStorage.clear(); playSound.mockClear(); fakeAnimations(); });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); setMuted(false); document.body.innerHTML = ''; });

describe('useSound', () => {
  const Probe = ({ value, soundOf = (v) => v, ...options }) => { useSound(value, soundOf, options); return null; };

  it('suona quando cambia, non quando compare, e i ritardi si annullano', () => {
    const { rerender, unmount } = render(<Probe value="dice" />);
    rerender(<Probe value="dice" />);
    expect(played()).toEqual([]);
    rerender(<Probe value="pop" />);
    rerender(<Probe value={null} />);
    expect(played()).toEqual(['pop']);
    rerender(<Probe value={1} soundOf={() => ({ squeal: 0, explosion: 0.9 })} />);
    expect(played()).toEqual(['pop', 'squeal']);
    act(() => vi.advanceTimersByTime(900));
    expect(played()).toEqual(['pop', 'squeal', 'explosion']);
    rerender(<Probe value={2} soundOf={() => ({ explosion: 0.9 })} />);
    unmount(); // uscendo dal gioco non esplode più niente
    act(() => vi.advanceTimersByTime(2000));
    expect(played()).toHaveLength(3);
  });

  it('con onMount suona anche appena compare', () => {
    render(<Probe value="win" onMount />);
    expect(played()).toEqual(['win']);
  });

  it('se nella stanza si guarda altro si sente solo ciò che è `always`', () => {
    const at = (value, always) => (
      <OnlineContext.Provider value={{ visible: false }}><Probe value={value} always={always} /></OnlineContext.Provider>
    );
    const { rerender } = render(at(null, false));
    rerender(at('dice', false));
    expect(played()).toEqual([]);
    rerender(at('turn', true));
    expect(played()).toEqual(['turn']);
  });
});

describe('accesi o spenti', () => {
  it('il tasto della home li spegne, e resta spento riaprendo', () => {
    const { unmount } = render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Spegni i suoni' }));
    expect(isMuted()).toBe(true);
    expect(JSON.parse(localStorage.getItem('signor:muted')).data).toBe(true);
    unmount();
    render(<SoundToggle />);
    fireEvent.click(screen.getByRole('button', { name: 'Accendi i suoni' }));
    expect([isMuted(), ...played()]).toEqual([false, 'ding']);
  });

  it('spenti fanno solo vibrare, e senza audio non si rompe niente', async () => {
    const { realPlaySound } = await import('./utils/sounds');
    const Context = vi.fn();
    vi.stubGlobal('AudioContext', Context);
    navigator.vibrate = vi.fn();
    setMuted(true);
    realPlaySound('explosion');
    expect(Context).not.toHaveBeenCalled();
    expect(navigator.vibrate).toHaveBeenCalledOnce();
    setMuted(false);
    vi.stubGlobal('AudioContext', undefined);
    expect(() => realPlaySound('explosion')).not.toThrow();
    vi.unstubAllGlobals();
    delete navigator.vibrate;
  });

  it('i pulsanti fanno un tocco, e la modalità astemio la sua goccia', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('switch', { name: /astemio/ }));
    fireEvent.click(screen.getByRole('switch', { name: /astemio/ }));
    expect(played()).toEqual(['drip', 'drink']);
    fireEvent.click(screen.getByRole('button', { name: /Gioca online/ }));
    expect(played().at(-1)).toBe('tap');
  });
});

describe('quale suono', () => {
  it('ogni morte e catastrofe di Maiale ha il suo, e tutti esistono', () => {
    expect(DEATHS.filter((d) => !DEATH_SOUNDS[d.scene])).toEqual([]);
    const all = [DEATH_SOUNDS, EVENT_SOUNDS, DISASTER_SOUNDS].flatMap((map) => Object.values(map)).flatMap(Object.keys);
    expect(all.filter((name) => !SOUND_NAMES.includes(name))).toEqual([]);
  });

  it('in un giro affollato vengono prima le morti, e mai più di tre eventi', () => {
    const mine = DEATHS.findIndex((d) => d.scene === 'mine');
    const log = [{ pig: 1, type: 'fart' }, { pig: 2, type: 'police' }, { pig: 3, type: 'toast' }, { pig: 0, type: 'death' }];
    const sounds = phaseSounds('event', { log, pigs: [{ death: mine }, {}, {}, {}] });
    expect(Object.keys(sounds).sort()).toEqual(['explosion', 'fart', 'siren']);
  });

  it('Ludo distingue passo, mangiata e traguardo', () => {
    const at = (red, blue) => ({ red: [{ pos: red }], blue: [{ pos: blue }], yellow: [], green: [] });
    expect(moveSound(at(3, 9), at(3, 9))).toBe(null);
    expect(moveSound(at(5, 9), at(3, 9))).toBe('step');
    expect(moveSound(at(9, -1), at(3, 9))).toHaveProperty('pop');
    expect(moveSound(at(105, 9), at(103, 9))).toBe('finish');
  });

  it('Quest: ogni sorso dato si sente, online solo da chi lo beve', () => {
    const give = (left) => ({ type: 'give', from: 0, left });
    expect([popupSound(give(2), null), popupSound(give(1), give(2)), popupSound(null, give(1)), popupSound(null, null)])
      .toEqual(['yes', 'drink', 'drink', false]);
    expect(popupSound({ type: 'wrong' }, null, true)).toBe('no');
    expect(popupSound({ type: 'wrong' }, null, false)).toEqual({ no: 0, drink: 0.7 });
    const news = [{ id: 0, type: 'done' }, { id: 1, type: 'sip', player: 2 }];
    expect([newsSound({ news }, 2, 1), newsSound({ news }, 1, 1), newsSound({ news }, 1, 0)]).toEqual(['drink', undefined, 'yes']);
  });
});

it('online la corsa si sente su tutti i telefoni, "tocca a te" solo su uno', async () => {
  const Game = await gameScreen('maiale', false);
  vi.spyOn(Math, 'random').mockImplementation(fixedRandom(7));
  const room = openTestRoom(Game, NAMES);
  fireEvent.click(room.boxes[0].querySelector('.panel > .btn-primary'));
  room.settle();
  NAMES.forEach((name, i) => room.tap(name, new RegExp(['Porkasio', 'Usain', 'Lardo', 'Sir', 'Peppa', 'Cotenna', 'Salsiccio', 'Mortadello', 'Umpa'].join('|')), i));
  const count = (name) => played().filter((n) => n === name).length;
  expect(count('start')).toBe(3);
  expect(count('turn')).toBe(0); // la prima volta c'è la tromba
  room.tap(NAMES[0], /Via!/);
  expect(count('gallop')).toBe(3);
  for (let i = 0; i < 12 && count('turn') === 0; i++) {
    act(() => vi.advanceTimersByTime(4000));
    room.settle();
    const box = room.boxes.find((b) => b.querySelector('.modal button:not(:disabled)'));
    if (box) { fireEvent.click(box.querySelector('.modal button:not(:disabled)')); room.settle(); }
  }
  expect(count('turn')).toBe(1);
}, 30_000);
