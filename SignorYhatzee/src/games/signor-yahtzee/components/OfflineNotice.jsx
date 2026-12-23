import { useState } from "react";
import ConfirmModal from "../../../components/ConfirmModal";

// Avviso quando chi deve giocare ha perso la connessione.
export default function OfflineNotice({ state }) {
  const { currentIsOffline, players, player, isHost, removePlayer } = state;
  const [confirming, setConfirming] = useState(false);
  if (!currentIsOffline) return null;

  const name = players[player];
  return (
    <div className="game-notice offline-notice">
      <p>📡 <b>{name}</b> ha perso la connessione. {isHost ? "Aspettatelo, oppure continuate senza." : "Aspettiamolo: l'host può decidere di continuare senza."}</p>
      {isHost && (
        <button className="btn btn-outline btn-small" onClick={() => setConfirming(true)}>Continua senza {name}</button>
      )}
      {confirming && (
        <ConfirmModal
          title={`Rimuovere ${name}?`}
          text={players.length <= 2 ? "Resterebbe un solo giocatore: la partita finirà." : "Non potrà rientrare in questa partita."}
          confirmLabel="Rimuovi"
          onConfirm={() => { setConfirming(false); removePlayer(player); }}
          onCancel={() => setConfirming(false)}
        />
      )}
    </div>
  );
}
