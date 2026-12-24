import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openTestRoom } from '../../online/testRoom';
import { save } from '../../utils/storage';
import QuestGame from './QuestGame';

const NAMES = ['Ada', 'Bob', 'Carla'];
const openRoom = (hand = 3) => openTestRoom(QuestGame, NAMES, { playerNames: NAMES, hand });
const asName = (text) => (label) => label.includes(text);

// Una finestra appena comparsa ignora i tocchi per un attimo
const arrive = (room) => { act(() => vi.advanceTimersByTime(1000)); room.settle(); };

beforeEach(() => { vi.useFakeTimers(); localStorage.clear(); });
afterEach(() => { cleanup(); vi.useRealTimers(); document.body.innerHTML = ''; });

describe('Signor Quest online', () => {
  it.each([1, 2, 3])('con %i a persona ognuno vede solo le sue missioni', (hand) => {
    const room = openRoom(hand);
    room.tap('Ada', /Distribuisci/);
    NAMES.forEach((name) => room.tap(name, /Mostra/));
    const { secrets, view } = room.channel();
    NAMES.forEach((name) => {
      expect(secrets[name]).toHaveLength(hand);
      secrets[name].forEach(({ text }) => {
        room.on(name).getByText(text);
        NAMES.filter((n) => n !== name && !secrets[n].some((q) => q.text === text))
          .forEach((n) => expect(room.on(n).queryByText(text)).toBeNull());
        expect(JSON.stringify(view)).not.toContain(JSON.stringify(text).slice(1, -1));
      });
    });
  });

  it('missione mostrata, votata da tutti e sorsi distribuiti, anche verso l\'host', () => {
    const room = openRoom();
    room.tap('Ada', /Distribuisci/);
    const [other, { text, level }] = room.channel().secrets.Bob;
    room.tap('Bob', /Missione compiuta/);
    room.tap('Bob', asName(text));
    room.tap('Bob', /Falla vedere/);
    expect(room.on('Ada').queryByText(other.text)).toBeNull();
    ['Ada', 'Carla'].forEach((name) => room.on(name).getByText(text));
    room.tap('Ada', /Non vale/); // tocco partito prima che si aprisse la finestra
    expect(room.channel().view.game.trials[0].votes).toEqual({});
    arrive(room);
    room.tap('Ada', /Vale!/);
    room.on('Bob').getByText('Chi beve? 🍺');
    for (let i = 0; i < level; i++) room.tap('Bob', /^Ada/);
    expect(room.channel().view.game.players[0].drunk).toBe(level);
    expect(room.channel().view.game.players[1].points).toBe(level);
  });

  it('accusa scritta: risponde l\'accusato, e alla fine si scopre tutto', () => {
    const room = openRoom();
    room.tap('Ada', /Distribuisci/);
    room.tap('Carla', /Accuso/);
    room.tap('Carla', /^Ada/);
    room.write('Carla', 'vuole farci ballare');
    room.tap('Carla', /Accusa!/);
    expect(room.on('Bob').queryByText(/vuole farci ballare/)).toBeNull();
    room.on('Ada').getByText('«vuole farci ballare»');
    arrive(room);
    room.tap('Ada', /Sbagliato/);
    room.on('Bob').getByText(/Carla ha accusato Ada a torto/);
    room.tap('Ada', /Termina la partita/);
    room.tap('Ada', /^Termina$/);
    NAMES.forEach((name) => room.on(name).getByText(/vuole farci ballare/));
    expect(room.on('Bob').queryByRole('button', { name: /Rivincita/ })).toBeNull();
  });

  it('accusa giusta: l\'accusato tocca la missione scoperta e tiene le altre', () => {
    const room = openRoom();
    room.tap('Ada', /Distribuisci/);
    const [a, b, c] = room.channel().secrets.Bob;
    room.tap('Carla', /Accuso/);
    room.tap('Carla', /^Bob/);
    room.write('Carla', 'eccola');
    room.tap('Carla', /Accusa!/);
    arrive(room);
    expect(room.on('Bob').getByRole('button', { name: /Beccato/ }).disabled).toBe(true);
    room.tap('Bob', asName(b.text));
    room.tap('Bob', /Beccato/);
    const now = room.channel().secrets.Bob;
    expect([now[0], now[2]]).toEqual([a, c]);
    expect(now[1].text).not.toBe(b.text);
    expect(room.channel().view.game.players[2].points).toBe(1);
  });

  it('uno cambia missione mentre un altro mostra la sua: ognuno tocca solo le proprie', () => {
    const room = openRoom();
    room.tap('Ada', /Distribuisci/);
    const before = room.channel().secrets;
    room.tap('Bob', /Missione compiuta/);
    room.tap('Bob', asName(before.Bob[1].text));
    room.tap('Carla', /Cambio una missione/);
    room.tap('Carla', asName(before.Carla[0].text));
    // Le due mosse partono insieme, prima che i telefoni si aggiornino
    fireEvent.click(room.on('Carla').getByRole('button', { name: /Bevo e cambio/ }));
    fireEvent.click(room.on('Bob').getByRole('button', { name: /Falla vedere/ }));
    room.settle();
    const { view, secrets } = room.channel();
    expect(secrets.Bob).toEqual(before.Bob);
    expect(view.game.trials[0].quest).toEqual(before.Bob[1]);
    expect(secrets.Carla.slice(1)).toEqual(before.Carla.slice(1));
    expect(secrets.Carla[0].text).not.toBe(before.Carla[0].text);
  });

  it('chi cambia sceglie quale missione; se ne ha una sola non deve scegliere', () => {
    const room = openRoom();
    room.tap('Ada', /Distribuisci/);
    const [a, b, c] = room.channel().secrets.Carla;
    room.tap('Carla', /Cambio una missione/);
    room.tap('Carla', asName(c.text));
    room.tap('Carla', /Bevo e cambio/);
    expect(room.channel().secrets.Carla.slice(0, 2)).toEqual([a, b]);
    expect(room.channel().secrets.Carla[2].text).not.toBe(c.text);

    cleanup();
    const single = openRoom(1);
    single.tap('Ada', /Distribuisci/);
    const [only] = single.channel().secrets.Carla;
    single.tap('Carla', /Cambio missione/);
    single.tap('Carla', /Bevo e cambio/);
    expect(single.channel().secrets.Carla[0].text).not.toBe(only.text);
  });
});

