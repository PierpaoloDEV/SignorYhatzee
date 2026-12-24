import { act, fireEvent, render, within } from '@testing-library/react';
import { OnlineContext } from './context';

// Solo per i test: una stanza finta con un telefono per nome, il primo è l'host.
// Fa quello che farebbe il server, compreso dare a ognuno solo il suo segreto.
export function openTestRoom(Game, names, save = { playerNames: names }, report = () => {}) {
  const members = names.map((name) => ({ id: name, name, connected: true }));
  // All'host non torna indietro quello che pubblica
  const hostChannel = { view: null, seq: 0, secret: null, save };
  let channel = { view: null, seq: 0, secrets: {}, save };
  let actions = [];
  const phones = names.map((name) => ({ name, box: document.body.appendChild(document.createElement('div')) }));
  const publish = (data) => { channel = { ...channel, ...data }; };
  const consume = (action) => { actions = actions.filter((a) => a !== action); };
  const draw = () => phones.forEach((phone, i) => {
    const isHost = i === 0;
    if (!members[i].connected || (!isHost && !channel.view)) return;
    const net = {
      me: members[i], members: [...members], isHost, isConnected: true, visible: true,
      channel: isHost ? hostChannel : { ...channel, save: null, secret: channel.secrets[phone.name] },
      publish, consume, report, keepSave: () => {}, toRoom: () => {},
      nextAction: isHost ? actions[0] ?? null : null,
      send: (action, args, seq) => { actions = [...actions, { action, args, seq, from: phone.name }]; },
    };
    const ui = <OnlineContext.Provider value={net}><Game onExit={() => {}} /></OnlineContext.Provider>;
    if (phone.view) phone.view.rerender(ui);
    else phone.view = render(ui, { container: phone.box });
  });
  // Qualche giro, come farebbero i messaggi: mossa, host, nuovo stato
  const settle = () => { for (let i = 0; i < 4; i++) act(draw); };
  settle();
  const on = (name) => within(phones.find((p) => p.name === name).box);
  return {
    on,
    channel: () => channel,
    settle,
    boxes: phones.map((p) => p.box),
    tap: (name, label) => { fireEvent.click(on(name).getAllByRole('button', { name: label }).at(-1)); settle(); },
    write: (name, text) => { fireEvent.change(on(name).getByRole('textbox'), { target: { value: text } }); settle(); },
    disconnect: (name) => { members[names.indexOf(name)] = { id: name, name, connected: false }; settle(); },
  };
}
