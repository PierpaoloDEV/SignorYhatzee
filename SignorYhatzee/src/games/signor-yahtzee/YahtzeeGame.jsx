import { useEffect, useState } from "react";
import { useGameState } from "./hooks/useGameState";
import { hasSavedSession, useMultiplayer } from "./hooks/useMultiplayer";
import { load } from "../../utils/storage";
import SetupScreen from "./components/SetupScreen";
import GameScreen from "./components/GameScreen";
import GameOverScreen from "./components/GameOverScreen";
import LobbyScreen from "./components/LobbyScreen";
import "./yahtzee.css";

export default function YahtzeeGame({ onExit }) {
  // Si riprende da dove si era: stanza online, partita locale o lobby
  const [saved] = useState(() => (hasSavedSession() ? null : load("yahtzee")));
  const [appMode, setAppMode] = useState(() => {
    if (hasSavedSession()) return "online";
    return saved ? "local" : "lobby";
  });

  const multiplayer = useMultiplayer();
  const gameState = useGameState(appMode === "online" ? multiplayer : null, saved);
  const { setup, returnToSetup, handleRemoteAction } = gameState;
  const { roomCode, isRejoining, nextAction, consumeAction, leaveRoom, closeRoom } = multiplayer;

  // Host: esegue le mosse ricevute una per render, così ognuna vede lo stato
  // lasciato dalla precedente e nessuna va persa.
  useEffect(() => {
    if (!nextAction) return;
    handleRemoteAction(nextAction);
    consumeAction();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- deve scattare solo per una nuova mossa
  }, [nextAction]);

  // Stanza persa (espulsione o chiusura): si torna alla lobby
  if (appMode === "online" && !roomCode && !isRejoining && !setup) returnToSetup();

  const exitMatch = () => {
    if (appMode === "online") leaveRoom();
    returnToSetup();
    setAppMode("lobby");
  };
  const closeMatch = () => {
    if (appMode === "online") closeRoom();
    returnToSetup();
    setAppMode("lobby");
  };

  const startOnlineMatch = () => gameState.startGame(multiplayer.players.filter((p) => p.connected));

  let screen;
  if (appMode === "local" && setup) {
    screen = <SetupScreen state={gameState} onBack={() => setAppMode("lobby")} />;
  } else if (setup) {
    screen = (
      <LobbyScreen
        multiplayer={multiplayer}
        onStart={startOnlineMatch}
        onLocalPlay={() => setAppMode("local")}
        onOnlinePlay={() => setAppMode("online")}
        state={gameState}
        onExit={onExit}
      />
    );
  } else if (gameState.isGameOver()) {
    screen = <GameOverScreen state={gameState} onLeave={exitMatch} onExit={onExit} />;
  } else {
    screen = <GameScreen state={gameState} onLeave={exitMatch} onClose={closeMatch} onExit={onExit} />;
  }

  return (
    <>
      {multiplayer.notification && (
        <div className="system-notification">{multiplayer.notification}</div>
      )}
      {appMode === "online" && roomCode && !multiplayer.isConnected && (
        <div className="system-notification">📡 Connessione persa, riconnessione in corso…</div>
      )}
      {screen}
    </>
  );
}
