import { randomInt, randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import cors from 'cors';
import express from 'express';
import { Server } from 'socket.io';

const MAX_PLAYERS = 8;
const MAX_ROOMS = 5000;
const MAX_NAME_LENGTH = 16;
const MAX_FAILED_JOINS = 10; // per connessione: frena chi prova codici a caso
const ACTIONS = new Set([
  'ROLL_DICE', 'TOGGLE_HOLD', 'SELECT_CATEGORY', 'CLOSE_POPUP',
  'SELECT_TRAP', 'PLACE_BET', 'APPLY_RULE', 'PICKER_DONE',
]);

const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
const cleanName = (v) => (typeof v === 'string' ? v.trim().slice(0, MAX_NAME_LENGTH) : '');

// Con le trappole nascoste solo l'host riceve le caselle: gli altri vedono
// quante sono. Il server conserva lo stato completo per il prossimo host.
const visibleState = (state) =>
  state?.trapMode === 'NASCOSTA' && Array.isArray(state.traps)
    ? { ...state, traps: state.traps.map(() => 'hidden') }
    : state;

/**
 * Stanza: { hostId, players: [{ id, token, name, socketId, timer }], state }
 * - `id` è pubblico; `token` è segreto e serve a riprendersi il posto.
 * - `socketId` è null mentre il giocatore è disconnesso: il posto resta suo
 *   per `graceMs`, poi viene rimosso.
 * - `state` è l'ultimo stato inviato dall'host, usato per chi rientra.
 */
export function createGameServer({ corsOrigin = '*', graceMs = 120_000 } = {}) {
  const app = express();
  app.use(cors({ origin: corsOrigin }));
  app.get('/', (_req, res) => res.send('SignorYahtzee server OK'));

  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: { origin: corsOrigin, methods: ['GET', 'POST'] },
    maxHttpBufferSize: 100_000,
  });
  const rooms = new Map();

  const publicPlayers = (room) =>
    room.players.map(({ id, name, socketId }) => ({ id, name, connected: socketId !== null }));

  const broadcast = (code, room) =>
    io.to(code).emit('room_updated', { players: publicPlayers(room), hostId: room.hostId });

  const fail = (socket, message) => socket.emit('error_message', { message });

  const newRoomCode = () => {
    let code;
    do {
      code = String(randomInt(100_000, 1_000_000));
    } while (rooms.has(code));
    return code;
  };

  const deleteRoom = (code) => {
    rooms.get(code)?.players.forEach((p) => clearTimeout(p.timer));
    rooms.delete(code);
  };

  // Se l'host non è più collegato, il ruolo passa al primo giocatore collegato.
  const ensureHost = (room, message) => {
    if (room.players.some((p) => p.id === room.hostId && p.socketId)) return;
    const next = room.players.find((p) => p.socketId);
    if (!next) return;
    room.hostId = next.id;
    if (room.state) io.to(next.socketId).emit('state_updated', { state: room.state });
    io.to(next.socketId).emit('new_host', { message });
  };

  const removePlayer = (code, playerId, hostMessage) => {
    const room = rooms.get(code);
    const player = room?.players.find((p) => p.id === playerId);
    if (!player) return;
    clearTimeout(player.timer);
    room.players = room.players.filter((p) => p !== player);
    if (room.players.length === 0) {
      deleteRoom(code);
      return;
    }
    ensureHost(room, hostMessage);
    broadcast(code, room);
  };

  // Collega il socket al posto del giocatore e gli invia tutto il necessario.
  const seat = (socket, code, room, player, event) => {
    clearTimeout(player.timer);
    player.socketId = socket.id;
    socket.data = { ...socket.data, code, playerId: player.id };
    socket.join(code);
    ensureHost(room, "L'host non è collegato. Ora sei tu l'Host!");
    socket.emit(event, {
      code,
      playerId: player.id,
      token: player.token,
      players: publicPlayers(room),
      hostId: room.hostId,
      state: room.hostId === player.id ? room.state : visibleState(room.state),
    });
    broadcast(code, room);
  };

  const unseat = (socket) => {
    if (socket.data.code) socket.leave(socket.data.code);
    socket.data.code = null;
    socket.data.playerId = null;
  };

  const leave = (socket) => {
    const { code, playerId } = socket.data;
    if (!code) return;
    unseat(socket);
    removePlayer(code, playerId, "L'host è uscito. Ora sei tu l'Host!");
  };

  const createPlayer = (name) => ({ id: randomUUID(), token: randomUUID(), name, socketId: null, timer: null });

  io.on('connection', (socket) => {
    socket.data = { code: null, playerId: null, failedJoins: 0 };

    // Un messaggio malformato non deve mai far cadere il server.
    const on = (event, handler) => socket.on(event, (payload) => {
      try {
        handler(isObject(payload) ? payload : {});
      } catch (error) {
        console.error(`Errore nella gestione di "${event}":`, error);
      }
    });

    // Stanza e giocatore di questo socket, null se non è in una stanza.
    const current = () => {
      const room = rooms.get(socket.data.code);
      const player = room?.players.find((p) => p.id === socket.data.playerId);
      return player ? { code: socket.data.code, room, player, isHost: room.hostId === player.id } : null;
    };

    const failJoin = (event, payload) => {
      socket.emit(event, payload);
      socket.data.failedJoins += 1;
      if (socket.data.failedJoins >= MAX_FAILED_JOINS) socket.disconnect(true);
    };

    on('host_room', ({ playerName }) => {
      const name = cleanName(playerName);
      if (!name) return fail(socket, 'Inserisci un nome!');
      if (rooms.size >= MAX_ROOMS) return fail(socket, 'Troppe stanze aperte, riprova più tardi.');
      leave(socket);
      const code = newRoomCode();
      const player = createPlayer(name);
      const room = { hostId: player.id, players: [player], state: null };
      rooms.set(code, room);
      seat(socket, code, room, player, 'room_created');
    });

    on('join_room', ({ code, playerName }) => {
      const name = cleanName(playerName);
      if (!name) return fail(socket, 'Inserisci un nome!');
      const room = rooms.get(code);
      if (!room) return failJoin('error_message', { message: 'Stanza non trovata!' });
      if (socket.data.code === code) return;
      if (room.state?.setup === false) return fail(socket, 'La partita è già iniziata!');
      if (room.players.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
        return fail(socket, 'Questo nome è già in uso nella stanza!');
      }
      if (room.players.length >= MAX_PLAYERS) return fail(socket, 'Stanza piena!');
      leave(socket);
      const player = createPlayer(name);
      room.players.push(player);
      seat(socket, code, room, player, 'joined_successfully');
    });

    // Rientro dopo una disconnessione o un ricaricamento della pagina.
    on('rejoin_room', ({ code, token }) => {
      const room = rooms.get(code);
      const player = room?.players.find((p) => p.token === token);
      if (!player) return failJoin('rejoin_failed', { message: 'La stanza non esiste più o il tuo posto è scaduto.' });
      const previous = player.socketId && player.socketId !== socket.id && io.sockets.sockets.get(player.socketId);
      if (previous) {
        unseat(previous);
        previous.emit('kicked', { message: 'Hai aperto la partita da un\'altra finestra.' });
      }
      seat(socket, code, room, player, 'joined_successfully');
    });

    on('leave_room', () => leave(socket));

    on('kick_player', ({ targetId }) => {
      const me = current();
      const target = me?.room.players.find((p) => p.id === targetId);
      if (!me?.isHost || !target || target === me.player) return;
      const targetSocket = target.socketId && io.sockets.sockets.get(target.socketId);
      if (targetSocket) {
        unseat(targetSocket);
        targetSocket.emit('kicked', { message: 'Sei stato rimosso dalla partita.' });
      }
      removePlayer(me.code, targetId);
    });

    on('close_room', () => {
      const me = current();
      if (!me?.isHost) return;
      me.room.players.forEach(({ socketId }) => {
        const member = socketId && io.sockets.sockets.get(socketId);
        if (!member) return;
        unseat(member);
        if (member !== socket) member.emit('kicked', { message: "L'host ha chiuso la partita." });
      });
      deleteRoom(me.code);
    });

    on('sync_state', ({ state }) => {
      const me = current();
      if (!me?.isHost || !isObject(state)) return;
      me.room.state = state;
      socket.to(me.code).emit('state_updated', { state: visibleState(state) });
    });

    on('send_action', ({ action, payload }) => {
      const me = current();
      if (!me || !ACTIONS.has(action)) return;
      // Può muovere solo il giocatore di turno.
      const { playerIds, player } = me.room.state || {};
      if (!Array.isArray(playerIds) || playerIds[player] !== me.player.id) return;
      const host = me.room.players.find((p) => p.id === me.room.hostId);
      if (host?.socketId) io.to(host.socketId).emit('receive_action', { action, payload, from: me.player.id });
    });

    socket.on('disconnect', () => {
      const me = current();
      if (!me || me.player.socketId !== socket.id) return;
      const { code, room, player } = me;
      player.socketId = null;
      player.timer = setTimeout(
        () => removePlayer(code, player.id, "L'host è uscito. Ora sei tu l'Host!"),
        graceMs,
      );
      ensureHost(room, "L'host si è disconnesso. Ora sei tu l'Host!");
      broadcast(code, room);
    });
  });

  return { httpServer, io, rooms };
}
