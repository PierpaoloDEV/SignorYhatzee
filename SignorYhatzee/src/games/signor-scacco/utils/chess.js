/**
 * Regole degli scacchi. Caselle da 0 (a8) a 63 (h1), pezzi 'wK', 'bP'…
 * position: { board, turn: 'w' | 'b', castling: 'KQkq', ep, quiet, seen }
 * - ep: la casella dove si mangia en passant, o null
 * - quiet: mosse di fila senza pedoni né prese; seen: quante volte si è vista ogni posizione
 * Una mossa è { from, path: [arrivo], captured: [caselle], promotion?, castle?, enPassant? }
 */
const ROOK_DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const BISHOP_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const ALL_DIRS = [...ROOK_DIRS, ...BISHOP_DIRS];
const JUMPS = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const SLIDES = { R: ROOK_DIRS, B: BISHOP_DIRS, Q: ALL_DIRS };
const STEPS = { N: JUMPS, K: ALL_DIRS };
export const PROMOTIONS = ['Q', 'R', 'B', 'N'];
const QUIET_LIMIT = 100; // 50 mosse a testa
const REPEAT_LIMIT = 3;

export const other = (side) => (side === 'w' ? 'b' : 'w');
const at = (row, col) => (row >= 0 && row < 8 && col >= 0 && col < 8 ? row * 8 + col : -1);
const rowOf = (square) => square >> 3;
const colOf = (square) => square & 7;
const homeRow = (side) => (side === 'w' ? 7 : 0);
const forward = (side) => (side === 'w' ? -1 : 1);

export const isDark = (square) => (rowOf(square) + colOf(square)) % 2 === 1;
export const isOwn = (piece, side) => piece?.[0] === side;

const keyOf = ({ board, turn, castling, ep }) => `${board.map((p) => p ?? '-').join('')}${turn}${castling}${ep ?? ''}`;
const withSeen = (position, seen = {}) => {
  const key = keyOf(position);
  return { ...position, seen: { ...seen, [key]: (seen[key] ?? 0) + 1 } };
};

export function start() {
  const back = [...'RNBQKBNR'];
  const board = [
    ...back.map((t) => `b${t}`), ...Array(8).fill('bP'),
    ...Array(32).fill(null),
    ...Array(8).fill('wP'), ...back.map((t) => `w${t}`),
  ];
  return withSeen({ board, turn: 'w', castling: 'KQkq', ep: null, quiet: 0 });
}

function isAttacked(board, square, by) {
  const row = rowOf(square);
  const col = colOf(square);
  const has = (r, c, types) => {
    const piece = board[at(r, c)];
    return isOwn(piece, by) && types.includes(piece[1]);
  };
  if ([-1, 1].some((side) => has(row - forward(by), col + side, 'P'))) return true;
  if (Object.entries(STEPS).some(([type, moves]) => moves.some(([r, c]) => has(row + r, col + c, type)))) return true;
  return ALL_DIRS.some(([r, c], i) => {
    for (let n = 1; ; n++) {
      const target = at(row + r * n, col + c * n);
      if (target < 0) return false;
      if (board[target]) return has(row + r * n, col + c * n, i < 4 ? 'RQ' : 'BQ');
    }
  });
}

export const inCheck = ({ board }, side) => isAttacked(board, board.indexOf(`${side}K`), other(side));

