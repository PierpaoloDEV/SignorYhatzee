/**
 * La classifica della serata: somma tutti i giochi fatti nella stanza.
 * - totals: [{ name, points, wins, lasts, sips }] delle partite chiuse
 * - live: { gioco: { over, players } }, le partite aperte, sostituite a ogni
 *   novità: così contano anche i sorsi di quelle lasciate a metà
 * - games: partite chiuse arrivate alla fine; awards: è il momento dei premi
 */
export const NEW_EVENING = { totals: [], live: {}, games: 0, awards: false };
export const WIN_POINTS = 3;
export const SECOND_POINTS = 1; // solo se si gioca almeno in tre

/** Aggiunge la posizione: il valore più alto è primo, a pari valore pari posto */
export const withPlaces = (players, values) =>
  players.map((p, i) => ({ ...p, place: 1 + values.filter((v) => v > values[i]).length }));

const FIELDS = ['points', 'wins', 'lasts', 'sips'];

// Cosa porta alla serata una partita
function scoresOf({ over, players }) {
  const worst = Math.max(...players.map((p) => p.place ?? 0));
  return players.map(({ name, sips, place }) => {
    const won = over && place === 1;
    const second = over && place === 2 && players.length > 2;
    return {
      name,
      points: (won && WIN_POINTS) || (second && SECOND_POINTS) || 0,
      wins: won ? 1 : 0,
      lasts: over && worst > 1 && place === worst ? 1 : 0,
      sips,
    };
  });
}

function sum(totals, scores) {
  const next = totals.map((t) => ({ ...t }));
  scores.forEach((score) => {
    const total = next.find((t) => t.name === score.name);
    if (total) FIELDS.forEach((f) => { total[f] += score[f]; });
    else next.push({ ...score });
  });
  return next;
}

/**
 * Segna a che punto è un gioco.
 * result: { over, players: [{ name, sips, place }] }, null se non c'è una partita
 */
export function record(evening, game, result) {
  const old = evening.live[game];
  let { totals, games } = evening;
  const { [game]: _, ...live } = evening.live;
  // Rivincita: la partita di prima era finita e questa no
  const ended = old && (!result || (old.over && !result.over));
  if (ended) {
    totals = sum(totals, scoresOf(old));
    games += old.over ? 1 : 0;
  }
  if (result) {
    // Chi lascia a metà si tiene i sorsi già bevuti
    const left = old && !ended ? old.players.filter((p) => !result.players.some(({ name }) => name === p.name)) : [];
    live[game] = { over: result.over, players: [...result.players, ...left.map(({ name, sips }) => ({ name, sips }))] };
  }
  const next = { ...evening, totals, live, games };
  return JSON.stringify(next) === JSON.stringify(evening) ? evening : next;
}

export const gamesDone = ({ games, live }) => games + Object.values(live).filter((g) => g.over).length;

/** Classifica, dal primo: conta solo chi ha giocato una partita finita o bevuto */
export function standings(evening) {
  return Object.values(evening.live)
    .reduce((totals, game) => sum(totals, scoresOf(game)), evening.totals)
    .sort((a, b) => b.points - a.points || b.wins - a.wins || a.lasts - b.lasts);
}

const best = (rows, field) => {
  const top = Math.max(0, ...rows.map((r) => r[field]));
  return { top, names: top > 0 ? rows.filter((r) => r[field] === top).map((r) => r.name) : [] };
};

/** I premi di fine serata, senza quelli che nessuno si è meritato */
export function awardsOf(evening, sober) {
  const rows = standings(evening);
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  return [
    { icon: '🏆', title: 'Chi ha vinto di più', ...best(rows, 'wins'), text: (n) => plural(n, 'vittoria', 'vittorie') },
    ...(sober ? [] : [{ icon: '🍺', title: 'Chi ha bevuto di più', ...best(rows, 'sips'), text: (n) => plural(n, 'sorso', 'sorsi') }]),
    { icon: '🌧️', title: 'Il più sfortunato', ...best(rows, 'lasts'), text: (n) => `${plural(n, 'volta', 'volte')} all'ultimo posto` },
  ].filter((a) => a.names.length > 0).map(({ top, text, ...a }) => ({ ...a, note: text(top) }));
}
