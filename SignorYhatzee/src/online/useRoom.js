import { useCallback, useEffect, useRef, useState } from 'react';
import io from 'socket.io-client';
import { clearSession, loadSession, savedRoomCode, saveSession } from './session';

// Le app compilate usano il server pubblico, in sviluppo quello locale
const DEFAULT_URL = import.meta.env.PROD ? 'https://signoryahtzeebe.onrender.com' : 'http://localhost:3001';
const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || DEFAULT_URL;
const NO_CHANNELS = { game: null, quest: null, evening: null };

// Connessione alla stanza. Non conosce le regole: i giochi si scambiano stato e
// mosse attraverso due canali, `game` e `quest`; `evening` è la classifica della serata.
export function useRoom() {
  const [socket] = useState(() => io(BACKEND_URL, { autoConnect: false }));
  const [isConnected, setIsConnected] = useState(false);
  const [isRejoining, setIsRejoining] = useState(() => savedRoomCode() !== null);
  const [code, setCode] = useState(null);
  const [playerId, setPlayerId] = useState(null);
  const [hostId, setHostId] = useState(null);
  const [members, setMembers] = useState([]);
  const [sober, setSober] = useState(false); // stanza astemia
  const [channels, setChannels] = useState(NO_CHANNELS);
  // Un server non ancora aggiornato non passa la classifica agli altri
  const [sharesEvening, setSharesEvening] = useState(true);
  const [actions, setActions] = useState([]); // mosse ricevute, da eseguire una alla volta
  const [error, setError] = useState(null);
  const [notification, setNotification] = useState(null);
  const notificationTimer = useRef(null);

  const forget = useCallback((message = null) => {
    clearSession();
    setCode(null);
    setMembers([]);
    setHostId(null);
    setChannels(NO_CHANNELS);
    setActions([]);
    setIsRejoining(false);
    setError(message);
  }, []);

  useEffect(() => {
    const enterRoom = (room) => {
      // Un server vecchio risponde solo col codice: senza il resto non si può giocare
      if (!room.token || !room.channels) {
        socket.disconnect();
        forget('Il server online va aggiornato: per ora si gioca su un telefono solo.');
        return;
      }
      saveSession({ code: room.code, token: room.token });
      setCode(room.code);
      setPlayerId(room.playerId);
      setHostId(room.hostId);
      setMembers(room.players);
      setSober(!!room.sober);
      setChannels(room.channels);
      setSharesEvening('evening' in room.channels);
      setActions([]);
      setError(null);
      setIsRejoining(false);
      setIsConnected(true);
    };

    socket.on('connect', () => {
      setError(null);
      const session = loadSession();
      // Con una stanza in sospeso si è "connessi" solo dopo esserci rientrati
      if (session) socket.emit('rejoin_room', session);
      else setIsConnected(true);
    });
    socket.on('disconnect', () => setIsConnected(false));
    socket.on('connect_error', () => setError('Server non raggiungibile, nuovo tentativo in corso…'));

    socket.on('room_created', enterRoom);
    socket.on('joined_successfully', enterRoom);
    socket.on('rejoin_failed', ({ message }) => { setIsConnected(true); forget(message); });
    socket.on('kicked', ({ message }) => forget(message));
    socket.on('error_message', ({ message }) => setError(message));
    socket.on('room_updated', (room) => {
      setMembers(room.players);
      setHostId(room.hostId);
      setSober(!!room.sober);
    });
    socket.on('new_host', ({ message, hostId: id, channels: full }) => {
      setHostId(id);
      setChannels(full);
      setActions([]);
      setNotification(message);
      clearTimeout(notificationTimer.current);
      notificationTimer.current = setTimeout(() => setNotification(null), 5000);
    });
    socket.on('channel_updated', ({ channel, data }) => setChannels((all) => ({ ...all, [channel]: data })));
    socket.on('receive_action', (action) => setActions((queue) => [...queue, action]));

    if (savedRoomCode()) socket.connect();

    return () => {
      clearTimeout(notificationTimer.current);
      socket.off();
      socket.disconnect();
    };
  }, [socket, forget]);

  // Queste richieste restano in coda e partono appena c'è la connessione; i
  // messaggi di gioco invece si scartano, perché sarebbero ormai vecchi.
  const request = (event, payload) => {
    setError(null);
    socket.connect();
    socket.emit(event, payload);
  };
  const emitLive = useCallback((event, payload) => {
    if (socket.connected) socket.emit(event, payload);
  }, [socket]);

  const publish = useCallback((channel, data) => emitLive('sync_channel', { channel, ...data }), [emitLive]);
  const isHost = code !== null && hostId === playerId;
  const evening = channels.evening?.view ?? null;
  const changeEvening = useCallback((change) => setChannels((all) => {
    const view = change(all.evening?.view ?? null);
    return view === all.evening?.view ? all : { ...all, evening: { game: 'evening', view } };
  }), []);
  useEffect(() => {
    if (isHost && isConnected && evening) publish('evening', { game: 'evening', view: evening });
  }, [isHost, isConnected, evening, publish]);

  const leaveRoom = () => { emitLive('leave_room'); forget(); };

  return {
    isConnected,
    isRejoining,
    code,
    members,
    me: members.find((m) => m.id === playerId) ?? { id: playerId, name: '' },
    isHost,
    hostId,
    sober,
    channels,
    evening,
    changeEvening,
    sharesEvening,
    actions,
    error,
    setError,
    notification,
    createRoom: (playerName, startSober) => request('host_room', { playerName, sober: startSober }),
    joinRoom: (roomCode, playerName) => request('join_room', { code: roomCode, playerName }),
    leaveRoom,
    closeRoom: () => { emitLive('close_room'); forget(); },
    changeSober: (value) => emitLive('set_sober', { sober: value }),
    kickPlayer: (targetId) => emitLive('kick_player', { targetId }),
    // Host: apre un gioco partendo da `initial`, il salvataggio che troverà
    openChannel: (channel, game, initial) => {
      setActions((queue) => queue.filter((a) => a.channel !== channel));
      setChannels((all) => ({ ...all, [channel]: { game, view: null, seq: 0, secret: null, save: initial } }));
      publish(channel, { game, view: null, seq: 0, secrets: {}, save: initial });
    },
    closeChannel: (channel) => {
      setChannels((all) => ({ ...all, [channel]: null }));
      emitLive('close_channel', { channel });
    },
    publish,
    sendAction: (channel, game, action, args, seq) => emitLive('send_action', { channel, game, action, args, seq }),
    consumeAction: (action) => setActions((queue) => queue.filter((a) => a !== action)),
  };
}