// Le mosse di un pezzo, senza guardare se il re resta sotto scacco
function movesFrom({ board, turn, castling, ep }, from) {
  const type = board[from][1];
  const row = rowOf(from);
  const col = colOf(from);
  const moves = [];
  const add = (to, extra) => moves.push({ from, path: [to], captured: board[to] ? [to] : [], ...extra });
  const free = (to) => to >= 0 && !board[to];
  const enemy = (to) => to >= 0 && isOwn(board[to], other(turn));

  if (type === 'P') {
    const ahead = forward(turn);
    const push = (to, extra) => {
      if (rowOf(to) === homeRow(other(turn))) PROMOTIONS.forEach((promotion) => add(to, { promotion }));
      else add(to, extra);
    };
    if (free(at(row + ahead, col))) {
      push(at(row + ahead, col));
      const twice = at(row + 2 * ahead, col);
      if (row === homeRow(turn) + ahead && free(twice)) push(twice);
    }
    for (const side of [-1, 1]) {
      const to = at(row + ahead, col + side);
      if (enemy(to)) push(to);
      else if (to >= 0 && to === ep) push(to, { captured: [at(row, col + side)], enPassant: true });
    }
    return moves;
  }

  for (const [r, c] of STEPS[type] ?? []) {
    const to = at(row + r, col + c);
    if (free(to) || enemy(to)) add(to);
  }
  for (const [r, c] of SLIDES[type] ?? []) {
    for (let n = 1; ; n++) {
      const to = at(row + r * n, col + c * n);
      if (free(to)) add(to);
      else {
        if (enemy(to)) add(to);
        break;
      }
    }
  }

  if (type === 'K') {
    const safe = (square) => !isAttacked(board, square, other(turn));
    const may = (flag) => castling.includes(turn === 'w' ? flag : flag.toLowerCase());
    // Il re non arrocca da sotto scacco e non attraversa caselle attaccate
    if (may('K') && free(from + 1) && free(from + 2) && [0, 1, 2].every((n) => safe(from + n))) add(from + 2, { castle: true });
    if (may('Q') && free(from - 1) && free(from - 2) && free(from - 3) && [0, 1, 2].every((n) => safe(from - n))) add(from - 2, { castle: true });
  }
  return moves;
}

const ROOK_FLAGS = { 0: 'q', 7: 'k', 56: 'Q', 63: 'K' };

// Sposta i pezzi, senza controllare che la mossa sia valida
function shift(position, { from, path, captured, promotion, castle }) {
  const { turn } = position;
  const board = [...position.board];
  const [to] = path;
  const piece = board[from];
  board[from] = null;
  captured.forEach((square) => { board[square] = null; });
  board[to] = promotion ? turn + promotion : piece;
  if (castle) {
    const [rook, landing] = to > from ? [from + 3, from + 1] : [from - 4, from - 1];
    board[landing] = board[rook];
    board[rook] = null;
  }
  // Mosso il re o una torre, o mangiata una torre: niente più arrocco da quella parte
  const lost = [...(piece[1] === 'K' ? (turn === 'w' ? 'KQ' : 'kq') : ''), ROOK_FLAGS[from], ROOK_FLAGS[to]];
  const jumped = piece[1] === 'P' && Math.abs(to - from) === 16;
  return {
    board,
    turn: other(turn),
    castling: [...position.castling].filter((flag) => !lost.includes(flag)).join(''),
    ep: jumped ? (from + to) / 2 : null,
    quiet: piece[1] === 'P' || captured.length > 0 ? 0 : position.quiet + 1,
  };
}

export const legalMoves = (position) => position.board
  .flatMap((piece, from) => (isOwn(piece, position.turn) ? movesFrom(position, from) : []))
  .filter((move) => !inCheck(shift(position, move), position.turn));

export function play(position, move) {
  const next = shift(position, move);
  // Dopo un pedone o una presa le posizioni di prima non possono tornare
  return withSeen(next, next.quiet === 0 ? {} : position.seen);
}

// Coi pezzi rimasti nessuno può più dare matto
function isDead({ board }) {
  const left = board.flatMap((piece, square) => (piece && piece[1] !== 'K' ? [{ type: piece[1], dark: isDark(square) }] : []));
  if (left.length <= 1) return left.every(({ type }) => 'NB'.includes(type));
  return left.every(({ type, dark }) => type === 'B' && dark === left[0].dark);
}

/** null se si gioca ancora, altrimenti { winner: 'w' | 'b' | null, reason } */
export function outcome(position) {
  const { turn, quiet, seen } = position;
  if (legalMoves(position).length === 0) {
    return inCheck(position, turn) ? { winner: other(turn), reason: 'mate' } : { winner: null, reason: 'stalemate' };
  }
  if (isDead(position)) return { winner: null, reason: 'dead' };
  if (seen[keyOf(position)] >= REPEAT_LIMIT) return { winner: null, reason: 'repeat' };
  if (quiet >= QUIET_LIMIT) return { winner: null, reason: 'quiet' };
  return null;
}
