import assert from 'node:assert/strict';
import { once } from 'node:events';
import { afterEach, beforeEach, test } from 'node:test';
import { io as connect } from 'socket.io-client';
import { createGameServer } from '../gameServer.js';

const GRACE_MS = 150;
let server;
let url;
let sockets;

const client = async () => {
  const socket = connect(url, { reconnection: false, forceNew: true, transports: ['websocket'] });
  sockets.push(socket);
  await new Promise((resolve, reject) => {
    socket.once('connect', resolve);
    socket.once('connect_error', reject);
  });
  return socket;
};
const next = (socket, event, ms = 1000) => new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error(`Evento mancante: ${event}`)), ms);
  socket.once(event, (data) => { clearTimeout(timer); resolve(data); });
});
const silent = (socket, event) => assert.rejects(next(socket, event, 100), /Evento mancante/);
const ask = (socket, event, payload, reply) => {
  const answer = next(socket, reply);
  socket.emit(event, payload);
  return answer;
};
const twoPlayers = async () => {
  const host = await client();
  const hostSeat = await ask(host, 'host_room', { playerName: 'Ada' }, 'room_created');
  const guest = await client();
  const guestSeat = await ask(guest, 'join_room', { code: hostSeat.code, playerName: 'Bob' }, 'joined_successfully');
  return { host, hostSeat, guest, guestSeat, code: hostSeat.code };
};
const sync = async ({ host, guest }, data = {}) => {
  const received = next(guest, 'channel_updated');
  host.emit('sync_channel', { channel: 'game', game: 'drago', view: { turn: 1 }, seq: 7, save: { full: true }, ...data });
  return received;
};

beforeEach(async () => {
  sockets = [];
  server = createGameServer({ graceMs: GRACE_MS });
  server.httpServer.listen(0);
  await once(server.httpServer, 'listening');
  url = `http://127.0.0.1:${server.httpServer.address().port}`;
});
afterEach(async () => {
  sockets.forEach((s) => s.disconnect());
  await server.io.close();
});

test('i messaggi malformati non fanno cadere il server', async () => {
  const socket = await client();
  const events = ['host_room', 'join_room', 'rejoin_room', 'leave_room', 'kick_player', 'close_room', 'sync_channel', 'close_channel', 'send_action', 'set_sober'];
  for (const event of events) {
    for (const payload of [undefined, null, 42, 'x', [], {}, { playerName: {}, code: {}, channel: 'game', game: 'x', args: 1, secrets: 3 }]) socket.emit(event, payload);
  }
  const other = await client();
  const seat = await ask(other, 'host_room', { playerName: 'Ada' }, 'room_created');
  assert.match(seat.code, /^\d{6}$/);
});

test('chi crea la stanza si vede subito in lista e il token resta privato', async () => {
  const { hostSeat, guestSeat } = await twoPlayers();
  assert.deepEqual(hostSeat.players.map((p) => p.name), ['Ada']);
  assert.equal(JSON.stringify(guestSeat.players).includes(hostSeat.token), false);
});

test('un nome già in uso viene rifiutato', async () => {
  const { code } = await twoPlayers();
  const intruder = await client();
  const { message } = await ask(intruder, 'join_room', { code, playerName: 'ada' }, 'error_message');
  assert.match(message, /già in uso/);
});

test('si può entrare anche a partita iniziata, ricevendo quello che è in corso', async () => {
  const room = await twoPlayers();
  await sync(room);
  const late = await client();
  const seat = await ask(late, 'join_room', { code: room.code, playerName: 'Carlo' }, 'joined_successfully');
  assert.deepEqual(seat.channels, { game: { game: 'drago', view: { turn: 1 }, seq: 7, secret: null, save: null }, quest: null, evening: null });
});

test('le mosse arrivano all\'host con il vero mittente, solo se il gioco è quello aperto', async () => {
  const room = await twoPlayers();
  await sync(room);
  const received = next(room.host, 'receive_action');
  room.guest.emit('send_action', { channel: 'game', game: 'drago', action: 'rollDice', args: [], seq: 7, from: room.hostSeat.playerId });
  assert.equal((await received).from, room.guestSeat.playerId);

  room.guest.emit('send_action', { channel: 'game', game: 'ludo', action: 'rollDice', args: [] });
  const stranger = await client();
  stranger.emit('send_action', { channel: 'game', game: 'drago', action: 'rollDice', args: [] });
  await silent(room.host, 'receive_action');
});

test('Signor Quest resta aperto mentre gli altri giochi cambiano', async () => {
  const room = await twoPlayers();
  await sync(room, { channel: 'quest', game: 'quest' });
  await sync(room);
  const closed = next(room.guest, 'channel_updated');
  room.host.emit('close_channel', { channel: 'game' });
  assert.deepEqual(await closed, { channel: 'game', data: null });
  const { channels } = server.rooms.get(room.code);
  assert.equal(channels.game, null);
  assert.equal(channels.quest.game, 'quest');
});

test('la classifica della serata resta a giochi chiusi e non blocca la modalità astemio', async () => {
  const room = await twoPlayers();
  await sync(room, { channel: 'evening', game: 'evening', view: { games: 2 } });
  const updated = next(room.guest, 'room_updated');
  room.host.emit('set_sober', { sober: true });
  assert.equal((await updated).sober, true);
  const late = await client();
  const seat = await ask(late, 'join_room', { code: room.code, playerName: 'Carlo' }, 'joined_successfully');
  assert.deepEqual(seat.channels.evening.view, { games: 2 });
});

