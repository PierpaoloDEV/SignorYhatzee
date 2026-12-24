import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { OnlineContext } from '../online/context';
import { useMaialeGame } from '../games/signor-maiale/hooks/useMaialeGame';
import { useQuestGame } from '../games/signor-quest/hooks/useQuestGame';

// Una mossa arrivata dalla rete e un tocco dell'host nello stesso istante: React
// disegna prima il tocco e poi rifà i conti. Qui niente act(), che li separerebbe.
const NAMES = ['Ada', 'Bob', 'Carla'];
const members = NAMES.map((name) => ({ id: name, name, connected: true }));
const nextTask = () => new Promise((resolve) => { setTimeout(resolve, 20); });
let root;

beforeEach(() => { globalThis.IS_REACT_ACT_ENVIRONMENT = false; localStorage.clear(); });
afterEach(() => { root.unmount(); globalThis.IS_REACT_ACT_ENVIRONMENT = true; });

function openHook(useHook, save) {
  const seen = [];
  const net = { me: members[0], members, isHost: true, isConnected: true, channel: { save }, keepSave: () => {} };
  function Probe() {
    seen.push(useHook());
    return null;
  }
  root = createRoot(document.createElement('div'));
  flushSync(() => root.render(<OnlineContext.Provider value={net}><Probe /></OnlineContext.Provider>));
  return { seen, now: () => seen.at(-1) };
}

it('Quest: se uno cambia missione mentre un altro la completa, a ognuno ne arriva una sola', async () => {
  for (let i = 0; i < 10; i++) {
    root?.unmount();
    const { seen, now } = openHook(useQuestGame, { playerNames: NAMES, end: 'p20', hand: 1 });
    flushSync(() => now().startGame());
    const old = now().game.players.map((p) => p.quests[0].text);
    flushSync(() => now().reveal(0, 0));
    now().skip(1, 0); // dalla rete
    flushSync(() => { now().vote(2, 0, true); }); // il tocco dell'host
    await nextTask();
    const given = (player) => new Set(seen.slice(1).flatMap((s) => (s.game.players ? [s.game.players[player].quests[0].text] : [])));
    expect(given(0).size).toBeLessThanOrEqual(2);
    expect(given(1).size).toBeLessThanOrEqual(2);
    expect(now().game.players[0].done).toBe(1);
    expect(now().game.players[1].quests[0].text).not.toBe(old[1]);
  }
});

it('Maiale: il doping di un altro resta usato anche se l\'host fa partire il giro nello stesso istante', async () => {
  const pig = (id) => ({ id, pos: 5, death: null, deathRound: null, state: null });
  const { now } = openHook(useMaialeGame, {
    screen: 'race', playerNames: NAMES, pigCount: 3, finish: 30, round: 0, queue: [], log: [], runPos: [], winners: [], disaster: null,
    players: NAMES.map((name, i) => ({ name, pig: i, doped: false, avenged: false, drunk: 0, given: 0 })), pigs: [0, 1, 2].map(pig),
  });
  now().dope(1);
  flushSync(() => { now().run(); });
  await nextTask();
  expect(now().game.players[1].doped).toBe(true);
});
