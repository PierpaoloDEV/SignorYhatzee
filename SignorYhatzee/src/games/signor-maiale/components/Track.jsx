import { DEATHS } from '../constants';
import { isAlive, isDying, laneOf, ownersOf, pigOf } from '../utils/engine';
import Throws from './Throws';

const BADGES = {
  drink: '🍺 Beve',
  give: '👉 Offre',
  boost: '💨 Turbo +2',
  slip: '🍌 Scivola −2',
  bomb: '🧨 Boom! +4',
  police: '🚓 Fermato!',
  released: '🚨 Rilasciato',
  joint: '🚬 Si fa una canna',
  stoned: '💤 Non si alza',
  munchies: '🍕 Fame chimica +2',
  ufo: '🛸 Rapito',
  portal: '🌀 Scambiato',
  love: '💘 Innamorato: beve',
  mushroom: '🍄 Vede i draghi',
  fight: '🥊 Vince la rissa +1',
  beaten: '🤕 Le prende −3',
  toast: '🥂 Brindisi!',
  fart: '💩 Sgancia +1',
  stunk: '🤢 Asfissiato −2',
  magnet: '🧲 Attratto',
  tornado: '🌪️ Rimescolato',
  blackhole: '🕳️ Risucchiato',
  lane: '🔀 Cambia corsia',
  star: '⭐ Immortale!',
  mutant: '☢️ Mutante!',
  washed: '🌊 Travolto −3',
  zombie: '🧟 È tornato!',
  flipped: '🙃 Ribaltato',
  dope: '💉 Doping +2',
  revenge: '👻 Vendetta −2',
};
// Cosa arriva addosso al maiale, vedi .fx--* nel CSS
const EFFECTS = {
  drink: '🍺', give: '🍺', boost: '💨', slip: '🍌', bomb: '💥', police: '🚓', released: '🚨', joint: '🚬',
  stoned: '💤', munchies: '🍕', ufo: '🛸', portal: '🌀', love: '💘', mushroom: '🍄', fight: '🥊', beaten: '🥊',
  toast: '🥂', star: '⭐', mutant: '☢️', washed: '🌊', zombie: '🧟', flipped: '🌀', lane: '🔀', fart: '💩', stunk: '🤢', magnet: '🧲', tornado: '🌪️', blackhole: '🕳️', nuked: '🔥', dope: '💉', revenge: '👻',
};
// Scene che fanno tremare la pista
const QUAKES = ['bomb', 'shot', 'piano', 'toilet', 'missile', 'mine', 'meteor'];
// Accanto a chi è fermo, finché non riparte
const STATES = { police: '🚓', joint: '🌿', hungry: '💤' };

// Mentre si corre chi sta per cambiare corsia è ancora nella sua
const changedLane = (game, pig) => game.log.some((l) => l.pig === pig && l.type === 'lane');
const laneAt = (game, pig, phase) => (phase === 'run' && changedLane(game, pig) ? pig : laneOf(game, pig));

// Come si vede un maiale in questo momento
function viewOf(game, i, phase) {
  const pig = game.pigs[i];
  const event = game.log.find((l) => l.pig === i);
  const settled = phase !== 'run' && phase !== 'disaster'; // si è già visto cosa è successo
  const rising = phase === 'disaster' && event?.type === 'zombie';
  const death = deathOf(game, event);
  return {
    event,
    settled,
    death,
    type: sceneOf(game, event),
    dead: (!isAlive(pig) && !isDying(game, i, phase)) || rising,
    badge: settled && (death ? `${death.weapon} ${death.title}` : BADGES[event?.type]),
    // I segni che restano: il verde arriva solo quando l'atomica è passata
    mutant: pig.mutant && !(phase === 'disaster' && game.disaster === 'nuke'),
    zombie: pig.zombie && !rising,
    star: pig.star && phase !== 'run',
  };
}