test('ognuno riceve solo il suo segreto, e il salvataggio va solo a chi diventa host', async () => {
  const room = await twoPlayers();
  const { hostSeat, guestSeat, host, guest, code } = room;
  const secrets = { [hostSeat.playerId]: 'missione di Ada', [guestSeat.playerId]: 'missione di Bob' };
  const { data } = await sync(room, { secrets });
  assert.equal(data.secret, 'missione di Bob');
  assert.equal(data.save, null);
  assert.equal(JSON.stringify(data).includes('Ada'), false);

  const promoted = next(guest, 'new_host');
  host.disconnect();
  const { hostId, channels } = await promoted;
  assert.equal(hostId, guestSeat.playerId);
  assert.deepEqual(channels.game.save, { full: true });

  const back = await client();
  const seat = await ask(back, 'rejoin_room', { code, token: hostSeat.token }, 'joined_successfully');
  assert.equal(seat.channels.game.secret, 'missione di Ada');
  assert.equal(seat.channels.game.save, null);
});

test('solo l\'host può sincronizzare, espellere e chiudere', async () => {
  const { host, guest, hostSeat, code } = await twoPlayers();
  guest.emit('sync_channel', { channel: 'game', game: 'drago', view: {} });
  guest.emit('close_channel', { channel: 'game' });
  guest.emit('kick_player', { targetId: hostSeat.playerId });
  guest.emit('close_room', {});
  await silent(host, 'kicked');
  assert.equal(server.rooms.get(code).channels.game, null);
  assert.equal(server.rooms.get(code).players.length, 2);
});

test('chi cade conserva il posto e rientrando riceve lo stato', async () => {
  const room = await twoPlayers();
  await sync(room);
  const updated = next(room.host, 'room_updated');
  room.guest.disconnect();
  assert.deepEqual((await updated).players.map((p) => p.connected), [true, false]);

  const back = await client();
  const seat = await ask(back, 'rejoin_room', { code: room.code, token: room.guestSeat.token }, 'joined_successfully');
  assert.equal(seat.playerId, room.guestSeat.playerId);
  assert.deepEqual(seat.channels.game.view, { turn: 1 });

  await new Promise((r) => setTimeout(r, GRACE_MS * 2));
  assert.equal(server.rooms.get(room.code).players.length, 2);
});

test('scaduto il tempo il posto si libera e il token non vale più', async () => {
  const { guest, guestSeat, code } = await twoPlayers();
  guest.disconnect();
  await new Promise((r) => setTimeout(r, GRACE_MS * 2));
  assert.equal(server.rooms.get(code).players.length, 1);
  const back = await client();
  await ask(back, 'rejoin_room', { code, token: guestSeat.token }, 'rejoin_failed');
});

test('se l\'host cade il ruolo passa, e la stanza vuota viene eliminata', async () => {
  const { host, guest, guestSeat, code } = await twoPlayers();
  const promoted = next(guest, 'new_host');
  host.disconnect();
  await promoted;
  assert.equal(server.rooms.get(code).hostId, guestSeat.playerId);
  guest.disconnect();
  await new Promise((r) => setTimeout(r, GRACE_MS * 2));
  assert.equal(server.rooms.size, 0);
});

test('se cadono tutti, il primo che rientra diventa host', async () => {
  const { host, guest, guestSeat, code } = await twoPlayers();
  guest.disconnect();
  await next(host, 'room_updated');
  host.disconnect();
  const back = await client();
  const seat = await ask(back, 'rejoin_room', { code, token: guestSeat.token }, 'joined_successfully');
  assert.equal(seat.hostId, guestSeat.playerId);
});

test('espulsione e chiusura avvisano gli altri', async () => {
  const { host, guest, guestSeat, code } = await twoPlayers();
  const kicked = next(guest, 'kicked');
  host.emit('kick_player', { targetId: guestSeat.playerId });
  await kicked;
  await ask(guest, 'join_room', { code, playerName: 'Bob' }, 'joined_successfully');
  const closed = next(guest, 'kicked');
  host.emit('close_room', {});
  assert.match((await closed).message, /chiuso/);
  assert.equal(server.rooms.size, 0);
});

test('troppi codici sbagliati chiudono la connessione', async () => {
  const socket = await client();
  const disconnected = next(socket, 'disconnect');
  for (let i = 0; i < 10; i++) socket.emit('join_room', { code: String(i), playerName: 'X' });
  await disconnected;
});

test('la stanza astemia la decide l\'host, e solo a giochi chiusi', async () => {
  const host = await client();
  const hostSeat = await ask(host, 'host_room', { playerName: 'Ada', sober: true }, 'room_created');
  const guest = await client();
  const guestSeat = await ask(guest, 'join_room', { code: hostSeat.code, playerName: 'Bob' }, 'joined_successfully');
  assert.equal(guestSeat.sober, true);

  const updated = next(guest, 'room_updated');
  host.emit('set_sober', { sober: false });
  assert.equal((await updated).sober, false);

  guest.emit('set_sober', { sober: true }); // non è l'host
  await sync({ host, guest });
  host.emit('set_sober', { sober: true }); // c'è un gioco aperto
  await silent(guest, 'room_updated');
  assert.equal(server.rooms.get(hostSeat.code).sober, false);
});
