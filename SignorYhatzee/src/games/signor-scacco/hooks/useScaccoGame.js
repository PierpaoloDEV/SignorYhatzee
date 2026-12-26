import { useAutosave, useSaved } from '../../../hooks/useAutosave';
import { useGame } from '../../../hooks/useGame';
import { useOnline } from '../../../online/context';
import { uniqueNames } from '../../../utils/players';
import { useSober } from '../../../utils/sober';
import * as engine from '../utils/engine';

export function useScaccoGame() {
  const net = useOnline();
  const sober = useSober();
  const readSaved = useSaved('scacco');
  const [game, setGame] = useGame(() => ({ ...engine.SETUP, ...readSaved() }));
  useAutosave('scacco', game, { playing: game.screen !== 'setup' });

  const patch = (key) => (value) => setGame((g) => ({ ...g, [key]: value }));

  return {
    game,
    host: net?.isHost ? net.me.name : null,
    setPlayerNames: patch('playerNames'),
    setKind: patch('kind'),
    setWhite: patch('white'),
    startGame: () => setGame((g) => engine.newGame({ ...g, playerNames: uniqueNames(g.playerNames), sober })),
    rematch: () => setGame(engine.rematch),
    resetGame: () => setGame(({ playerNames, kind, white }) => ({ ...engine.SETUP, playerNames, kind, white })),
    move: (chosen) => setGame((g) => engine.move(g, chosen)),
    rethink: () => setGame(engine.rethink),
    offerDraw: () => setGame(engine.offerDraw),
    answerDraw: (accepted) => setGame((g) => engine.answerDraw(g, accepted === true)),
    resign: (player) => setGame((g) => engine.resign(g, player)),
    closeGame: () => setGame(engine.closeGame),
  };
}
