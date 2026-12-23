import { memo, useRef, useState } from 'react';
import ConfirmModal from '../../../components/ConfirmModal';
import EventModal from '../../../components/EventModal';
import GameHeader from '../../../components/GameHeader';
import TurnBanner from '../../../components/TurnBanner';
import TurnNote from '../../../components/TurnNote';
import { useSound } from '../../../hooks/useSound';
import RulesInfo from './RulesInfo';

const SWIPE_PX = 30;

const Strip = memo(function Strip({ items }) {
  return items.map((card, i) => (
    <div key={i} className="wheel-card" style={{ '--card-color': card.color }}>
      <span className="wheel-card-icon">{card.icon}</span>
      <span className="wheel-card-label">{card.label}</span>
    </div>
  ));
});

function ResultModal({ result, waitFor, onClose }) {
  const [rule, setRule] = useState('');
  const isRule = result.type === 'customRule';
  const customRule = rule.trim();

  return (
    <EventModal
      icon={result.icon}
      title={result.label}
      text={result.text}
      color={result.color}
      closeLabel={isRule ? (customRule ? 'Salva e continua' : 'Salta') : 'Continua'}
      waitFor={waitFor}
      onClose={() => onClose(customRule ? { customRule } : null)}
    >
      {isRule && !waitFor && (
        <textarea
          className="text-input"
          rows={3}
          value={rule}
          onChange={(e) => setRule(e.target.value)}
          placeholder="Scrivi qui la tua nuova regola..."
          autoFocus
        />
      )}
    </EventModal>
  );
}

export default function WheelScreen({ state, onExit }) {
  const {
    players, currentPlayerIndex, spinning, rotation, activeResult, eventModalOpen, stripItems,
    spinWheel, closeEventModal, resetGame, can, online,
  } = state;
  const { name, color } = players[currentPlayerIndex];
  const swipeStart = useRef(null);
  const [leaving, setLeaving] = useState(false);
  useSound(spinning, (on) => on && 'wheel');
  useSound(eventModalOpen, (open) => open && 'ding');

  const handlePointerUp = (e) => {
    if (swipeStart.current !== null && Math.abs(e.clientX - swipeStart.current) > SWIPE_PX) spinWheel();
    swipeStart.current = null;
  };

  return (
    <div className="app app--wide">
      <GameHeader game="wheel" onBack={online ? onExit : () => setLeaving(true)} onNewGame={resetGame}>
        <RulesInfo state={state} />
      </GameHeader>

      <main className="app-main">
        <TurnBanner name={name} color={color} />
        <TurnNote who={name} />

        <div
          className="wheel-window"
          onPointerDown={(e) => { swipeStart.current = e.clientX; }}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => { swipeStart.current = null; }}
        >
          <div
            className={`wheel-strip ${spinning ? 'wheel-strip--spinning' : ''}`}
            style={{ transform: `translateX(-${rotation}px)` }}
          >
            <Strip items={stripItems} />
          </div>
        </div>

        <button className="btn btn-primary" onClick={spinWheel} disabled={eventModalOpen || spinning || !can('spinWheel')}>
          {spinning ? '⏳ Gira...' : '🎡 Gira la ruota'}
        </button>
      </main>

      {eventModalOpen && activeResult && <ResultModal result={activeResult} waitFor={can('closeEventModal') ? null : name} onClose={closeEventModal} />}

      {leaving && (
        <ConfirmModal
          title="Uscire dal gioco?"
          text="La partita resta salvata: potrai riprenderla dalla home."
          confirmLabel="Esci"
          onConfirm={onExit}
          onCancel={() => setLeaving(false)}
        />
      )}
    </div>
  );
}
