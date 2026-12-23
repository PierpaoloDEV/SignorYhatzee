import { useState } from 'react';
import { useOnline } from '../online/context';
import { getGame } from '../games/catalog';
import ConfirmModal from './ConfirmModal';

// Barra in alto uguale in tutti i giochi: indietro, titolo, pulsanti extra
// (children) e, a partita in corso, nuova partita.
export default function GameHeader({ game, onBack, backLabel = 'Altri giochi', onNewGame, children }) {
  const [confirming, setConfirming] = useState(false);
  const net = useOnline();
  const { emoji, name } = getGame(game);
  // Signor Quest online sta sopra al resto: da lì si torna al gioco o alla stanza
  const inRoom = net && game !== 'quest';
  const label = inRoom ? 'Stanza' : net ? 'Indietro' : backLabel;

  return (
    <header className="game-header">
      <button className="icon-btn" onClick={onBack} aria-label={label} title={label}>{inRoom ? '🌐' : '←'}</button>
      <h1 className="title">{emoji} <span className="title-text">{name}</span></h1>
      {children}
      {onNewGame && (!net || net.isHost) && (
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
