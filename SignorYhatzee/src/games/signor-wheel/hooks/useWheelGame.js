import { useEffect, useRef, useState } from 'react';
import { useAutosave, useSaved } from '../../../hooks/useAutosave';
import { uniqueNames } from '../../../utils/players';
import { addSips, changeSip, cleanSips } from '../../../utils/sips';
import { useSober } from '../../../utils/sober';
import { BONUS_CHANCE, optionsFor } from '../options';
import { CARD_WIDTH, TOTAL_MS, centerOf } from '../spin';

const MAX_PLAYERS = 8;
const MIN_PLAYERS = 2;
const PAWN_COLORS = ['#ff4d4d', '#33cc33', '#3399ff', '#ffcc00', '#9933ff', '#ff9933', '#ff66b2', '#00cccc'];
export const CARDS_BEFORE = 15; // carte tenute a sinistra di quella al centro
const SPIN_CARDS = 65; // carte che scorrono a ogni giro

// Quelli in UNTIL_NEXT_TURN scadono quando torna il turno di chi li ha, e possono
// averli in più di uno. Gli altri passano a chi li riceve dopo.
const UNTIL_NEXT_TURN = ['twin', 'zen', 'foreigner', 'pasta'];
const SINGLE_PLAYER_EFFECTS = ['snake', 'thumb'];

const randomOption = (options) => options[Math.floor(Math.random() * options.length)];
const randomStrip = (options, length) => Array.from({ length }, () => randomOption(options));

// Partite salvate da versioni precedenti: carte senza rarità e più larghe, un solo
// giocatore per effetto
const loadCard = (options, card) => options.find((o) => o.label === card.label) ?? card;
const loadRotation = (rotation) => (Math.abs(rotation - centerOf(CARDS_BEFORE)) < CARD_WIDTH / 2 ? rotation : centerOf(CARDS_BEFORE));
const loadEffects = (effects = {}) =>
  Object.fromEntries(Object.entries(effects).map(([type, holders]) => [type, [holders].flat()]));

