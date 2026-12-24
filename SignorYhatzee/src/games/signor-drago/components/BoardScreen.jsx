import { useState } from 'react';
import Die from '../../../components/Die';
import EventModal from '../../../components/EventModal';
import GameHeader from '../../../components/GameHeader';
import InfoButton from '../../../components/InfoButton';
import InfoList from '../../../components/InfoList';
import SipCount from '../../../components/SipCount';
import SipPicker from '../../../components/SipPicker';
import TurnBanner from '../../../components/TurnBanner';
import TurnNote from '../../../components/TurnNote';
import { useSound } from '../../../hooks/useSound';
import { plannedSips } from '../../../utils/sips';
import { useSober } from '../../../utils/sober';
import { cellsFor } from '../constants/cells';
import { EVENT_TITLES, typeOf } from '../constants/cellTypes';
import Board from './Board';

const DRINKS = /\bbev|\bber|sors|shot|brindisi/i;

// drinkers: { players, planned } se è una casella su cui si beve
function CellModal({ cell, saved = [], waitFor, drinkers, onClose }) {
  const type = typeOf(cell, useSober());
  const [sips, setSips] = useState(drinkers?.planned);
  return (
    <EventModal
      icon={type.icon}
      label={`${type.label} · Casella ${cell.numero}`}
      title={EVENT_TITLES[cell.tipo] ?? cell.nome}
      text={cell.testo}
      color={type.color}
      shake={cell.tipo === 'drago' || cell.tipo === 'sfortuna'}
      waitFor={waitFor}
      onClose={() => onClose(sips)}
    >
      {drinkers && !waitFor && <SipPicker players={drinkers.players} sips={sips} onChange={setSips} />}
      {saved.length > 0 && <p className="event-text">🛡️ Squama di Drago: {saved.join(', ')} non {saved.length > 1 ? 'tornano' : 'torna'} indietro!</p>}
    </EventModal>
  );
}

const remaining = (turnsLeft) =>
  turnsLeft === 1 ? 'Vale fino al suo prossimo turno' : `Vale per altri ${turnsLeft - 1} turni`;

export default function BoardScreen({ state, onExit }) {
  const {
    players, currentPlayerIndex, lastRoll, rolling, resolving,
    activeCell, eventModalOpen, rollDice, closeEventModal, resetGame, lastingEffects, saves, drunk, changeSips, can,
  } = state;
  const sober = useSober();
  const cells = cellsFor(sober);
  const [inspectedCell, setInspectedCell] = useState(null);
  const { name, color } = players[currentPlayerIndex];
  useSound(rolling, (on) => on && 'dice');
  useSound(
    eventModalOpen && activeCell ? `${currentPlayerIndex}-${activeCell.numero}` : null,
    (landed) => landed && (typeOf(activeCell, sober).sound ?? 'step'),
  );

  const canClose = can('closeEventModal');
  const { dice = 0, ...certain } = activeCell?.sips ?? {};
  const planned = plannedSips(dice ? { me: Math.ceil((lastRoll ?? 0) * dice) } : certain, players.length, currentPlayerIndex);

  const effects = lastingEffects.map((e) => ({
    key: `${e.player}-${e.cell}`,
    title: `${players[e.player].name} · ${cells[e.cell - 1].nome}`,
    text: cells[e.cell - 1].testo,
    note: remaining(e.turnsLeft),
    color: players[e.player].color,
  }));

  return (
    <div className="app app--wide drago-screen">
      <GameHeader game="drago" onBack={onExit} onNewGame={resetGame}>
        <InfoButton icon="📜" title="Effetti attivi" count={effects.length}>
          {effects.length > 0 ? <InfoList items={effects} /> : <p className="subtitle">Nessun effetto attivo.</p>}
        </InfoButton>
      </GameHeader>

      <main className="app-main">
        <TurnBanner name={name} color={color} />
        <TurnNote who={name} />
        <Board cells={cells} sober={sober} players={players} onInspect={setInspectedCell} />
        <div className="roll-row">
          <Die value={lastRoll} rolling={rolling} color={color} />
          <button className="btn btn-primary" onClick={rollDice} disabled={resolving || eventModalOpen || !can('rollDice')}>
            {rolling ? '⏳ Lancio...' : '🎲 Tira il dado'}
          </button>
        </div>
        <SipCount players={players} drunk={drunk} canChange={(i) => can('changeSips', i)} onChange={changeSips} />
      </main>

      {eventModalOpen && activeCell
        ? <CellModal key={activeCell.numero} cell={activeCell} saved={saves.map((i) => players[i].name)} waitFor={canClose ? null : name} drinkers={!sober && DRINKS.test(activeCell.testo) ? { players, planned } : null} onClose={closeEventModal} />
        : inspectedCell && <CellModal cell={inspectedCell} onClose={() => setInspectedCell(null)} />}
    </div>
  );
}
