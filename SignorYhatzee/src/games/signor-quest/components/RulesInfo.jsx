import InfoButton from '../../../components/InfoButton';
import InfoList from '../../../components/InfoList';
import { forMode, useSober } from '../../../utils/sober';
import { ACCUSE_WAIT_MS, LAST_SIPS, SKIP_SIPS, WIN_SIPS, WRONG_SIPS } from '../utils/engine';

const RULES = [
  { title: '🎯 Le missioni', text: 'Ognuno ne ha da 1 a 3, a vostra scelta, da compiere in segreto mentre fate altro. Valgono tutte insieme e sono di difficoltà diversa. Non si rivelano e non si chiede aiuto.' },
  { title: '✅ Compiuta', text: 'Dillo subito e leggila a tutti: prendi i punti che vale, distribuisci altrettanti sorsi e al suo posto ne ricevi una nuova. Devono accorgersene almeno in due; per quelle da fare di nascosto basta un testimone.', sober: 'Dillo subito e leggila a tutti: prendi i punti che vale e al suo posto ne ricevi una nuova. Devono accorgersene almeno in due; per quelle da fare di nascosto basta un testimone.' },
  { title: '👉 Accusa', text: `Di' ad alta voce cosa sta cercando di fare: basta il senso, e vale una qualsiasi delle sue missioni. Se hai ragione beve lui quanto vale la missione e tu prendi 1 punto. Se hai torto bevi ${WRONG_SIPS} sorso e per ${ACCUSE_WAIT_MS / 60_000} minuti non puoi riaccusarlo.`, sober: `Di' ad alta voce cosa sta cercando di fare: basta il senso, e vale una qualsiasi delle sue missioni. Se hai ragione prendi 1 punto e lui la cambia. Se hai torto perdi 1 punto, se ne hai, e per ${ACCUSE_WAIT_MS / 60_000} minuti non puoi riaccusarlo.` },
  { title: '🔄 Cambio', text: `Una missione è impossibile o non ti va? Scegli quale cambiare: bevi ${SKIP_SIPS} sorso e ne ricevi un'altra.`, sober: "Una missione è impossibile o non ti va? Scegli quale cambiare: perdi 1 punto, se ne hai, e ne ricevi un'altra." },
  { title: '⚖️ Dubbi', text: 'Se non siete d\'accordo si vota. In parità ha ragione chi ha la missione.' },
  { title: '🙅 Limiti', text: 'Chiunque può rifiutarsi di fare qualcosa, e niente di pericoloso.' },
  { title: '🏆 Fine', text: `Vince chi ha più punti e distribuisce ${WIN_SIPS} sorsi. L'ultimo ne beve ${LAST_SIPS}. Poi si scoprono tutte le missioni.`, sober: 'Vince chi ha più punti. Poi si scoprono tutte le missioni.' },
];

export default function RulesInfo() {
  const sober = useSober();
  return <InfoButton title="Regole di gioco"><InfoList items={forMode(RULES, sober)} /></InfoButton>;
}
