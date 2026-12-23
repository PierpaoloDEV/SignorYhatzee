import { useEffect, useState } from 'react';
import Modal from '../../../components/Modal';
import { useSound } from '../../../hooks/useSound';
import { newsSound } from '../sounds';
import { LAST_SIPS, SKIP_SIPS, WRONG_SIPS } from '../utils/engine';
import PlayerButtons from '../../../components/PlayerButtons';
import QuestCard from './QuestCard';

const NEWS_MS = 6000;
const sips = (n) => `${n} ${n === 1 ? 'sorso' : 'sorsi'}`;

function newsText(item, { players, sober }, me) {
  const name = players[item.player]?.name;
  const by = players[item.by]?.name;
  switch (item.type) {
    case 'done': return `✅ ${name} ha compiuto la missione: «${item.quest.text}»`;
    case 'rejected': return `👎 La missione di ${name} non vale`;
    case 'caught': return `🚨 ${by} ha beccato ${name}${sober ? '' : `, che beve ${sips(item.quest.level)}`}: «${item.quest.text}»`;
    case 'wrong': return `😇 ${by} ha accusato ${name} a torto e ${sober ? 'perde 1 punto, se ne ha' : `beve ${sips(WRONG_SIPS)}`}`;
    case 'skipped': return `🔄 ${name} cambia missione e ${sober ? 'perde 1 punto, se ne ha' : `beve ${sips(SKIP_SIPS)}`}`;
    case 'sip': return item.player === me ? `🍺 ${by} ti fa bere ${sips(1)}!` : null; // agli altri non interessa
    case 'join': return `👋 ${name} è entrato in Signor Quest`;
    case 'end': return `🏁 Signor Quest è finito!${item.players.length > 0 && !sober ? ` ${item.players.map((i) => players[i].name).join(', ')}: ${LAST_SIPS} sorsi a chi è ultimo` : ''}`;
    default: return null;
  }
}

// Gli ultimi avvisi, in cima allo schermo per qualche secondo
function News({ game, me }) {
  const [seen, setSeen] = useState(game.newsCount);
  const fresh = game.news.filter((n) => n.id >= seen).map((n) => ({ id: n.id, text: newsText(n, game, me) })).filter((n) => n.text);
  useEffect(() => {
    if (game.newsCount <= seen) return undefined;
    const timer = setTimeout(() => setSeen(game.newsCount), NEWS_MS);
    return () => clearTimeout(timer);
  }, [game.newsCount, seen]);
  useSound(game.newsCount, (_, before) => newsSound(game, me, before), { always: true });
  // Una partita nuova ricomincia a contare da capo
  if (seen > game.newsCount) setSeen(game.newsCount);

  if (fresh.length === 0) return null;
  return (
    <button className="quest-news" onClick={() => setSeen(game.newsCount)}>
      {fresh.slice(-3).map((n) => <span key={n.id}>{n.text}</span>)}
    </button>
  );
}

// Quello che Signor Quest chiede a me, sopra a qualsiasi gioco: una cosa alla volta
function Request({ state, me }) {
  const { game, can, judge, vote, giveSip } = state;

  const accusation = game.trials.find((t) => t.type === 'accuse' && t.player === me);
  const revealed = me >= 0 && game.trials.find((t) => t.type === 'reveal' && t.player !== me && t.votes[me] === undefined);
  useSound(accusation?.by, (by) => by !== undefined && 'gong', { always: true });
  useSound(revealed ? revealed.player : null, (player) => player !== null && 'turn', { always: true });

  if (accusation) {
    const { name, color } = game.players[accusation.by];
    return (
      <Modal
        top
        color={color}
        title={`👉 ${name} ti accusa!`}
        actions={(
          <div className="btn-row">
            <button className="btn btn-outline" onClick={() => judge(me, false)}>😇 Sbagliato</button>
            <button className="btn btn-primary" onClick={() => judge(me, true)}>😱 Beccato</button>
          </div>
        )}
      >
        <p className="modal-text">«{accusation.guess}»</p>
        {state.secret && <QuestCard quest={state.secret} />}
        <p className="hint">Rispondi sinceramente: a fine partita si vedono tutte le missioni!</p>
      </Modal>
    );
  }

  // L'host distribuisce anche per chi si è scollegato
  const give = game.queue.find((q) => q.from === me) ?? game.queue.find((q) => can('giveSip', me, q.from));
  if (give) {
    const { name, color } = game.players[give.from];
    const whose = give.from === me ? '' : ` (per ${name})`;
    return (
      <Modal top color={color} title={give.win ? `🏆 Hai vinto Signor Quest!${whose}` : `🎯 Missione compiuta!${whose}`}>
        <p className="modal-text">Chi beve? 🍺</p>
        <p className="subtitle quest-left">{give.left === 1 ? 'Ultimo sorso' : `Restano ${give.left} sorsi`} da distribuire</p>
        <PlayerButtons players={game.players} except={give.from} noteOf={(i) => `🍺 ${game.players[i].drunk}`} onPick={(i) => giveSip(i, give.from)} />
      </Modal>
    );
  }

  if (revealed) {
    const { name, color } = game.players[revealed.player];
    return (
      <Modal
        top
        color={color}
        title={`${name} dice di avercela fatta`}
        actions={(
          <div className="btn-row">
            <button className="btn btn-outline" onClick={() => vote(me, revealed.player, false)}>👎 Non vale</button>
            <button className="btn btn-primary" onClick={() => vote(me, revealed.player, true)}>👍 Vale!</button>
          </div>
        )}
      >
        <QuestCard quest={revealed.quest} />
        <p className="hint">Decide la maggioranza. In parità ha ragione {name}.</p>
      </Modal>
    );
  }
  return null;
}

export default function OnlineAlerts({ state }) {
  const { game, online } = state;
  const me = game.players.findIndex((p) => p.name === online.me.name);
  return (
    <>
      {online.isConnected && game.screen === 'play' && <Request state={state} me={me} />}
      <News game={game} me={me} />
    </>
  );
}
