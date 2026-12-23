import { useEffect, useRef, useState } from 'react';
import { useAutosave } from '../../../hooks/useAutosave';
import { uniqueNames } from '../../../utils/players';
import { load } from '../../../utils/storage';
import * as engine from '../utils/engine';

// Durata delle animazioni, vedi signor-maiale.css e Throws.jsx
const RUN_MS = 900;
const DISASTER_MS = 2400;
const EVENT_MS = 1300;
const DEATH_MS = 2000; // le morti hanno una scena più lunga
const THROW_MS = 1000;

const SETUP = { screen: 'setup', playerNames: ['', ''], pigCount: 4 };
const STILL = { phase: null, throws: [] };

// Un randagio che fa bere tutti lancia una birra a ogni maiale scelto
function strayThrows({ log, players }) {
  const targets = new Set(players.map((p) => p.pig));
  const stray = log.find((l) => l.type === 'drink' && !targets.has(l.pig));
  return stray ? [...targets].map((to) => ({ from: stray.pig, to })) : [];
}

export function useMaialeGame() {
  const [game, setGame] = useState(() => load('maiale') || SETUP);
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
    const steps = [next.disaster ? { phase: 'disaster', ms: DISASTER_MS } : { phase: 'run', ms: RUN_MS }];
    const deadly = !next.disaster && next.log.some((l) => l.type === 'death');
    if (next.log.length > 0) steps.push({ phase: 'event', throws: strayThrows(next), ms: deadly ? DEATH_MS : EVENT_MS });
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
    // Anche per la rivincita: si riscelgono i maiali
    startGame: () => { animate([]); setGame((g) => engine.newRace({ ...g, playerNames: uniqueNames(g.playerNames) })); },
    resetGame: () => { animate([]); setGame(({ playerNames, pigCount }) => ({ ...SETUP, playerNames, pigCount })); },
    pickPig: (pig) => setGame((g) => engine.pickPig(g, pig)),
    undoPick: () => setGame(engine.undoPick),
    run,
    closePopup: () => setGame(engine.closePopup),
    giveSip,
    dope: (player) => playPower(engine.dope(game, player)),
    avenge: (player, pig) => playPower(engine.avenge(game, player, pig)),
  };
}
