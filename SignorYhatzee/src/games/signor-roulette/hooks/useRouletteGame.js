import { useEffect, useRef, useState } from 'react';
import { useAutosave, useSaved } from '../../../hooks/useAutosave';
import { useGame } from '../../../hooks/useGame';
import { uniqueNames } from '../../../utils/players';
import { useSober } from '../../../utils/sober';
import { MAX_PLAYERS } from '../constants';
import { stageMs } from '../stages';
import * as engine from '../utils/engine';

export function useRouletteGame() {
  const sober = useSober();
  const readSaved = useSaved('roulette');
  const [game, setGame, latest] = useGame(() => ({ ...engine.SETUP, ...readSaved() }));
  // La scena in corso, vedi stages.js: finché dura non si può fare altro
  const [stage, setStage] = useState(null);
  const timer = useRef(null);
  const moving = useRef(false); // c'è una scena, anche se non si è ancora vista

  useEffect(() => () => clearTimeout(timer.current), []);
  useAutosave('roulette', game, { playing: game.screen !== 'setup', busy: stage !== null });

  function show(next, after) {
    moving.current = true;
    setStage(next);
    timer.current = setTimeout(after, stageMs(next, latest.current));
  }

  // Finita una scena: se la papera è scarica si ricarica, se no si torna a giocare
  function goOn() {
    const { event, loads } = latest.current;
    if (!engine.needsLoad(latest.current)) {
      moving.current = false;
      setStage(null);
    } else if (event.type === 'round' && loads === 0 && latest.current.rounds.length > 1 && !event.shown) {
      setGame((g) => ({ ...g, event: { ...g.event, shown: true } }));
      show({ type: 'round' }, goOn);
    } else {
      setGame(engine.loadGun);
      show({ type: 'load' }, goOn);
    }
  }

  const restart = (next) => {
    clearTimeout(timer.current);
    moving.current = false;
    setStage(null);
    setGame(next);
  };
  const start = (next) => { restart(next); goOn(); };

  // Una mossa che vale mostra il suo risultato, poi si va avanti
  const act = (move) => {
    if (moving.current) return;
    const before = latest.current;
    if (setGame(move) === before) return;
    show({ type: 'result' }, goOn);
  };

  return {
    game,
    stage,
    setPlayerNames: (playerNames) => setGame((g) => ({ ...g, playerNames })),
    setMode: (mode) => setGame((g) => ({ ...g, mode })),
    setBraveGives: (braveGives) => setGame((g) => ({ ...g, braveGives })),
    setMissDrinks: (missDrinks) => setGame((g) => ({ ...g, missDrinks })),
    startGame: () => start((g) => engine.newGame({ ...g, playerNames: uniqueNames(g.playerNames).slice(0, MAX_PLAYERS), sober })),
    rematch: () => start(engine.newGame),
    resetGame: () => restart(({ playerNames, mode, braveGives, missDrinks }) => ({ ...engine.SETUP, playerNames, mode, braveGives, missDrinks })),
    shoot: (target) => {
      if (moving.current || !engine.canShoot(latest.current, target)) return;
      show({ type: 'aim', target }, () => {
        setGame((g) => engine.shoot(g, target));
        show({ type: 'result' }, goOn);
      });
    },
    playItem: (choice) => act((g) => engine.playItem(g, choice)),
    remember: () => { if (!moving.current) setGame(engine.remember); },
    closePeek: () => {
      if (moving.current || latest.current.pending?.type !== 'peek') return;
      setGame(engine.closePeek);
      goOn();
    },
    proceed: (to) => {
      if (moving.current) return;
      const before = latest.current;
      if (setGame((g) => engine.proceed(g, to)) !== before) goOn();
    },
  };
}
