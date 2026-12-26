// I pezzi, disegnati in un quadrato di 40. Quelli della dama sono tappi di bottiglia.
const TEETH = 21;
const CAP = Array.from({ length: TEETH * 2 }, (_, i) => {
  const angle = (Math.PI * i) / TEETH;
  const radius = i % 2 ? 15.4 : 17.6;
  return `${(20 + radius * Math.cos(angle)).toFixed(1)},${(20 + radius * Math.sin(angle)).toFixed(1)}`;
}).join(' ');

const Base = () => <path d="M9 36.5v-2.5c0-1.5 1-2.5 2.5-2.5h17c1.5 0 2.5 1 2.5 2.5v2.5z" />;
const Cap = ({ children }) => (
  <>
    <polygon points={CAP} />
    <circle cx="20" cy="20" r="12" className="piece-inner" />
    {children}
  </>
);

const SHAPES = {
  P: <><path d="M17 17.5c-.5 6-4 8.5-5 14h16c-1-5.5-4.5-8-5-14z" /><circle cx="20" cy="13.5" r="5.5" /><Base /></>,
  R: <><path d="M13.5 31.5l1.5-13-3-3.5V7h4v3h2.5V7h3v3H24V7h4v8l-3 3.5 1.5 13z" /><path className="piece-line" d="M15 18.5h10" /><Base /></>,
  N: <><path d="M12.5 31.5c-.5-7 6.5-9 7-14-2.5 2-5 2-7 4-1.5 1.5-4 .5-4-2 0-3 3-5 4.5-8.5 1-2.5 3-3.5 5-4L19 3.5l3.5 3.5c7.5 2.5 9.5 12 7 24.5z" /><circle cx="17" cy="12.5" r="1.3" className="piece-mark" /><path className="piece-line" d="M24 11c3 4.5 3.5 10 2.5 16" /><Base /></>,
  B: <><circle cx="20" cy="5.5" r="2.5" /><path d="M20 8c5 4 7.5 7.5 7.5 12 0 3.5-2 5.5-4 6.5l1.5 5H15l1.5-5c-2-1-4-3-4-6.5 0-4.5 2.5-8 7.5-12z" /><path className="piece-line" d="M22.5 12.5l-4.5 7M16.5 26.5h7" /><Base /></>,
  Q: <><path d="M12.5 31.5L7.5 13l6.5 7 1.5-11 4.5 10 4.5-10L26 20l6.5-7-5 18.5z" />{[[7.5, 12], [15.5, 8], [24.5, 8], [32.5, 12]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2" />)}<path className="piece-line" d="M13 27.5c4-1.5 10-1.5 14 0" /><Base /></>,
  K: <><path d="M20 2.5v9M16.5 6h7" className="piece-cross" /><path d="M20 14c2-4 12-4.5 12 2.5 0 6-5 8.5-5.5 15h-13C13 25 8 22.5 8 16.5 8 9.5 18 10 20 14z" /><path className="piece-line" d="M20 14v8M13.5 27.5c4-1.5 9-1.5 13 0" /><Base /></>,
  M: <Cap><path className="piece-line" d="M20 13l2 4.5 5 .5-3.7 3.3 1 4.9L20 23.7l-4.3 2.5 1-4.9L13 18l5-.5z" /></Cap>,
  D: <Cap><path className="piece-crown" d="M11.5 26.5L10 14.5l5.5 4.5L20 12l4.5 7 5.5-4.5-1.5 12z" /></Cap>,
};

export default function Piece({ piece }) {
  return <svg className={`piece piece--${piece[0]}`} viewBox="0 0 40 40" aria-hidden="true">{SHAPES[piece[1]]}</svg>;
}
