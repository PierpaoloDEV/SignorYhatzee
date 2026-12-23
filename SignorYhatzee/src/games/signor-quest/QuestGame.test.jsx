import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { openTestRoom } from '../../online/testRoom';
import QuestGame from './QuestGame';

const NAMES = ['Ada', 'Bob', 'Carla'];
const openRoom = () => openTestRoom(QuestGame, NAMES);

afterEach(() => { cleanup(); document.body.innerHTML = ''; });

describe('Signor Quest online', () => {
  it('ognuno vede solo la sua missione', () => {
    const room = openRoom();
    room.tap('Ada', /Distribuisci/);
    NAMES.forEach((name) => room.tap(name, /Mostra/));
    const { secrets, view } = room.channel();
    NAMES.forEach((name) => {
      room.on(name).getByText(secrets[name].text);
      NAMES.filter((n) => n !== name && secrets[n].text !== secrets[name].text)
        .forEach((n) => expect(room.on(name).queryByText(secrets[n].text)).toBeNull());
      expect(JSON.stringify(view)).not.toContain(secrets[name].text);
    });
  });

  it('missione mostrata, votata da tutti e sorsi distribuiti, anche verso l\'host', () => {
    const room = openRoom();
    room.tap('Ada', /Distribuisci/);
    const { text, level } = room.channel().secrets.Bob;
    room.tap('Bob', /Missione compiuta/);
    ['Ada', 'Carla'].forEach((name) => room.on(name).getByText(text));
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
    room.tap('Ada', /Sbagliato/);
    room.on('Bob').getByText(/Carla ha accusato Ada a torto/);
    room.tap('Ada', /Termina la partita/);
    room.tap('Ada', /^Termina$/);
    NAMES.forEach((name) => room.on(name).getByText(/vuole farci ballare/));
    expect(room.on('Bob').queryByRole('button', { name: /Rivincita/ })).toBeNull();
  });
});
