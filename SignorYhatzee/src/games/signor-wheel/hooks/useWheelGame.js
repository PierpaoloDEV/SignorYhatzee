import { useEffect, useRef, useState } from 'react';
import { useAutosave } from '../../../hooks/useAutosave';
import { load } from '../../../utils/storage';
import { uniqueNames } from '../../../utils/players';

const MAX_PLAYERS = 8;
const MIN_PLAYERS = 2;
const PAWN_COLORS = ['#ff4d4d', '#33cc33', '#3399ff', '#ffcc00', '#9933ff', '#ff9933', '#ff66b2', '#00cccc'];
const ROLL_ANIM_MS = 4000;
const CARD_WIDTH = 150; // px, come .wheel-card in signor-wheel.css
const CARDS_BEFORE = 15; // carte tenute a sinistra di quella al centro
const SPIN_CARDS = 65; // carte che scorrono a ogni giro

// Quelli in UNTIL_NEXT_TURN scadono quando torna il turno di chi li ha, e possono
// averli in più di uno. Gli altri passano a chi li riceve dopo.
const UNTIL_NEXT_TURN = ['twin', 'zen', 'foreigner', 'pasta'];
const SINGLE_PLAYER_EFFECTS = ['snake', 'thumb'];

const BASE_WHEEL_OPTIONS = [
  { label: 'Bevi 1', color: '#ff4d4d', icon: '🍺', text: 'Bevi 1 sorso!' },
  { label: 'Bevi 2', color: '#ff9933', icon: '🍻', text: 'Bevi 2 sorsi!' },
  { label: 'Bevi 3', color: '#ffcc00', icon: '🥃', text: 'Bevi 3 sorsi!' },
  { label: 'Dai 1', color: '#33cc33', icon: '🎯', text: 'Distribuisci 1 sorso!' },
  { label: 'Dai 2', color: '#3399ff', icon: '🏹', text: 'Distribuisci 2 sorsi!' },
  { label: 'Dai 3', color: '#9933ff', icon: '🔫', text: 'Distribuisci 3 sorsi!' },
  { label: 'Sinistra', color: '#ff66b2', icon: '👈', text: 'Beve il giocatore alla tua sinistra!' },
  { label: 'Destra', color: '#00cccc', icon: '👉', text: 'Beve il giocatore alla tua destra!' },
  { label: 'Occhi Serpente', color: '#8b0000', icon: '🐍', text: 'Adesso hai gli occhi di serpente. Se incroci lo sguardo con un partecipante, lui/lei deve bere. Dura finché non li riceve un altro.', type: 'snake' },
  { label: 'Re del Pollice', color: '#b8860b', icon: '👍', text: 'Sei il re del pollice. Metti il pollice sul tavolo quando vuoi: l\'ultimo a farlo beve! Resti re finché non lo diventa un altro.', type: 'thumb' },
  { label: 'Bomba', color: '#ff0000', icon: '💣', text: 'Tieni gli occhi chiusi mentre gli altri partecipanti si passano la bomba l\'un l\'altro. Urla \'BOMBA\' in qualsiasi momento per far esplodere la bomba. chi la stava tenendo in quel momento beve.' },
  { label: 'Cambio Nome', color: '#8a2be2', icon: '📛', text: 'Scegli un nuovo nome. D\'ora in poi chiunque ti chiami col tuo vecchio nome deve bere (segnalo nelle regole extra, questo rimane attivo per tutta la partita e per tutti i giocatori a cui esce).', type: 'nameChange' },
  { label: 'Categorie', color: '#ff1493', icon: '📝', text: 'Scegli una categoria, iniziando da te scegli un elemento di quella categoria e a turno continuate. il primo che sbaglia o ripete beve.' },
  { label: 'Chi è più', color: '#00ff7f', icon: '👆', text: 'Di\' qualcosa che inizi con "chi è più". tutti i partecipanti devono indicare la persona che corrisponde di più alla domanda. chi ha più dita puntate beve.' },
  { label: 'Gemelli', color: '#ff8c00', icon: '👯', text: 'Devi diventare il gemello del giocatore dopo di te fino al tuo prossimo turno. Devi ripetere ogni singolo movimento che sta facendo. Bevi ogni volta che non ripeti un movimento (segnalo nel riepilogo e ricorda dura fino al prossimo turno del giocatore a cui è uscito).', type: 'twin' },
  { label: 'Non ho mai', color: '#4b0082', icon: '🙅‍♂️', text: 'Di\' qualcosa che non hai mai fatto. Chi l\'ha fatto deve bere.' },
  { label: 'Social', color: '#ff69b4', icon: '🥂', text: 'Brindisi collettivo! Bevono tutti.' },
  { label: 'Vero o Falso', color: '#1e90ff', icon: '🎭', text: 'Di\' qualcosa, gli altri partecipanti devono indovinare se è vero o falso. Chi sbaglia beve.' },
  { label: 'Zen', color: '#2e8b57', icon: '🧘', text: 'Tieni gli occhi chiusi fino al tuo prossimo turno. Devi bere ogni volta che li apri (segnalo nel riepilogo e ricorda: dura fino al tuo prossimo turno).', type: 'zen' },
  { label: 'Testa o Croce', color: '#ffd700', icon: '💰', text: 'Lancia una moneta (o usa un\'app) e chiama testa o croce. Se sbagli bevi tu, se indovini bevono tutti gli altri!' },
  { label: 'Swing', color: '#ff4500', icon: '💃', text: 'Fai un passo di danza o un gesto. A turno bisogna ripetere tutti i movimenti fatti dai giocatori precedenti e aggiungerne uno nuovo. Il primo che sbaglia o dimentica un movimento beve!' },
  { label: 'Straniero', color: '#8b4513', icon: '🌎', text: 'Cambia lingua o accento fino al tuo prossimo turno. Se sbagli a parlare o te ne dimentichi, bevi!', type: 'foreigner' },
  { label: 'Karaoke', color: '#ff69b4', icon: '🎤', text: 'Inizia a cantare una canzone. Gli altri devono cantare con te la stessa canzone. Chi non canta o non la conosce beve!' },
  { label: 'Frase', color: '#00ced1', icon: '💬', text: 'Di\' una parola. Il prossimo deve aggiungere una parola per formare una frase, e così via. Il primo che non trova una parola valida beve!' },
  { label: 'Buzz', color: '#ffff00', icon: '🐝', text: 'Scegli un numero e inizia a contare. Invece di dire il numero 4 (o numeri che lo contengono) bisogna dire "BUZZ". Chi sbaglia beve!' },
  { label: 'Pasta', color: '#f4a460', icon: '🍝', text: 'Fino al tuo prossimo turno devi inserire almeno un formato di pasta in ogni tua frase. Se sbagli o te ne dimentichi, bevi!', type: 'pasta' },
  { label: 'Regola', color: '#dc143c', icon: '📜', text: 'Crea una nuova regola! Chi non la rispetta deve bere. Scrivi la tua regola nel box qui sotto.', type: 'customRule' },
];

