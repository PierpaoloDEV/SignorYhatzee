import { memo, useRef, useState } from 'react';
import ConfirmModal from '../../../components/ConfirmModal';
import EventModal from '../../../components/EventModal';
import GameHeader from '../../../components/GameHeader';
import SipCount from '../../../components/SipCount';
import SipPicker from '../../../components/SipPicker';
import TurnBanner from '../../../components/TurnBanner';
import TurnNote from '../../../components/TurnNote';
import { useSound } from '../../../hooks/useSound';
import { plannedSips } from '../../../utils/sips';
import { useSober } from '../../../utils/sober';
import { CARDS_BEFORE } from '../hooks/useWheelGame';
import { RARITIES, optionsFor } from '../options';
import { SPIN_STYLE, tickTimes } from '../spin';
import RulesInfo from './RulesInfo';

const SWIPE_PX = 30;

const JINGLE = ['legendary', 'special'];

// La carta vinta ne ha sempre lo stesso numero dopo di sé. wonClass: come si illumina
const Strip = memo(function Strip({ items, wonClass }) {
  return items.map((card, i) => {
    const covered = card.rarity === 'special';
    return (
      <div key={i} className={`wheel-card ${i === items.length - CARDS_BEFORE ? wonClass : ''}`} style={{ '--card-color': card.color }}>
        <span className="wheel-card-icon">{covered ? '★' : card.icon}</span>
        <span className="wheel-card-label">{covered ? 'Speciale' : card.label}</span>
      </div>
    );
  });
});

// Cosa può uscire dalla cassa e quanto spesso
function Odds() {
  const options = optionsFor(useSober());
  return (
    <ul className="wheel-odds">
      {Object.entries(RARITIES).map(([rarity, { name, color }]) => (
        <li key={rarity} style={{ '--card-color': color }}>
          {name} <b>{Math.round((options.filter((o) => o.rarity === rarity).length / options.length) * 100)}%</b>
        </li>
      ))}
    </ul>
  );
}

function ResultModal({ result, players, current, waitFor, onClose }) {
  const sober = useSober();
  const [sips, setSips] = useState(() => plannedSips(result.sips, players.length, current));
  const [rule, setRule] = useState('');
  const isRule = result.type === 'customRule';
  const customRule = rule.trim();

  return (
    <EventModal
      icon={result.icon}
      label={RARITIES[result.rarity]?.name}
      title={result.label}
      text={result.text}
      color={result.color}
      closeLabel={isRule ? (customRule ? 'Salva e continua' : 'Salta') : 'Continua'}
      waitFor={waitFor}
      onClose={() => onClose({ ...(customRule && { customRule }), ...(!sober && { sips }) })}
    >
      {/* Con le carte che durano si beve dopo: ci pensa il conto sotto alla ruota */}
      {!sober && !waitFor && !result.type && <SipPicker players={players} sips={sips} onChange={setSips} />}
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
    spinWheel, closeEventModal, resetGame, drunk, changeSips, can, online,
  } = state;
  const { name, color } = players[currentPlayerIndex];
  const swipeStart = useRef(null);
  const [leaving, setLeaving] = useState(false);
  useSound(rotation, (to, from) => spinning && tickTimes(from, to).map((at) => ['tick', at]));
  useSound(eventModalOpen, (open) => open && (JINGLE.includes(activeResult?.rarity) ? 'yahtzee' : 'ding'));
  const wonClass = (spinning && 'wheel-card--landing') || (eventModalOpen && 'wheel-card--won') || '';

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
          style={SPIN_STYLE}
          onPointerDown={(e) => { swipeStart.current = e.clientX; }}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => { swipeStart.current = null; }}
        >
          <div
            className={`wheel-strip ${spinning ? 'wheel-strip--spinning' : ''}`}
            style={{ transform: `translateX(-${rotation}px)` }}
          >
            <Strip items={stripItems} wonClass={wonClass} />
          </div>
        </div>

        <button className="btn btn-primary" onClick={spinWheel} disabled={eventModalOpen || spinning || !can('spinWheel')}>
          {spinning ? '🔓 Si apre…' : '🔑 Apri la cassa'}
        </button>
        <SipCount players={players} drunk={drunk} canChange={(i) => can('changeSips', i)} onChange={changeSips} />
        <Odds />
      </main>

      {eventModalOpen && activeResult && <ResultModal result={activeResult} players={players} current={currentPlayerIndex} waitFor={can('closeEventModal') ? null : name} onClose={closeEventModal} />}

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
