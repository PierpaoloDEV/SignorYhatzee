import { useState } from 'react';
import { SHELL_MS, hideAt, isWounded, stageKey } from '../stages';
import { isAlive } from '../utils/engine';
import Duck from './Duck';
import ItemIcon from './ItemIcon';
import Shell from './Shell';

const degreesOf = (i, count) => (360 * i) / count - 90;
const spot = (i, count) => {
  const angle = (degreesOf(i, count) * Math.PI) / 180;
  const wide = count > 4 ? 45 : 40; // in tanti ci si allarga, se no ci si copre
  return { left: `${50 + wide * Math.cos(angle)}%`, top: `${50 + 39 * Math.sin(angle)}%` };
};

function Seat({ game, i, active }) {
  const { name, color, lives, max, items, cuffed, wins, drunk } = game.players[i];
  return (
    <div
      className={`roulette-seat ${active ? 'roulette-seat--on' : ''} ${lives > 0 ? '' : 'roulette-seat--out'}`}
      style={{ ...spot(i, game.players.length), '--player-color': color }}
    >
      <strong>{name}</strong>
      <span role="img" aria-label={`Vite: ${lives} su ${max}`}>
        {lives > 0 ? Array.from({ length: max }, (_, k) => <i key={k} className={k < lives ? '' : 'roulette-gone'}>⚡</i>) : '💀'}{cuffed && '🔗'}
      </span>
      <span className={`roulette-seat-items ${items.length > 5 ? 'roulette-seat-items--many' : ''}`}>{items.map((item, k) => <ItemIcon key={k} item={item} />)}</span>
      {(wins > 0 || !game.sober) && <small>{'🏆'.repeat(wins)}{!game.sober && ` 🍻 ${drunk}`}</small>}
    </div>
  );
}

// Piume e schegge attorno a chi è stato colpito
const BITS = ['🍗', '💥', '🩸', '💥'];
function Burst({ died, style }) {
  return (
    <div className="roulette-burst" style={style} aria-hidden="true">
      {Array.from({ length: died ? 20 : 12 }, (_, k) => {
        const angle = k * 2.4; // sparsi a girasole
        const far = 40 + ((k * 37) % 70);
        return (
          <span key={k} className={k % 2 ? 'roulette-feather' : ''} style={{ '--x': `${Math.cos(angle) * far}px`, '--y': `${Math.sin(angle) * far + 30}px`, '--spin': `${(k * 97) % 720}deg` }}>
            {k % 2 === 0 && BITS[(k / 2 + (died ? 0 : 1)) % BITS.length]}
          </span>
        );
      })}
    </div>
  );
}

// Quello che si vede solo durante una scena
function Scene({ game, stage }) {
  const { event, loaded, players } = game;
  if (stage.type === 'round') return <div className="roulette-stamp roulette-stamp--round">{game.round === game.rounds.length - 1 ? 'Ultima manche' : `Manche ${game.round + 1}`}</div>;
  if (stage.type === 'load') {
    // Ordinati apposta: l'ordine vero non lo sa nessuno
    return (
      <div className="roulette-tray" style={{ '--hide': `${hideAt(game)}ms` }}>
        {[...Array(loaded.live).fill(true), ...Array(loaded.blank).fill(false)].map((live, i) => <Shell key={i} live={live} style={{ animationDelay: `${i * SHELL_MS}ms` }} />)}
      </div>
    );
  }
  if (stage.type !== 'result') return null;
  const hit = event.type === 'shot' ? event.target : event.player;
  return (
    <>
      {typeof event.live === 'boolean' && <Shell live={event.live} className="roulette-shell--fly" />}
      {event.type === 'shot' && <div className={`roulette-stamp ${event.live ? 'roulette-stamp--live' : ''}`}>{event.live ? 'BANG' : 'QUACK'}</div>}
      {event.item === 'blend' && <div className="roulette-whirl" aria-hidden="true">🌪️</div>}
      {event.item === 'extra' && <Shell live className="roulette-shell--in" />}
      {isWounded(game) && (
        <>
          <Burst died={event.died} style={spot(hit, players.length)} />
          <div className="roulette-dark" aria-hidden="true"><span>{event.died ? '💀' : '⚡'}</span></div>
        </>
      )}
    </>
  );
}

export default function Table({ game, stage }) {
  const { players, event, turn, dir, saw } = game;
  const showing = stage?.type === 'result';
  // Mentre si vede il risultato, in evidenza resta chi ha giocato
  const active = showing ? event.player ?? turn : turn;
  const target = stage?.type === 'aim' ? stage.target : event.type === 'shot' ? event.target : null;

  // La papera gira sempre per la strada più corta
  const [facing, setFacing] = useState(0);
  const turnBy = target === null ? 0 : ((((degreesOf(target, players.length) - facing) % 360) + 540) % 360) - 180;
  if (Math.abs(turnBy) > 0.01) setFacing(facing + turnBy);
  const bang = showing && event.type === 'shot' && event.live;

  return (
    <div className={`roulette-table ${bang ? 'roulette-table--bang' : ''}`}>
      <div className="roulette-felt" />
      {players.filter((_, i) => isAlive(game, i)).length > 2 && <div className="roulette-way" aria-hidden="true">{dir > 0 ? '↻' : '↺'}</div>}
      <div
        className={`roulette-duck ${stage?.type === 'aim' ? 'roulette-duck--tense' : ''} ${saw ? 'roulette-duck--sawn' : ''} ${showing && event.item === 'blend' ? 'roulette-duck--blended' : ''} ${Math.cos((facing * Math.PI) / 180) < -0.01 ? 'roulette-duck--left' : ''}`}
        style={{ rotate: `${facing}deg` }}
      >
        <Duck />
      </div>
      {players.map(({ name }, i) => <Seat key={name} game={game} i={i} active={i === active} />)}
      {stage && <Scene key={stageKey(stage, game)} game={game} stage={stage} />}
    </div>
  );
}
