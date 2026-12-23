import Modal from "../../../../components/Modal";

export default function GameManagementModal({ state, onClose }) {
  const { setShowManagementModal, players, removePlayer, restartGame, isMultiplayer, myId, playerIds, roomPlayers } = state;
  const close = () => setShowManagementModal(false);
  const isMe = (i) => isMultiplayer && playerIds[i] === myId;
  const isOffline = (i) => roomPlayers.some((p) => p.id === playerIds[i] && !p.connected);

  return (
    <Modal
      top
      title="⚙️ Gestione partita"
      onClose={close}
      actions={(
        <>
          <button className="btn btn-primary btn-block" onClick={() => { restartGame(); close(); }}>🔄 Ricomincia la partita</button>
          <button className="btn btn-danger btn-block" onClick={() => { close(); onClose(); }}>
            {isMultiplayer ? "🚪 Chiudi la stanza" : "🗑️ Abbandona la partita"}
          </button>
          <button className="btn btn-outline btn-block" onClick={close}>Chiudi</button>
        </>
      )}
    >
      <h3 className="section-title">Giocatori</h3>
      <div className="info-list">
        {players.map((name, i) => (
          <div key={name} className="info-item manage-row">
            <b>{name}{isMe(i) && " (Tu)"}{isOffline(i) && " 📡 disconnesso"}</b>
            {!isMe(i) && (isMultiplayer || players.length > 2) && (
              <button className="btn btn-danger btn-small" onClick={() => removePlayer(i)}>Rimuovi</button>
            )}
          </div>
        ))}
      </div>
    </Modal>
  );
}
