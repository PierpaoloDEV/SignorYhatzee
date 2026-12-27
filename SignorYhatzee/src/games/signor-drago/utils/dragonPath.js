import { BOARD_SIZE } from '../constants';

// La forma del drago: un corpo che sale a curve, dalla coda in basso alla testa
// in alto. Le misure sono in unità del disegno, largo sempre 360.
export const MAP_WIDTH = 360;
export const MAP_HEIGHT = 2280;
const BENDS = 13; // dispari: l'ultima curva finisce a destra e la testa guarda a sinistra
const LEFT = 60;
const RIGHT = 286;
const TAIL_Y = MAP_HEIGHT - 140;
const TOP_Y = 235;
const NECK = { x: 205, y: 122 };
const HALF_WIDTH = 31;
const FIRST_CELL = 75; // la punta della coda resta libera
const HEAD_CELL = { x: 152, y: 96 }; // l'ultima casella è la testa

const STEP_Y = (TAIL_Y - TOP_Y) / BENDS;
// Dove il corpo gira, dal basso: { x, y }
export const TURNS = Array.from({ length: BENDS + 1 }, (_, k) => ({ x: k % 2 ? RIGHT : LEFT, y: TAIL_Y - k * STEP_Y }));

const curves = [
  [175, MAP_HEIGHT - 42, 110, MAP_HEIGHT - 36, LEFT, MAP_HEIGHT - 66, LEFT, TAIL_Y],
  ...TURNS.slice(1).map(({ x, y }, k) => [TURNS[k].x, TURNS[k].y, TURNS[k].x, y + STEP_Y * 0.38, x, y + STEP_Y * 0.62, x, y]),
  [RIGHT, TOP_Y, RIGHT, 165, 262, NECK.y, NECK.x, NECK.y],
];

const bezier = ([x0, y0, x1, y1, x2, y2, x3, y3], t) => {
  const u = 1 - t;
  const mix = (a, b, c, d) => u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
  return { x: mix(x0, x1, x2, x3), y: mix(y0, y1, y2, y3) };
};

// Il percorso a puntini fitti, ognuno con la strada fatta fin lì
const SAMPLES = 48;
const line = [];
for (const curve of curves) {
  for (let i = line.length ? 1 : 0; i <= SAMPLES; i++) {
    const p = bezier(curve, i / SAMPLES);
    const last = line.at(-1);
    line.push({ ...p, s: last ? last.s + Math.hypot(p.x - last.x, p.y - last.y) : 0 });
  }
}
export const LENGTH = line.at(-1).s;

// La strada fatta a un certo punto del tratto tra una curva e la successiva (t da 0 a 1)
export const onBend = (bend, t) => line[Math.round((bend + 1 + t) * SAMPLES)].s;

// Quanto è largo il corpo (metà) dopo s: parte sottile dalla coda e si stringe sul collo
export const halfWidth = (s) => Math.min(HALF_WIDTH, 5 + s * 0.24, 27 + (LENGTH - s) * 0.04);

// Il punto dopo s, con la direzione (dx, dy) verso la testa
export function pointAt(s) {
  const i = Math.min(line.length - 1, Math.max(1, line.findIndex((p) => p.s >= s)));
  const [a, b] = [line[i - 1], line[i]];
  const size = b.s - a.s;
  const t = Math.min(1, Math.max(0, (s - a.s) / size));
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, dx: (b.x - a.x) / size, dy: (b.y - a.y) / size };
}

const f = (n) => n.toFixed(1);
// Il punto di lato: across > 0 a sinistra di chi sale verso la testa, along in avanti
const beside = ({ x, y, dx, dy }, across, along = 0) => `${f(x + dy * across + dx * along)} ${f(y - dx * across + dy * along)}`;
const steps = (from, to, every) => Array.from({ length: Math.floor((to - from) / every) + 1 }, (_, i) => from + i * every);

// Il contorno del corpo, allargato (o stretto) di grow
export function bodyShape(grow) {
  const at = steps(0, LENGTH, 12).map((s) => [pointAt(s), Math.max(1, halfWidth(s) + grow)]);
  const side = (sign) => at.map(([p, w]) => beside(p, sign * w));
  return `M${side(1).join('L')}L${side(-1).reverse().join('L')}Z`;
}

export const SPIKES = steps(40, LENGTH - 45, 25).map((s) => {
  const p = pointAt(s);
  const w = halfWidth(s);
  const size = Math.min(1, w / 26);
  return `M${beside(p, w - 2, -10 * size)}L${beside(p, w + 16 * size, -7 * size)}L${beside(p, w - 2, 10 * size)}Z`;
}).join('');

const CELL_GAP = (LENGTH - 50 - FIRST_CELL) / (BOARD_SIZE - 2);
const cellAt = (i) => FIRST_CELL + i * CELL_GAP;

// Le pieghe della pelle, a metà tra una casella e l'altra
export const FOLDS = Array.from({ length: BOARD_SIZE - 2 }, (_, i) => {
  const s = cellAt(i + 0.5);
  const p = pointAt(s);
  const w = halfWidth(s) - 5;
  return `M${beside(p, w, -7)}Q${beside(p, 0, 9)} ${beside(p, -w, -7)}`;
}).join('');

// Il centro di ogni casella: { x, y, size }
export const CELL_POINTS = Array.from({ length: BOARD_SIZE }, (_, i) => {
  if (i === BOARD_SIZE - 1) return { ...HEAD_CELL, size: 1 };
  const { x, y } = pointAt(cellAt(i));
  return { x, y, size: Math.min(1, halfWidth(cellAt(i)) / 26) };
});
