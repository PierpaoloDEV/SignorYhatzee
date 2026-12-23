import { useState } from 'react';
import { isMuted, playSound, setMuted } from '../utils/sounds';

// Accende e spegne i suoni di tutta l'app: `withLabel` scrive anche cosa fa
export default function SoundToggle({ className = 'icon-btn', withLabel }) {
  const [off, setOff] = useState(isMuted);
  const label = off ? 'Accendi i suoni' : 'Spegni i suoni';
  const toggle = () => {
    setMuted(!off);
    setOff(!off);
    if (off) playSound('ding');
  };
  return (
    <button className={className} onClick={toggle} aria-label={label} title={label}>
      {off ? '🔇' : '🔊'}{withLabel && ` ${label}`}
    </button>
  );
}
