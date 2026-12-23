import { Suspense, lazy, useEffect, useState } from "react";
import HomeCarousel from "./components/HomeCarousel";
import { LOADERS, SCREENS as GAME_SCREENS } from "./games/screens";
import { useAndroidBackButton } from "./hooks/useAndroidBackButton";
import { useTapSound } from "./hooks/useTapSound";
import { SoberContext, loadSober, saveSober } from "./utils/sober";

const loadOnline = () => import("./online/OnlineRoom");
const SCREENS = { ...GAME_SCREENS, online: lazy(loadOnline) };

// La schermata aperta sta nella cronologia: "indietro" torna alla home e
// ricaricando la pagina si resta dove si era.
const screenFrom = (historyState) => (Object.hasOwn(SCREENS, historyState?.game ?? "") ? historyState.game : null);

export default function App() {
  const [active, setActive] = useState(() => screenFrom(window.history.state));
  const [lastGame, setLastGame] = useState(active); // la home riparte da qui
  const [sober, setSober] = useState(loadSober);
  useAndroidBackButton();
  useTapSound();

  const changeSober = (value) => {
    saveSober(value);
    setSober(value);
  };

  const show = (screen) => {
    setActive(screen);
    if (screen && screen !== "online") setLastGame(screen);
  };

  useEffect(() => {
    const onPopState = (e) => show(screenFrom(e.state));
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // La home compare subito, poi si scaricano i giochi: si aprono senza attese
  // e restano disponibili anche se nel frattempo cade la connessione.
  useEffect(() => {
    const timer = setTimeout(() => [...Object.values(LOADERS), loadOnline].forEach((load) => load().catch(() => {})), 500);
    return () => clearTimeout(timer);
  }, []);

  const open = (screen) => {
    window.history.pushState({ game: screen }, "");
    show(screen);
  };

  const Screen = SCREENS[active];
  return (
    <SoberContext.Provider value={sober}>
      {active ? (
        <div data-game={active}>
          <Suspense fallback={<div className="app" />}>
            <Screen onExit={() => window.history.back()} />
          </Suspense>
        </div>
      ) : (
        <HomeCarousel initialGame={lastGame} onSelectGame={open} onOnline={() => open("online")} onChangeSober={changeSober} />
      )}
    </SoberContext.Provider>
  );
}
