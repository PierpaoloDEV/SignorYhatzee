import InfoButton from '../../../components/InfoButton';
import InfoList from '../../../components/InfoList';
import { forMode, useSober } from '../../../utils/sober';

// Effetti che restano su un giocatore (type: come nelle carte della ruota).
const EFFECTS = [
  { type: 'snake', title: '🐍 Occhi di Serpente', text: 'Chi ha gli occhi di serpente non deve essere guardato negli occhi. Se incroci lo sguardo con lui, bevi! Resta attivo finché non li riceve un altro.',
    sober: "Chi ha gli occhi di serpente non deve essere guardato negli occhi: chi incrocia il suo sguardo resta di pietra per 10 secondi. Resta attivo finché non li riceve un altro." },
  { type: 'thumb', title: '👍 Re del Pollice', text: "Il re del pollice può mettere il pollice sul tavolo in qualsiasi momento. L'ultimo che lo nota e lo fa, beve! Resta re finché non lo diventa un altro.",
    sober: "Il re del pollice può mettere il pollice sul tavolo in qualsiasi momento. L'ultimo che lo nota e lo fa ha perso! Resta re finché non lo diventa un altro." },
  { type: 'nameChange', title: '📛 Cambio Nome', text: 'Se a un giocatore esce "Cambio Nome", deve scegliere un nuovo nome. Da quel momento in poi, e per tutto il resto della partita, chiunque lo chiami con il suo vecchio nome deve bere.',
    sober: "Se a un giocatore esce \"Cambio Nome\", deve scegliere un nuovo nome. Da quel momento, e per tutto il resto della partita, chi lo chiama con il vecchio nome deve chiedergli scusa." },
  { type: 'twin', title: '👯 Gemelli', text: 'Chi pesca "Gemelli" diventa il gemello del giocatore dopo di lui fino al suo prossimo turno. Deve ripetere ogni singolo movimento che il gemello sta facendo. Beve ogni volta che non lo fa!',
    sober: "Chi pesca \"Gemelli\" diventa il gemello del giocatore dopo di lui fino al suo prossimo turno. Deve ripetere ogni singolo movimento che il gemello sta facendo." },
  { type: 'zen', title: '🧘 Stato Zen', text: 'Chi entra in stato "Zen" deve tenere gli occhi chiusi fino all\'inizio del suo prossimo turno. Beve ogni volta che li apre!',
    sober: "Chi entra in stato \"Zen\" deve tenere gli occhi chiusi fino all'inizio del suo prossimo turno." },
  { type: 'foreigner', title: '🌎 Straniero', text: 'Chi pesca "Straniero" deve parlare con un accento diverso o in un\'altra lingua fino al suo prossimo turno. Se sbaglia o se ne dimentica, beve!',
    sober: "Chi pesca \"Straniero\" deve parlare con un accento diverso o in un'altra lingua fino al suo prossimo turno." },
  { type: 'pasta', title: '🍝 Maledizione della Pasta', text: 'Chi pesca "Pasta" deve inserire almeno un formato di pasta in ogni frase che pronuncia, fino al suo prossimo turno. Chi sbaglia o dimentica di dirlo, beve!',
    sober: "Chi pesca \"Pasta\" deve inserire almeno un formato di pasta in ogni frase che pronuncia, fino al suo prossimo turno." },
];
const BONUS = { title: '🎁 Cassa bonus', text: 'Ogni tanto, insieme alla carta, esce anche un\'altra cassa. Chi la trova la dà a chi vuole, anche a se stesso: chi la riceve la apre subito, poi si riprende il giro da dove si era.' };
const CUSTOM_RULE = { title: '📜 Crea Regola', text: 'Chi pesca "Regola" può inventare una qualsiasi penalità e scriverla nel popup. La regola rimarrà attiva per tutto il resto della partita!' };

export default function RulesInfo({ state }) {
  const { players, effects, nameChangedPlayers, customRules } = state;
  const sober = useSober();

  const active = EFFECTS.flatMap(({ type, title }) => {
    const holders = type === 'nameChange' ? nameChangedPlayers : effects[type] ?? [];
    return holders.filter((i) => players[i]).map((i) => ({
      key: `${type}-${i}`,
      title,
      text: type === 'twin' ? `${players[i].name} imita ${players[(i + 1) % players.length].name}` : players[i].name,
      color: players[i].color,
    }));
  });
  const added = customRules.map((r, i) => ({ key: i, text: r.rule, note: `Aggiunta da ${r.author}`, color: r.color }));

  return (
    <InfoButton title="Regole e stato" count={active.length + added.length}>
      <h3 className="section-title">In corso</h3>
      {active.length > 0 ? <InfoList items={active} /> : <div className="info-list"><p className="hint">Nessun effetto attivo.</p></div>}
      {added.length > 0 && (
        <>
          <h3 className="section-title">Regole aggiunte</h3>
          <InfoList items={added} />
        </>
      )}
      <h3 className="section-title">Regole speciali</h3>
      <InfoList items={[...forMode(EFFECTS, sober), BONUS, CUSTOM_RULE]} />
    </InfoButton>
  );
}
