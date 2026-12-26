import {
  CASTLE_SIPS, CHECKS_PER_DRINK, CHECK_SIPS, DRAW_SIPS, EN_PASSANT_SIPS, LOSE_SIPS, PIECE_SIPS, PROMOTION_SIPS, REFUSED_SIPS, RETHINK_SIPS,
} from './utils/engine';

export const KIND_OPTS = [{ v: 'chess', l: '♚ Scacchi' }, { v: 'dama', l: '⛀ Dama' }];
export const COLOR_NAMES = { w: 'Bianchi', b: 'Neri' };

// Nome, desinenza e plurale
const PIECES = {
  P: ['pedone', 'o', 'pedoni'], N: ['cavallo', 'o', 'cavalli'], B: ['alfiere', 'o', 'alfieri'], R: ['torre', 'a', 'torri'], Q: ['regina', 'a', 'regine'], K: ['re', 'o', 're'],
  M: ['pedina', 'a', 'pedine'], D: ['dama', 'a', 'dame'],
};
export const pieceName = (type) => PIECES[type][0];
export const pieceLabel = (piece) => `${pieceName(piece[1])} ${piece[0] === 'w' ? 'bianc' : 'ner'}${PIECES[piece[1]][1]}`;

const capital = (text) => text[0].toUpperCase() + text.slice(1);
export const sipsText = (n) => `${n} ${n === 1 ? 'sorso' : 'sorsi'}`;

function eatenText(pieces) {
  if (pieces.length === 0) return [];
  const [one, ending, many] = PIECES[pieces[0]];
  if (pieces.length === 1) return [`💥 ${capital(one)} mangiat${ending}`];
  if (pieces.every((p) => p === pieces[0])) return [`💥 ${pieces.length} ${many} mangiat${ending === 'a' ? 'e' : 'i'}`];
  return [`💥 ${pieces.length} pezzi mangiati`];
}

const drinkText = (players, sips) => (sips[0] > 0 && sips[0] === sips[1]
  ? `Bevete tutti e due ${sipsText(sips[0])}`
  : sips.flatMap((n, i) => (n > 0 ? [`${players[i]} beve ${sipsText(n)}`] : [])).join(', '));

/** Cosa è appena successo: { text, drink }, null se niente di notevole */
export function eventText({ event, players, sober }) {
  if (!event) return null;
  const drink = drinkText(players, event.sips);
  if (event.type === 'rethink') return { text: `↩ ${players[event.player]} ci ha ripensato`, drink };
  if (event.type === 'refused') return { text: `🙅 Niente patta per ${players[event.player]}`, drink };
  const what = [
    ...(event.enPassant ? ['👻 Pedone mangiato en passant'] : eatenText(event.pieces)),
    ...(event.castle ? ['🏰 Arrocco'] : []),
    ...(event.promotion ? [event.promotion === 'D' ? '👑 Dama!' : `👑 Promozione: ${pieceName(event.promotion)}`] : []),
    ...(event.check ? [sober || event.checkDrink ? '⚠️ Scacco!' : '⚠️ Scacco! Al prossimo si beve'] : []),
  ];
  return what.length > 0 ? { text: what.join(' · '), drink } : null;
}

/** Com'è finita: { icon, title, text, drink } */
export function resultText({ result, players }) {
  const { winner, reason, sips } = result;
  const loser = players[1 - winner];
  const [icon, title, text] = {
    mate: ['♚', 'Scacco matto!', `Il re di ${loser} non ha scampo`],
    stalemate: ['🧊', 'Stallo!', 'Chi deve muovere non può, ma non è sotto scacco: è patta'],
    dead: ['🤝', 'Patta', 'Coi pezzi rimasti nessuno può dare matto'],
    repeat: ['🔁', 'Patta', 'La stessa posizione si è vista tre volte'],
    quiet: ['😴', 'Patta', 'Troppe mosse senza che succeda niente'],
    agreed: ['🤝', 'Patta', "Vi siete messi d'accordo"],
    resigned: ['🏳️', 'Resa!', `${loser} si arrende`],
    eaten: ['🍽️', 'Mangiati tutti!', `${loser} non ha più pezzi`],
    blocked: ['🧱', 'Bloccato!', `${loser} non può più muovere`],
  }[reason];
  return { icon, title, text, drink: drinkText(players, sips) };
}

