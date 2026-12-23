import { isPresent, useOnline } from '../../online/context';
import { useShared } from '../../online/useShared';
import { usePersonaggioGame } from './hooks/usePersonaggioGame';
import { answererOf, knownBy, publicGame } from './utils/engine';
import SetupScreen from './components/SetupScreen';
import WriteScreen from './components/WriteScreen';
import PlayScreen from './components/PlayScreen';
import GameOverScreen from './components/GameOverScreen';
import './signor-personaggio.css';

const SCREENS = { setup: SetupScreen, write: WriteScreen, play: PlayScreen, over: GameOverScreen };

export default function PersonaggioGame({ onExit }) {
  const net = useOnline();
  const isHere = net ? (name) => isPresent(net, name) : undefined;

  const state = useShared(usePersonaggioGame(), {
    loose: ['write'], // scrivono tutti insieme
    who: ({ game }, action, args) => {
      if (!game.players) return undefined;
      switch (action) {
        case 'write':
        case 'writeRandom': return game.players[args[0]]?.name;
        case 'answer': return game.players[answererOf(game, isHere)].name;
        case 'ask':
        case 'giveUp':
        case 'closePopup': return game.players[game.turn].name;
        default: return undefined;
      }
    },
    publicView: ({ game }) => ({ game: publicGame(game) }),
    secretOf: ({ game }, name) => (game.players ? knownBy(game, name) : null),
  });

  const Screen = SCREENS[state.game.screen];
  return <Screen state={state} isHere={isHere} onExit={onExit} />;
}
