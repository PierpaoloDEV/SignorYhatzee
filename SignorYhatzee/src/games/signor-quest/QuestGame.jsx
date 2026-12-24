import { withPlaces } from '../../online/evening';
import { useShared } from '../../online/useShared';
import { useQuestGame } from './hooks/useQuestGame';
import { useSound } from '../../hooks/useSound';
import { popupSound } from './sounds';
import { publicGame, standings } from './utils/engine';
import SetupScreen from './components/SetupScreen';
import ReadScreen from './components/ReadScreen';
import PlayScreen from './components/PlayScreen';
import OnlinePlay from './components/OnlinePlay';
import OnlineAlerts from './components/OnlineAlerts';
import GameOverScreen from './components/GameOverScreen';
import './signor-quest.css';

// Online ognuno agisce per sé: in quale argomento sta il giocatore che fa la mossa
const PLAYER_ARG = { reveal: 0, withdraw: 0, startAccuse: 0, skip: 0, vote: 0, judge: 0, giveSip: 1 };
const RULES = {
  loose: [...Object.keys(PLAYER_ARG), 'join'],
  who: ({ game }, action, args) => {
    if (action === 'join') return args[0];
    return game.players?.[args[PLAYER_ARG[action]]]?.name;
  },
  publicView: ({ game }) => ({ game: publicGame(game), customQuests: [] }),
  secretOf: ({ game }, name) => game.players?.find((p) => p.name === name)?.quests,
  result: ({ game }) => {
    if (game.screen === 'setup') return null;
    const rows = game.players.map(({ name, drunk }) => ({ name, sips: drunk }));
    // Con zero punti a testa non vince nessuno
    const ranked = game.screen === 'over' && standings(game).winners.length > 0;
    return { over: game.screen === 'over', players: ranked ? withPlaces(rows, game.players.map((p) => p.points)) : rows };
  },
};

export default function QuestGame({ onExit }) {
  const state = useShared(useQuestGame(), RULES);
  const { game: { screen, queue, toRead, history, sober }, online } = state;
  // Online ci pensano gli avvisi
  useSound((!online && queue?.[0]) || null, (popup, before) => popupSound(popup, before, sober));

  let content;
  if (screen === 'setup') content = <SetupScreen state={state} onExit={onExit} />;
  else if (screen === 'over') content = <GameOverScreen state={state} onExit={onExit} />;
  else if (online) content = <OnlinePlay state={state} onExit={onExit} />;
  else if (queue.length === 0 && toRead.length > 0) {
    // La chiave cambia a ogni lettura: le missioni di chi viene dopo partono sempre nascoste
    content = <ReadScreen key={`${toRead[0]}-${toRead.length}-${history.length}`} state={state} onExit={onExit} />;
  } else content = <PlayScreen state={state} onExit={onExit} />;

  if (!online) return content;
  // Gli avvisi compaiono anche mentre si gioca ad altro
  return (
    <>
      <div hidden={!online.visible}>{content}</div>
      {screen !== 'setup' && <OnlineAlerts state={state} />}
    </>
  );
}
