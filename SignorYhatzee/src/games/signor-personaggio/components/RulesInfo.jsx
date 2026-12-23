import InfoButton from '../../../components/InfoButton';
import InfoList from '../../../components/InfoList';
import { forMode, useSober } from '../../../utils/sober';
import { GIVE_UP_SIPS, LAST_SIPS, NO_SIPS } from '../utils/engine';

const RULES = [
  { title: '✍️ Il personaggio', text: "L'ordine è a caso. Ognuno pensa un personaggio, reale o di fantasia, per chi viene prima di lui. Tutti sanno chi sono gli altri, ma non chi sono loro." },
  { title: '❓ Le domande', text: 'Al tuo turno fai domande a chi ha pensato il tuo personaggio. Può rispondere solo SÌ o NO.' },
  { title: '✅ Sì', text: "Puoi fare subito un'altra domanda." },
  { title: '❌ No', text: `Bevi ${NO_SIPS} sorso e tocca al prossimo.`, sober: 'Tocca al prossimo.' },
  { title: '🎉 Indovinare', text: 'Prova a dire il nome quando vuoi: se è giusto hai vinto e gli altri continuano, se è sbagliato vale come un no.' },
  { title: '🏳️ Arrendersi', text: `Bevi ${GIVE_UP_SIPS} sorsi, scopri chi eri e sei fuori.`, sober: 'Scopri chi eri e sei fuori.' },
  { title: '🏁 Fine', text: `Si finisce quando resta uno solo, che beve ${LAST_SIPS} sorsi.`, sober: 'Si finisce quando resta uno solo.' },
];

export default function RulesInfo() {
  const sober = useSober();
  return <InfoButton title="Regole di gioco"><InfoList items={forMode(RULES, sober)} /></InfoButton>;
}
