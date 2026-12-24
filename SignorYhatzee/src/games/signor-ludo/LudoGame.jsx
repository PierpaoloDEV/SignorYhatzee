import { withPlaces } from "../../online/evening";
import { useShared } from "../../online/useShared";
import { useLudoState } from "./hooks/useLudoState";
import SetupScreen from "./components/SetupScreen";
import BoardScreen from "./components/BoardScreen";
import GameOverScreen from "./components/GameOverScreen";
import { COLORS, activeColors, nameOf, ranking } from "./utils/engine";
import "./ludo.css";

const SCREENS = { setup: SetupScreen, game: BoardScreen, over: GameOverScreen };

// Online gioca chi è di turno
const TURN_MOVES = ["rollDice", "handleTokenClick", "handleClosePopup", "setActiveDie"];
const RULES = {
  loose: ["changeSips"],
  who: (state, action, args) => {
    if (action === "changeSips") return state.playerNames[args[0]] || undefined;
    if (action === "handleClosePopup" && state.giving) return nameOf(state, state.giving);
    return TURN_MOVES.includes(action) ? nameOf(state, COLORS[state.currentPlayer]) : undefined;
  },
  result: (state) => {
    if (state.screen === "setup") return null;
    const colors = state.screen === "over" ? ranking(state) : activeColors(state);
    const rows = colors.map((c) => ({ name: nameOf(state, c), sips: state.drunk?.[COLORS.indexOf(c)] ?? 0 }));
    return state.screen === "over" ? { over: true, players: withPlaces(rows, rows.map((_, i) => -i)) } : { over: false, players: rows };
  },
};

export default function LudoGame({ onExit }) {
  const state = useShared(useLudoState(), RULES);
  const Screen = SCREENS[state.screen];
  return <Screen state={state} onExit={onExit} />;
}
