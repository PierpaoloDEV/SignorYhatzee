import EventModal from '../../../components/EventModal';
import Modal from '../../../components/Modal';
import { DEATHS, PIGS } from '../constants';
import { DEATH_SIPS, ownersOf } from '../utils/engine';

const names = (game, indexes) => indexes.map((i) => game.players[i].name).join(', ');

function DeathPopup({ game, pig, onClose }) {
  const { name, color } = PIGS[pig];
  const { motion, weapon, remains, title, text } = DEATHS[game.pigs[pig].death];
  const owners = ownersOf(game, pig);

  return (
    <Modal
      className="modal--event"
      color="var(--red)"
      onClose={onClose}
      actions={<button className="btn btn-primary btn-block" onClick={onClose}>Addio, {name}</button>}
    >
      <div className="death-stage" style={{ '--pig-color': color }} aria-hidden="true">
        <span className="death-pig">🐖</span>
        <span className="death-splat" />
        <span className={`death-weapon death-weapon--${motion}`}>{weapon}</span>
        <span className="death-boom">💥</span>
        <span className="death-remains">{remains}</span>
      </div>
      <h2 className="event-title">{title}</h2>
      <p className="event-text"><b>{name}</b> {text}.</p>
      <p className="event-text">
        {owners.length > 0
          ? <>💀 <b>{names(game, owners)}</b> {owners.length > 1 ? 'perdono e bevono' : 'perde e beve'} {DEATH_SIPS} sorsi</>
          : 'Era un randagio: nessuno lo piange.'}
      </p>
    </Modal>
  );
}

function GivePopup({ game, popup, onGive }) {
  const { from, left, win } = popup;
  return (
    <Modal title={win ? `🏆 ${game.players[from].name} ha vinto!` : `👉 ${game.players[from].name} fa bere`}>
      <p className="subtitle give-intro">Chi beve? Sorsi da assegnare: <b>{left}</b></p>
      <div className="give-grid">
        {game.players.map((p, i) => i !== from && (
          <button key={p.name} className="btn btn-outline" onClick={() => onGive(i)}>{p.name}</button>
        ))}
      </div>
    </Modal>
  );
}

// La prima finestra in coda
export default function Popup({ state }) {
  const { game, closePopup, giveSip } = state;
  const popup = game.queue[0];

  if (popup.type === 'death') return <DeathPopup key={popup.pig} game={game} pig={popup.pig} onClose={closePopup} />;
  if (popup.type === 'give') return <GivePopup game={game} popup={popup} onGive={giveSip} />;
  if (popup.type === 'strayWin') {
    return (
      <EventModal
        icon="🐗"
        label="Randagio"
        title={`Vince ${game.winners.map((w) => PIGS[w].name).join(' e ')}!`}
        text="Non lo aveva scelto nessuno: bevono tutti 1 sorso."
        onClose={closePopup}
      />
    );
  }
  return (
    <EventModal
      icon="🍺"
      label={`Giro ${game.round}`}
      title="Si beve!"
      text={popup.stray ? 'Un randagio ha fatto bere tutti.' : ''}
      onClose={closePopup}
    >
      <div className="sip-list">
        {Object.entries(popup.sips).map(([i, sips]) => (
          <span key={i} className="sip">{game.players[i].name} <b>{sips}</b></span>
        ))}
      </div>
    </EventModal>
  );
}
