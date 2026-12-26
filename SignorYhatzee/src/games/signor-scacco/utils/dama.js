/**
 * Regole della dama italiana. Stesse caselle e stesse mosse di chess.js, coi pezzi
 * 'wM' (pedina) e 'wD' (dama); in `path` c'è una casella per ogni salto.
 * - la pedina muove e mangia solo in avanti, e non può mangiare una dama
 * - la dama fa un passo alla volta, in tutte le direzioni
 * - mangiare è obbligatorio, e conta la presa migliore (vedi `best`)
 */
import { isOwn, other } from './chess';

const QUIET_LIMIT = 80; // 40 mosse a testa
const REPEAT_LIMIT = 3;

const at = (row, col) => (row >= 0 && row < 8 && col >= 0 && col < 8 ? row * 8 + col : -1);
// Da noi la casella scura in basso sta a destra, al contrario degli scacchi
export const isDark = (square) => ((square >> 3) + (square & 7)) % 2 === 0;

const keyOf = ({ board, turn }) => `${board.map((p) => p ?? '-').join('')}${turn}`;
const withSeen = (position, seen = {}) => {
  const key = keyOf(position);
  return { ...position, seen: { ...seen, [key]: (seen[key] ?? 0) + 1 } };
};

export function start() {
  const board = Array.from({ length: 64 }, (_, square) => {
    if (!isDark(square)) return null;
    if (square < 24) return 'bM';
    return square >= 40 ? 'wM' : null;
  });
  return withSeen({ board, turn: 'w', quiet: 0 });
}

const lastRow = (side) => (side === 'w' ? 0 : 7);
const dirsOf = (piece) => {
  const ahead = piece[0] === 'w' ? -1 : 1;
  return [[ahead, -1], [ahead, 1], ...(piece[1] === 'D' ? [[-ahead, -1], [-ahead, 1]] : [])];
};

// Tutte le prese di un pezzo, ognuna fino all'ultimo salto possibile
function jumpsFrom(board, piece, from, square = from, path = [], captured = []) {
  const row = square >> 3;
  const col = square & 7;
  const next = dirsOf(piece).flatMap(([r, c]) => {
    const over = at(row + r, col + c);
    const to = at(row + 2 * r, col + 2 * c);
    if (to < 0 || (board[to] && to !== from) || captured.includes(over)) return [];
    if (!isOwn(board[over], other(piece[0])) || (piece[1] === 'M' && board[over][1] === 'D')) return [];
    return jumpsFrom(board, piece, from, to, [...path, to], [...captured, over]);
  });
  if (next.length > 0) return next;
  return path.length > 0 ? [{ from, path, captured }] : [];
}

// Tiene le mosse col valore più alto
const top = (moves, valueOf) => {
  const max = Math.max(...moves.map(valueOf));
  return moves.filter((m) => valueOf(m) === max);
};

// Nell'ordine: più pezzi, si mangia con la dama, più dame mangiate, la dama mangiata prima
const best = (board, moves) => {
  const kings = (m) => m.captured.map((square) => board[square][1] === 'D');
  return [
    (m) => m.captured.length,
    (m) => (board[m.from][1] === 'D' ? 1 : 0),
    (m) => kings(m).filter(Boolean).length,
    (m) => parseInt(kings(m).map(Number).join(''), 2),
  ].reduce(top, moves);
};

export function legalMoves({ board, turn }) {
  const own = board.flatMap((piece, square) => (isOwn(piece, turn) ? [square] : []));
  const jumps = own.flatMap((from) => jumpsFrom(board, board[from], from));
  const promoting = (move) => {
    const promotes = board[move.from][1] === 'M' && move.path.at(-1) >> 3 === lastRow(turn);
    return promotes ? { ...move, promotion: 'D' } : move;
  };
  if (jumps.length > 0) return best(board, jumps).map(promoting);
  return own.flatMap((from) => dirsOf(board[from]).flatMap(([r, c]) => {
    const to = at((from >> 3) + r, (from & 7) + c);
    return to >= 0 && !board[to] ? [promoting({ from, path: [to], captured: [] })] : [];
  }));
}

export function play(position, { from, path, captured, promotion }) {
  const { turn } = position;
  const board = [...position.board];
  const piece = board[from];
  board[from] = null;
  captured.forEach((square) => { board[square] = null; });
  board[path.at(-1)] = promotion ? turn + promotion : piece;
  const quiet = piece[1] === 'M' || captured.length > 0 ? 0 : position.quiet + 1;
  return withSeen({ board, turn: other(turn), quiet }, quiet === 0 ? {} : position.seen);
}

// A dama perde anche chi resta bloccato
export function outcome(position) {
  const { turn, quiet, seen } = position;
  if (legalMoves(position).length === 0) {
    return { winner: other(turn), reason: position.board.some((p) => isOwn(p, turn)) ? 'blocked' : 'eaten' };
  }
  if (seen[keyOf(position)] >= REPEAT_LIMIT) return { winner: null, reason: 'repeat' };
  if (quiet >= QUIET_LIMIT) return { winner: null, reason: 'quiet' };
  return null;
}

export const inCheck = () => false;
