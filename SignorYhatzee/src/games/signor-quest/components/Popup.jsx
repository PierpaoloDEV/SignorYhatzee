import EventModal from '../../../components/EventModal';
import Modal from '../../../components/Modal';
import { LEVELS } from '../constants';
import { LAST_SIPS, WRONG_SIPS } from '../utils/engine';
import PlayerButtons from '../../../components/PlayerButtons';
import QuestCard from './QuestCard';

export default function Popup({ state }) {
  const { game, giveSip, closePopup } = state;
  const popup = game.queue[0];
  const nameOf = (i) => game.players[i].name;

  if (popup.type === 'give') {
    const { name, color } = game.players[popup.from];
    return (
      <Modal color={color} title={popup.win ? `🏆 ${name} vince!` : `🎯 Missione compiuta, ${name}!`}>
        <p className="modal-text">Chi beve? 🍺</p>
        <p className="subtitle quest-left">{popup.left === 1 ? 'Ultimo sorso' : `Restano ${popup.left} sorsi`} da distribuire</p>
        <PlayerButtons players={game.players} except={popup.from} noteOf={(i) => `🍺 ${game.players[i].drunk}`} onPick={giveSip} />
      </Modal>
    );
  }

  if (popup.type === 'caught') {
    const { level } = popup.quest;
    return (
      <EventModal
        icon="🚨"
        label={`${nameOf(popup.by)} aveva ragione: +1 punto`}
        title="Beccato!"
        text={`${nameOf(popup.player)} ${game.sober ? '' : `beve ${level} ${level === 1 ? 'sorso' : 'sorsi'} e `}cambia missione.`}
        color={LEVELS[level].color}
        shake
        onClose={closePopup}
      >
        <QuestCard quest={popup.quest} />
      </EventModal>
    );
  }

  if (popup.type === 'wrong') {
    return (
      <EventModal
        icon="😇"
        label={`${nameOf(popup.player)} non c'entra niente. O almeno così dice`}
        title="Accusa sbagliata"
        text={`${nameOf(popup.by)} ${game.sober ? 'perde 1 punto, se ne ha' : `beve ${WRONG_SIPS} sorso`}.`}
        onClose={closePopup}
      />
    );
  }

  return (
    <EventModal
      icon="🐌"
      title="In fondo alla classifica"
      text={`${popup.players.map(nameOf).join(', ')}: ${LAST_SIPS} sorsi${popup.players.length > 1 ? ' a testa' : ''}!`}
      onClose={closePopup}
    />
  );
}