const RETHINK = { title: '↩ Ci ripenso', text: `Una volta per partita annulli la mossa appena fatta, se l'altro non ha ancora risposto: bevi ${sipsText(RETHINK_SIPS)}. Quello che si è già bevuto resta bevuto.`, sober: "Una volta per partita annulli la mossa appena fatta, se l'altro non ha ancora risposto." };
const DRAW = { title: '🤝 Patta', text: `La chiede chi è di turno. Se l'altro accetta bevete tutti e due ${sipsText(DRAW_SIPS)}, se dice di no chi l'ha chiesta ne beve ${REFUSED_SIPS}.`, sober: "La chiede chi è di turno, e l'altro può accettare o no." };

export const RULES = {
  chess: [
    { title: '♚ Come si gioca', text: 'Sono gli scacchi veri, con arrocco, en passant e promozione. Tocca un pezzo e si accendono le caselle dove può andare.' },
    { title: '💥 Pezzo mangiato', text: `Beve chi lo perde: pedone ${PIECE_SIPS.P}, cavallo e alfiere ${PIECE_SIPS.N}, torre ${PIECE_SIPS.R}, regina ${PIECE_SIPS.Q}.`, sober: null },
    { title: '👻 En passant', text: `Un pedone mangiato al volo vale ${sipsText(EN_PASSANT_SIPS)} in più: se la regola non la sapevi, te la ricorderai.`, sober: 'Un pedone che parte con due passi e ne affianca uno nemico può essere mangiato come se ne avesse fatto uno solo, ma solo subito.' },
    { title: '⚠️ Scacco', text: `Ogni ${CHECKS_PER_DRINK} scacchi subiti si beve ${sipsText(CHECK_SIPS)}.`, sober: 'Chi è sotto scacco deve mettere subito in salvo il re.' },
    { title: '🏰 Arrocco', text: `Il tuo re va al sicuro, l'altro beve ${sipsText(CASTLE_SIPS)}. Si fa toccando il re e poi la casella due passi più in là.`, sober: 'Si fa toccando il re e poi la casella due passi più in là, se re e torre non si sono ancora mossi.' },
    { title: '👑 Promozione', text: `Un tuo pedone arriva in fondo e diventa ciò che vuoi: l'altro beve ${sipsText(PROMOTION_SIPS)}.`, sober: 'Un pedone che arriva in fondo diventa ciò che vuoi.' },
    { title: '🏁 Fine', text: `Chi prende scacco matto o si arrende beve ${sipsText(LOSE_SIPS)}. Con lo stallo e le altre patte bevete tutti e due ${sipsText(DRAW_SIPS)}.`, sober: 'Vince chi dà scacco matto. Se chi deve muovere non può e non è sotto scacco, è patta.' },
    DRAW,
    RETHINK,
  ],
  dama: [
    { title: '⛀ Come si gioca', text: 'È la dama italiana. Le pedine vanno avanti di una casella in diagonale. Chi arriva in fondo diventa dama e può andare anche indietro.' },
    { title: '👊 Mangiare è obbligatorio', text: 'Si salta il pezzo nemico se la casella dietro è libera, e si continua finché si può. La pedina mangia solo in avanti e non può mangiare una dama.' },
    { title: '⚖️ La presa migliore', text: "Se puoi mangiare in più modi vale quello che prende più pezzi. A pari pezzi mangia la dama, poi conta chi prende più dame, poi chi ne prende una prima. L'app accende solo i pezzi giusti." },
    { title: '💥 Pezzo mangiato', text: `Beve chi lo perde: pedina ${PIECE_SIPS.M}, dama ${PIECE_SIPS.D}. Se ne mangiano tre in un colpo, si bevono tutte e tre.`, sober: null },
    { title: '👑 Dama!', text: `Quando fai dama l'altro beve ${sipsText(PROMOTION_SIPS)}.`, sober: null },
    { title: '🏁 Fine', text: `Perde e beve ${sipsText(LOSE_SIPS)} chi resta senza pezzi, chi non può muovere o chi si arrende. Con la patta bevete tutti e due ${sipsText(DRAW_SIPS)}.`, sober: 'Perde chi resta senza pezzi, chi non può muovere o chi si arrende.' },
    DRAW,
    RETHINK,
  ],
};
