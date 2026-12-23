import { memo } from "react";
import { BASE, COLORS, COLOR_HEX, FINISH, LANE_START, SAFE_CELLS, ENTRY_CELL } from "../utils/engine";

const SIZE = 15;
const TAP_RADIUS = 36; // px

// Le 52 caselle del giro esterno [riga, colonna], in senso orario dall'ingresso del Rosso.
const TRACK = [
  [6,1],[6,2],[6,3],[6,4],[6,5],
  [5,6],[4,6],[3,6],[2,6],[1,6],[0,6],
  [0,7],
  [0,8],[1,8],[2,8],[3,8],[4,8],[5,8],
  [6,9],[6,10],[6,11],[6,12],[6,13],[6,14],
  [7,14],
  [8,14],[8,13],[8,12],[8,11],[8,10],[8,9],
  [9,8],[10,8],[11,8],[12,8],[13,8],[14,8],
  [14,7],
  [14,6],[13,6],[12,6],[11,6],[10,6],[9,6],
  [8,5],[8,4],[8,3],[8,2],[8,1],[8,0],
  [7,0],
  [6,0],
];

const CENTER = [7, 7];

// base: angolo 6×6; slots: posti in casa; lane: corridoio finale, dall'ingresso al centro
const AREAS = {
  red:    { base: [0, 0], slots: [[2,2],[2,3],[3,2],[3,3]],             lane: [[7,1],[7,2],[7,3],[7,4],[7,5]],      center: [6, 6] },
  blue:   { base: [0, 9], slots: [[2,11],[2,12],[3,11],[3,12]],         lane: [[1,7],[2,7],[3,7],[4,7],[5,7]],      center: [6, 8] },
  yellow: { base: [9, 9], slots: [[11,11],[11,12],[12,11],[12,12]],     lane: [[7,13],[7,12],[7,11],[7,10],[7,9]],  center: [8, 8] },
  green:  { base: [9, 0], slots: [[11,2],[11,3],[12,2],[12,3]],         lane: [[13,7],[12,7],[11,7],[10,7],[9,7]],  center: [8, 6] },
};

const keyOf = ([r, c]) => `${r}-${c}`;

// Il tabellone vuoto non cambia mai: aspetto di ogni casella calcolato una volta.
const CELLS = (() => {
  const looks = {};
  const paint = (coords, type, color, icon) => { looks[keyOf(coords)] = { type, color: COLOR_HEX[color], icon }; };

  for (const color of COLORS) {
    const { base: [r0, c0], lane, center } = AREAS[color];
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        const inner = r > 0 && r < 5 && c > 0 && c < 5;
        paint([r0 + r, c0 + c], inner ? "house" : "base", color);
      }
    }
    lane.forEach((coords) => paint(coords, "lane", color));
    paint(center, "center", color);
  }
  TRACK.forEach((coords, i) => {
    const color = COLORS.find((c) => ENTRY_CELL[c] === i);
    const safe = SAFE_CELLS.has(i);
    paint(coords, color ? "entry" : safe ? "safe" : "track", color, safe ? "⭐" : null);
  });
  paint(CENTER, "finish", null, "🏁");

  return Array.from({ length: SIZE * SIZE }, (_, i) => {
    const key = keyOf([Math.floor(i / SIZE), i % SIZE]);
    return { key, type: "center", ...looks[key] };
  });
})();

function coordsOf(token, index) {
  if (token.pos === BASE) return AREAS[token.color].slots[index];
  if (token.pos === FINISH) return CENTER;
  if (token.pos >= LANE_START) return AREAS[token.color].lane[token.pos - LANE_START];
  return TRACK[token.pos];
}

function Board({ tokens, selectableTokens, onTokenClick }) {
  // Pedine per casella, raggruppate per colore: { "r-c": { red: [token, …] } }
  const occupied = {};
  COLORS.forEach((color) => tokens[color].forEach((token, i) => {
    const cell = (occupied[keyOf(coordsOf(token, i))] ??= {});
    (cell[color] ??= []).push(token);
  }));

  // Le caselle sono più piccole di un dito: un tocco sul tabellone muove la
  // pedina evidenziata più vicina, purché non sia troppo lontana.
  const handleClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const cellSize = rect.width / SIZE;
    let nearest = null;
    let nearestDistance = TAP_RADIUS;
    COLORS.forEach((color) => tokens[color].forEach((token, i) => {
      if (!selectableTokens.includes(token.id)) return;
      const [r, c] = coordsOf(token, i);
      const distance = Math.hypot(
        e.clientX - rect.left - (c + 0.5) * cellSize,
        e.clientY - rect.top - (r + 0.5) * cellSize,
      );
      if (distance <= nearestDistance) {
        nearest = token;
        nearestDistance = distance;
      }
    }));
    if (nearest) onTokenClick(nearest.id);
  };

  return (
    <div className="ludo-board" onClick={handleClick}>
      {CELLS.map(({ key, type, color, icon }) => {
        const groups = Object.entries(occupied[key] ?? {});
        return (
          <div key={key} className={`ludo-cell ludo-cell--${type}`} style={color && { "--cell-color": color }}>
            {groups.length === 0 ? icon : groups.map(([c, group]) => (
              <span
                key={c}
                className={[
                  "ludo-token",
                  groups.length > 1 && "ludo-token--small",
                  group.some((t) => selectableTokens.includes(t.id)) && "ludo-token--selectable",
                ].filter(Boolean).join(" ")}
                style={{ "--token-color": COLOR_HEX[c] }}
              >
                {group.length > 1 && group.length}
              </span>
            ))}
          </div>
        );
      })}
    </div>
  );
}

export default memo(Board);