describe('Signor Quest su un telefono solo', () => {
  const tap = (name) => fireEvent.click(screen.getAllByRole('button', { name }).at(-1));
  const cards = () => [...document.querySelectorAll('.quest-text')].map((e) => e.textContent);
  const open = (hand) => {
    save('quest', { screen: 'setup', playerNames: NAMES, end: '60m', hand });
    render(<QuestGame onExit={() => {}} />);
    tap(/Distribuisci/);
    return NAMES.map((name) => {
      expect(cards()).toEqual([]);
      tap(`👀 Sono ${name}, mostra`);
      const mine = cards();
      tap(/nascondi/);
      return mine;
    });
  };

  it('prima di scegliere quale cambiare le missioni restano nascoste', () => {
    const [, bob] = open(3);
    expect(bob).toHaveLength(3);
    tap(/^Bob/);
    tap(/Cambio una missione/);
    expect(cards()).toEqual([]);
    tap(/Sono Bob, mostra/);
    expect(cards()).toEqual(bob);
    tap(asName(bob[0]));
    tap(/Bevo e cambio/);
    tap(/Sono Bob, mostra/);
    expect(cards()).toEqual(expect.arrayContaining(bob.slice(1)));
    expect(cards()).not.toContain(bob[0]);
    screen.getByText(/✨ Nuova/);
  });

  it('chi è accusato riguarda le sue e indica quella scoperta', () => {
    const [ada] = open(2);
    tap(/^Carla/);
    tap(/Accuso/);
    tap(/^Ada/);
    expect(cards()).toEqual([]);
    tap(/Sono Ada, mostra/);
    tap(asName(ada[1]));
    tap(/Beccato/);
    screen.getByText('Beccato!');
    expect(cards()).toEqual([ada[1]]);
  });
});
