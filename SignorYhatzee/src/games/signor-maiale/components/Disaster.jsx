import { disasterOf } from '../constants';

const SCENES = {
  nuke: (
    <>
      <span className="disaster-bomb">💣</span>
      <span className="disaster-cloud">🍄</span>
      <span className="disaster-flash" />
    </>
  ),
  meteor: (
    <>
      <span className="disaster-meteor">☄️</span>
      <span className="disaster-flash" />
    </>
  ),
  wolves: <span className="disaster-pack">🐺🐺🐺🐺</span>,
  dragon: <span className="disaster-dragon">🐉<i>🔥</i><i>🔥</i><i>🔥</i></span>,
  snap: (
    <>
      <span className="disaster-icon">🧤</span>
      <span className="disaster-flash" />
    </>
  ),
  tornado: <span className="disaster-icon">🌪️<i>🐖</i><i>🐖</i><i>🐖</i></span>,
  blackhole: <span className="disaster-hole"><i>🐖</i><i>🐖</i><i>🐖</i></span>,
  tsunami: <span className="disaster-wave">🌊🍺🌊🐖🌊🍺🌊</span>,
};
const SOBER_SCENES = { tsunami: <span className="disaster-wave">🌊🌊🌊🐖🌊🌊🌊</span> };

export default function Disaster({ kind, sober }) {
  const { icon, title } = disasterOf(kind, sober);
  return (
    <div className={`disaster disaster--${kind}`} role="alert">
      {(sober && SOBER_SCENES[kind]) || SCENES[kind] || <span className="disaster-icon">{icon}</span>}
      <strong className="disaster-title">{title}</strong>
    </div>
  );
}
