import { DEATHS, PIGS } from '../constants';
import { FINISH, ownersOf } from '../utils/engine';

const BADGES = { drink: '🍺', give: '👉', boost: '💨 +2', slip: '🍌 −2', dope: '💉 +2', revenge: '👻 −2' };

export default function Track({ game, moving }) {
  return (
    <div className="track">
      {game.pigs.map((pig, i) => {
        // Chi è morto in questo giro cade solo a corsa finita
        const dead = pig.death !== null && !(moving && pig.deathRound === game.round);
        const badge = !moving && BADGES[game.log.find((l) => l.pig === i)?.type];
        const owners = ownersOf(game, i).map((o) => game.players[o].name).join(', ');
        return (
          <div key={i} className={`lane ${dead ? 'lane--dead' : ''}`} style={{ '--pig-color': PIGS[i].color }}>
            <div className="lane-label">
              <strong>{PIGS[i].name}</strong>
              <span>{owners || 'randagio'}</span>
              {badge && <span className="lane-badge">{badge}</span>}
            </div>
            <div className="lane-ground">
              <div className="lane-run" style={{ '--progress': Math.min(pig.pos, FINISH) / FINISH }}>
                <span className={`pig ${moving && pig.death === null ? 'pig--running' : ''}`}>
                  {dead ? DEATHS[pig.death].remains : '🐖'}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
