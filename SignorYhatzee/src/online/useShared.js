import { useEffect, useRef } from 'react';
import { isPresent, useOnline } from './context';
import { useReport } from './useReport';

const isFunction = (v) => typeof v === 'function';
const dataOf = (state) => Object.fromEntries(Object.entries(state).filter(([, v]) => !isFunction(v)));
// I tasti passano il loro evento come argomento: non va spedito
const cleanArgs = (args) => args.filter((a) => !a?.nativeEvent);

// Può fare quella mossa? `who` dice a chi spetta; se non spetta a nessuno (undefined)
// è una mossa dell'host, che gioca anche al posto di chi non è collegato.
const mayPlay = (net, who, { name, isHost }) =>
  (who === undefined ? isHost : name === who || (isHost && !isPresent(net, who)));

/**
 * Porta online un gioco nato per un telefono solo.
 * `state` è ciò che restituisce il suo hook. Offline torna quasi uguale. Online
 * l'host esegue le regole e pubblica i dati; gli altri mostrano quelli ricevuti
 * e le loro mosse vengono eseguite dall'host, che ne controlla il permesso.
 *
 * rules:
 * - who(state, action, args): nome di chi può fare la mossa, undefined = solo l'host
 * - loose: mosse valide anche se nel frattempo lo stato è cambiato
 * - result(state): come va la partita, per la classifica della serata (vedi evening.js)
 * - publicView(data), secretOf(data, name): per i giochi con informazioni segrete
 */
export function useShared(state, { who, loose = [], publicView = (d) => d, secretOf, result }) {
  const net = useOnline();
  const isHost = !!net?.isHost;
  const seq = useRef(0);
  const { publish, isConnected, nextAction, consume, members } = net ?? {};

  let payload = null;
  if (isHost) {
    const data = dataOf(state);
    payload = JSON.stringify({
      view: publicView(data),
      secrets: secretOf ? Object.fromEntries(members.map(({ id, name }) => [id, secretOf(data, name) ?? null])) : {},
    });
  }
  useEffect(() => {
    if (!payload || !isConnected) return;
    // Parte dall'ora, così i numeri di un nuovo host non ripetono quelli del vecchio
    seq.current = Math.max(seq.current + 1, Date.now());
    publish({ ...JSON.parse(payload), seq: seq.current });
  }, [payload, isConnected, publish]);

  useReport(net, isHost && result ? result(state) : null);

  // Host: una mossa per render, così ognuna vede lo stato lasciato dalla precedente
  useEffect(() => {
    if (!isHost || !nextAction) return;
    consume(nextAction);
    const { action, args, from } = nextAction;
    const name = members.find((m) => m.id === from)?.name;
    if (!name || !Object.hasOwn(state, action) || !isFunction(state[action])) return;
    // Due tocchi insieme, o su una finestra già chiusa da altri: vale solo il primo
    if (!loose.includes(action) && nextAction.seq !== seq.current) return;
    try {
      const owner = who(state, action, args);
      if (owner !== undefined && mayPlay(net, owner, { name, isHost: false })) state[action](...args);
    } catch (error) {
      console.warn(`Mossa non valida: ${action}`, error);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- deve scattare solo per una nuova mossa
  }, [nextAction]);

  if (!net) return { ...state, online: null, can: () => true };

  const { me, channel } = net;
  const shown = isHost ? state : { ...state, ...channel.view };
  const can = (action, ...args) => isConnected && mayPlay(net, who(shown, action, args), { name: me.name, isHost });
  const moves = Object.fromEntries(Object.keys(state).filter((k) => isFunction(state[k])).map((action) => [
    action,
    (...raw) => {
      const args = cleanArgs(raw);
      if (!can(action, ...args)) return;
      if (isHost) state[action](...args);
      else net.send(action, args, channel.seq);
    },
  ]));
  return { ...shown, ...moves, can, online: net, secret: isHost ? secretOf?.(dataOf(state), me.name) : channel.secret };
}
