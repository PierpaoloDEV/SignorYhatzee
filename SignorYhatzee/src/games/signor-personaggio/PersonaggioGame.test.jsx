import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { openTestRoom } from '../../online/testRoom';
import { save } from '../../utils/storage';
import PersonaggioGame from './PersonaggioGame';
import { targetOf } from './utils/engine';

const NAMES = ['Ada', 'Bob', 'Carla'];
const tap = (name) => fireEvent.click(screen.getAllByRole('button', { name }).at(-1));

afterEach(() => { cleanup(); localStorage.clear(); document.body.innerHTML = ''; });

describe('Signor Personaggio su un telefono solo', () => {
  it('il telefono passa di mano, e nessuno vede il suo personaggio', () => {
    save('personaggio', { playerNames: NAMES });
    render(<PersonaggioGame onExit={() => {}} />);
    tap(/Scegliete/);
    const order = [];
    for (let i = 0; i < 3; i++) {
      order.push(screen.getByText(/^Ada$|^Bob$|^Carla$/).textContent);
      expect(screen.queryByRole('textbox')).toBeNull();
      tap(/Sono/);
      fireEvent.change(screen.getByRole('textbox'), { target: { value: `Scelto da ${order[i]}` } });
      tap(/Conferma/);
    }
    // Sulla schermata del turno non c'è nessun personaggio
    expect(screen.queryByText(/Scelto da/)).toBeNull();
    tap(/Chi è chi/);
    tap(order[0]);
    expect(screen.queryByText(new RegExp(`Scelto da ${order[1]}`))).toBeNull();
    screen.getByText(new RegExp(`Scelto da ${order[0]}`));
    screen.getByText(new RegExp(`Scelto da ${order[2]}`));
    tap(/Nascondi/);

    tap(/No, beve/);
    screen.getByText(/beve 1 sorso/);
    tap(/Ha indovinato/);
    tap(/Sì, giusto/);
    screen.getByText(new RegExp(`Era Scelto da ${order[2]}`));
    tap(/Continua/);
    tap(/Ha indovinato/);
    tap(/Sì, giusto/);
    tap(/Rivincita/);
    screen.getByText('Passate il telefono a');
  });
});

describe('Signor Personaggio online', () => {
  // Scrivono tutti; restituisce i nomi nell'ordine di gioco
  function openRoom() {
    const room = openTestRoom(PersonaggioGame, NAMES);
    room.tap('Ada', /Scegliete/);
    NAMES.forEach((name) => {
      room.write(name, `Scelto da ${name}`);
      room.tap(name, /Conferma/);
    });
    return { room, order: room.channel().view.game.players.map((p) => p.name) };
  }

  it('il proprio personaggio non arriva nemmeno al telefono', () => {
    const { room, order } = openRoom();
    const { view, secrets } = room.channel();
    expect(JSON.stringify(view)).not.toContain('Scelto da');
    order.forEach((name, i) => {
      const mine = `Scelto da ${order[(i + 1) % 3]}`;
      expect(secrets[name].filter(Boolean)).toHaveLength(2);
      expect(secrets[name]).not.toContain(mine);
      expect(room.on(name).queryByText(new RegExp(mine))).toBeNull();
      expect(room.on(name).getAllByText(new RegExp(`Scelto da ${name}`)).length).toBeGreaterThan(0);
    });
  });

  it('mentre si scrive si può cambiare idea, senza vedere le scelte degli altri', () => {
    const room = openTestRoom(PersonaggioGame, NAMES);
    room.tap('Ada', /Scegliete/);
    room.write('Bob', 'Zorro');
    room.tap('Bob', /Conferma/);
    room.tap('Bob', /Cambia/);
    room.write('Bob', 'Batman');
    room.tap('Bob', /Conferma/);
    room.on('Bob').getByText('Batman');
    ['Ada', 'Carla'].forEach((name) => expect(room.on(name).queryByText(/Batman|Zorro/)).toBeNull());
    expect(JSON.stringify([room.channel().view, room.channel().secrets.Ada, room.channel().secrets.Carla])).not.toMatch(/Batman|Zorro/);
  });

  it("domanda scritta, risponde solo l'autore, e chi indovina vince", () => {
    const { room, order: [first, second, third] } = openRoom();
    [first, third].forEach((name) => expect(room.on(name).queryByRole('button', { name: /No, beve/ })).toBeNull());
    room.write(first, 'Sono reale?');
    room.tap(first, /Invia/);
    NAMES.forEach((name) => room.on(name).getByText('«Sono reale?»'));
    room.tap(second, /^✅ Sì$/);
    room.on(first).getByText('✅ Sono reale?');
    room.tap(second, /No, beve/);
    // Ora chiede il secondo e risponde il terzo
    room.tap(third, /Ha indovinato/);
    room.tap(third, /Sì, giusto/);
    NAMES.forEach((name) => room.on(name).getByText(new RegExp(`Era Scelto da ${third}`)));
    room.tap(third, /Continua/);
    room.tap(first, /Ha indovinato/);
    room.tap(first, /Sì, giusto/);
    NAMES.forEach((name) => room.on(name).getByText(/scoperto per primo/));
    const { players } = room.channel().view.game;
    expect(players.map((p) => p.drunk)).toEqual([4, 0, 0]);
  });

  it('se qualcuno si scollega, la partita va avanti', () => {
    const room = openTestRoom(PersonaggioGame, NAMES);
    room.tap('Ada', /Scegliete/);
    room.disconnect('Carla');
    ['Ada', 'Bob'].forEach((name) => { room.write(name, `Scelto da ${name}`); room.tap(name, /Conferma/); });
    expect(room.on('Bob').queryByRole('button', { name: /scegli a caso/ })).toBeNull();
    room.tap('Ada', /scegli a caso/);
    const game = () => room.channel().view.game;
    expect(game().screen).toBe('play');
    const carla = game().players.findIndex((p) => p.name === 'Carla');
    expect(room.channel().secrets.Ada[targetOf(game(), carla)] === null).toBe(game().players[targetOf(game(), carla)].name === 'Ada');
    // Un giro intero: Ada e Bob si rispondono a vicenda, il turno di Carla si salta
    for (let i = 0; i < 3; i++) {
      const asker = game().players[game().turn].name;
      if (asker === 'Carla') room.tap('Ada', /Salta/);
      else room.tap(asker === 'Ada' ? 'Bob' : 'Ada', /No, beve/);
    }
    expect(game().turn).toBe(0);
    expect(game().players[carla].drunk).toBe(0);
  });
});
