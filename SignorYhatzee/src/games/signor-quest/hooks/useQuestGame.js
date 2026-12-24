import { useEffect, useState } from 'react';
import { isPresent, useOnline } from '../../../online/context';
import { useAutosave, useSaved } from '../../../hooks/useAutosave';
import { useGame } from '../../../hooks/useGame';
import { uniqueNames } from '../../../utils/players';
import { useSober } from '../../../utils/sober';
import { load, save } from '../../../utils/storage';
import { DEFAULT_END, DEFAULT_HAND } from '../constants';
import * as engine from '../utils/engine';

const SETUP = { screen: 'setup', playerNames: ['', '', ''], end: DEFAULT_END, hand: DEFAULT_HAND };
const CUSTOM = 'quest-custom'; // le missioni scritte dal gruppo restano anche per le prossime serate

export function useQuestGame() {
  const net = useOnline();
  const sober = useSober();
  const readSaved = useSaved('quest');
  const [game, setGame] = useGame(() => ({ ...SETUP, ...engine.upgrade(readSaved()) }));
  const [customQuests, setCustomQuests] = useState(() => load(CUSTOM) ?? []);
  useAutosave('quest', game, { playing: game.screen !== 'setup' });

  // Online il tempo scade da solo, anche mentre si gioca ad altro
  const isHost = !!net?.isHost;
  const endsAt = game.screen === 'play' && !game.ending ? game.endsAt : null;
  useEffect(() => {
    if (!isHost || endsAt === null) return undefined;
    const timer = setTimeout(() => setGame(engine.finish), Math.max(0, endsAt - Date.now()));
    return () => clearTimeout(timer);
  }, [isHost, endsAt, setGame]);

  const changeCustom = (list) => {
    setCustomQuests(list);
    save(CUSTOM, list);
  };
  // Le mosse che dipendono dall'ora la leggono al momento del tocco
  const play = (move) => (...args) => setGame((g) => move(g, ...args));
  const playNow = (move) => (...args) => {
    const now = Date.now();
    setGame((g) => move(g, ...args, now));
  };

  return {
    game,
    customQuests,
    addCustom: (quest) => changeCustom([...customQuests, quest]),
    removeCustom: (index) => changeCustom(customQuests.filter((_, i) => i !== index)),
    setPlayerNames: (playerNames) => setGame((g) => ({ ...g, playerNames })),
    setEnd: (end) => setGame((g) => ({ ...g, end })),
    setHand: (hand) => setGame((g) => ({ ...g, hand })),
    startGame: () => {
      const now = Date.now();
      setGame((g) => engine.newGame({ playerNames: uniqueNames(g.playerNames), end: g.end, hand: g.hand, customQuests, remote: !!net, sober }, now));
    },
    resetGame: () => setGame(({ playerNames, end, hand }) => ({ ...SETUP, playerNames, end, hand })),
    markRead: play(engine.markRead),
    review: play(engine.review),
    complete: play(engine.complete),
    skip: play(engine.skip),
    accuse: playNow(engine.accuse),
    giveSip: play(engine.giveSip),
    closePopup: play(engine.closePopup),
    finish: play(engine.finish),
    // Solo online
    reveal: play(engine.reveal),
    vote: (voter, player, ok, text) => {
      const present = game.players.flatMap((p, i) => (isPresent(net, p.name) ? [i] : []));
      setGame((g) => engine.vote(g, voter, player, ok, present, text));
    },
    startAccuse: playNow(engine.startAccuse),
    judge: playNow(engine.judge),
    withdraw: play(engine.withdraw),
    join: play(engine.join),
  };
}