export function useWheelGame() {
  const options = optionsFor(useSober());
  const readSaved = useSaved('wheel');
  const [saved] = useState(() => readSaved() || {});
  const [phase, setPhase] = useState(saved.phase || 'setup');
  const [playerNames, setPlayerNames] = useState(saved.playerNames || ['', '']);
  const [players, setPlayers] = useState(saved.players || []);
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState(saved.currentPlayerIndex || 0);
  const [bonus, setBonus] = useState(saved.bonus || false); // con la carta è uscita anche un'altra cassa
  const [giving, setGiving] = useState(saved.giving || false); // si sta scegliendo a chi darla
  const [guest, setGuest] = useState(saved.guest ?? null); // chi l'ha ricevuta, e adesso la apre
  const [fresh, setFresh] = useState(saved.fresh || []); // effetti che il prossimo di turno ha appena preso da una cassa bonus
  const opener = guest ?? currentPlayerIndex;
  const [spinning, setSpinning] = useState(false);
  const [activeResult, setActiveResult] = useState(() => saved.activeResult && loadCard(options, saved.activeResult));
  const [eventModalOpen, setEventModalOpen] = useState(saved.eventModalOpen || false);
  const [rotation, setRotation] = useState(() => loadRotation(saved.rotation)); // spostamento della striscia, in px
  const [stripItems, setStripItems] = useState(() => (saved.stripItems || []).map((card) => loadCard(options, card)));
  const [effects, setEffects] = useState(() => loadEffects(saved.effects)); // tipo di effetto -> indici dei giocatori
  const [nameChangedPlayers, setNameChangedPlayers] = useState(saved.nameChangedPlayers || []);
  const [customRules, setCustomRules] = useState(saved.customRules || []);
  const [drunk, setDrunk] = useState(saved.drunk || []); // sorsi di ognuno

  const spinTimer = useRef(null);
  useEffect(() => () => clearTimeout(spinTimer.current), []);

  useAutosave('wheel', {
    phase, playerNames, players, currentPlayerIndex, bonus, giving, guest, fresh, activeResult, eventModalOpen,
    rotation, stripItems, effects, nameChangedPlayers, customRules, drunk,
  }, { playing: phase !== 'setup', busy: spinning });

  const clearTable = () => {
    clearTimeout(spinTimer.current); // un giro ancora in corso non vale più
    setCurrentPlayerIndex(0);
    setBonus(false);
    setGiving(false);
    setGuest(null);
    setFresh([]);
    setSpinning(false);
    setActiveResult(null);
    setEventModalOpen(false);
    setRotation(centerOf(CARDS_BEFORE));
    setStripItems(randomStrip(options, CARDS_BEFORE * 2));
    setEffects({});
    setNameChangedPlayers([]);
    setCustomRules([]);
    setDrunk([]);
  };

  const startGame = () => {
    const names = uniqueNames(playerNames).slice(0, MAX_PLAYERS);
    if (names.length < MIN_PLAYERS) return;
    clearTable();
    setPlayers(names.map((name, i) => ({ name, color: PAWN_COLORS[i % PAWN_COLORS.length] })));
    setPhase('playing');
  };

  const resetGame = () => {
    clearTable();
    setPlayers([]);
    setPhase('setup');
  };

  const nextIndex = (currentPlayerIndex + 1) % players.length;

  const spinWheel = () => {
    if (eventModalOpen || giving || spinning || players.length === 0) return;

    // Mai lo stesso risultato due volte di fila
    let result;
    do {
      result = randomOption(options);
    } while (result.label === activeResult?.label);
    const withBonus = Math.random() > 1 - BONUS_CHANCE;

    // Le nuove carte si accodano a quelle visibili, così l'animazione parte fluida
    const winningIndex = stripItems.length + SPIN_CARDS;
    const strip = [...stripItems, ...randomStrip(options, SPIN_CARDS), result, ...randomStrip(options, CARDS_BEFORE - 1)];
    const jitter = Math.floor(Math.random() * (CARD_WIDTH - 10)) - (CARD_WIDTH / 2 - 5);
    const target = centerOf(winningIndex) + jitter;

    setSpinning(true);
    setStripItems(strip);
    setRotation(target);

    spinTimer.current = setTimeout(() => {
      // Le carte ormai fuori schermo si eliminano, o la striscia crescerebbe a ogni giro
      const dropped = winningIndex - CARDS_BEFORE;
      setStripItems(strip.slice(dropped));
      setRotation(target - dropped * CARD_WIDTH);
      setSpinning(false);
      setActiveResult(result);
      setBonus(withBonus);
      setEventModalOpen(true);

      if (result.type === 'nameChange') {
        setNameChangedPlayers((prev) => [...new Set([...prev, opener])]);
      } else if (SINGLE_PLAYER_EFFECTS.includes(result.type)) {
        setEffects((prev) => ({ ...prev, [result.type]: [opener] }));
      } else if (UNTIL_NEXT_TURN.includes(result.type)) {
        setEffects((prev) => ({ ...prev, [result.type]: [...new Set([...(prev[result.type] ?? []), opener])] }));
        if (guest === nextIndex) setFresh((prev) => [...prev, result.type]);
      }
    }, TOTAL_MS);
  };

  // eventData: { customRule, sips }, la regola inventata e chi ha bevuto
  const closeEventModal = (eventData = null) => {
    setEventModalOpen(false);
    setDrunk((d) => addSips(d, cleanSips(eventData?.sips, players.length)));

    const customRule = eventData?.customRule;
    if (typeof customRule === 'string') { // può arrivare da un altro telefono
      const { name, color } = players[opener];
      setCustomRules((prev) => [...prev, { rule: customRule.slice(0, 300), author: name, color }]);
    }

    if (bonus) { // il turno passa solo dopo l'altra cassa
      setBonus(false);
      setGiving(true);
      return;
    }
    setGuest(null);
    setFresh([]);
    setEffects((prev) => Object.fromEntries(
      Object.entries(prev).map(([type, holders]) =>
        [type, UNTIL_NEXT_TURN.includes(type) && !fresh.includes(type) ? holders.filter((i) => i !== nextIndex) : holders]),
    ));
    setCurrentPlayerIndex(nextIndex);
  };

  const giveCase = (player) => {
    if (!giving || !players[player]) return;
    setGiving(false);
    setGuest(player);
  };

  return {
    phase, playerNames, setPlayerNames, players, currentPlayerIndex, giving, guest, opener,
    spinning, rotation, activeResult, eventModalOpen, stripItems,
    effects, nameChangedPlayers, customRules, drunk,
    changeSips: (player, delta) => setDrunk((d) => changeSip(d, player, delta, players.length)),
    startGame, spinWheel, closeEventModal, giveCase, resetGame,
    MAX_PLAYERS, MIN_PLAYERS,
  };
}
