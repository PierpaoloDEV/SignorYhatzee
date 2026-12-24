import { createContext, useContext } from 'react';

/**
 * La stanza vista da un gioco, null quando si gioca su un solo telefono:
 * - me: { id, name }, members: [{ id, name, connected }], isHost, isConnected
 * - channel: { game, view, seq, secret, save } ricevuto dal server
 * - publish(data), send(action, args, seq), nextAction, consume()
 * - report(result): host, segna la partita nella classifica della serata
 * - visible: false mentre il gioco va avanti in sottofondo
 */
export const OnlineContext = createContext(null);
export const useOnline = () => useContext(OnlineContext);

export const isPresent = (net, name) => net.members.some((m) => m.name === name && m.connected);
