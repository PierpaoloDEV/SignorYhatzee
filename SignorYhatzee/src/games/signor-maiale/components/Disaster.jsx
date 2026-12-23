import { DISASTERS } from '../constants';

const SCENES = {
  nuke: (
    <>
      <span className="disaster-bomb">💣</span>
      <span className="disaster-cloud">🍄</span>
      <span className="disaster-flash" />
    </>
  ),
  tsunami: <span className="disaster-wave">🌊🍺🌊🐖🌊🍺🌊</span>,
};

export default function Disaster({ kind }) {
  const { icon, title } = DISASTERS[kind];
  return (
    <div className={`disaster disaster--${kind}`} role="alert">
      {SCENES[kind] ?? <span className="disaster-icon">{icon}</span>}
      <strong className="disaster-title">{title}</strong>
    </div>
  );
}
