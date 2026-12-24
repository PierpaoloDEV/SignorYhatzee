import { useCallback, useEffect, useState } from "react";
import { useOnline } from "../../online/context";
import { withPlaces } from "../../online/evening";
import { useReport } from "../../online/useReport";
import { saveName, useSober } from "../../utils/sober";
import { load } from "../../utils/storage";
import { useGameState } from "./hooks/useGameState";
import SetupScreen from "./components/SetupScreen";
import GameScreen from "./components/GameScreen";
import GameOverScreen from "./components/GameOverScreen";
import "./yahtzee.css";

// Con le trappole nascoste solo l'host riceve le caselle: gli altri vedono quante sono
const publicView = (state) =>
  state.trapMode === "NASCOSTA" ? { ...state, traps: state.traps.map(() => "hidden") } : state;

// La stanza come la vuole useGameState. Yahtzee era già nato per l'online e
// controlla da sé le mosse, quindi non passa da useShared.
function useYahtzeeRoom() {
  const net = useOnline();
  const [dropped, setDropped] = useState([]); // tolti dalla partita, ma ancora nella stanza
  const publish = net?.publish;
  const syncState = useCallback((state) => publish({ view: publicView(state), save: state, seq: 0 }), [publish]);
  const room = net && {
    isConnected: net.isConnected,
    isHost: net.isHost,
    playerId: net.me.id,
    players: net.members.filter((m) => !dropped.includes(m.id)),
    lastReceivedState: net.channel.save ?? net.channel.view,
    syncState,
    sendAction: (action, payload) => net.send(action, [payload ?? null]),
    kickPlayer: (id) => setDropped((ids) => [...ids, id]),
  };
  return { net, room, takeBackAll: () => setDropped([]) };
}

export default function YahtzeeGame({ onExit }) {
  const { net, room, takeBackAll } = useYahtzeeRoom();
  const sober = useSober();
  const [saved] = useState(() => (net ? null : load(saveName("yahtzee", sober))));
  const state = useGameState(room, saved, sober);
  const { setup, handleRemoteAction } = state;

  const over = !setup && state.isGameOver();
  const rows = state.players.map((name) => ({ name, sips: state.drinkStats[name] || 0 }));
  useReport(net, setup ? null : { over, players: over ? withPlaces(rows, rows.map((_, i) => state.totalScore(i))) : rows });

  // Host: esegue le mosse ricevute una per render, così ognuna vede lo stato
  // lasciato dalla precedente e nessuna va persa.
  const nextAction = net?.nextAction;
  useEffect(() => {
    if (!nextAction) return;
    const { action, args, from } = nextAction;
    handleRemoteAction({ action, payload: args[0], from });
    net.consume(nextAction);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- deve scattare solo per una nuova mossa
  }, [nextAction]);

  const start = () => {
    if (!net) return state.startGame();
    takeBackAll();
    return state.startGame(net.members.filter((m) => state.playerNames.includes(m.name)));
  };

  if (setup) return <SetupScreen state={state} onStart={start} onExit={onExit} />;
  if (state.isGameOver()) return <GameOverScreen state={state} onExit={onExit} />;
  return <GameScreen state={state} onExit={onExit} />;
}
