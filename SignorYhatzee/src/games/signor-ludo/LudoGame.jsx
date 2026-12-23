import { useLudoState } from "./hooks/useLudoState";
import SetupScreen from "./components/SetupScreen";
import BoardScreen from "./components/BoardScreen";
import GameOverScreen from "./components/GameOverScreen";
import "./ludo.css";

const SCREENS = { setup: SetupScreen, game: BoardScreen, over: GameOverScreen };

export default function LudoGame({ onExit }) {
  const state = useLudoState();
  const Screen = SCREENS[state.screen];
  return <Screen state={state} onExit={onExit} />;
}
