import { useState } from 'react';
import { useSound } from '../hooks/useSound';

const MEDALS = ['🥇', '🥈', '🥉'];
const CONFETTI_COLORS = ['#f59e0b', '#fbbf24', '#fef3c7', '#ffffff', '#ef4444'];

const makeConfetti = () => Array.from({ length: 50 }, () => {
  const size = Math.random() * 8 + 5;
  return {
    left: `${Math.random() * 100}%`,
    width: size,
    height: size,
    background: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
    animationDelay: `${Math.random() * 2}s`,
    animationDuration: `${Math.random() * 2 + 2}s`,
  };
});

// Schermata finale di tutti i giochi.
// ranking: [{ name, color, result, notes: [] }], dal primo all'ultimo.
export default function GameOver({ winner, subtitle, ranking, children }) {
  const [confetti] = useState(makeConfetti);
  useSound('over', () => 'win', { onMount: true });

  return (
    <div className="app">
      <div className="confetti">{confetti.map((style, i) => <span key={i} style={style} />)}</div>
      <main className="app-main">
        <div className="panel winner">
          <p className="event-label">🏆 Vince</p>
          <p className="winner-name">{winner}</p>
          <p className="subtitle">{subtitle}</p>
        </div>

        <div className="panel">
          <div className="info-list">
            {ranking.map((p, i) => (
              <div key={p.name} className="rank-row" style={p.color && { '--player-color': p.color }}>
                <span className="rank-medal">{MEDALS[i] ?? `${i + 1}°`}</span>
                {p.color && <span className="dot" />}
                <span className="rank-name">{p.name}</span>
                <span className="rank-result">
                  {p.result}
                  {p.notes?.map((note) => <small key={note}>{note}</small>)}
                </span>
              </div>
            ))}
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
