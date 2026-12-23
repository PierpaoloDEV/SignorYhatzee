import { useSober } from '../utils/sober';

export default function SoberToggle({ onChange }) {
  const sober = useSober();
  return (
    <button className="sober-switch" role="switch" aria-checked={sober} onClick={() => onChange(!sober)}>
      🚱 Modalità astemio <span className="sober-knob" aria-hidden="true" />
    </button>
  );
}
