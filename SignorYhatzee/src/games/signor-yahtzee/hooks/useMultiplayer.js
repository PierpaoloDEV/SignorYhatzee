import { useCallback, useEffect, useRef, useState } from 'react';
import io from 'socket.io-client';
import { clear, load, save } from '../../../utils/storage';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';
const SESSION = 'yahtzee-room'; // { code, token }: serve a riprendersi il posto

export const hasSavedSession = () => load(SESSION) !== null;

export function useMultiplayer() {
  // La connessione parte solo quando serve: per giocare in locale non occorre.
  const [socket] = useState(() => io(BACKEND_URL, { autoConnect: false }));
  const [isConnected, setIsConnected] = useState(false);
  const [isRejoining, setIsRejoining] = useState(hasSavedSession);
  const [roomCode, setRoomCode] = useState(null);
  const [playerId, setPlayerId] = useState(null);
  const [hostId, setHostId] = useState(null);
  const [players, setPlayers] = useState([]);
  const [error, setError] = useState(null);
  const [notification, setNotification] = useState(null);
  const [lastReceivedState, setLastReceivedState] = useState(null);
  const [actions, setActions] = useState([]); // mosse ricevute, da eseguire una alla volta
  const notificationTimer = useRef(null);

  useEffect(() => {
    const enterRoom = ({ code, token, state, ...room }) => {
      save(SESSION, { code, token });
      setRoomCode(code);
      setPlayerId(room.playerId);
      setHostId(room.hostId);
      setPlayers(room.players);
      setActions([]);
      if (state) setLastReceivedState(state);
      setError(null);
      setIsRejoining(false);
      setIsConnected(true);
    };
    const exitRoom = (message) => {
      clear(SESSION);
      setRoomCode(null);
      setPlayers([]);
      setHostId(null);
      setLastReceivedState(null);
      setActions([]);
      setIsRejoining(false);
      setError(message);
    };

    socket.on('connect', () => {
      setError(null);
      const session = load(SESSION);
      // Con una stanza in sospeso si è "connessi" solo dopo esserci rientrati
      if (session) socket.emit('rejoin_room', session);
      else setIsConnected(true);
    });
    socket.on('disconnect', () => setIsConnected(false));
    socket.on('connect_error', () => setError('Server non raggiungibile, nuovo tentativo in corso…'));

    socket.on('room_created', enterRoom);
    socket.on('joined_successfully', enterRoom);
    socket.on('rejoin_failed', ({ message }) => { setIsConnected(true); exitRoom(message); });
    socket.on('kicked', ({ message }) => exitRoom(message));
    socket.on('error_message', ({ message }) => setError(message));
    socket.on('room_updated', (room) => {
      setPlayers(room.players);
      setHostId(room.hostId);
    });
    socket.on('new_host', ({ message }) => {
      setNotification(message);
      clearTimeout(notificationTimer.current);
      notificationTimer.current = setTimeout(() => setNotification(null), 5000);
    });
    socket.on('state_updated', ({ state }) => setLastReceivedState(state));
    socket.on('receive_action', (action) => setActions((queue) => [...queue, action]));

    if (hasSavedSession()) socket.connect();

    return () => {
      clearTimeout(notificationTimer.current);
      socket.off();
      socket.disconnect();
    };
  }, [socket]);

  // I messaggi emessi prima della connessione restano in coda e partono appena
  // c'è; quelli di gioco invece si scartano, perché sarebbero ormai vecchi.
  const request = (event, payload) => {
    setError(null);
    socket.connect();
    socket.emit(event, payload);
  };
  const emitLive = useCallback((event, payload) => {
    if (socket.connected) socket.emit(event, payload);
  }, [socket]);

  const syncState = useCallback((state) => emitLive('sync_state', { state }), [emitLive]);

  const leaveRoom = () => {
    emitLive('leave_room');
    clear(SESSION);
    setRoomCode(null);
    setPlayers([]);
    setHostId(null);
    setLastReceivedState(null);
    setActions([]);
    setIsRejoining(false);
    setError(null);
  };

  return {
    isConnected,
    isRejoining,
    roomCode,
    players,
    playerId,
    isHost: roomCode !== null && hostId === playerId,
    error,
    setError,
    notification,
    lastReceivedState,
    nextAction: actions[0] ?? null,
    consumeAction: () => setActions((queue) => queue.slice(1)),
    hostRoom: (playerName) => request('host_room', { playerName }),
    joinRoom: (code, playerName) => request('join_room', { code, playerName }),
    leaveRoom,
    closeRoom: () => { emitLive('close_room'); leaveRoom(); },
    kickPlayer: (targetId) => emitLive('kick_player', { targetId }),
    sendAction: (action, payload) => emitLive('send_action', { action, payload }),
    syncState,
  };
}
