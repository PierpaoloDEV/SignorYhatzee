// Il conto dei sorsi: un elenco di numeri, uno per giocatore nell'ordine di gioco
const MAX_AT_ONCE = 20;

export const addSips = (drunk, sips) => sips.map((n, i) => (drunk[i] ?? 0) + n);
export const changeSip = (drunk, player, delta, count) =>
  Array.from({ length: count }, (_, i) => Math.max(0, (drunk[i] ?? 0) + (i === player ? Math.sign(delta) || 0 : 0)));

// I sorsi segnati in una finestra possono arrivare da un altro telefono
export const cleanSips = (sips, count) => Array.from({ length: count }, (_, i) => {
  const n = Array.isArray(sips) ? Math.trunc(Number(sips[i])) : 0;
  return n > 0 ? Math.min(n, MAX_AT_ONCE) : 0;
});

/** Chi beve di sicuro. me: chi è di turno, others: tutti tranne lui, all: tutti */
export const plannedSips = ({ me = 0, others = 0, all = 0 } = {}, count, current) =>
  Array.from({ length: count }, (_, i) => all + (i === current ? me : others));
