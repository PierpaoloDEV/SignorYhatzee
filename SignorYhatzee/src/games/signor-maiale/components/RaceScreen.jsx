import { useEffect, useState } from 'react';
import GameHeader from '../../../components/GameHeader';
import InfoButton from '../../../components/InfoButton';
import InfoList from '../../../components/InfoList';
import TurnNote from '../../../components/TurnNote';
import { forMode } from '../../../utils/sober';
import { PAUSE_S } from '../constants';
import { canAct, ufoRange } from '../utils/engine';
import Disaster from './Disaster';
import Popup from './Popup';
import Powers from './Powers';
import Track from './Track';

const rulesFor = ({ finish }, online) => [
  { title: '🏁 La corsa', text: 'A ogni giro i maiali avanzano da 1 a 3 caselle. Vince il primo al traguardo.' },
  { title: '📸 Fotofinish', text: 'Se arrivano in più nello stesso giro, i maiali scelti da voi battono sempre i randagi. Tra i vostri vince chi è andato più lontano, poi chi era davanti prima del giro. Se sono pari anche lì, vincono insieme.' },
  { title: '🍺 Bevi', text: 'Beve 1 sorso chi ha scelto quel maiale.', sober: null },
  { title: '👉 Fai bere', text: 'Chi ha scelto quel maiale fa bere 1 sorso a un altro.', sober: null },
  { title: '💨 Turbo e 🍌 scivolone', text: 'Avanti o indietro di 2 caselle.' },
  { title: '🧨 Petardo', text: 'Il maiale vola avanti di 4 caselle, ma chi lo ha scelto beve 1 sorso.', sober: 'Il maiale vola avanti di 4 caselle.' },
  { title: '🚓 Polizia', text: 'Il maiale è fermo un giro. Poi lo rilasciano o, una volta su tre, gli sparano.' },
  { title: '🚬 Canna', text: 'Il maiale resta fermo un giro, poi gli viene la fame chimica e corre 2 caselle in più.' },
  { title: '🛸 UFO', text: `Il maiale viene rapito e riappare più avanti o più indietro, al massimo di ${ufoRange(finish)} caselle.` },
  { title: '🔀 Cambio di corsia', text: 'Il maiale finisce nella corsia di un altro: da lì in poi gli capita tutto quello che capita al padrone di casa, morte compresa. Ognuno però corre col suo passo, e nelle catastrofi ognuno per sé.' },
  { title: '🌀 Portale', text: 'Due maiali si scambiano di posto.' },
  { title: '💘 Amore', text: 'Due maiali si innamorano: brindano 1 sorso tutti quelli che li hanno scelti.', sober: null },
  { title: '🍄 Fungo', text: 'Il maiale vede cose e si sposta a caso, da 3 caselle indietro a 3 avanti.' },
  { title: '🥊 Rissa', text: 'Due maiali si menano: chi vince avanza di 1, chi perde arretra di 3 e fa bere 1 sorso.', sober: 'Due maiali si menano: chi vince avanza di 1, chi perde arretra di 3.' },
  { title: '🥂 Brindisi', text: 'Beve 1 sorso chi ha il maiale ancora vivo.', sober: null },
  { title: '💩 Puzza', text: 'Il maiale scatta di 1, chi è entro 2 caselle arretra di 2.' },
  { title: '🧲 Calamita', text: 'Il maiale raggiunge quello che ha davanti. Se è primo, avanza di 2.' },
  { title: '👵 Nonna', text: 'Parte 3 caselle dietro al maiale e lo insegue per 3 giri, da 2 a 4 caselle alla volta. Se lo raggiunge, lo cucina. Il doping aiuta a scappare, e con UFO e portale perde le tracce.' },
  { title: '🦠 Peste suina', text: 'Il maiale corre 1 casella in meno a giro, può contagiare chi è entro 1 casella da lui e dopo 3 giri muore. Chi lo ha scelto può curarlo quando vuole col tasto 💊, bevendo 2 sorsi: poi non la prende più.', sober: 'Il maiale corre 1 casella in meno a giro, può contagiare chi è entro 1 casella da lui e dopo 3 giri muore. Chi lo ha scelto può curarlo quando vuole col tasto 💊: il maiale perde 2 caselle, ma poi non la prende più.' },
  { title: '🎰 Slot machine', text: '6 caselle avanti, 6 indietro o 1 sorso per tutti.', sober: '6 caselle avanti o 6 indietro.' },
  { title: '👻 Reincarnazione', text: 'Un randagio passa a chi ha perso il suo maiale, che così torna in gara.' },
  { title: '⭐ Stella (raro)', text: 'Il maiale non può più morire, nemmeno nelle catastrofi.' },
  { title: '🚨 Catastrofi', text: 'Dal terzo giro possono capitare al posto della corsa: 10% a giro, 30% quando più di metà dei maiali vivi ha superato metà pista. Appena ne capita una così, si torna al 10% fino alla fine. Sono quelle qui sotto.' },
  { title: '☢️ Atomica (rara)', text: 'Uccide quasi tutti i maiali. I superstiti diventano verdi e corrono 1 casella in più a giro.' },
  { title: '☄️ Meteorite (raro)', text: 'Uccide un maiale a caso e quelli entro 2 caselle da lui.' },
  { title: '🐺 Branco di lupi (raro)', text: 'Sbrana almeno gli ultimi due, o di più se sono in tanti nell\'ultimo terzo del distacco tra il primo e l\'ultimo.' },
  { title: '🐉 Drago (raro)', text: 'Incenerisce chi è troppo avanti: il primo terzo del distacco tra il primo e l\'ultimo.' },
  { title: '🧤 Schiocco (rarissimo)', text: 'Metà dei maiali, a caso, finisce in polvere.' },
  { title: '🌪️ Tornado (raro)', text: 'I maiali si scambiano di posto a caso.' },
  { title: '🕳️ Buco nero (rarissimo)', text: 'Finiscono tutti nella stessa casella, a metà del gruppo.' },
  { title: '🌊 Tsunami di birra (raro)', text: 'Tutti i maiali arretrano di 3 e bevono tutti 1 sorso.', sober: { title: '🌊 Tsunami (raro)', text: 'Tutti i maiali arretrano di 3.' } },
  { title: '🧟 Zombie (raro)', text: 'Tutti i maiali morti tornano in corsa, da dove erano rimasti.' },
  { title: '🙃 Mondo al contrario (raro)', text: 'Il primo diventa ultimo e l\'ultimo primo.' },
  { title: '🎩 Scambio di padroni (raro)', text: 'I maiali restano dove sono, ma chi è ancora in gara si ritrova con quello di un altro.' },
  { title: '⏰ Viaggio nel tempo (raro)', text: 'La gara torna a com\'era 3 giri prima, morti e padroni compresi. I sorsi bevuti restano bevuti. Capita una volta sola per corsa.', sober: 'La gara torna a com\'era 3 giri prima, morti e padroni compresi. Capita una volta sola per corsa.' },
  { title: '💀 Morte', text: 'Il maiale muore: chi lo ha scelto perde e beve 3 sorsi. Non succede nei primi 2 giri né all\'ultimo maiale vivo.', sober: 'Il maiale muore e chi lo ha scelto perde. Non succede nei primi 2 giri né all\'ultimo maiale vivo.' },
  { title: '💉 Doping', text: 'Una volta per corsa bevi 1 sorso e il tuo maiale avanza di 2. Il traguardo però si taglia solo correndo.', sober: 'Una volta per corsa fai avanzare il tuo maiale di 2. Il traguardo però si taglia solo correndo.' },
  { title: '👻 Vendetta', text: 'Se il tuo maiale è morto, una volta per corsa ne fai scivolare un altro di 2.' },
  { title: '🐗 Randagi', text: 'I maiali non scelti. Quando schiattano bevono tutti 1 sorso in loro onore, uno solo anche se ne muoiono di più insieme. Se ne vince uno, bevono tutti 1 sorso.', sober: 'I maiali non scelti corrono lo stesso. Se ne vince uno, avete perso tutti.' },
  { title: '🏆 Vittoria', text: 'Chi ha scelto il vincitore distribuisce 3 sorsi.', sober: 'Vince chi ha scelto il primo maiale al traguardo.' },
  ...(online ? [{ title: '📱 Online', text: `La corsa la manda avanti l'host. Dopo ogni giro ci sono ${PAUSE_S} secondi per usare doping, vendetta e cura.` }] : []),
];

