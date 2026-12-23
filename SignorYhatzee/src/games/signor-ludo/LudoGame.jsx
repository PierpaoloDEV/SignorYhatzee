import { useShared } from "../../online/useShared";
import { useLudoState } from "./hooks/useLudoState";
import SetupScreen from "./components/SetupScreen";
import BoardScreen from "./components/BoardScreen";
import GameOverScreen from "./components/GameOverScreen";
import { COLORS, nameOf } from "./utils/engine";
import "./ludo.css";

const SCREENS = { setup: SetupScreen, game: BoardScreen, over: GameOverScreen };

// Online gioca chi è di turno
const TURN_MOVES = ["rollDice", "handleTokenClick", "handleClosePopup", "setActiveDie"];
const RULES = {
  who: (state, action) => (TURN_MOVES.includes(action) ? nameOf(state, COLORS[state.currentPlayer]) : undefined),
};

export default function LudoGame({ onExit }) {
  const state = useShared(useLudoState(), RULES);
  const Screen = SCREENS[state.screen];
  return <Screen state={state} onExit={onExit} />;
}