const randomOption = () => BASE_WHEEL_OPTIONS[Math.floor(Math.random() * BASE_WHEEL_OPTIONS.length)];
const randomStrip = (length) => Array.from({ length }, randomOption);
const centerOf = (index) => index * CARD_WIDTH + CARD_WIDTH / 2;

// Le partite salvate da versioni precedenti hanno un solo giocatore per effetto
const loadEffects = (effects = {}) =>
  Object.fromEntries(Object.entries(effects).map(([type, holders]) => [type, [holders].flat()]));

export function useWheelGame() {
  const [saved] = useState(() => load('wheel') || {});
  const [phase, setPhase] = useState(saved.phase || 'setup');
  const [playerNames, setPlayerNames] = useState(saved.playerNames || ['', '']);
  const [players, setPlayers] = useState(saved.players || []);
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState(saved.currentPlayerIndex || 0);
  const [spinning, setSpinning] = useState(false);
  const [activeResult, setActiveResult] = useState(saved.activeResult || null);
  const [eventModalOpen, setEventModalOpen] = useState(saved.eventModalOpen || false);
  const [rotation, setRotation] = useState(saved.rotation || centerOf(CARDS_BEFORE)); // spostamento della striscia, in px
  const [stripItems, setStripItems] = useState(saved.stripItems || []);
  const [effects, setEffects] = useState(() => loadEffects(saved.effects)); // tipo di effetto -> indici dei giocatori
  const [nameChangedPlayers, setNameChangedPlayers] = useState(saved.nameChangedPlayers || []);
  const [customRules, setCustomRules] = useState(saved.customRules || []);

  const spinTimer = useRef(null);
  useEffect(() => () => clearTimeout(spinTimer.current), []);

  useAutosave('wheel', {
    phase, playerNames, players, currentPlayerIndex, activeResult, eventModalOpen,
    rotation, stripItems, effects, nameChangedPlayers, customRules,
  }, { playing: phase !== 'setup', busy: spinning });

  const clearTable = () => {
    clearTimeout(spinTimer.current); // un giro ancora in corso non vale più
    setCurrentPlayerIndex(0);
    setSpinning(false);
    setActiveResult(null);
    setEventModalOpen(false);
    setRotation(centerOf(CARDS_BEFORE));
    setStripItems(randomStrip(CARDS_BEFORE * 2));
    setEffects({});
    setNameChangedPlayers([]);
    setCustomRules([]);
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

  const spinWheel = () => {
    if (eventModalOpen || spinning || players.length === 0) return;

    // Mai lo stesso risultato due volte di fila
    let result;
    do {
      result = randomOption();
    } while (result.label === activeResult?.label);

    // Le nuove carte si accodano a quelle visibili, così l'animazione parte fluida
    const winningIndex = stripItems.length + SPIN_CARDS;
    const strip = [...stripItems, ...randomStrip(SPIN_CARDS), result, ...randomStrip(CARDS_BEFORE - 1)];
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
      setEventModalOpen(true);

      if (result.type === 'nameChange') {
        setNameChangedPlayers((prev) => [...new Set([...prev, currentPlayerIndex])]);
      } else if (SINGLE_PLAYER_EFFECTS.includes(result.type)) {
        setEffects((prev) => ({ ...prev, [result.type]: [currentPlayerIndex] }));
      } else if (UNTIL_NEXT_TURN.includes(result.type)) {
        setEffects((prev) => ({ ...prev, [result.type]: [...(prev[result.type] ?? []), currentPlayerIndex] }));
      }
    }, ROLL_ANIM_MS);
  };

  const closeEventModal = (eventData = null) => {
    setEventModalOpen(false);

    if (eventData?.customRule) {
      const { name, color } = players[currentPlayerIndex];
      setCustomRules((prev) => [...prev, { rule: eventData.customRule, author: name, color }]);
    }

    const nextIndex = (currentPlayerIndex + 1) % players.length;
    setEffects((prev) => Object.fromEntries(
      Object.entries(prev).map(([type, holders]) =>
        [type, UNTIL_NEXT_TURN.includes(type) ? holders.filter((i) => i !== nextIndex) : holders]),
    ));
    setCurrentPlayerIndex(nextIndex);
  };

  return {
    phase, playerNames, setPlayerNames, players, currentPlayerIndex,
    spinning, rotation, activeResult, eventModalOpen, stripItems,
    effects, nameChangedPlayers, customRules,
    startGame, spinWheel, closeEventModal, resetGame,
    MAX_PLAYERS, MIN_PLAYERS,
  };
}
