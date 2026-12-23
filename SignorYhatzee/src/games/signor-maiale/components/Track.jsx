import { DEATHS } from '../constants';
import { FINISH, isAlive, isDying, ownersOf, pigOf } from '../utils/engine';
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
  toast: '🥂', star: '⭐', mutant: '☢️', washed: '🌊', zombie: '🧟', flipped: '🌀', nuked: '🔥', dope: '💉', revenge: '👻',
};
// Scene che fanno tremare la pista
const QUAKES = ['bomb', 'shot', 'piano', 'toilet', 'missile', 'mine'];
// Accanto a chi è fermo, finché non riparte
const STATES = { police: '🚓', joint: '🌿', hungry: '💤' };

// phase: 'run' si corre, 'disaster' catastrofe a tutto schermo, 'event' succedono gli eventi, 'throw' vola una birra, null fermi
const deathOf = (game, event) => (event?.type === 'death' ? DEATHS[game.pigs[event.pig].death] : undefined);
const sceneOf = (game, event) => deathOf(game, event)?.scene ?? event?.type;

export default function Track({ game, phase, throws }) {
  const quake = phase === 'event' && game.log.map((l) => sceneOf(game, l)).find((type) => QUAKES.includes(type));

  return (
    <div className={`track ${phase === 'event' ? 'track--event' : ''} ${quake ? `track--quake track--quake-${quake}` : ''}`} style={{ '--cells': FINISH }}>
      {game.pigs.map((pig, i) => {
        const event = game.log.find((l) => l.pig === i);
        const rising = phase === 'disaster' && event?.type === 'zombie';
        const dead = (!isAlive(pig) && !isDying(game, i, phase)) || rising;
        const playing = phase === 'event' && event;
        // Turbo e scivoloni si vedono dopo la corsa
        const pos = phase === 'run' || phase === 'disaster' ? game.runPos[i] : pig.pos;
        const death = deathOf(game, event);
        const badge = phase !== 'run' && phase !== 'disaster' && (death ? `${death.weapon} ${death.title}` : BADGES[event?.type]);
        const owners = ownersOf(game, i).map((o) => game.players[o].name).join(', ');
        const type = sceneOf(game, event);
        const moves = phase === 'run' && !dead && !['released', 'stoned', 'shot'].includes(type);
        // I segni che restano: il verde arriva solo quando l'atomica è passata
        const mutant = pig.mutant && !(phase === 'disaster' && game.disaster === 'nuke');
        const looks = `${mutant ? 'pig--mutant' : ''} ${pig.zombie ? 'pig--zombie' : ''} ${pig.star ? 'pig--star' : ''}`;
        const motion = playing ? `${death ? 'pig--doomed' : ''} pig--${type}` : moves ? 'pig--running' : '';
        // La birra di un randagio non gli cade addosso: la lancia a tutti
        const effect = playing && !(event.type === 'drink' && !owners) && (EFFECTS[type] ?? death?.weapon);
        return (
          <div key={i} className={`lane ${dead ? 'lane--dead' : ''}`} style={{ '--pig-color': pigOf(game, i).color }}>
            <div className="lane-label">
              <strong>{pigOf(game, i).name}</strong>
              {mutant && '☢️'}{pig.zombie && !rising && '🧟'}{pig.star && phase !== 'run' && '⭐'}
              <span>{owners || 'randagio'}</span>
              {badge && <span className="lane-badge">{badge}</span>}
            </div>
            <div className="lane-ground">
              <div className="lane-run" style={{ '--progress': Math.min(pos, FINISH) / FINISH }}>
                <span className="pig-spot" data-pig={i}>
                  <span className={`pig ${motion} ${dead ? '' : looks}`}>{dead ? (DEATHS[pig.death]?.remains ?? '🍖') : '🐖'}</span>
                  {effect && <span className={`fx fx--${type}`}>{effect}</span>}
                  {playing && death && !game.disaster && (
                    <>
                      <span className={`scene-hit scene-hit--${type}`}>💥</span>
                      <span className="scene-remains">{death.remains}</span>
                    </>
                  )}
                  {phase !== 'run' && phase !== 'disaster' && !effect && !dead && STATES[pig.state] && <span className="pig-state">{STATES[pig.state]}</span>}
                </span>
              </div>
            </div>
          </div>
        );
      })}
      {(phase === 'throw' || phase === 'event') && throws.length > 0 && <Throws throws={throws} />}
    </div>
  );
}
