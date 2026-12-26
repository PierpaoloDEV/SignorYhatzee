import { useState } from 'react';
import Modal from '../../../components/Modal';
import { pieceLabel, pieceName } from '../texts';
import { KINDS } from '../utils/engine';
import Piece from './Piece';

const NOTHING = { from: null, path: [] };
const coordsOf = (square) => ({ row: square >> 3, col: square & 7 });
const nameOf = (square) => `${'abcdefgh'[square & 7]}${8 - (square >> 3)}`;

/**
 * Si tocca un pezzo, poi dove va. A dama, se la presa ha più strade, si tocca un salto alla volta.
 * moves: le mosse che si possono fare da questo telefono. flipped: coi neri in basso
 */
export default function Board({ game, moves, checked, flipped, onMove }) {
  const { kind, position, last, event, sober } = game;
  const [{ from, path }, setChosen] = useState(NOTHING);
  const [promoting, setPromoting] = useState(null); // le mosse tra cui scegliere il pezzo nuovo
  const { isDark } = KINDS[kind];

  const started = moves.filter((m) => m.from === from && path.every((square, i) => m.path[i] === square));
  const steps = new Set(started.map((m) => m.path[path.length]));
  const movable = new Set(moves.map((m) => m.from));
  const mustEat = kind === 'dama' && moves.some((m) => m.captured.length > 0);

  // Il pezzo sta già dove è arrivato coi primi salti
  const board = [...position.board];
  if (path.length > 0) {
    board[path.at(-1)] = board[from];
    if (path.at(-1) !== from) board[from] = null;
  }
  const standing = path.at(-1) ?? from;

  const play = (chosen) => {
    setPromoting(null);
    setChosen(NOTHING);
    onMove(chosen);
  };

  const tap = (square) => {
    const reached = started.filter((m) => m.path[path.length] === square);
    // Anche toccando subito l'arrivo, se ci si va in un modo solo
    const straight = started.filter((m) => m.path.at(-1) === square);
    const options = reached.length > 0 ? reached : straight.length === 1 ? straight : [];
    if (options.length === 1) play(options[0]);
    else if (options.length > 1 && options[0].promotion && kind === 'chess') setPromoting(options);
    else if (options.length > 1) setChosen({ from, path: [...path, square] });
    else if (movable.has(square) && square !== from) setChosen({ from: square, path: [] });
    else setChosen(NOTHING);
  };

  // Da dove arriva l'ultimo pezzo mosso, per farlo scivolare
  const slideOf = (square) => {
    if (event?.type !== 'move' || path.length > 0 || square !== last?.path.at(-1)) return undefined;
    const start = coordsOf(last.from);
    const end = coordsOf(square);
    const sign = flipped ? -1 : 1;
    return { '--dx': (start.col - end.col) * sign, '--dy': (start.row - end.row) * sign };
  };

  return (
    <div className={`scacco-board scacco-board--${kind}`}>
      {Array.from({ length: 64 }, (_, i) => {
        const square = flipped ? 63 - i : i;
        const piece = board[square];
        const slide = slideOf(square);
        const target = steps.has(square);
        const classes = [
          'scacco-square',
          isDark(square) && 'scacco-square--dark',
          (square === last?.from || last?.path.includes(square)) && 'scacco-square--last',
          square === standing && 'scacco-square--on',
          target && (piece ? 'scacco-square--eat' : 'scacco-square--step'),
          mustEat && from === null && movable.has(square) && 'scacco-square--must',
          checked && piece === `${position.turn}K` && 'scacco-square--check',
        ];
        return (
          <button
            key={square}
            type="button"
            className={classes.filter(Boolean).join(' ')}
            disabled={!movable.has(square) && !target && !started.some((m) => m.path.at(-1) === square)}
            aria-label={piece ? `${nameOf(square)}, ${pieceLabel(piece)}` : nameOf(square)}
            onClick={() => tap(square)}
          >
            {kind === 'chess' && i % 8 === 0 && <span className="scacco-row">{8 - (square >> 3)}</span>}
            {kind === 'chess' && i >= 56 && <span className="scacco-col">{'abcdefgh'[square & 7]}</span>}
            {piece && <span className={slide ? 'scacco-slide' : undefined} style={slide}><Piece piece={piece} /></span>}
            {event?.type === 'move' && path.length === 0 && event.squares.includes(square) && <span className="scacco-boom" aria-hidden="true">{sober ? '💥' : '🍺'}</span>}
          </button>
        );
      })}

      {promoting && (
        <Modal
          top
          title="👑 Cosa diventa?"
          onClose={() => setPromoting(null)}
          actions={<button className="btn btn-outline btn-block" onClick={() => setPromoting(null)}>Annulla</button>}
        >
          <div className="scacco-promotions">
            {promoting.map((m) => (
              <button key={m.promotion} className="scacco-promotion" onClick={() => play(m)}>
                <Piece piece={`${position.turn}${m.promotion}`} />
                {pieceName(m.promotion)}
              </button>
            ))}
          </div>
        </Modal>
      )}
    </div>
  );
}
