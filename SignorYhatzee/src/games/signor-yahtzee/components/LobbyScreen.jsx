import { useState } from "react";
import GameHeader from "../../../components/GameHeader";
import MatchOptions from "./MatchOptions";

export default function LobbyScreen({ multiplayer, onStart, onLocalPlay, onOnlinePlay, state, onExit }) {
  const { hostRoom, joinRoom, roomCode, players, isHost, error, setError, isRejoining, playerId, leaveRoom } = multiplayer;
  const [playerName, setPlayerName] = useState("");
  const [inputCode, setInputCode] = useState("");
  const [mode, setMode] = useState("choice"); // choice, host, join
  const [copied, setCopied] = useState(false);

  const goTo = (nextMode) => {
    setError(null);
    setMode(nextMode);
    if (nextMode !== "choice") onOnlinePlay();
  };

  const handleCopyCode = () => {
    // clipboard non esiste sulle pagine non https
    navigator.clipboard?.writeText(roomCode).then(() => setCopied(true)).catch(() => {});
  };

  const nameInput = (
    <input
      className="text-input"
      placeholder="Il tuo nome"
      aria-label="Il tuo nome"
      maxLength={16}
      value={playerName}
      onChange={(e) => setPlayerName(e.target.value)}
    />
  );
  const errorText = error && <p className="error-text">{error}</p>;

  let onBack = onExit;
  let content;

  if (isRejoining) {
    onBack = leaveRoom;
    content = (
      <>
        <p className="subtitle">📡 Rientro nella stanza…</p>
        {errorText}
        <button className="btn btn-outline" onClick={leaveRoom}>Annulla</button>
      </>
    );
  } else if (roomCode) {
    onBack = () => { leaveRoom(); goTo("choice"); };
    content = (
      <>
        <button className="room-code" onClick={handleCopyCode}>
          <span className="option-label">Codice stanza</span>
          <strong>{roomCode}</strong>
          <span className="hint">{copied ? "✅ Copiato!" : "Tocca per copiarlo"}</span>
        </button>
        <div className="player-tags">
          {players.map((p) => (
            <span key={p.id} className="player-tag">{p.name}{p.id === playerId && " (Tu)"}{!p.connected && " 📡"}</span>
          ))}
        </div>
        <MatchOptions state={state} disabled={!isHost} />
        {isHost ? (
          <button className="btn btn-primary btn-block" disabled={players.filter((p) => p.connected).length < 2} onClick={onStart}>
            🚀 Inizia la partita
          </button>
        ) : (
          <p className="subtitle">⏳ In attesa dell'host...</p>
        )}
      </>
    );
  } else if (mode === "host") {
    onBack = () => { leaveRoom(); goTo("choice"); };
    content = (
      <>
        <p className="subtitle">Crea una stanza: gli altri entrano con il codice</p>
        {nameInput}
        {errorText}
        <button className="btn btn-primary btn-block" disabled={!playerName.trim()} onClick={() => hostRoom(playerName)}>Genera codice</button>
      </>
    );
  } else if (mode === "join") {
    onBack = () => goTo("choice");
    content = (
      <>
        <p className="subtitle">Inserisci il codice della stanza</p>
        {nameInput}
        <input
          className="text-input"
          placeholder="Codice stanza (6 cifre)"
          aria-label="Codice stanza"
          maxLength={6}
          inputMode="numeric"
          value={inputCode}
          onChange={(e) => setInputCode(e.target.value.replace(/\D/g, ""))}
        />
        {errorText}
        <button
          className="btn btn-primary btn-block"
          disabled={!playerName.trim() || inputCode.length < 6}
          onClick={() => joinRoom(inputCode, playerName)}
        >
          Entra nella stanza
        </button>
      </>
    );
  } else {
    content = (
      <>
        <p className="subtitle">Come volete giocare?</p>
        {errorText}
        <button className="btn btn-primary btn-block" onClick={onLocalPlay}>🏠 Su questo telefono</button>
        <p className="divider">oppure online</p>
        <button className="btn btn-outline btn-block" onClick={() => goTo("host")}>🌐 Crea una stanza</button>
        <button className="btn btn-outline btn-block" onClick={() => goTo("join")}>🤝 Entra con un codice</button>
      </>
    );
  }

  return (
    <div className="app">
      <GameHeader game="yahtzee" onBack={onBack} backLabel={onBack === onExit ? "Altri giochi" : "Indietro"} />
      <div className="panel">{content}</div>
    </div>
  );
}
