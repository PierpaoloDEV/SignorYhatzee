import { useState } from 'react';
import { useSound } from '../hooks/useSound';
import Ranking from './Ranking';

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
// ranking: vedi Ranking. awards: i premi della serata, [{ icon, title, names, note }]
// picture: un disegno del vincitore, se c'è
export default function GameOver({ picture, winner, subtitle, awards = [], ranking, children }) {
  const [confetti] = useState(makeConfetti);
  useSound('over', () => 'win', { onMount: true });

  return (
    <div className="app">
      <div className="confetti">{confetti.map((style, i) => <span key={i} style={style} />)}</div>
      <main className="app-main">
        <div className="panel winner">
          <p className="event-label">🏆 Vince</p>
          {picture && <div className="winner-picture">{picture}</div>}
          <p className="winner-name">{winner}</p>
          <p className="subtitle">{subtitle}</p>
        </div>

        {awards.length > 0 && (
          <div className="panel">
            {awards.map(({ icon, title, names, note }) => (
              <div key={title} className="award">
                <span className="award-icon">{icon}</span>
                <div>
                  <span className="option-label">{title}</span>
                  <strong>{names.join(', ')}</strong>
                  <small>{note}</small>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="panel">
          <Ranking rows={ranking} />
          {children}
        </div>
      </main>
    </div>
  );
}
