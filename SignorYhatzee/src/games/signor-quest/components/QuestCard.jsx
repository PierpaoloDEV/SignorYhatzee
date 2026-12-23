import { useSober } from '../../../utils/sober';
import { LEVELS } from '../constants';

const worth = (n, sober) => `${n} ${sober ? (n === 1 ? 'punto' : 'punti') : (n === 1 ? 'sorso' : 'sorsi')}`;

export default function QuestCard({ quest, isNew }) {
  const sober = useSober();
  const { icon, name, color } = LEVELS[quest.level];
  return (
    <div className="quest-card" style={{ '--quest-color': color }}>
      <span className="quest-level">{isNew && '✨ Nuova · '}{icon} {name} · vale {worth(quest.level, sober)}</span>
      <p className="quest-text">{quest.text}</p>
    </div>
  );
}
