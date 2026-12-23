import { useState } from 'react';
import GameHeader from '../../../components/GameHeader';
import PassPhone from '../../../components/PassPhone';
import QuestCard from './QuestCard';
import RulesInfo from './RulesInfo';

// Il telefono passa a un giocatore, che legge la sua missione da solo
export default function ReadScreen({ state, onExit }) {
  const { game, markRead } = state;
  const [shown, setShown] = useState(false);
  const player = game.players[game.toRead[0]];

  return (
    <div className="app">
      <GameHeader game="quest" onBack={onExit}><RulesInfo /></GameHeader>
      <main className="app-main">
        {shown ? (
          <div className="panel pass-phone" style={{ '--player-color': player.color }}>
            <p className="subtitle">La missione di <strong>{player.name}</strong></p>
            <QuestCard quest={player.quest} />
            <button className="btn btn-primary btn-block" onClick={markRead}>🙈 Letta, nascondi</button>
          </div>
        ) : (
          <PassPhone player={player} hint="Gli altri non guardino!" label={`👀 Sono ${player.name}, mostra`} onReady={() => setShown(true)} />
        )}
      </main>
    </div>
  );
}
