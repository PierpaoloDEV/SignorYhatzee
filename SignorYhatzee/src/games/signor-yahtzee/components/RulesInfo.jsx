import InfoButton from "../../../components/InfoButton";
import InfoList from "../../../components/InfoList";
import { SPECIAL_RULES } from "../constants";

const GENERAL_RULES = [
  { title: "Generale", text: "Se metti 0 su un punteggio: BEVI 2! 🍺🍺" },
  { title: "1-6 (Assi…Sei)", text: "Nessuna regola speciale da bere." },
  { title: "Tris", text: "Scegli chi beve 🍺" },
  { title: "Poker", text: "Scegli 2 persone che bevono 🍻 — se il punteggio è ≥18 puoi piazzare una Trappola!" },
  { title: "Full", text: "Bevono tutti, compreso te 🍻" },
  { title: "Scala Piccola", text: "Bevono quelli con il punteggio più basso." },
  { title: "Scala Grande", text: "Bevono quelli con il punteggio più alto." },
  { title: "Yahtzee", text: "Bevono tutti gli altri 🔥 + chi lo fa può creare una nuova regola!" },
  { title: "Chance", text: "Bevono tutti quelli con Chance inferiore alla tua. Se non c'è nessuno, bevi tu! (Gli 0 non contano)" },
  { title: "Bonus (+35pt)", text: "Raggiunto con ≥63 punti nella sezione alta. Chi lo sblocca sceglie 3 sorsi da fare bere!" },
];

const SPECIAL_ITEMS = SPECIAL_RULES.map((r) => ({ key: r.key, title: `⭐ ${r.title}`, text: r.desc }));

export default function RulesInfo({ state }) {
  const activeKeys = new Set(state.activeRules.map((r) => r.key));

  return (
    <InfoButton title="Regole di gioco">
      <h3 className="section-title">Regole generali</h3>
      <InfoList items={GENERAL_RULES} />
      <h3 className="section-title">Regole speciali</h3>
      <InfoList
        items={SPECIAL_ITEMS.map((r) => (activeKeys.has(r.key) ? { ...r, color: "var(--gold)", note: "✅ Attiva in questa partita" } : r))}
      />
    </InfoButton>
  );
}
