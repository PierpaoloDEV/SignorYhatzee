import EventModal from '../../../components/EventModal';
import Modal from '../../../components/Modal';
import { DEATHS, DISASTERS } from '../constants';
import { DEATH_SIPS, deadStrays, ownersOf, pigOf } from '../utils/engine';

const names = (game, indexes) => indexes.map((i) => game.players[i].name).join(', ');

function DeathPopup({ game, pig, onClose }) {
  const { name, color } = pigOf(game, pig);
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
          : '🐗 Era un randagio: si beve in suo onore.'}
      </p>
    </Modal>
  );
}

// Il brindisi per i randagi morti in questo giro
const honorText = (game) => {
  const strays = deadStrays(game).map((pig) => pigOf(game, pig).name);
  return strays.length > 0 ? `🐗 1 sorso a testa in onore di ${strays.join(', ')}.` : '';
};

const SipList = ({ game, sips }) => (
  <div className="sip-list">
    {Object.entries(sips).map(([i, count]) => (
      <span key={i} className="sip">{game.players[i].name} <b>{count}</b></span>
    ))}
  </div>
);

function DisasterPopup({ game, popup, onClose }) {
  const { icon, title, text } = DISASTERS[popup.kind];
  const pigs = (type) => game.log.filter((l) => l.type === type).map((l) => pigOf(game, l.pig).name).join(', ');

  return (
    <EventModal
      icon={icon}
      label="Catastrofe"
      title={title}
      text={text}
      color="var(--red)"
      shake
      onClose={onClose}
    >
      {pigs('zombie') && <p className="event-text">🧟 {pigs('zombie')}</p>}
      {pigs('death') && <p className="event-text">💀 {pigs('death')}</p>}
      {honorText(game) && <p className="event-text">{honorText(game)}</p>}
      {pigs('mutant') && <p className="event-text">☢️ {pigs('mutant')}</p>}
      <SipList game={game} sips={popup.sips} />
    </EventModal>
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
  if (popup.type === 'disaster') return <DisasterPopup game={game} popup={popup} onClose={closePopup} />;
  if (popup.type === 'strayWin') {
    return (
      <EventModal
        icon="🐗"
        label="Randagio"
        title={`Vince ${game.winners.map((w) => pigOf(game, w).name).join(' e ')}!`}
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
      text={honorText(game)}
      onClose={closePopup}
    >
      <SipList game={game} sips={popup.sips} />
    </EventModal>
  );
}
