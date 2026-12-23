import GameHeader from '../../../components/GameHeader';
import InfoButton from '../../../components/InfoButton';
import InfoList from '../../../components/InfoList';
import { canAct } from '../utils/engine';
import Popup from './Popup';
import Powers from './Powers';
import Track from './Track';

const RULES = [
  { title: '🏁 La corsa', text: 'A ogni giro i maiali avanzano da 1 a 3 caselle. Vince il primo alla 20; se arrivano insieme, chi è andato più lontano.' },
  { title: '🍺 Bevi', text: 'Beve 1 sorso chi ha scelto quel maiale.' },
  { title: '👉 Fai bere', text: 'Chi ha scelto quel maiale fa bere 1 sorso a un altro.' },
  { title: '💨 Turbo e 🍌 scivolone', text: 'Avanti o indietro di 2 caselle.' },
  { title: '💀 Morte', text: 'Il maiale muore: chi lo ha scelto perde e beve 3 sorsi. Non succede nei primi 2 giri né all\'ultimo maiale vivo.' },
  { title: '💉 Doping', text: 'Una volta per corsa bevi 1 sorso e il tuo maiale avanza di 2. Il traguardo però si taglia solo correndo.' },
  { title: '👻 Vendetta', text: 'Se il tuo maiale è morto, una volta per corsa ne fai scivolare un altro di 2.' },
  { title: '🐗 Randagi', text: 'I maiali non scelti: quando tocca bere a loro bevono tutti, al massimo una volta per giro. Se ne vince uno, bevono tutti.' },
  { title: '🏆 Vittoria', text: 'Chi ha scelto il vincitore distribuisce 3 sorsi.' },
];

export default function RaceScreen({ state, onExit }) {
  const { game, moving, run, resetGame } = state;

  return (
    <div className="app race-screen">
      <GameHeader game="maiale" onBack={onExit} onNewGame={resetGame}>
        <InfoButton title="Regole di gioco"><InfoList items={RULES} /></InfoButton>
      </GameHeader>

      <main className="app-main">
        <Track game={game} moving={moving} />
        <Powers state={state} />
        <button className="btn btn-primary btn-block race-btn" disabled={moving || !canAct(game)} onClick={run}>
          {moving ? '🐖 Corrono...' : game.round === 0 ? '🏁 Via!' : `🐖 Giro ${game.round + 1}`}
        </button>
      </main>

      {!moving && game.queue.length > 0 && <Popup state={state} />}
    </div>
  );
}
