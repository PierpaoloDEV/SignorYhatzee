import EventModal from '../../../components/EventModal';
import Modal from '../../../components/Modal';
import { DEATHS, disasterOf } from '../constants';
import { DEATH_SIPS, deadStrays, isAlive, ownersOf, pigOf } from '../utils/engine';
import Pig from './Pig';

const names = (game, indexes) => indexes.map((i) => game.players[i].name).join(', ');

function DeathPopup({ game, pig, waitFor, onClose }) {
  const { name, color } = pigOf(game, pig);
  const { motion, weapon, remains, title, text } = DEATHS[game.pigs[pig].death];
  const owners = ownersOf(game, pig);
  const many = owners.length > 1;

  return (
    <Modal
      className="modal--event"
      color="var(--red)"
      onClose={waitFor ? undefined : onClose}
      actions={waitFor
        ? <p className="hint">⏳ Continua <b>{waitFor}</b></p>
        : <button className="btn btn-primary btn-block" onClick={onClose}>Addio, {name}</button>}
    >
      <div className="death-stage" style={{ '--pig-color': color }} aria-hidden="true">
        <span className="death-pig"><Pig skin={game.pigs[pig].skin} /></span>
        <span className="death-splat" />
        <span className={`death-weapon death-weapon--${motion}`}>{weapon}</span>
        <span className="death-boom">💥</span>
        <span className="death-remains">{remains}</span>
      </div>
      <h2 className="event-title">{title}</h2>
      <p className="event-text"><b>{name}</b> {text}.</p>
      <p className="event-text">
        {owners.length > 0 && <>💀 <b>{names(game, owners)}</b> {many ? 'perdono' : 'perde'}{!game.sober && ` e ${many ? 'bevono' : 'beve'} ${DEATH_SIPS} sorsi`}</>}
        {owners.length === 0 && (game.sober ? '🐗 Era un randagio: non lo piange nessuno.' : '🐗 Era un randagio: si beve in suo onore.')}
      </p>
    </Modal>
  );
}

// Il brindisi per i randagi morti in questo giro
const honorText = (game) => {
  const strays = deadStrays(game).map((pig) => pigOf(game, pig).name);
  return strays.length > 0 && !game.sober ? `🐗 1 sorso a testa in onore di ${strays.join(', ')}.` : '';
};

const SipList = ({ game, sips }) => (
  <div className="sip-list">
    {Object.entries(sips).map(([i, count]) => (
      <span key={i} className="sip">{game.players[i].name} <b>{count}</b></span>
    ))}
  </div>
);

function DisasterPopup({ game, popup, waitFor, onClose }) {
  const { icon, title, text } = disasterOf(popup.kind, game.sober);
  const nameOf = (list) => list.map((l) => pigOf(game, l.pig).name).join(', ');
  const pigs = (type) => nameOf(game.log.filter((l) => l.type === type));
  const rose = nameOf(game.log.filter((l) => l.rose));

  return (
    <EventModal
      icon={icon}
      label="Catastrofe"
      title={title}
      text={text}
      color="var(--red)"
      shake
      waitFor={waitFor}
      onClose={onClose}
    >
      {rose && <p className="event-text">🐖 Di nuovo in gara: {rose}</p>}
      {popup.kind === 'swap' && (
        <div className="sip-list">
          {game.players.map((p) => isAlive(game.pigs[p.pig]) && <span key={p.name} className="sip">{p.name} → <b>{pigOf(game, p.pig).name}</b></span>)}
        </div>
      )}
      {pigs('zombie') && <p className="event-text">🧟 {pigs('zombie')}</p>}
      {pigs('death') && <p className="event-text">💀 {pigs('death')}</p>}
      {honorText(game) && <p className="event-text">{honorText(game)}</p>}
      {pigs('mutant') && <p className="event-text">☢️ {pigs('mutant')}</p>}
      {!game.sober && <SipList game={game} sips={popup.sips} />}
    </EventModal>
  );
}

function GivePopup({ game, popup, waiting, onGive }) {
  const { from, left, win } = popup;
  return (
    <Modal title={win ? `🏆 ${game.players[from].name} ha vinto!` : `👉 ${game.players[from].name} fa bere`}>
      <p className="subtitle give-intro">Chi beve? Sorsi da assegnare: <b>{left}</b></p>
      {waiting && <p className="hint">⏳ Sceglie <b>{game.players[from].name}</b></p>}
      {!waiting && <div className="give-grid">
        {game.players.map((p, i) => i !== from && (
          <button key={p.name} className="btn btn-outline" onClick={() => onGive(i)}>{p.name}</button>
        ))}
      </div>}
    </Modal>
  );
}

// La prima finestra in coda
export default function Popup({ state }) {
  const { game, host, closePopup, giveSip, can } = state;
  const popup = game.queue[0];
  const waitFor = can('closePopup') ? null : host;

  if (popup.type === 'death') return <DeathPopup key={popup.pig} game={game} pig={popup.pig} waitFor={waitFor} onClose={closePopup} />;
  if (popup.type === 'give') return <GivePopup game={game} popup={popup} waiting={!can('giveSip')} onGive={giveSip} />;
  if (popup.type === 'disaster') return <DisasterPopup game={game} popup={popup} waitFor={waitFor} onClose={closePopup} />;
  if (popup.type === 'reborn') {
    const { name } = pigOf(game, popup.pig);
    return (
      <EventModal
        icon="👻"
        label="Reincarnazione"
        title={`${game.players[popup.player].name} torna in gara!`}
        text={`Lo spirito del suo vecchio maiale è entrato in ${name}, che era un randagio. Ora corre per ${game.players[popup.player].name}.`}
        waitFor={waitFor}
        onClose={closePopup}
      />
    );
  }
  if (popup.type === 'strayWin') {
    return (
      <EventModal
        icon="🐗"
        label="Randagio"
        title={`Vince ${game.winners.map((w) => pigOf(game, w).name).join(' e ')}!`}
        text={`Non lo aveva scelto nessuno: ${game.sober ? 'avete perso tutti' : 'bevono tutti 1 sorso'}.`}
        waitFor={waitFor}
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
      waitFor={waitFor}
      onClose={closePopup}
    >
      <SipList game={game} sips={popup.sips} />
    </EventModal>
  );
}
