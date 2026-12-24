import { useState } from 'react';
import GameHeader from '../../../components/GameHeader';
import TurnBanner from '../../../components/TurnBanner';
import { isPresent } from '../../../online/context';
import { isTaken, ownersOf, pickingPlayer, pigOf } from '../utils/engine';
import Pig from './Pig';
import SkinPicker from './SkinPicker';

// Online: tocca a me o, se sono l'host, a chi è scollegato e non ha ancora scelto
function roomPicker({ players }, net) {
  const mine = players.findIndex((p) => p.name === net.me.name);
  if (mine >= 0 && players[mine].pig === null) return mine;
  const absent = net.isHost ? players.findIndex((p) => p.pig === null && !isPresent(net, p.name)) : -1;
  return absent >= 0 ? absent : mine;
}

export default function PickScreen({ state, onExit }) {
  const { game, pickPig, undoPick, resetGame, online } = state;
  const player = online ? roomPicker(game, online) : pickingPlayer(game);
  const missing = game.players.filter((p) => p.pig === null).map((p) => p.name);
  const [dressing, setDressing] = useState(null); // { pig, player }: il maiale scelto, ancora senza skin
  // Un maiale già di un altro è già vestito
  const pick = (pig) => (isTaken(game, pig, player) ? pickPig(pig, player) : setDressing({ pig, player }));
  const dress = (skin) => {
    pickPig(dressing.pig, dressing.player, skin);
    setDressing(null);
  };

  return (
    <div className="app">
      <GameHeader game="maiale" onBack={onExit} onNewGame={resetGame} />
      <main className="app-main">
        {online
          ? <p className="subtitle">{player >= 0 && game.players[player].pig === null ? <><b>{game.players[player].name}</b>, scegli il tuo maiale</> : <>⏳ Mancano: <b>{missing.join(', ')}</b></>}</p>
          : <TurnBanner name={game.players[player].name}><small>Scegli il tuo maiale</small></TurnBanner>}

        <div className="pig-grid">
          {game.pigs.map((_, i) => {
            const names = ownersOf(game, i).map((o) => game.players[o].name).join(', ');
            return (
              <button key={i} className="pig-card" style={{ '--pig-color': pigOf(game, i).color }} disabled={player < 0} onClick={() => pick(i)}>
                <span className="pig-card-icon"><Pig skin={game.pigs[i].skin} base="🐷" /></span>
                <strong>{pigOf(game, i).name}</strong>
                <small>{names || 'libero'}</small>
              </button>
            );
          })}
        </div>

        <div className="btn-row pick-actions">
          {!online && <button className="btn btn-outline" disabled={player === 0} onClick={undoPick}>↩ Annulla</button>}
          <button className="btn btn-outline" disabled={player < 0} onClick={() => pick(Math.floor(Math.random() * game.pigCount))}>🎲 A caso</button>
        </div>
      </main>

      {dressing && (
        <SkinPicker name={pigOf(game, dressing.pig).name} skin={game.pigs[dressing.pig].skin} onPick={dress} onClose={() => setDressing(null)} />
      )}
    </div>
  );
}
