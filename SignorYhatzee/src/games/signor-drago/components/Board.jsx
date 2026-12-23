import { memo } from 'react';
import { BOARD_COLS, BOARD_ROWS, BOARD_SIZE } from '../constants';
import { typeOf } from '../constants/cellTypes';
import { buildCellWalls, buildRectSpiral } from '../utils/boardHelpers';

// "thin" = confine tra due caselle consecutive del percorso (poco visibile,
// il corridoio prosegue). "thick" = il vero muro che disegna la spirale.
const WALLS = { thin: '1px solid rgb(148 163 184 / .16)', thick: '2.5px solid #fb923c' };

// Il tabellone non cambia mai: posizioni e bordi si calcolano una volta sola.
const positions = buildRectSpiral(BOARD_ROWS, BOARD_COLS);
const walls = buildCellWalls(BOARD_ROWS, BOARD_COLS, positions);
const LAST = BOARD_SIZE - 1;
const CELL_STYLES = positions.map(({ row, col }, i) => ({
  gridRow: row + 1,
  gridColumn: col + 1,
  ...(i !== LAST && {
    borderTop: WALLS[walls[i].top],
    borderRight: WALLS[walls[i].right],
    borderBottom: WALLS[walls[i].bottom],
    borderLeft: WALLS[walls[i].left],
  }),
}));

function Board({ cells, sober, players, onInspect }) {
  return (
    <div className="drago-grid" style={{ gridTemplate: `repeat(${BOARD_ROWS}, 1fr) / repeat(${BOARD_COLS}, 1fr)` }}>
      {cells.map((cell, i) => {
        const occupants = players.filter((p) => p.position === i);
        return (
          <button
            key={cell.numero}
            className={`drago-cell ${i === LAST ? 'drago-cell--dragon' : ''}`}
            style={CELL_STYLES[i]}
            title={`${cell.numero} · ${cell.nome}`}
            onClick={() => onInspect(cell)}
          >
            <span className="drago-cell-icon">{i === LAST ? '🐉' : typeOf(cell, sober).icon}</span>
            <span className="drago-cell-number">{cell.numero}</span>
            {occupants.length > 0 && (
              <span className="drago-pawns">
                {occupants.map((p) => <span key={p.name} className="drago-pawn" style={{ background: p.color }} title={p.name} />)}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default memo(Board);