// Quanto manca prima che l'host possa ripartire
function PauseNote() {
  const [left, setLeft] = useState(PAUSE_S);
  useEffect(() => {
    const timer = setInterval(() => setLeft((n) => Math.max(1, n - 1)), 1000);
    return () => clearInterval(timer);
  }, []);
  return <p className="turn-note">💉 Tempo per le abilità: {left}</p>;
}

export default function RaceScreen({ state, onExit }) {
  const { game, phase, throws, pausing, host, run, resetGame, can, online } = state;

  return (
    <div className="app race-screen">
      <GameHeader game="maiale" onBack={onExit} onNewGame={resetGame}>
        <InfoButton title="Regole di gioco"><InfoList items={forMode(rulesFor(game, online), game.sober)} /></InfoButton>
      </GameHeader>

      <main className="app-main">
        <Track game={game} phase={phase} throws={throws} />
        <Powers state={state} />
        {/* busy: niente campanella, il giro parte sempre dallo stesso telefono */}
        {pausing ? <PauseNote /> : <TurnNote who={host} busy />}
        {(!online || online.isHost) && (
          <button className="btn btn-primary btn-block race-btn" disabled={!can('run') || phase !== null || pausing || !canAct(game)} onClick={run}>
            {phase === 'run' ? '🐖 Corrono...' : game.round === 0 ? '🏁 Via!' : `🐖 Giro ${game.round + 1}`}
          </button>
        )}
      </main>

      {phase === 'disaster' && <Disaster kind={game.disaster} sober={game.sober} />}
      {phase === null && game.queue.length > 0 && <Popup state={state} />}
    </div>
  );
}
