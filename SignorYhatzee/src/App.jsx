import { Suspense, lazy, useEffect, useState } from "react";
import HomeCarousel from "./components/HomeCarousel";
import { useAndroidBackButton } from "./hooks/useAndroidBackButton";

const LOADERS = {
  yahtzee: () => import("./games/signor-yahtzee/YahtzeeGame"),
  drago: () => import("./games/signor-drago/DragoScreen"),
  ludo: () => import("./games/signor-ludo/LudoGame"),
  wheel: () => import("./games/signor-wheel/WheelGame"),
  maiale: () => import("./games/signor-maiale/MaialeGame"),
};
const SCREENS = Object.fromEntries(Object.entries(LOADERS).map(([id, load]) => [id, lazy(load)]));

// Il gioco aperto sta nella cronologia: "indietro" torna alla home e
// ricaricando la pagina si resta dove si era.
const gameFrom = (historyState) => (Object.hasOwn(SCREENS, historyState?.game ?? "") ? historyState.game : null);

export default function App() {
  const [activeGame, setActiveGame] = useState(() => gameFrom(window.history.state));
  const [lastGame, setLastGame] = useState(activeGame); // la home riparte da qui
  useAndroidBackButton();

  useEffect(() => {
    const onPopState = (e) => {
      const game = gameFrom(e.state);
      setActiveGame(game);
      if (game) setLastGame(game);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // La home compare subito, poi si scaricano i giochi: si aprono senza attese
  // e restano disponibili anche se nel frattempo cade la connessione.
  useEffect(() => {
    const timer = setTimeout(() => Object.values(LOADERS).forEach((load) => load().catch(() => {})), 500);
    return () => clearTimeout(timer);
  }, []);

  const openGame = (game) => {
    window.history.pushState({ game }, "");
    setActiveGame(game);
    setLastGame(game);
  };

  if (!activeGame) return <HomeCarousel initialGame={lastGame} onSelectGame={openGame} />;
  const Screen = SCREENS[activeGame];
  return (
    <div data-game={activeGame}>
      <Suspense fallback={<div className="app" />}>
        <Screen onExit={() => window.history.back()} />
      </Suspense>
    </div>
  );
}
