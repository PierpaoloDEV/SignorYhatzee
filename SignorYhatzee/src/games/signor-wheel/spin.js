// Come nell'apertura di una cassa: prima si sblocca e si alza il coperchio, poi la
// striscia parte veloce e si trascina sulle ultime carte. Grafica e suoni usano gli stessi numeri.
export const CARD_WIDTH = 112; // px
export const OPEN_MS = 1500; // ganci, coperchio, luce
export const SPIN_MS = 6000;
export const REVEAL_MS = 800; // la carta vinta si illumina, poi si apre la finestra
export const TOTAL_MS = OPEN_MS + SPIN_MS + REVEAL_MS;
const CURVE = [0.08, 0.6, 0.15, 1];

export const SPIN_STYLE = {
  '--card-width': `${CARD_WIDTH}px`,
  '--open': `${OPEN_MS}ms`,
  '--spin': `${SPIN_MS}ms`,
  '--reveal': `${REVEAL_MS}ms`,
  '--curve': `cubic-bezier(${CURVE})`,
};

export const centerOf = (index) => index * CARD_WIDTH + CARD_WIDTH / 2;

const bezier = (a, b, t) => 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t ** 2 * b + t ** 3;
// Dopo quanto tempo (0-1) è stata percorsa questa parte del tragitto (0-1)
function timeOf(progress) {
  const [x1, y1, x2, y2] = CURVE;
  let [low, high] = [0, 1];
  for (let i = 0; i < 20; i++) {
    const middle = (low + high) / 2;
    if (bezier(y1, y2, middle) < progress) low = middle;
    else high = middle;
  }
  return bezier(x1, x2, low);
}

/** Secondi, da quando si apre la cassa, in cui il bordo di una carta passa sotto l'indicatore, andando da `from` a `to` */
export function tickTimes(from, to) {
  const ticks = [];
  for (let edge = (Math.floor(from / CARD_WIDTH) + 1) * CARD_WIDTH; edge < to; edge += CARD_WIDTH) {
    ticks.push((OPEN_MS + timeOf((edge - from) / (to - from)) * SPIN_MS) / 1000);
  }
  return ticks;
}