function Runner({ game, pig: i, phase }) {
  const pig = game.pigs[i];
  const { event, settled, death, type, dead, mutant } = viewOf(game, i, phase);
  const playing = phase === 'event' && event;
  // Turbo e scivoloni si vedono dopo la corsa
  const pos = settled ? pig.pos : game.runPos[i];
  const moves = phase === 'run' && !dead && !['released', 'stoned', 'shot'].includes(type);
  const looks = `${mutant ? 'pig--mutant' : ''} ${pig.zombie ? 'pig--zombie' : ''} ${pig.star ? 'pig--star' : ''}`;
  const motion = playing ? `${death ? 'pig--doomed' : ''} pig--${type}` : moves ? 'pig--running' : '';
  const effect = playing && (EFFECTS[type] ?? death?.weapon);
  const style = {
    '--pig-color': pigOf(game, i).color,
    '--progress': Math.min(pos, game.finish) / game.finish,
    '--from': Math.sign(i - laneOf(game, i)), // da che parte salta cambiando corsia
  };

  return (
    <span className="pig-spot" data-pig={i} style={style}>
      <span className={`pig ${motion} ${dead ? '' : looks}`}>{dead ? (DEATHS[pig.death]?.remains ?? '🍖') : '🐖'}</span>
      {effect && <span className={`fx fx--${type}`}>{effect}</span>}
      {playing && death && type !== 'nuked' && (
        <>
          <span className={`scene-hit scene-hit--${type}`}>💥</span>
          <span className="scene-remains">{death.remains}</span>
        </>
      )}
      {settled && !effect && !dead && STATES[pig.state] && <span className="pig-state">{STATES[pig.state]}</span>}
    </span>
  );
}

// phase: 'run' si corre, 'disaster' catastrofe a tutto schermo, 'event' succedono gli eventi, 'throw' vola una birra, null fermi
const deathOf = (game, event) => (event?.type === 'death' ? DEATHS[game.pigs[event.pig].death] : undefined);
const sceneOf = (game, event) => deathOf(game, event)?.scene ?? event?.type;

export default function Track({ game, phase, throws }) {
  const quake = phase === 'event' && game.log.map((l) => sceneOf(game, l)).find((type) => QUAKES.includes(type));

  return (
    <div className={`track ${phase === 'event' ? 'track--event' : ''} ${quake ? `track--quake track--quake-${quake}` : ''}`} style={{ '--cells': game.finish }}>
      {game.pigs.map((_, i) => {
        const runners = game.pigs.flatMap((__, j) => (laneAt(game, j, phase) === i ? [j] : []));
        const lane = laneAt(game, i, phase);
        const { dead, badge, mutant, zombie, star } = viewOf(game, i, phase);
        const allDead = runners.length > 0 && runners.every((j) => viewOf(game, j, phase).dead);
        const owners = ownersOf(game, i).map((o) => game.players[o].name).join(', ');
        const size = runners.length === 0 ? 'lane-ground--empty' : runners.length > 1 ? 'lane-ground--shared' : '';
        return (
          <div key={i} className={`lane ${dead ? 'lane--dead' : ''}`} style={{ '--pig-color': pigOf(game, i).color }}>
            <div className="lane-label">
              <strong>{pigOf(game, i).name}</strong>
              {mutant && '☢️'}{zombie && '🧟'}{star && '⭐'}
              <span>{owners || 'randagio'}</span>
              {(badge || lane !== i) && <span className="lane-badge">{badge || `🔀 da ${pigOf(game, lane).name}`}</span>}
            </div>
            <div className={`lane-ground ${size} ${allDead ? 'lane-ground--dead' : ''}`}>
              <div className="lane-run">
                {/* Il padrone di casa sopra, l'ospite sotto */}
                {runners.sort((a, b) => (b === i) - (a === i)).map((j) => <Runner key={j} game={game} pig={j} phase={phase} />)}
              </div>
            </div>
          </div>
        );
      })}
      {phase === 'throw' && throws.length > 0 && <Throws throws={throws} />}
    </div>
  );
}
