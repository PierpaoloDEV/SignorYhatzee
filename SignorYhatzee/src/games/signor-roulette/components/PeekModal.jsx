import { useState } from 'react';
import EventModal from '../../../components/EventModal';
import ItemIcon from './ItemIcon';
import { shellText } from '../texts';
import Shell from './Shell';

// Un colpo visto di nascosto. Su un telefono solo gli altri prima si girano
export default function PeekModal({ item, player, secret, isPrivate, onClose }) {
  const [ready, setReady] = useState(isPrivate);
  if (!ready) {
    return (
      <EventModal
        icon={<ItemIcon item={item} />}
        color={player.color}
        title={`Può guardare solo ${player.name}`}
        text="Tutti gli altri si girino."
        closeLabel="👀 Fammi vedere"
        onClose={() => setReady(true)}
      />
    );
  }
  const { live, at } = secret;
  if (at === null) {
    return <EventModal icon="👵" color={player.color} title="«Hai mangiato?»" text="La nonna è tranquilla: di colpi carichi non ce ne sono più." closeLabel="Nascondi" onClose={onClose} />;
  }
  return (
    <EventModal
      icon={<>{item === 'phone' && '👵 '}<Shell live={live} className="roulette-shell--big" /></>}
      color={live ? '#ef4444' : '#3b82f6'}
      title={at === 0 ? `Il prossimo è ${shellText(live)}` : `Il ${at + 1}° colpo da adesso è ${shellText(live)}`}
      text="Faccia da poker."
      closeLabel="Nascondi"
      onClose={onClose}
    />
  );
}
