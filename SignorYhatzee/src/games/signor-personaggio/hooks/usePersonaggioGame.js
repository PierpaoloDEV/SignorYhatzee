import { useAutosave, useSaved } from '../../../hooks/useAutosave';
import { useGame } from '../../../hooks/useGame';
import { uniqueNames } from '../../../utils/players';
import { useSober } from '../../../utils/sober';
import * as engine from '../utils/engine';

const SETUP = { screen: 'setup', playerNames: ['', '', ''] };

export function usePersonaggioGame() {
  const sober = useSober();
  const readSaved = useSaved('personaggio');
  const [game, setGame] = useGame(() => ({ ...SETUP, ...readSaved() }));
  useAutosave('personaggio', game, { playing: game.screen !== 'setup' });

  const play = (move) => (...args) => setGame((g) => move(g, ...args));
  return {
    game,
    setPlayerNames: (playerNames) => setGame((g) => ({ ...g, playerNames })),
    startGame: () => setGame((g) => engine.newGame(uniqueNames(g.playerNames), sober)),
    resetGame: () => setGame(({ playerNames }) => ({ ...SETUP, playerNames })),
    write: play(engine.write),
    writeRandom: play(engine.writeRandom),
    ask: play(engine.ask),
    answer: play(engine.answer),
    giveUp: play(engine.giveUp),
    skip: play(engine.skip),
    closePopup: play(engine.closePopup),
  };
}
