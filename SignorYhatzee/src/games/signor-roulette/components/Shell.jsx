import { shellText } from '../texts';

// Una cartuccia: rossa se è carica, blu se è a vuoto
export default function Shell({ live, className = '', style }) {
  return <span className={`roulette-shell ${live ? 'roulette-shell--live' : ''} ${className}`} style={style} role="img" aria-label={shellText(live)} />;
}
