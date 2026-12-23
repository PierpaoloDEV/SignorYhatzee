import { useEffect, useRef, useState } from 'react';
import { useAutosave } from '../../../hooks/useAutosave';
import { uniqueNames } from '../../../utils/players';
import { load } from '../../../utils/storage';
import * as engine from '../utils/engine';

export const MOVE_MS = 900; // durata della corsa sulla pista, vedi .pig nel CSS

const SETUP = { screen: 'setup', playerNames: ['', ''], pigCount: 4 };

export function useMaialeGame() {
  const [game, setGame] = useState(() => load('maiale') || SETUP);
  const [moving, setMoving] = useState(false); // i maiali corrono: finestre e morti aspettano
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);
  useAutosave('maiale', game, { playing: game.screen !== 'setup' });

  const animate = () => {
    clearTimeout(timer.current);
    setMoving(true);
    timer.current = setTimeout(() => setMoving(false), MOVE_MS);
  };
  const stop = () => {
    clearTimeout(timer.current);
    setMoving(false);
  };

  const run = () => {
    if (moving || !engine.canAct(game)) return;
    setGame(engine.runRound(game));
    animate();
  };

  return {
    game,
    moving,
    setPlayerNames: (playerNames) => setGame((g) => ({ ...g, playerNames })),
    setPigCount: (pigCount) => setGame((g) => ({ ...g, pigCount })),
    // Anche per la rivincita: si riscelgono i maiali
    startGame: () => { stop(); setGame((g) => engine.newRace({ ...g, playerNames: uniqueNames(g.playerNames) })); },
    resetGame: () => { stop(); setGame(({ playerNames, pigCount }) => ({ ...SETUP, playerNames, pigCount })); },
    pickPig: (pig) => setGame((g) => engine.pickPig(g, pig)),
    undoPick: () => setGame(engine.undoPick),
    run,
    closePopup: () => setGame(engine.closePopup),
    giveSip: (to) => setGame((g) => engine.giveSip(g, to)),
    dope: (player) => setGame((g) => engine.dope(g, player)),
    avenge: (player, pig) => setGame((g) => engine.avenge(g, player, pig)),
  };
}
