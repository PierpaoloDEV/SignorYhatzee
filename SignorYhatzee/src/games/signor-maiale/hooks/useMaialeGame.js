import { useEffect, useRef, useState } from 'react';
import { useAutosave, useSaved } from '../../../hooks/useAutosave';
import { uniqueNames } from '../../../utils/players';
import { useSober } from '../../../utils/sober';
import { DEFAULT_FINISH } from '../constants';
import { SIREN_S } from '../sounds';
import * as engine from '../utils/engine';

// Durata delle animazioni, vedi signor-maiale.css e Throws.jsx
const RUN_MS = 900;
const DISASTER_MS = 2400;
const EVENT_MS = 1300;
const DEATH_MS = 2000; // le morti hanno una scena più lunga
const THROW_MS = 1000;

const SETUP = { screen: 'setup', playerNames: ['', ''], pigCount: 4, finish: DEFAULT_FINISH };
const STILL = { phase: null, throws: [] };

export function useMaialeGame() {
  const sober = useSober();
  const readSaved = useSaved('maiale');
  const [game, setGame] = useState(() => ({ ...SETUP, ...readSaved() }));
  // Il risultato è già deciso e salvato: l'animazione lo mostra, le finestre aspettano
  const [animation, setAnimation] = useState(STILL);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);
  useAutosave('maiale', game, { playing: game.screen !== 'setup' });

  // steps: [{ phase, throws, ms }], uno dopo l'altro
  const animate = ([step, ...rest]) => {
    clearTimeout(timer.current);
    if (!step) {
      setAnimation(STILL);
      return;
    }
    setAnimation({ phase: step.phase, throws: step.throws ?? [] });
    timer.current = setTimeout(() => animate(rest), step.ms);
  };

  const run = () => {
    if (animation.phase || !engine.canAct(game)) return;
    const next = engine.playRound(game);
    setGame(next);
    const steps = [{ phase: 'run', ms: RUN_MS }];
    if (next.disaster) steps[0] = { phase: 'disaster', ms: DISASTER_MS + (next.disaster === 'nuke' ? SIREN_S * 1000 : 0) };
    const deadly = next.disaster !== 'nuke' && next.log.some((l) => l.type === 'death');
    if (next.log.length > 0) steps.push({ phase: 'event', ms: deadly ? DEATH_MS : EVENT_MS });
    animate(steps);
  };

  const giveSip = (to) => {
    const next = engine.giveSip(game, to);
    if (animation.phase || next === game) return;
    setGame(next);
    const { from } = game.queue[0];
    animate([{ phase: 'throw', throws: [{ from: game.players[from].pig, to: game.players[to].pig }], ms: THROW_MS }]);
  };

  const playPower = (next) => {
    if (animation.phase || next === game) return;
    setGame(next);
    animate([{ phase: 'event', ms: EVENT_MS }]);
  };

  return {
    game,
    ...animation,
    setPlayerNames: (playerNames) => setGame((g) => ({ ...g, playerNames })),
    setPigCount: (pigCount) => setGame((g) => ({ ...g, pigCount })),
    setFinish: (finish) => setGame((g) => ({ ...g, finish })),
    // Anche per la rivincita: si riscelgono i maiali
    startGame: () => { animate([]); setGame((g) => engine.newRace({ ...g, playerNames: uniqueNames(g.playerNames), sober })); },
    resetGame: () => { animate([]); setGame(({ playerNames, pigCount, finish }) => ({ ...SETUP, playerNames, pigCount, finish })); },
    pickPig: (pig, player) => setGame((g) => engine.pickPig(g, pig, player)),
    undoPick: () => setGame(engine.undoPick),
    run,
    closePopup: () => setGame(engine.closePopup),
    giveSip,
    dope: (player) => playPower(engine.dope(game, player)),
    avenge: (player, pig) => playPower(engine.avenge(game, player, pig)),
  };
}
