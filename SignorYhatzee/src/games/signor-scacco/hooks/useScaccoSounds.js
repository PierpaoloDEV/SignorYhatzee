import { useSound } from '../../../hooks/useSound';

const drinkAt = (sips, at) => (sips.some((n) => n > 0) ? [['drink', at]] : []);

function eventSound({ type, pieces, castle, promotion, check, sips }) {
  if (type !== 'move') return [['no', 0], ...drinkAt(sips, 0.7)];
  return [
    [pieces.length > 0 ? 'pop' : 'step', 0],
    ...(castle ? [['step', 0.18]] : []),
    ...(promotion ? [['yes', 0.2]] : []),
    ...(check ? [['ding', 0.2]] : []),
    ...drinkAt(sips, 0.6),
  ];
}

export function useScaccoSounds({ event, count, result }) {
  // La fine ha il suo suono
  useSound(count, () => event && !result && eventSound(event));
  useSound(result, (end) => end && [[end.winner === null ? 'trombone' : 'gong', 0], ...drinkAt(end.sips, 1.4)]);
}
