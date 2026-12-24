import { useState } from 'react';
import ConfirmModal from '../components/ConfirmModal';
import GameOver from '../components/GameOver';
import Ranking from '../components/Ranking';
import { useSober } from '../utils/sober';
import { SECOND_POINTS, WIN_POINTS, awardsOf, gamesDone, standings } from './evening';

const useRows = (evening) => {
  const sober = useSober();
  return standings(evening).map(({ name, points, wins, sips }) => ({
    name,
    result: `${points} pt`,
    notes: [`🏆 ${wins}${sober ? '' : ` · 🍺 ${sips}`}`],
  }));
};

export function EveningRanking({ evening }) {
  const rows = useRows(evening);
  if (rows.length === 0) return <p className="subtitle">Ancora niente: giocate una partita!</p>;
  return (
    <>
      <Ranking rows={rows} />
      <p className="hint">Vittoria {WIN_POINTS} punti, secondo posto {SECOND_POINTS} se giocate almeno in tre</p>
    </>
  );
}

// La premiazione, su tutti i telefoni. Decide l'host quando si va avanti.
export function EveningAwards({ evening, isHost, onBack, onRestart }) {
  const [confirming, setConfirming] = useState(false);
  const rows = useRows(evening);
  const awards = awardsOf(evening, useSober());
  const top = standings(evening);
  const winners = top.filter((r) => r.points === top[0].points);
  const count = gamesDone(evening);

  return (
    <GameOver
      winner={top[0]?.points > 0 ? winners.map((r) => r.name).join(', ') : 'Nessuno'}
      subtitle={`Classifica della serata, dopo ${count} ${count === 1 ? 'partita' : 'partite'} 🌙`}
      awards={awards}
      ranking={rows}
    >
      {isHost ? (
        <div className="btn-row">
          <button className="btn btn-primary" onClick={onBack}>🎮 Giocate ancora</button>
          <button className="btn btn-outline" onClick={() => setConfirming(true)}>🔄 Azzera</button>
        </div>
      ) : <p className="subtitle">⏳ L'host sceglie cosa fare adesso…</p>}
      {confirming && (
        <ConfirmModal
          title="Azzerare la serata?"
          text="Punti, vittorie e premi ripartono da zero per tutti."
          confirmLabel="Azzera"
          onConfirm={onRestart}
          onCancel={() => setConfirming(false)}
        />
      )}
    </GameOver>
  );
}
