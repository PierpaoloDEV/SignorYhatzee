import { useSound } from '../../../hooks/useSound';
import { phaseSounds, popupSounds } from '../sounds';

const popupKey = ({ round, queue: [popup, ...rest] }) => popup && `${round}-${rest.length}-${popup.type}-${popup.pig ?? ''}`;

export function useMaialeSounds({ game, phase }) {
  const { screen, players, queue } = game;
  const picked = screen === 'pick' ? players.filter((p) => p.pig !== null).length : null;
  useSound(picked, (count, before) => before !== null && count > before && 'oink');
  useSound(screen, (now, before) => now === 'race' && before === 'pick' && 'start');
  useSound(phase, () => phaseSounds(phase, game));
  useSound(screen === 'race' && phase === null && queue.length > 0 ? popupKey(game) : null, () => popupSounds(game));
}
