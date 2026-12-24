import { useEffect, useRef, useState } from 'react';
import { useAutosave, useSaved } from '../../../hooks/useAutosave';
import { useGame } from '../../../hooks/useGame';
import { isPresent, useOnline } from '../../../online/context';
import { uniqueNames } from '../../../utils/players';
import { useSober } from '../../../utils/sober';
import { DEFAULT_FINISH, PAUSE_S } from '../constants';
import { EXTRA_S } from '../sounds';
import * as engine from '../utils/engine';

// Durata delle animazioni, vedi signor-maiale.css e Throws.jsx
const RUN_MS = 900;
const DISASTER_MS = 2400;
const EVENT_MS = 1300;
const SCENE_MS = 2000; // morti, slot machine e viaggio nel tempo hanno una scena più lunga
const SCENES = ['death', 'slot', 'rewind'];
const THROW_MS = 1000;

const SETUP = { screen: 'setup', playerNames: ['', ''], pigCount: 4, finish: DEFAULT_FINISH };
const STILL = { phase: null, throws: [] };

export function useMaialeGame() {
  const net = useOnline();
  const sober = useSober();
  const readSaved = useSaved('maiale');
  const [game, setGame, latest] = useGame(() => ({ ...SETUP, ...readSaved() }));
  // Il risultato è già deciso e salvato: l'animazione lo mostra, le finestre aspettano
  const [animation, setAnimation] = useState(STILL);
  const timer = useRef(null);
  const moving = useRef(false); // c'è un'animazione, anche se non si è ancora vista
  const waiting = useRef([]); // abilità arrivate durante un'animazione o con una finestra aperta
  const [rested, setRested] = useState(null); // l'ultimo momento per cui la pausa è finita

  useEffect(() => () => clearTimeout(timer.current), []);
  useAutosave('maiale', game, { playing: game.screen !== 'setup' });

  // Online, dopo ogni giro l'host aspetta un po': gli altri possono usare la loro abilità.
  // Se qualcuno la usa la pausa riparte, se nessuno ne ha più non serve
  const moment = game.players && `${game.round}-${game.players.filter((p) => p.doped).length}-${game.players.filter((p) => p.avenged).length}-${game.pigs.filter((p) => p.cured).length}`;
  const pausing = !!net?.isHost && !animation.phase && engine.canAct(game) && game.round > 0 && rested !== moment
    && game.players.some((p, i) => p.name !== net.me.name && isPresent(net, p.name) && engine.hasPower(game, i));
  useEffect(() => {
    if (!pausing) return undefined;
    const wait = setTimeout(() => setRested(moment), PAUSE_S * 1000);
    return () => clearTimeout(wait);
  }, [pausing, moment]);

  // steps: [{ phase, throws, ms }], uno dopo l'altro
  function animate([step, ...rest]) {
    clearTimeout(timer.current);
    moving.current = !!step;
    if (!step) {
      setAnimation(STILL);
      playWaiting();
      return;
    }
    setAnimation({ phase: step.phase, throws: step.throws ?? [] });
    timer.current = setTimeout(() => animate(rest), step.ms);
  }

  // Un'abilità confermata mentre i maiali corrono non va persa: si usa appena finito
  function playPower(power) {
    if (moving.current || !engine.canAct(latest.current)) {
      waiting.current.push(power);
      return;
    }
    const before = latest.current;
    if (setGame(power) !== before) animate([{ phase: 'event', ms: EVENT_MS }]);
  }

  function playWaiting() {
    while (waiting.current.length > 0 && !moving.current && engine.canAct(latest.current)) playPower(waiting.current.shift());
  }

  const restart = (next) => {
    waiting.current = [];
    animate([]);
    setGame(next);
  };

  const run = () => {
    if (moving.current || pausing || !engine.canAct(latest.current)) return;
    const next = setGame(engine.playRound(latest.current));
    const steps = [{ phase: 'run', ms: RUN_MS }];
    if (next.disaster) steps[0] = { phase: 'disaster', ms: DISASTER_MS + (EXTRA_S[next.disaster] ?? 0) * 1000 };
    const long = next.disaster !== 'nuke' && next.log.some((l) => SCENES.includes(l.type));
    if (next.log.length > 0) steps.push({ phase: 'event', ms: long ? SCENE_MS : EVENT_MS });
    animate(steps);
  };

  const giveSip = (to) => {
    const before = latest.current;
    if (moving.current || setGame((g) => engine.giveSip(g, to)) === before) return;
    const { from } = before.queue[0];
    animate([{ phase: 'throw', throws: [{ from: before.players[from].pig, to: before.players[to].pig }], ms: THROW_MS }]);
  };

  return {
    game,
    ...animation,
    pausing,
    host: net?.isHost ? net.me.name : null,
    setPlayerNames: (playerNames) => setGame((g) => ({ ...g, playerNames })),
    setPigCount: (pigCount) => setGame((g) => ({ ...g, pigCount })),
    setFinish: (finish) => setGame((g) => ({ ...g, finish })),
    // Anche per la rivincita: si riscelgono i maiali
    startGame: () => restart((g) => engine.newRace({ ...g, playerNames: uniqueNames(g.playerNames), sober })),
    resetGame: () => restart(({ playerNames, pigCount, finish }) => ({ ...SETUP, playerNames, pigCount, finish })),
    pickPig: (pig, player, skin) => setGame((g) => engine.pickPig(g, pig, player, skin)),
    undoPick: () => setGame(engine.undoPick),
    run,
    closePopup: () => { setGame(engine.closePopup); playWaiting(); },
    giveSip,
    dope: (player) => playPower((g) => engine.dope(g, player)),
    cure: (player) => playPower((g) => engine.cure(g, player)),
    avenge: (player, pig) => playPower((g) => engine.avenge(g, player, pig)),
  };
}
