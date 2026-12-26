import { itemsFor } from '../constants';
import { useSober } from '../../../utils/sober';

export default function ItemIcon({ item }) {
  const { icon } = itemsFor(useSober())[item];
  if (icon) return icon;
  return (
    <svg className="roulette-saw" viewBox="0 0 48 32" aria-hidden="true">
      <g stroke="#111827" strokeWidth="2" strokeLinejoin="round">
        <path d="M20 13h23l4 4-4 4H20z" fill="#cbd5e1" strokeDasharray="3 1.6" />
        <path d="M4 11h16l3 4v11H4z" fill="#ea580c" />
        <path d="M6 11c0-8 12-8 14 0" fill="none" strokeWidth="3" />
      </g>
    </svg>
  );
}
