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
  // Il gioco delle tre carte, coi cappelli
  swap: <span className="disaster-hats"><i>🐖</i><b>🎩</b><b>🎩</b><b>🎩</b></span>,
  // L'orologio torna indietro, il fulmine lo colpisce e l'auto parte lasciando le scie di fuoco
  rewind: (
    <>
      <span className="disaster-clock"><i /><i /></span>
      <span className="disaster-bolt">⚡</span>
      <span className="disaster-tracks">🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥</span>
      <span className="disaster-car">🚗</span>
      <span className="disaster-counter"><b>−1 giro</b><b>−2 giri</b><b>−3 giri</b></span>
      <span className="disaster-flash" />
    </>
  ),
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
