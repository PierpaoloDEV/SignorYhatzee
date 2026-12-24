import { Fragment } from 'react';
import { DEATHS } from '../constants';
import { isAlive, isDying, laneOf, ownersOf, pigOf } from '../utils/engine';
import Pig from './Pig';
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
  plague: '🦠 Peste suina!',
  cure: '💊 Guarito',
  granny: '👵 Arriva la nonna!',
  escaped: '👵 Nonna seminata',
  swapped: '🎩 Nuovo padrone',
  rewind: '⏪ Indietro nel tempo',
  mutant: '☢️ Mutante!',
  washed: '🌊 Travolto −3',
  zombie: '🧟 È tornato!',
  flipped: '🙃 Ribaltato',
  dope: '💉 Doping +2',
  revenge: '👻 Vendetta −2',
};
const SLOT_BADGES = { up: '🎰 Jackpot +6', down: '🎰 Sfiga −6', beer: '🎰 Bevono tutti' };
function badgeOf(game, event) {
  if (event?.type === 'slot') return SLOT_BADGES[event.win];
  if (event?.type === 'reborn') return `👻 Ora è di ${game.players[event.player].name}`;
  return BADGES[event?.type];
}
// Cosa arriva addosso al maiale, vedi .fx--* nel CSS
const EFFECTS = {
  drink: '🍺', give: '🍺', boost: '💨', slip: '🍌', bomb: '💥', police: '🚓', released: '🚨', joint: '🚬',
  stoned: '💤', munchies: '🍕', ufo: '🛸', portal: '🌀', love: '💘', mushroom: '🍄', fight: '🥊', beaten: '🥊',
  toast: '🥂', star: '⭐', mutant: '☢️', washed: '🌊', zombie: '🧟', flipped: '🌀', lane: '🔀', fart: '💩', stunk: '🤢', magnet: '🧲', tornado: '🌪️', blackhole: '🕳️', nuked: '🔥', dope: '💉', revenge: '👻',
  plague: '🦠', cure: '💊', granny: '❗', escaped: '👵', swapped: '🎩', reborn: '👻',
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
  const rising = phase === 'disaster' && (event?.type === 'zombie' || event?.rose);
  const death = deathOf(game, event);
  return {
    event,
    settled,
    death,
    type: sceneOf(game, event),
    dead: (!isAlive(pig) && !isDying(game, i, phase)) || rising,
    badge: settled && (death ? `${death.weapon} ${death.title}` : badgeOf(game, event)),
    // I segni che restano: il verde arriva solo quando l'atomica è passata
    mutant: pig.mutant && !(phase === 'disaster' && game.disaster === 'nuke'),
    zombie: pig.zombie && !rising,
    star: pig.star && phase !== 'run',
    ill: phase === 'run' && event?.type === 'plague' ? 0 : pig.plague, // giri di vita
  };
}

const SLOT_WINS = { up: '🍀', down: '💀', beer: '🍺' };
const SLOT_REELS = ['🍒🔔🍋🐖💎🍒🔔', '🐖💎🍒🔔🍋🐖💎🍒🔔', '🔔🍋🐖💎🍒🔔🍋🐖💎🍒🔔'];

function SlotMachine({ win }) {
  return (
    <span className="slot">
      {SLOT_REELS.map((reel, i) => <i key={i}><b>{[SLOT_WINS[win], ...reel].map((symbol, k) => <u key={k}>{symbol}</u>)}</b></i>)}
    </span>
  );
}

// La nonna corre nella corsia di chi insegue, senza mai superarlo
function Granny({ game, pig: i, phase }) {
  const { granny, pos } = game.pigs[i];
  const arriving = game.log.some((l) => l.pig === i && l.type === 'granny');
  if (!granny || (phase === 'run' ? arriving : granny.lost)) return null;
  const front = phase === 'run' ? game.runPos[i] : pos;
  const progress = Math.max(-1, Math.min(granny.pos, front)) / game.finish;
  return (
    <span className={`granny ${phase === 'run' ? 'granny--running' : ''} ${phase === 'event' && arriving ? 'granny--arriving' : ''}`} style={{ '--progress': progress }}>
      <span>👵</span>
    </span>
  );
}

