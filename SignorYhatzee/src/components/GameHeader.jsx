import { useState } from 'react';
import { getGame } from '../games/catalog';
import ConfirmModal from './ConfirmModal';

// Barra in alto uguale in tutti i giochi: indietro, titolo, pulsanti extra
// (children) e, a partita in corso, nuova partita.
export default function GameHeader({ game, onBack, backLabel = 'Altri giochi', onNewGame, children }) {
  const [confirming, setConfirming] = useState(false);
  const { emoji, name } = getGame(game);

  return (
    <header className="game-header">
      <button className="icon-btn" onClick={onBack} aria-label={backLabel} title={backLabel}>←</button>
      <h1 className="title">{emoji} <span className="title-text">{name}</span></h1>
      {children}
      {onNewGame && (
        <button className="icon-btn" onClick={() => setConfirming(true)} aria-label="Nuova partita" title="Nuova partita">↺</button>
      )}
      {confirming && (
        <ConfirmModal
          title="Nuova partita?"
          text="La partita in corso andrà persa."
          confirmLabel="Sì, nuova partita"
          onConfirm={() => { setConfirming(false); onNewGame(); }}
          onCancel={() => setConfirming(false)}
        />
      )}
    </header>
  );
}
