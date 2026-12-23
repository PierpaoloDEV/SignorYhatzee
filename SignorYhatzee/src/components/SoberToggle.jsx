import { useSober } from '../utils/sober';
import { playSound } from '../utils/sounds';

export default function SoberToggle({ onChange }) {
  const sober = useSober();
  const toggle = () => {
    playSound(sober ? 'drink' : 'drip');
    onChange(!sober);
  };
  return (
    <button className="sober-switch" role="switch" aria-checked={sober} onClick={toggle}>
      🚱 Modalità astemio <span className="sober-knob" aria-hidden="true" />
    </button>
  );
}
