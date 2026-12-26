import { withPlaces } from '../../online/evening';
import { useShared } from '../../online/useShared';
import { useScaccoGame } from './hooks/useScaccoGame';
import { useScaccoSounds } from './hooks/useScaccoSounds';
import { currentPlayer } from './utils/engine';
import SetupScreen from './components/SetupScreen';
import PlayScreen from './components/PlayScreen';
import GameOverScreen from './components/GameOverScreen';
import './signor-scacco.css';

const SCREENS = { setup: SetupScreen, game: PlayScreen, over: GameOverScreen };

// Online gioca chi è di turno; chi ha appena mosso può ripensarci
const RULES = {
  who: ({ game }, action, args) => {
    if (game.screen !== 'game') return undefined;
    const current = currentPlayer(game);
    switch (action) {
      case 'move':
      case 'offerDraw': return game.players[current];
      case 'rethink': return game.players[1 - current];
      case 'answerDraw': return game.players[1 - (game.offer ?? current)];
      case 'resign': return game.players[args[0]];
      default: return undefined;
    }
  },
  result: ({ game }) => {
    if (game.screen === 'setup') return null;
    const rows = game.players.map((name, i) => ({ name, sips: game.drunk[i] }));
    const over = game.screen === 'over';
    // Con la patta non vince nessuno
    const won = over && game.result.winner !== null;
    return { over, players: won ? withPlaces(rows, rows.map((_, i) => (i === game.result.winner ? 1 : 0))) : rows };
  },
};

export default function ScaccoGame({ onExit }) {
  const state = useShared(useScaccoGame(), RULES);
  useScaccoSounds(state.game);
  const Screen = SCREENS[state.game.screen];
  return <Screen state={state} onExit={onExit} />;
}
