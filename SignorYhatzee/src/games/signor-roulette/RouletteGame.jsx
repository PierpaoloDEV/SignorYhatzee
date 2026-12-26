import { withPlaces } from '../../online/evening';
import { useShared } from '../../online/useShared';
import { useRouletteGame } from './hooks/useRouletteGame';
import { useRouletteSounds } from './hooks/useRouletteSounds';
import { placeValue, publicGame, secretFor } from './utils/engine';
import SetupScreen from './components/SetupScreen';
import PlayScreen from './components/PlayScreen';
import GameOverScreen from './components/GameOverScreen';
import './signor-roulette.css';

const SCREENS = { setup: SetupScreen, game: PlayScreen, over: GameOverScreen };

// Online gioca chi è di turno. L'ordine dei colpi non esce mai dal telefono dell'host
const RULES = {
  who: ({ game }, action) => {
    if (game.screen !== 'game') return undefined;
    switch (action) {
      case 'shoot':
      case 'playItem':
      case 'remember': return game.players[game.turn].name;
      case 'closePeek':
      case 'proceed': return game.players[game.pending?.from]?.name;
      default: return undefined;
    }
  },
  publicView: ({ game, stage }) => ({ game: publicGame(game), stage }),
  secretOf: ({ game }, name) => (game.players ? secretFor(game, name) : null),
  result: ({ game }) => {
    if (game.screen === 'setup') return null;
    const rows = game.players.map(({ name, drunk }) => ({ name, sips: drunk }));
    const over = game.screen === 'over';
    return { over, players: over ? withPlaces(rows, rows.map((_, i) => placeValue(game, i))) : rows };
  },
};

export default function RouletteGame({ onExit }) {
  const state = useShared(useRouletteGame(), RULES);
  useRouletteSounds(state);
  const Screen = SCREENS[state.game.screen];
  return <Screen state={state} onExit={onExit} />;
}
