import GameHeader from '../../../components/GameHeader';
import TurnBanner from '../../../components/TurnBanner';
import { PIGS } from '../constants';
import { ownersOf, pickingPlayer } from '../utils/engine';

export default function PickScreen({ state, onExit }) {
  const { game, pickPig, undoPick, resetGame } = state;
  const player = pickingPlayer(game);

  return (
    <div className="app">
      <GameHeader game="maiale" onBack={onExit} onNewGame={resetGame} />
      <main className="app-main">
        <TurnBanner name={game.players[player].name}><small>Scegli il tuo maiale</small></TurnBanner>

        <div className="pig-grid">
          {game.pigs.map((_, i) => {
            const names = ownersOf(game, i).map((o) => game.players[o].name).join(', ');
            return (
              <button key={i} className="pig-card" style={{ '--pig-color': PIGS[i].color }} onClick={() => pickPig(i)}>
                <span className="pig-card-icon">🐷</span>
                <strong>{PIGS[i].name}</strong>
                <small>{names || 'libero'}</small>
              </button>
            );
          })}
        </div>

        <div className="btn-row pick-actions">
          <button className="btn btn-outline" disabled={player === 0} onClick={undoPick}>↩ Annulla</button>
          <button className="btn btn-outline" onClick={() => pickPig(Math.floor(Math.random() * game.pigCount))}>🎲 A caso</button>
        </div>
      </main>
    </div>
  );
}