function Runner({ game, pig: i, phase }) {
  const pig = game.pigs[i];
  const { event, settled, death, type, dead, mutant, ill } = viewOf(game, i, phase);
  const playing = phase === 'event' && event;
  // Turbo e scivoloni si vedono dopo la corsa
  const pos = settled ? pig.pos : game.runPos[i];
  const moves = phase === 'run' && !dead && !['released', 'stoned', 'shot'].includes(type);
  const looks = `${mutant ? 'pig--mutant' : ''} ${pig.zombie ? 'pig--zombie' : ''} ${pig.star ? 'pig--star' : ''} ${ill ? 'pig--ill' : ''}`;
  const motion = playing ? `${death ? 'pig--doomed' : ''} pig--${type}` : moves ? 'pig--running' : '';
  const effect = playing && (EFFECTS[type] ?? death?.weapon);
  const style = {
    '--pig-color': pigOf(game, i).color,
    '--progress': Math.min(pos, game.finish) / game.finish,
    '--from': Math.sign(i - laneOf(game, i)), // da che parte salta cambiando corsia
  };

  return (
    <span className={`pig-spot ${playing ? `pig-spot--${type}` : ''}`} data-pig={i} style={style}>
      <span className={`pig ${motion} ${dead ? '' : looks}`}>{dead ? (DEATHS[pig.death]?.remains ?? '🍖') : <Pig skin={pig.skin} />}</span>
      {effect && <span className={`fx fx--${type}`}>{effect}</span>}
      {playing && type === 'slot' && <SlotMachine win={event.win} />}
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
  const rewinding = phase === 'event' && game.log.some((l) => l.type === 'rewind');
  const quake = phase === 'event' && game.log.map((l) => sceneOf(game, l)).find((type) => QUAKES.includes(type));

  return (
    <div className={`track ${phase === 'event' ? 'track--event' : ''} ${rewinding ? 'track--rewind' : ''} ${quake ? `track--quake track--quake-${quake}` : ''}`} style={{ '--cells': game.finish }}>
      {game.pigs.map((_, i) => {
        const runners = game.pigs.flatMap((__, j) => (laneAt(game, j, phase) === i ? [j] : []));
        const lane = laneAt(game, i, phase);
        const { event, dead, badge, mutant, zombie, star, ill } = viewOf(game, i, phase);
        const allDead = runners.length > 0 && runners.every((j) => viewOf(game, j, phase).dead);
        // Mentre corre il randagio non è ancora di nessuno
        const owners = phase === 'run' && event?.type === 'reborn' ? '' : ownersOf(game, i).map((o) => game.players[o].name).join(', ');
        const size = runners.length === 0 ? 'lane-ground--empty' : runners.length > 1 ? 'lane-ground--shared' : '';
        return (
          <div key={i} className={`lane ${dead ? 'lane--dead' : ''}`} style={{ '--pig-color': pigOf(game, i).color }}>
            <div className="lane-label">
              <strong>{pigOf(game, i).name}</strong>
              {mutant && '☢️'}{zombie && '🧟'}{star && '⭐'}{ill > 0 && <b className="lane-plague">🦠{ill}</b>}
              <span>{owners || 'randagio'}</span>
              {(badge || lane !== i) && <span className={`lane-badge ${phase === 'event' && event?.type === 'slot' ? 'lane-badge--slot' : ''}`}>{badge || `🔀 da ${pigOf(game, lane).name}`}</span>}
            </div>
            <div className={`lane-ground ${size} ${allDead ? 'lane-ground--dead' : ''}`}>
              <div className="lane-run">
                {/* Il padrone di casa sopra, l'ospite sotto */}
                {runners.sort((a, b) => (b === i) - (a === i)).map((j) => (
                  <Fragment key={j}>
                    <Granny game={game} pig={j} phase={phase} />
                    <Runner game={game} pig={j} phase={phase} />
                  </Fragment>
                ))}
              </div>
            </div>
          </div>
        );
      })}
      {phase === 'throw' && throws.length > 0 && <Throws throws={throws} />}
    </div>
  );
}
