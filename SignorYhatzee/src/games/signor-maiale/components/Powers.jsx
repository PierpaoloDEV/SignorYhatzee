import { useState } from 'react';
import ConfirmModal from '../../../components/ConfirmModal';
import Modal from '../../../components/Modal';
import { CURE_SIPS, SHIFT, canAvenge, canCure, canDope, isAlive, isDying, ownersOf, pigOf } from '../utils/engine';

const leftText = (rounds) => (rounds === 1 ? 'muore al prossimo giro' : `gli restano ${rounds} giri`);

// Doping (maiale vivo) e vendetta (maiale morto), una volta per corsa ciascuno.
// La cura c'è solo per chi ha il maiale con la peste.
export default function Powers({ state }) {
  const { game, phase, dope, avenge, cure, can } = state;
  const [active, setActive] = useState(null); // giocatore che sta usando il potere
  const [curing, setCuring] = useState(false);
  const open = (player, cureIt) => { setActive(player); setCuring(cureIt); };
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
              onClick={() => open(i, false)}
            >
              {alive ? '💉' : '👻'} {p.name}
            </button>
          );
        })}
        {game.players.map((p, i) => phase === null && game.pigs[p.pig].plague > 0 && (
          <button
            key={`cura ${p.name}`}
            className="power power--cure"
            disabled={!can('cure', i) || !canCure(game, i)}
            aria-label={`${p.name}: cura`}
            onClick={() => open(i, true)}
          >
            💊 {p.name}, cura {pigOf(game, p.pig).name}
          </button>
        ))}
      </div>

      {player && curing && canCure(game, active) && (
        <ConfirmModal
          title={`💊 ${player.name}, lo curi?`}
          text={`${pigOf(game, player.pig).name} ha la peste e ${leftText(game.pigs[player.pig].plague)}. ${game.sober ? `Per curarlo perde ${CURE_SIPS} caselle` : `Per curarlo bevi ${CURE_SIPS} sorsi`}, e poi non la prende più.`}
          confirmLabel={game.sober ? 'Curalo' : 'Bevo!'}
          onConfirm={() => { cure(active); close(); }}
          onCancel={close}
        />
      )}
      {player && !curing && canDope(game, active) && (
        <ConfirmModal
          title={`💉 ${player.name}, doping?`}
          text={`${game.sober ? '' : 'Bevi 1 sorso e '}${pigOf(game, player.pig).name} avanza di ${SHIFT} caselle. Vale una volta per corsa.`}
          confirmLabel={game.sober ? 'Dopalo' : 'Bevo!'}
          onConfirm={() => { dope(active); close(); }}
          onCancel={close}
        />
      )}
      {player && !curing && canAvenge(game, active) && (
        <Modal
          top
          title={`👻 La vendetta di ${player.name}`}
          onClose={close}
          actions={<button className="btn btn-outline btn-block" onClick={close}>Annulla</button>}
        >
          <p className="subtitle give-intro">Chi fai scivolare di {SHIFT} caselle? Vale una volta per corsa.</p>
          <div className="player-cards">
            {game.pigs.map((pig, i) => isAlive(pig) && (
              <button key={i} className="player-card" style={{ '--player-color': pigOf(game, i).color }} onClick={() => { avenge(active, i); close(); }}>
                <strong>{pigOf(game, i).name}</strong>
                <small>{ownersOf(game, i).map((o) => game.players[o].name).join(', ') || 'randagio'}</small>
              </button>
            ))}
          </div>
        </Modal>
      )}
    </>
  );
}
