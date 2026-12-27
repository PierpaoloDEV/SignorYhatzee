import { memo, useEffect, useEffectEvent, useRef } from 'react';
import { BOARD_SIZE } from '../constants';
import { typeOf } from '../constants/cellTypes';
import { CELL_POINTS, MAP_HEIGHT, MAP_WIDTH } from '../utils/dragonPath';
import DragonArt from './DragonArt';

const LAST = BOARD_SIZE - 1;
const SCALE = 'M-15-13C-8-18 8-18 15-13 17 2 12 13 0 18-12 13-17 2-15-13z';
const FLAMES = 'M-19 8C-24-6-18-14-19-24c6 3 8 7 9 11C-9-20-4-24-2-32c6 6 7 12 7 18 3-3 5-7 5-13 7 6 9 12 7 19 2-1 3-3 4-6 4 8 2 16-2 22z';

function Cell({ cell, index, sober, onInspect }) {
  const { x, y, size } = CELL_POINTS[index];
  const { icon, color } = typeOf(cell, sober);
  const open = () => onInspect(cell);
  return (
    <g
      className="drago-cell"
      role="button"
      tabIndex={0}
      aria-label={`${cell.numero} · ${cell.nome}`}
      transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}
      onClick={open}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }}
    >
      {index === LAST ? (
        <>
          <rect x="-82" y="-60" width="140" height="106" fill="transparent" />
          <rect x="-34" y="61" width="68" height="28" rx="14" fill="#fbbf24" stroke="#78350f" strokeWidth="2.5" />
          <text className="drago-cell-goal" y="76">{cell.numero} {icon}</text>
        </>
      ) : (
        <g transform={`scale(${(size * 1.38).toFixed(2)})`}>
          {cell.tipo === 'drago' && <path d={FLAMES} fill="#f97316" stroke="#7c2d12" strokeWidth="1.5" strokeLinejoin="round" />}
          <path d={SCALE} transform="translate(0 2)" fill="#052e16" />
          <path d={SCALE} fill={color} stroke="#fff" strokeOpacity=".6" strokeWidth="1.5" />
          <text className="drago-cell-icon" y="-4.5">{icon}</text>
          <text className="drago-cell-number" y="9.5">{cell.numero}</text>
        </g>
      )}
    </g>
  );
}

const Cells = memo(({ cells, sober, onInspect }) => cells.map((cell, i) => (
  <Cell key={cell.numero} cell={cell} index={i} sober={sober} onInspect={onInspect} />
)));

// Chi sta sulla stessa casella si mette in fila, a due a due file se sono tanti
function pawnPlace(at, i) {
  const mates = at.flatMap((p, k) => (p === at[i] ? [k] : []));
  const k = mates.indexOf(i);
  const row = Math.floor(k / 5);
  const inRow = Math.min(5, mates.length - row * 5);
  const { x, y } = CELL_POINTS[at[i]];
  return { x: x + ((k % 5) - (inRow - 1) / 2) * 13, y: y - 1 - row * 15 };
}

function Pawn({ player, place, active }) {
  return (
    <g className={`drago-pawn ${active ? 'drago-pawn--active' : ''}`} style={{ transform: `translate(${place.x}px, ${place.y}px)` }}>
      <g>
        <path d="M0-26a7.5 7.5 0 0 1 4.8 13.2C9-10 11.5-3 11.5 4h-23C-11.5-3-9-10-4.8-12.8A7.5 7.5 0 0 1 0-26z" fill={player.color} stroke="#fff" strokeWidth="2.2" />
        <circle cx="-2.4" cy="-20" r="2" fill="#fff" opacity=".7" />
      </g>
    </g>
  );
}

/**
 * Il drago visto a pezzi: la mappa è lunga e segue la pedina di chi gioca.
 * at: su che casella si vede ogni pedina. Si può scorrere col dito per
 * guardare avanti, e si torna sulla pedina quando si muove o si tira (rolling).
 */
export default function Board({ cells, sober, players, at, current, rolling, onInspect }) {
  const scroller = useRef(null);
  const spot = at[current];
  const look = useEffectEvent((behavior) => {
    const { clientWidth, clientHeight } = scroller.current;
    const top = CELL_POINTS[spot].y * (clientWidth / MAP_WIDTH) - clientHeight * 0.58;
    scroller.current.scrollTo?.({ top, behavior });
  });
  const seen = useRef(false);
  useEffect(() => {
    look(seen.current ? 'smooth' : 'auto');
    seen.current = true;
  }, [spot, current, rolling]);
  useEffect(() => {
    const recenter = () => look('auto');
    window.addEventListener('resize', recenter);
    return () => window.removeEventListener('resize', recenter);
  }, []);

  return (
    <div className="drago-map">
      <div className="drago-scroll" ref={scroller}>
        <svg viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}>
          <DragonArt sober={sober} />
          <Cells cells={cells} sober={sober} onInspect={onInspect} />
          {/* La pedina di chi gioca sta davanti alle altre */}
          {players.map((p, i) => i !== current && <Pawn key={p.name} player={p} place={pawnPlace(at, i)} />)}
          <Pawn key={players[current].name} player={players[current]} place={pawnPlace(at, current)} active />
        </svg>
      </div>
      <div className="drago-race" aria-hidden="true">
        {players.map((p, i) => <i key={p.name} className={i === current ? 'drago-race--active' : ''} style={{ background: p.color, bottom: `${(at[i] / LAST) * 100}%` }} />)}
      </div>
    </div>
  );
}
