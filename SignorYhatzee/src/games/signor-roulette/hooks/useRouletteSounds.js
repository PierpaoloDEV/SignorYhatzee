import { useSound } from '../../../hooks/useSound';
import { SHELL_MS, hideAt, isWounded, stageKey } from '../stages';

const ITEM_SOUNDS = {
  beer: 'pop', flip: 'slot', blend: 'wind', extra: 'unlock', saw: 'roar', double: 'start', cuffs: 'unlock', smoke: 'cough', remote: 'rewind', phone: 'ding', lens: 'psst',
};

function resultSounds(game) {
  const { type, live, item, good, died, sips } = game.event;
  const drink = (at) => (sips > 0 ? [['drink', at]] : []);
  const wound = isWounded(game) ? [[died ? 'gong' : 'bolt', 1], ...drink(1.7)] : [];
  if (type === 'shot') return [[live ? 'shot' : 'pop', 0], ...(live ? wound : drink(0.5))];
  if (item === 'pill') return [[good ? 'yes' : 'fart', 0], ...wound];
  return [[ITEM_SOUNDS[item], 0], ...drink(0.4)];
}

export function useRouletteSounds({ game, stage }) {
  useSound(stageKey(stage, game), () => {
    switch (stage?.type) {
      case 'round': return 'gong';
      case 'load': return [
        ...Array.from({ length: game.loaded.live + game.loaded.blank }, (_, i) => ['tick', (i * SHELL_MS) / 1000]),
        ['unlock', hideAt(game) / 1000],
      ];
      case 'aim': return [['tick', 0.7], ['tick', 1], ['tick', 1.35], ['tick', 1.65]];
      case 'result': return resultSounds(game);
      default: return null;
    }
  });
  useSound(game.count, () => ['give', 'memory', 'round'].includes(game.event?.type) && game.event.sips > 0 && 'drink');
}
