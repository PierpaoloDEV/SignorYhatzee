import GameHeader from '../../../components/GameHeader';
import InfoButton from '../../../components/InfoButton';
import InfoList from '../../../components/InfoList';
import { FINISH, canAct } from '../utils/engine';
import Disaster from './Disaster';
import Popup from './Popup';
import Powers from './Powers';
import Track from './Track';

const RULES = [
  { title: '🏁 La corsa', text: `A ogni giro i maiali avanzano da 1 a 3 caselle. Vince il primo alla ${FINISH}; se arrivano insieme, chi è andato più lontano.` },
  { title: '🍺 Bevi', text: 'Beve 1 sorso chi ha scelto quel maiale.' },
  { title: '👉 Fai bere', text: 'Chi ha scelto quel maiale fa bere 1 sorso a un altro.' },
  { title: '💨 Turbo e 🍌 scivolone', text: 'Avanti o indietro di 2 caselle.' },
  { title: '🧨 Petardo', text: 'Il maiale vola avanti di 4 caselle, ma chi lo ha scelto beve 1 sorso.' },
  { title: '🚓 Polizia', text: 'Il maiale è fermo un giro. Poi lo rilasciano o, una volta su tre, gli sparano.' },
  { title: '🚬 Canna', text: 'Il maiale resta fermo un giro, poi gli viene la fame chimica e corre 2 caselle in più.' },
  { title: '🛸 UFO', text: 'Il maiale viene rapito e riappare in una casella a caso.' },
  { title: '🌀 Portale', text: 'Due maiali si scambiano di posto.' },
  { title: '💘 Amore', text: 'Due maiali si innamorano: brindano 1 sorso tutti quelli che li hanno scelti.' },
  { title: '🍄 Fungo', text: 'Il maiale vede cose e si sposta a caso, da 3 caselle indietro a 3 avanti.' },
  { title: '🥊 Rissa', text: 'Due maiali si menano: chi vince avanza di 1, chi perde arretra di 3 e fa bere 1 sorso.' },
  { title: '🥂 Brindisi', text: 'Beve 1 sorso chi ha il maiale ancora vivo.' },
  { title: '⭐ Stella (raro)', text: 'Il maiale non può più morire, nemmeno con l\'atomica.' },
  { title: '☢️ Atomica (rara)', text: 'Uccide quasi tutti i maiali. I superstiti diventano verdi e corrono 1 casella in più a giro.' },
  { title: '🌊 Tsunami di birra (raro)', text: 'Tutti i maiali arretrano di 3 e bevono tutti 1 sorso.' },
  { title: '🧟 Zombie (raro)', text: 'Un maiale morto torna in corsa.' },
  { title: '🙃 Mondo al contrario (raro)', text: 'Il primo diventa ultimo e l\'ultimo primo.' },
  { title: '💀 Morte', text: 'Il maiale muore: chi lo ha scelto perde e beve 3 sorsi. Non succede nei primi 2 giri né all\'ultimo maiale vivo.' },
  { title: '💉 Doping', text: 'Una volta per corsa bevi 1 sorso e il tuo maiale avanza di 2. Il traguardo però si taglia solo correndo.' },
  { title: '👻 Vendetta', text: 'Se il tuo maiale è morto, una volta per corsa ne fai scivolare un altro di 2.' },
  { title: '🐗 Randagi', text: 'I maiali non scelti: quando tocca bere a loro bevono tutti, al massimo una volta per giro. Se ne vince uno, bevono tutti.' },
  { title: '🏆 Vittoria', text: 'Chi ha scelto il vincitore distribuisce 3 sorsi.' },
];

export default function RaceScreen({ state, onExit }) {
  const { game, phase, throws, run, resetGame } = state;

  return (
    <div className="app race-screen">
      <GameHeader game="maiale" onBack={onExit} onNewGame={resetGame}>
        <InfoButton title="Regole di gioco"><InfoList items={RULES} /></InfoButton>
      </GameHeader>

      <main className="app-main">
        <Track game={game} phase={phase} throws={throws} />
        <Powers state={state} />
        <button className="btn btn-primary btn-block race-btn" disabled={phase !== null || !canAct(game)} onClick={run}>
          {phase === 'run' ? '🐖 Corrono...' : game.round === 0 ? '🏁 Via!' : `🐖 Giro ${game.round + 1}`}
        </button>
      </main>

      {phase === 'disaster' && <Disaster kind={game.disaster} />}
      {phase === null && game.queue.length > 0 && <Popup state={state} />}
    </div>
  );
}
