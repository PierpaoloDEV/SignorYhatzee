import { useState } from 'react';
import Modal from '../../../components/Modal';
import PlayerButtons from '../../../components/PlayerButtons';
import { itemsFor } from '../constants';
import { canCuff, stealable } from '../utils/engine';
import ItemIcon from './ItemIcon';

// Cosa fa un oggetto e, se serve, su chi si usa. onUse riceve la mossa intera
export default function ItemModal({ game, item, onUse, onClose }) {
  const [theft, setTheft] = useState(null); // con l'adrenalina: { from, item }
  const [victim, setVictim] = useState(null);
  const { players, turn, sober } = game;
  const items = itemsFor(sober);
  const used = theft?.item ?? item;
  const loot = item === 'steal' ? stealable(game) : [];
  const robbed = (i) => [...new Set(loot.filter((l) => l.from === i).map((l) => l.item))];
  const play = (more) => onUse({ item, ...(theft && { from: theft.from, stolen: theft.item }), ...more });
  const steal = (stolen) => {
    if (stolen === 'cuffs') setTheft({ from: victim, item: stolen });
    else onUse({ item, from: victim, stolen });
  };

  return (
    <Modal
      top
      className="modal--event"
      color={players[turn].color}
      onClose={onClose}
      actions={(
        <div className="btn-row">
          <button className="btn btn-outline" onClick={onClose}>Annulla</button>
          {!['cuffs', 'steal'].includes(used) && <button className="btn btn-primary" onClick={() => play()}>Usa</button>}
        </div>
      )}
    >
      <div className="event-icon"><ItemIcon item={used} /></div>
      <h2 className="event-title">{items[used].name}</h2>
      <p className="event-text">{items[used].text}</p>
      {used === 'cuffs' && (
        <PlayerButtons players={players} except={turn} waitOf={(i) => (canCuff(game, i) ? null : players[i].lives > 0 ? 'non ora' : '💀')} onPick={(target) => play({ target })} />
      )}
      {used === 'steal' && victim === null && (
        <PlayerButtons
          players={players}
          except={turn}
          noteOf={(i) => robbed(i).map((id) => <ItemIcon key={id} item={id} />)}
          waitOf={(i) => (robbed(i).length > 0 ? null : 'niente da rubare')}
          onPick={setVictim}
        />
      )}
      {used === 'steal' && victim !== null && (
        <div className="roulette-items">
          {robbed(victim).map((id) => (
            <button key={id} className="roulette-item" onClick={() => steal(id)}><span aria-hidden="true"><ItemIcon item={id} /></span>{items[id].name}</button>
          ))}
        </div>
      )}
    </Modal>
  );
}
