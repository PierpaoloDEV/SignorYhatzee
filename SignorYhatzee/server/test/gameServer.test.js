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
const startMatch = async ({ host, guest, hostSeat, guestSeat }, player = 1) => {
  const state = { setup: false, playerIds: [hostSeat.playerId, guestSeat.playerId], player };
  const received = next(guest, 'state_updated');
  host.emit('sync_state', { state });
  await received;
  return state;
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
  const events = ['host_room', 'join_room', 'rejoin_room', 'leave_room', 'kick_player', 'close_room', 'sync_state', 'send_action'];
  for (const event of events) {
    for (const payload of [undefined, null, 42, 'x', [], {}, { playerName: {}, code: {}, state: 1 }]) socket.emit(event, payload);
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

test('a partita iniziata non si entra', async () => {
  const room = await twoPlayers();
  await startMatch(room);
  const late = await client();
  const { message } = await ask(late, 'join_room', { code: room.code, playerName: 'Carlo' }, 'error_message');
  assert.match(message, /già iniziata/);
});

test('le mosse arrivano all\'host solo dal giocatore di turno', async () => {
  const room = await twoPlayers();
  await startMatch(room, 1);
  const { from } = await ask2(room.guest, room.host);
  assert.equal(from, room.guestSeat.playerId);

  const stranger = await client();
  stranger.emit('send_action', { code: room.code, action: 'ROLL_DICE' });
  await silent(room.host, 'receive_action');

  await startMatch(room, 0);
  room.guest.emit('send_action', { action: 'ROLL_DICE' });
  await silent(room.host, 'receive_action');
});
const ask2 = (from, to) => {
  const received = next(to, 'receive_action');
  from.emit('send_action', { action: 'ROLL_DICE' });
  return received;
};

test('solo l\'host può sincronizzare, espellere e chiudere', async () => {
  const { host, guest, hostSeat, code } = await twoPlayers();
  guest.emit('sync_state', { state: { setup: false } });
  guest.emit('kick_player', { targetId: hostSeat.playerId });
  guest.emit('close_room', {});
  await silent(host, 'kicked');
  assert.equal(server.rooms.get(code).state, null);
  assert.equal(server.rooms.get(code).players.length, 2);
});

test('chi cade conserva il posto e rientrando riceve lo stato', async () => {
  const room = await twoPlayers();
  const state = await startMatch(room);
  const updated = next(room.host, 'room_updated');
  room.guest.disconnect();
  assert.deepEqual((await updated).players.map((p) => p.connected), [true, false]);

  const back = await client();
  const seat = await ask(back, 'rejoin_room', { code: room.code, token: room.guestSeat.token }, 'joined_successfully');
  assert.equal(seat.playerId, room.guestSeat.playerId);
  assert.deepEqual(seat.state, state);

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

test('le trappole nascoste arrivano complete solo a chi diventa host', async () => {
  const { host, guest, hostSeat, guestSeat, code } = await twoPlayers();
  const state = { setup: false, playerIds: [], trapMode: 'NASCOSTA', traps: ['fullHouse', 'chance'] };
  const received = next(guest, 'state_updated');
  host.emit('sync_state', { state });
  assert.deepEqual((await received).state.traps, ['hidden', 'hidden']);

  const promoted = next(guest, 'state_updated');
  host.disconnect();
  assert.deepEqual((await promoted).state.traps, state.traps);

  const back = await client();
  const seat = await ask(back, 'rejoin_room', { code, token: hostSeat.token }, 'joined_successfully');
  assert.equal(seat.hostId, guestSeat.playerId);
  assert.deepEqual(seat.state.traps, ['hidden', 'hidden']);
});

test('troppi codici sbagliati chiudono la connessione', async () => {
  const socket = await client();
  const disconnected = next(socket, 'disconnect');
  for (let i = 0; i < 10; i++) socket.emit('join_room', { code: String(i), playerName: 'X' });
  await disconnected;
});
