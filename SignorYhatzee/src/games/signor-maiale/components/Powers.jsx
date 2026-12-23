import { useState } from 'react';
import ConfirmModal from '../../../components/ConfirmModal';
import Modal from '../../../components/Modal';
import { SHIFT, canAvenge, canDope, isAlive, isDying, pigOf } from '../utils/engine';

// Doping (maiale vivo) e vendetta (maiale morto), una volta per corsa ciascuno.
export default function Powers({ state }) {
  const { game, phase, dope, avenge, can } = state;
  const [active, setActive] = useState(null); // giocatore che sta usando il potere
  const close = () => setActive(null);
  const player = active === null ? null : game.players[active];

  return (
    <>
      <div className="powers">
        {game.players.map((p, i) => {
          const alive = isAlive(game.pigs[p.pig]) || isDying(game, p.pig, phase);
          return (
            <button
              key={p.name}
              className="power"
              style={{ '--pig-color': pigOf(game, p.pig).color }}
              disabled={!can('dope', i) || phase !== null || !(canDope(game, i) || canAvenge(game, i))}
              aria-label={`${p.name}: ${alive ? 'doping' : 'vendetta'}`}
              onClick={() => setActive(i)}
            >
              {alive ? '💉' : '👻'} {p.name}
            </button>
          );
        })}
      </div>

      {player && canDope(game, active) && (
        <ConfirmModal
          title={`💉 ${player.name}, doping?`}
          text={`${game.sober ? '' : 'Bevi 1 sorso e '}${pigOf(game, player.pig).name} avanza di ${SHIFT} caselle. Vale una volta per corsa.`}
          confirmLabel={game.sober ? 'Dopalo' : 'Bevo!'}
          onConfirm={() => { dope(active); close(); }}
          onCancel={close}
        />
      )}
      {player && canAvenge(game, active) && (
        <Modal
          top
          title={`👻 La vendetta di ${player.name}`}
          onClose={close}
          actions={<button className="btn btn-outline btn-block" onClick={close}>Annulla</button>}
        >
          <p className="subtitle give-intro">Chi fai scivolare di {SHIFT} caselle? Vale una volta per corsa.</p>
          <div className="give-grid">
            {game.pigs.map((pig, i) => isAlive(pig) && (
              <button key={i} className="btn btn-outline" onClick={() => { avenge(active, i); close(); }}>{pigOf(game, i).name}</button>
            ))}
          </div>
        </Modal>
      )}
    </>
  );
}
