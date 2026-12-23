import { useEffect, useRef, useState } from "react";
import { BET_OPTS, CATEGORIES, RULES_MODE_OPTS, SPECIAL_RULES, TRAP_OPTS } from "../constants";
import { calculateScore, rollRandom, getCounts, hasOfAKind, isGameComplete, resolveRule } from "../utils/gameHelpers";
import { vibrate } from "../../../utils/haptics";
import { shuffle, uniqueNames } from "../../../utils/players";
import { useAutosave } from "../../../hooks/useAutosave";
import { saveName } from "../../../utils/sober";
import { clear } from "../../../utils/storage";

const FRESH_DICE = [1, 1, 1, 1, 1];
const NONE_HELD = [false, false, false, false, false];
const ROLL_MS = 700; // quanto dura il suono dei dadi

// Cosa resta da fare dopo aver chiuso il popup:
//   midTurn  il turno continua (altrimenti passa al prossimo)
//   pickers  bevute da assegnare con "Chi beve?"
//   trap     piazzare una trappola
//   yahtzee  creare una nuova regola
const NOTHING_PENDING = { midTurn: false, pickers: [], trap: false, yahtzee: false };

const validOption = (options, value, fallback) => (options.some((o) => o.v === value) ? value : fallback);

/**
 * Stato e regole della partita.
 * - multiplayer: la stanza (vedi YahtzeeGame) se si gioca online, altrimenti null.
 *   Online l'host esegue le regole e invia lo stato; gli altri lo ricevono e
 *   gli mandano le proprie mosse.
 * - saved: partita locale da riprendere, se c'è.
 * - sober: Yahtzee classico. Scommesse, trappole e regole speciali servono solo
 *   a far bere, quindi da astemi non ci sono.
 */
export function useGameState(multiplayer = null, saved = null, sober = false) {
  const isHost = !!multiplayer?.isHost;
  const isGuest = !!multiplayer && !isHost;
  const myId = multiplayer?.playerId ?? null;
  const syncState = multiplayer?.syncState;
  const roomPlayers = multiplayer?.players;
  const init = saved || {};

  const [setup, setSetup] = useState(init.setup ?? true);
  const [playerNames, setPlayerNames] = useState(["", "", "", ""]);
  const [players, setPlayers] = useState(init.players ?? []);
  const [playerIds, setPlayerIds] = useState([]);
  const [betChoice, setBetMode] = useState(init.betMode ?? "SCELTA");
  const [trapChoice, setTrapMode] = useState(init.trapMode ?? "VISIBILE");
  const [betWithTrap, setBetWithTrap] = useState(init.betWithTrap ?? false);
  const [rulesChoice, setRulesMode] = useState(init.rulesMode ?? "SOLO_YAHTZEE");
  const betMode = sober ? "NO" : betChoice;
  const trapMode = sober ? "NO" : trapChoice;
  const rulesMode = sober ? "SOLO_YAHTZEE" : rulesChoice;
  const [roundCount, setRoundCount] = useState(init.roundCount ?? 0);

  const [dice, setDice] = useState(init.dice ?? FRESH_DICE);
  const [held, setHeld] = useState(init.held ?? NONE_HELD);
  const [rollsLeft, setRollsLeft] = useState(init.rollsLeft ?? 3);
  const [player, setPlayer] = useState(init.player ?? 0);
  const [scores, setScores] = useState(init.scores ?? []);
  const [rolling, setRolling] = useState(false);

  const [popup, setPopup] = useState(init.popup ?? null);
  const [popupDrinkers, setPopupDrinkers] = useState(init.popupDrinkers ?? null);
  const [pending, setPending] = useState(init.pending ?? NOTHING_PENDING);
  const [bet, setBet] = useState(init.bet ?? null);
  const [traps, setTraps] = useState(init.traps ?? []);
  const [activeRules, setActiveRules] = useState(init.activeRules ?? []);
  const [triggeredRulesThisTurn, setTriggeredRulesThisTurn] = useState(init.triggeredRulesThisTurn ?? []);
  const [lastPlayedCategory, setLastPlayedCategory] = useState(init.lastPlayedCategory ?? null);
  const [drinkStats, setDrinkStats] = useState(init.drinkStats ?? {}); // { [playerName]: sorsi }
  const [showTrapModal, setShowTrapModal] = useState(init.showTrapModal ?? false);
  const [showRuleModal, setShowRuleModal] = useState(init.showRuleModal ?? false);
  const [showPlayerPicker, setShowPlayerPicker] = useState(init.showPlayerPicker ?? false);

  // Solo locali: non vengono né salvati né inviati agli altri
  const [showBetModal, setShowBetModal] = useState(false);
  const [showManagementModal, setShowManagementModal] = useState(false);
  const rollTimer = useRef(null);

  const snapshot = {
    setup, players, playerIds, betMode, trapMode, betWithTrap, rulesMode, roundCount,
    dice, held, rollsLeft, player, scores, rolling, popup, popupDrinkers, pending,
    bet, traps, activeRules, triggeredRulesThisTurn, lastPlayedCategory, drinkStats,
    showTrapModal, showRuleModal, showPlayerPicker, playerNames,
  };

  // --- SINCRONIZZAZIONE ---
  // Lo stato ricevuto si applica durante il render (non in un effetto): così
  // chi rientra come host non invia mai agli altri uno stato vuoto.
  const received = multiplayer?.lastReceivedState ?? null;
  const [applied, setApplied] = useState(null);
  if (received && received !== applied) {
    setApplied(received);
    setSetup(received.setup ?? true);
    setPlayers(received.players ?? []);
    setPlayerIds(received.playerIds ?? []);
    setBetMode(validOption(BET_OPTS, received.betMode, "SCELTA"));
    setTrapMode(validOption(TRAP_OPTS, received.trapMode, "VISIBILE"));
    setBetWithTrap(!!received.betWithTrap);
    setRulesMode(validOption(RULES_MODE_OPTS, received.rulesMode, "SOLO_YAHTZEE"));
    setRoundCount(received.roundCount ?? 0);
    setDice(received.dice ?? FRESH_DICE);
    setHeld(received.held ?? NONE_HELD);
    setRollsLeft(received.rollsLeft ?? 3);
    setPlayer(received.player ?? 0);
    setScores(received.scores ?? []);
    setRolling(isGuest && !!received.rolling);
    setPopup(received.popup ?? null);
    setPopupDrinkers(received.popupDrinkers ?? null);
    setPending(received.pending ?? NOTHING_PENDING);
    setBet(received.bet ?? null);
    setTraps(received.traps ?? []);
    setActiveRules(received.activeRules ?? []);
    setTriggeredRulesThisTurn(received.triggeredRulesThisTurn ?? []);
    setLastPlayedCategory(received.lastPlayedCategory ?? null);
    setDrinkStats(received.drinkStats ?? {});
    setShowTrapModal(!!received.showTrapModal);
    setShowRuleModal(!!received.showRuleModal);
    setShowPlayerPicker(!!received.showPlayerPicker);
    if (Array.isArray(received.playerNames)) setPlayerNames(received.playerNames);
  }

  // Se si diventa host a metà lancio, il timer era sul telefono del vecchio
  // host: si annulla il lancio e il giocatore può ripeterlo.
  const [wasHost, setWasHost] = useState(isHost);
  if (isHost !== wasHost) {
    setWasHost(isHost);
    if (isHost) setRolling(false);
  }

  const snapshotJson = JSON.stringify(snapshot);
  useEffect(() => {
    if (isHost) syncState(JSON.parse(snapshotJson));
  }, [isHost, syncState, snapshotJson]);

  useAutosave("yahtzee", snapshot, { playing: !setup, busy: !!multiplayer || rolling });

  // Un vecchio lancio non deve scrivere su uno stato appena ricevuto o smontato
  useEffect(() => () => clearTimeout(rollTimer.current), [applied]);
  // Turno azzerato a metà lancio: il risultato non deve più arrivare
  useEffect(() => {
    if (!rolling) clearTimeout(rollTimer.current);
  }, [rolling]);

  // Calcolo dadi alti giocatore p
  const getUpperScore = (p) => {
    if (!scores[p]) return 0;
    const k = ["ones", "twos", "threes", "fours", "fives", "sixes"];
    return k.reduce((acc, curr) => acc + (scores[p][curr] || 0), 0);
  };

  // Totale punti giocatore p
  const totalScore = (p, currentScores = scores) => {
    if (!currentScores[p]) return 0;
    return Object.entries(currentScores[p])
      .filter(([k]) => !k.startsWith('_'))
      .reduce((a, [, b]) => a + b, 0);
  };

  // Regola da bere
  const getDrinkRule = (cat, currentScores = scores) => {
    switch (cat) {
      case "threeKind": return "Scegli chi beve 🍺";
      case "fourKind": return "Scegli 2 che bevono 🍻";
      case "fullHouse": return "Bevono tutti! (Compreso te) 🍻";
      case "smallStraight": {
        if (activeRules.some(r => r.key === "social_envy")) {
          const myScore = totalScore(player, currentScores);
          const unlucky = players.filter((_, i) => i !== player && totalScore(i, currentScores) < myScore);
          if (unlucky.length > 0) return "👑 Invidia Sociale – Bevono tutti quelli con meno punti di te: " + unlucky.join(", ");
          return "👑 Invidia Sociale – Nessuno ha meno punti di te: BEVI TU! 🍺";
        }
        const min = Math.min(...players.map((_, i) => totalScore(i, currentScores)));
        const losers = players.filter((_, i) => totalScore(i, currentScores) === min);
        return "Bevono (punteggio più basso): " + losers.join(", ");
      }
      case "largeStraight": {
        if (activeRules.some(r => r.key === "social_envy")) {
          const myScore = totalScore(player, currentScores);
          const envious = players.filter((_, i) => i !== player && totalScore(i, currentScores) > myScore);
          if (envious.length > 0) return "🎯 Invidia Sociale – Bevono tutti quelli con più punti di te: " + envious.join(", ");
          return "🎯 Invidia Sociale – Nessuno ha più punti di te: BEVI TU! 🍺";
        }
        const max = Math.max(...players.map((_, i) => totalScore(i, currentScores)));
        const winners = players.filter((_, i) => totalScore(i, currentScores) === max);
        return "Bevono (punteggio più alto): " + winners.join(", ");
      }
      case "yahtzee": return "🔥 BEVONO TUTTI GLI ALTRI + Crea una nuova regola!";
      case "chance": {
        const currentChance = currentScores[player]?.chance || 0;
        // Raccoglie i punteggi chance degli ALTRI che hanno già segnato e > 0
        const othersWithChance = players
          .map((name, i) => ({ name, i, v: currentScores[i]?.chance }))
          .filter(({ i, v }) => i !== player && v !== undefined && v > 0);

        const losers = othersWithChance.filter(({ v }) => v < currentChance).map(({ name }) => name);

        if (losers.length > 0) {
          return "Bevono tutti quelli con Chance inferiore alla tua: " + losers.join(", ");
        } else {
          return "Nessuno ha una Chance inferiore alla tua: BEVI TU! 🍺";
        }
      }
      default: return "";
    }
  };

  // Helper: returns an object { name: sipCount } for a given drink rule category
  const getDrinkers = (cat, currentScores = scores) => {
    const addDrinker = (map, name, count = 1) => {
      map[name] = (map[name] || 0) + count;
    };
    const result = {};

    switch (cat) {
      case "threeKind":
        // "Scegli chi beve" - not determinable
        return null;
      case "fourKind":
        // "Scegli 2 che bevono" - not determinable
        return null;
      case "fullHouse":
        // Bevono tutti (compreso te)
        players.forEach(name => addDrinker(result, name));
        return result;
      case "smallStraight": {
        if (activeRules.some(r => r.key === "social_envy")) {
          const myScore = totalScore(player, currentScores);
          const unlucky = players.filter((_, i) => i !== player && totalScore(i, currentScores) < myScore);
          if (unlucky.length > 0) {
            unlucky.forEach(name => addDrinker(result, name));
          } else {
            addDrinker(result, players[player]);
          }
          return result;
        }
        const min = Math.min(...players.map((_, i) => totalScore(i, currentScores)));
        const losers = players.filter((_, i) => totalScore(i, currentScores) === min);
        losers.forEach(name => addDrinker(result, name));
        return result;
      }
      case "largeStraight": {
        if (activeRules.some(r => r.key === "social_envy")) {
          const myScore = totalScore(player, currentScores);
          const envious = players.filter((_, i) => i !== player && totalScore(i, currentScores) > myScore);
          if (envious.length > 0) {
            envious.forEach(name => addDrinker(result, name));
          } else {
            addDrinker(result, players[player]);
          }
          return result;
        }
        const max = Math.max(...players.map((_, i) => totalScore(i, currentScores)));
        const winners = players.filter((_, i) => totalScore(i, currentScores) === max);
        winners.forEach(name => addDrinker(result, name));
        return result;
      }
      case "yahtzee":
        // Bevono tutti gli altri
        players.forEach((name, i) => { if (i !== player) addDrinker(result, name); });
        return result;
      case "chance": {
        const currentChance = currentScores[player]?.chance || 0;
        const othersWithChance = players
          .map((name, i) => ({ name, i, v: currentScores[i]?.chance }))
          .filter(({ i, v }) => i !== player && v !== undefined && v > 0);
        const losers = othersWithChance.filter(({ v }) => v < currentChance).map(({ name }) => name);
        if (losers.length > 0) {
          losers.forEach(name => addDrinker(result, name));
        } else {
          addDrinker(result, players[player]);
        }
        return result;
      }
      default: return null;
    }
  };

  const triggerChaosRule = (currentActiveRules) => {
    const inactiveRules = SPECIAL_RULES.filter(sr => !currentActiveRules.some(ar => ar.key === sr.key));
    if (inactiveRules.length > 0) {
      const randomRule = shuffle(inactiveRules)[0];
      setActiveRules([...currentActiveRules, { type: "special", ...randomRule }]);
      setPopup(`💥 MODALITÀ CAOS! 💥\n\nIl gioco ha attivato automaticamente una regola speciale:\n\n✨ ${randomRule.title} ✨\n${randomRule.desc}`);
    } else {
      setPopup("💥 MODALITÀ CAOS! 💥\n\nIl caos ha raggiunto il suo apice! Tutte le regole speciali sono già attive! 🍻");
    }
    setPending({ ...NOTHING_PENDING, midTurn: true });
  };

  const resetTurn = () => {
    setRolling(false);
    setDice(FRESH_DICE);
    setHeld(NONE_HELD);
    setRollsLeft(3);
    setBet(null);
    setPopup(null);
    setPopupDrinkers(null);
    setPending(NOTHING_PENDING);
    setTriggeredRulesThisTurn([]);
    setShowBetModal(false);
    setShowTrapModal(false);
    setShowRuleModal(false);
    setShowPlayerPicker(false);
  };

  const beginMatch = (names, ids) => {
    resetTurn();
    setPlayers(names);
    setPlayerIds(ids);
    setScores(names.map(() => ({})));
    setPlayer(0);
    setRoundCount(0);
    setTraps([]);
    setActiveRules([]);
    setLastPlayedCategory(null);
    setDrinkStats({});
    setSetup(false);
    if (rulesMode.startsWith("CAOS")) triggerChaosRule([]);
  };

  // roomMembers: [{ id, name }] nelle partite online
  const startGame = (roomMembers = null) => {
    const members = roomMembers ?? uniqueNames(playerNames).map((name) => ({ name, id: null }));
    if (members.length < 2) return;
    const order = shuffle(members);
    beginMatch(order.map((m) => m.name), roomMembers ? order.map((m) => m.id) : []);
  };

  const restartGame = () => beginMatch(players, playerIds);

  const isMyTurn = multiplayer
    ? multiplayer.isConnected && playerIds.length > 0 && playerIds[player] === myId
    : true;

  // Instrada una mossa del giocatore: online i guest la mandano all'host,
  // altrimenti si esegue qui.
  const play = (action, payload) => {
    if (!isMyTurn) return;
    // Vibra il telefono di chi gioca, non quello dell'host che esegue la mossa.
    // I pulsanti lo fanno già da soli, vedi useTapSound
    if (action === "SELECT_CATEGORY") vibrate(40);
    if (isGuest) multiplayer.sendAction(action, payload);
    else perform(action, payload);
  };

  // Mossa ricevuta dalla rete: vale solo se arriva dal giocatore di turno.
  const handleRemoteAction = ({ action, payload, from }) => {
    if (isHost && from === playerIds[player]) perform(action, payload);
  };

  // I controlli stanno nelle singole mosse, perché i dati possono arrivare
  // dalla rete e un doppio tocco può ripetere la stessa mossa.
  const perform = (action, payload) => {
    switch (action) {
      case "ROLL_DICE": return doRoll();
      case "TOGGLE_HOLD": return doToggleHold(payload?.index);
      case "SELECT_CATEGORY": return doSelectCategory(payload?.cat);
      case "CLOSE_POPUP": return doClosePopup();
      case "SELECT_TRAP": return doSelectTrap(payload?.trapKey);
      case "PLACE_BET": return doPlaceBet(payload?.betKey);
      case "APPLY_RULE": return doApplyRule(payload?.rule);
      case "PICKER_DONE": return doPickerDone(payload?.picksLog);
      default: return undefined;
    }
  };

  const isWaitingForChoice = !!popup || showPlayerPicker || showTrapModal || showRuleModal;

  const doRoll = () => {
    if (rollsLeft === 0 || rolling || isWaitingForChoice || isGameComplete(scores)) return;
    if (betMode === "OBBLIGATORIA" && rollsLeft === 3 && !bet) return;

    setRolling(true);
    rollTimer.current = setTimeout(() => {
      const rolledCount = held.filter(h => !h).length;

      const newDice = dice.map((d, i) => (held[i] ? d : rollRandom()));

      setDice(newDice);


      const newCounts = getCounts(newDice);

      let extraPopup = null;
      const midTurnDrinkers = {};
      const addMidDrinker = (name, count = 1) => { midTurnDrinkers[name] = (midTurnDrinkers[name] || 0) + count; };
      const newlyTriggered = [];
      const pickers = [];

      if (activeRules.some(r => r.key === "minguccio") && rolledCount === 5 && !triggeredRulesThisTurn.includes("minguccio")) {
        if (hasOfAKind(newCounts, 3)) {
          extraPopup = "Regola Minguccio: Hai lanciato 5 dadi insieme e hai fatto almeno Tris! BEVI! 🍺";
          addMidDrinker(players[player]);
          newlyTriggered.push("minguccio");
        }
      }

      if (activeRules.some(r => r.key === "simo_rule") && rolledCount === 5 && !triggeredRulesThisTurn.includes("simo_rule")) {
        const unique = [...new Set(newDice)].sort((a, b) => a - b);
        let hasConsecutive = false;
        for (let ci = 0; ci < unique.length - 2; ci++) {
          if (unique[ci + 1] === unique[ci] + 1 && unique[ci + 2] === unique[ci] + 2) {
            hasConsecutive = true;
            break;
          }
        }
        if (hasConsecutive) {
          const simoMsg = "Regola Simo: Ti è uscito un \"Tris\" (tre numeri consecutivi)! Scegli chi beve! 🍺";
          extraPopup = extraPopup ? `${extraPopup}\n\n${simoMsg}` : simoMsg;
          pickers.push({ sips: 1, label: "🎲 Regola Simo – Scegli chi beve" });
          newlyTriggered.push("simo_rule");
        }
      }

      if (activeRules.some(r => r.key === "mirsi") && rollsLeft === 1 && !triggeredRulesThisTurn.includes("mirsi")) {
        const sum = newDice.reduce((acc, v) => acc + v, 0);
        if (sum > 22) {
          if (extraPopup) extraPopup += `\n\nRegola Mirsi: La somma al 3° lancio è > 22 (${sum})! BEVI! 🍺`;
          else extraPopup = `Regola Mirsi: La somma al 3° lancio è > 22 (${sum})! BEVI! 🍺`;
          addMidDrinker(players[player]);
          newlyTriggered.push("mirsi");
        }
      }

      if (activeRules.some(r => r.key === "parity_rule") && !triggeredRulesThisTurn.includes("parity_rule")) {
        const allEven = newDice.every(d => d % 2 === 0);
        const allOdd = newDice.every(d => d % 2 !== 0);
        if (allEven || allOdd) {
          const typeStr = allEven ? "Pari" : "Dispari";
          if (extraPopup) extraPopup += `\n\nRegola Pari o Dispari: I dadi sono tutti ${typeStr}! BEVI! 🍺`;
          else extraPopup = `Regola Pari o Dispari: I dadi sono tutti ${typeStr}! BEVI! 🍺`;
          addMidDrinker(players[player]);
          newlyTriggered.push("parity_rule");
        }
      }

      if (activeRules.some(r => r.key === "seven_devils") && !triggeredRulesThisTurn.includes("seven_devils")) {
        const diceSum = newDice.reduce((acc, v) => acc + v, 0);
        if (diceSum % 7 === 0) {
          const sevenMsg = `😈 Sette Diavoli: La somma dei dadi è ${diceSum} (multiplo di 7)! BEVONO TUTTI! 🍺`;
          extraPopup = extraPopup ? `${extraPopup}\n\n${sevenMsg}` : sevenMsg;
          players.forEach(name => addMidDrinker(name));
          newlyTriggered.push("seven_devils");
        }
      }
        if (activeRules.some(r => r.key === "nico_rule") && rolledCount >= 4 && rollsLeft < 3 && !triggeredRulesThisTurn.includes("nico_rule")) {
          const nicoMsg = "⚡ Regola Nico: Hai rilanciato 4 o più dadi – BEVI! 🍺";
          extraPopup = extraPopup ? `${extraPopup}\n\n${nicoMsg}` : nicoMsg;
          addMidDrinker(players[player]);
          newlyTriggered.push("nico_rule");
        }

      if (extraPopup) {
        setPopup(extraPopup);
        setPopupDrinkers(Object.keys(midTurnDrinkers).length > 0 ? midTurnDrinkers : null);
        setPending({ ...NOTHING_PENDING, midTurn: true, pickers });
        setTriggeredRulesThisTurn(prev => [...prev, ...newlyTriggered]);
        addDrinks(midTurnDrinkers);
      }

      setRollsLeft((r) => r - 1);
      setRolling(false);
    }, ROLL_MS);
  };

  const addDrinks = (sips) => setDrinkStats((prev) => {
    const next = { ...prev };
    Object.entries(sips).forEach(([name, count]) => { next[name] = (next[name] || 0) + count; });
    return next;
  });

  const doToggleHold = (i) => {
    if (rollsLeft === 3 || rolling || !(i in NONE_HELD)) return;
    setHeld((prev) => prev.map((h, idx) => (idx === i ? !h : h)));
  };

  const doSelectCategory = (cat) => {
    if (rollsLeft === 3 || rolling || isWaitingForChoice) return;
    if (!CATEGORIES.some((c) => c.key === cat)) return;
    if (!scores[player] || scores[player][cat] !== undefined) return;

    const value = calculateScore(dice, cat);
    const counts = getCounts(dice);
    const isCurrentYahtzee = hasOfAKind(counts, 5);

    // Yahtzee bonus: il giocatore ha già segnato yahtzee > 0 e fa di nuovo yahtzee scegliendo un'altra casella
    const isExtraYahtzee = isCurrentYahtzee && cat !== "yahtzee" && scores[player]?.yahtzee !== undefined && scores[player].yahtzee > 0;

    let bonusAchieved = false;
    const isYahtzeeTriggered = (cat === "yahtzee" && value === 50) || isExtraYahtzee;

    const newScores = scores.map((s, i) => {
      if (i === player) {
        let ns = { ...s, [cat]: value };

        // Gestione Yahtzee extra: +100 sul valore attuale della cella yahtzee
        if (isExtraYahtzee) {
          const prevCount = ns._yahtzeeCount || 1;
          const newCount = prevCount + 1;
          ns._yahtzeeCount = newCount;
          ns.yahtzee = (s.yahtzee || 0) + 100; // +100 ogni yahtzee aggiuntivo
        }

        const isUpper = ["ones", "twos", "threes", "fours", "fives", "sixes"].includes(cat);
        if (isUpper && s.bonus === undefined) {
          let curUpper = 0;
          ["ones", "twos", "threes", "fours", "fives", "sixes"].forEach(k => {
            if (ns[k] !== undefined) curUpper += ns[k];
          });
          if (curUpper >= 63) {
            ns.bonus = 35;
            bonusAchieved = true;
          }
        }
        return ns;
      }
      return s;
    });
    setScores(newScores);

    if (sober) {
      setShowBetModal(false);
      const news = [
        bonusAchieved && "🎉 BONUS SBLOCCATO!\n+35 punti",
        isExtraYahtzee && "🎲 UN ALTRO YAHTZEE!\n+100 punti",
      ].filter(Boolean);
      if (news.length > 0) setPopup(news.join("\n\n"));
      else proceed(NOTHING_PENDING, newScores);
      return;
    }

    // Build drinkers map for popup header
    const drinkers = {};
    const addDrinkerToMap = (name, count = 1) => { 
      drinkers[name] = (drinkers[name] || 0) + count; 
      setDrinkStats(prev => ({ ...prev, [name]: (prev[name] || 0) + count }));
    };

    const popupParts = [];
    const newTraps = []; // si aggiungono dopo aver tolto quelle scattate
    const pickerEvents = []; // eventi "scegli chi beve" → apriranno il PlayerPickerModal

    // Regola Copycat: stessa categoria dell'ultimo giocatore
    if (activeRules.some(r => r.key === "copycat") && lastPlayedCategory && cat === lastPlayedCategory) {
      popupParts.push("🐱 Copycat! Hai scelto la stessa categoria dell'ultimo giocatore! BEVI! 🍺");
      addDrinkerToMap(players[player]);
    }

    if (value === 0) {
      popupParts.push("💀 HAI SEGNATO 0: BEVI 2! 🍺🍺");
      addDrinkerToMap(players[player], 2);
    }

    if (bonusAchieved) {
      popupParts.push("🎉 BONUS SBLOCCATO! (+35 pt)\nScegli 3 persone (o la stessa 3 volte) da far bere! 🍻");
      pickerEvents.push({ sips: 3, label: '🎉 Bonus – Distribuisci 3 sorsi (puoi ripetere lo stesso giocatore)' });
    }

      // Gestione scommessa con possibile regola Inversione
      if (bet) {
        const inverted = activeRules.some(r => r.key === "inverted_bet");
        const betWon = (cat === bet && value > 0);
        
        if (betWon) {
          if (inverted) {
            popupParts.push("🎯 SCOMMESSA VINTA! (Inversione) – BEVI TU! 🍺");
            addDrinkerToMap(players[player]);
          } else {
            popupParts.push("🎯 SCOMMESSA VINTA!\nScegli chi beve un sorso extra!");
            pickerEvents.push({ sips: 1, label: '🎯 Scommessa vinta – Scegli chi beve un sorso extra' });
          }
          
          // Scommessa con Trappola: si attiva solo se la scommessa è vinta E le trappole sono abilitate
          if (betWithTrap && trapMode !== "NO") {
            popupParts.push(`🚨 Scommessa con Trappola:\nÈ stata piazzata una trappola automatica su ${CATEGORIES.find(c => c.key === bet)?.label || bet}!`);
            newTraps.push(bet);
          }
        } else {
          if (inverted) {
            popupParts.push("❌ SCOMMESSA PERSA! (Inversione) – Scegli chi beve un sorso extra!");
            pickerEvents.push({ sips: 1, label: '❌ Scommessa persa (Inversione) – Scegli chi beve un sorso extra' });
          } else {
            popupParts.push("❌ SCOMMESSA PERSA!\nBevi tu un sorso extra!");
            addDrinkerToMap(players[player]);
          }
        }
      }

    const matchingTrapsCount = traps.filter(t => t === cat).length;
    if (matchingTrapsCount > 0 && value > 0) {
      const isCounterTrap = activeRules.some(r => r.key === "counter_trap");
      if (isCounterTrap) {
        if (matchingTrapsCount === 1) {
          popupParts.push("🚨 TRAPPOLA! (Controtrappola) 🚨\nScegli TU chi beve 1 sorso!");
        } else {
          popupParts.push(`🚨 ${matchingTrapsCount} TRAPPOLE! (Controtrappola) 🚨\nScegli TU chi beve ${matchingTrapsCount} sorsi!`);
        }
        pickerEvents.push({ sips: matchingTrapsCount, label: `🚨 Controtrappola – Scegli TU chi beve (${matchingTrapsCount} sorso/i)` });
        // Con controtrappola non aggiungiamo il current player ai drinkers
      } else {
        if (matchingTrapsCount === 1) {
          popupParts.push("🚨 SEI CADUTO NELLA TRAPPOLA! 🚨\nBevi 1 sorso extra!");
        } else {
          popupParts.push(`🚨 SEI CADUTO IN ${matchingTrapsCount} TRAPPOLE! 🚨\nBevi ${matchingTrapsCount} sorsi extra!`);
        }
        addDrinkerToMap(players[player], matchingTrapsCount);
      }
      setTraps(prev => prev.filter(t => t !== cat));
    }

    // Regola Trappola Automatica: piazza una trappola sulla categoria appena segnata (se punti > 0 E trappole abilitate)
    if (activeRules.some(r => r.key === "auto_trap") && value > 0 && trapMode !== "NO") {
      const catLabel = CATEGORIES.find(c => c.key === cat)?.label || cat;
      popupParts.push(`🔫 Trappola Automatica: hai segnato su ${catLabel}! Una trappola è stata piazzata per gli altri!`);
      newTraps.push(cat);
    }
    if (newTraps.length > 0) setTraps(prev => [...prev, ...newTraps]);

    activeRules.forEach(r => {
      if (r.type === "custom" && r.part3 === cat) {
        let dynamicPart1 = r.part1;
        if (r.part1.toLowerCase().includes("più punti")) {
          const max = Math.max(...players.map((_, i) => totalScore(i, newScores)));
          const leaders = players.filter((_, i) => totalScore(i, newScores) === max);
          dynamicPart1 = dynamicPart1.replace(/Il giocatore con più punti/i, `Il giocatore con più punti (${leaders.join(", ")})`);
        } else if (r.part1.toLowerCase().includes("meno punti")) {
          const min = Math.min(...players.map((_, i) => totalScore(i, newScores)));
          const losers = players.filter((_, i) => totalScore(i, newScores) === min);
          dynamicPart1 = dynamicPart1.replace(/Il giocatore con meno punti/i, `Il giocatore con meno punti (${losers.join(", ")})`);
        }

        const ruleTriggered = (r.part2 === "quando fai punti su" && value > 0) || (r.part2 === "quando NON fai punti su (0 pt)" && value === 0);
        if (ruleTriggered) {
          if (r.part2 === "quando fai punti su" && value > 0) {
            popupParts.push(`📜 Regola Custom attivata:\n${dynamicPart1}`);
          } else {
            popupParts.push(`📜 Regola Custom attivata (0 punti):\n${dynamicPart1}`);
          }
          // Extract drinkers from custom rules
          const p1Lower = r.part1.toLowerCase();
          if (p1Lower.includes("bevono tutti tranne te")) {
            players.forEach((name, i) => { if (i !== player) addDrinkerToMap(name); });
          } else if (p1Lower.includes("bevono tutti")) {
            players.forEach(name => addDrinkerToMap(name));
          } else if (p1Lower.includes("bevi tu il doppio")) {
            addDrinkerToMap(players[player], 2);
          } else if (p1Lower.includes("bevi tu")) {
            addDrinkerToMap(players[player]);
          } else if (p1Lower.includes("più punti")) {
            const max = Math.max(...players.map((_, i) => totalScore(i, newScores)));
            players.filter((_, i) => totalScore(i, newScores) === max).forEach(name => addDrinkerToMap(name));
          } else if (p1Lower.includes("meno punti")) {
            const min = Math.min(...players.map((_, i) => totalScore(i, newScores)));
            players.filter((_, i) => totalScore(i, newScores) === min).forEach(name => addDrinkerToMap(name));
          }
          // Se la regola custom dice "scegli chi beve", apriamo il picker
          if (p1Lower.includes('scegli chi beve')) {
            pickerEvents.push({ sips: 1, label: `📜 Regola Custom – Scegli chi beve` });
          }
        }
      }
    });


    // Per extra yahtzee usa sempre la drink rule dello yahtzee normale
    const ruleKey = isExtraYahtzee ? "yahtzee" : cat;
    let rule = "";
    if (value > 0 || isExtraYahtzee || cat === "chance") {
      rule = getDrinkRule(ruleKey, newScores);
      // Merge drink rule drinkers
      const ruleDrinkers = getDrinkers(ruleKey, newScores);
      if (ruleDrinkers) {
        Object.entries(ruleDrinkers).forEach(([name, count]) => addDrinkerToMap(name, count));
      }
      // Picker per le categorie che richiedono "scegli chi beve"
      if (ruleKey === 'threeKind' && value > 0) {
        pickerEvents.push({ sips: 1, label: '🥂 Tris – Scegli chi beve' });
      } else if (ruleKey === 'fourKind' && value > 0) {
        pickerEvents.push({ sips: 2, label: '🥂 Poker – Scegli 2 che bevono' });
      }
    }
    if (rule) popupParts.push("Regola Turno:\n" + rule);

    setLastPlayedCategory(cat);

    const triggeredTrapSet = (trapMode !== "NO" && cat === "fourKind" && value >= 18);

    // A partita finita non servono più né trappole né regole nuove
    const isLastMove = isGameComplete(newScores);
    const next = {
      midTurn: false,
      pickers: pickerEvents,
      trap: triggeredTrapSet && !isLastMove,
      yahtzee: isYahtzeeTriggered && !isLastMove,
    };

    setShowBetModal(false);
    if (popupParts.length > 0) {
      setPopup(popupParts.join("\n\n"));
      setPopupDrinkers(Object.keys(drinkers).length > 0 ? drinkers : null);
      setPending(next);
    } else {
      proceed(next, newScores);
    }
  };

  const doClosePopup = () => {
    if (!popup) return;
    setPopup(null);
    setPopupDrinkers(null);
    if (pending.pickers.length > 0) setShowPlayerPicker(true);
    else proceed(pending);
  };

  const doPickerDone = (picksLog) => {
    if (!showPlayerPicker || !Array.isArray(picksLog)) return;
    const expected = pending.pickers.reduce((sum, p) => sum + p.sips, 0);
    if (picksLog.length !== expected || !picksLog.every((name) => players.includes(name))) return;

    picksLog.forEach((name) => addDrinks({ [name]: 1 }));
    setShowPlayerPicker(false);
    proceed({ ...pending, pickers: [] });
  };

  // Passa a ciò che resta in sospeso, altrimenti al turno successivo.
  // Punteggi e regole si passano quando sono appena cambiati in questa mossa.
  const proceed = (todo, currentScores = scores, currentRules = activeRules) => {
    if (todo.midTurn) {
      setPending(NOTHING_PENDING);
    } else if (todo.trap) {
      setPending({ ...todo, trap: false });
      setShowTrapModal(true);
    } else if (todo.yahtzee) {
      setPending({ ...todo, yahtzee: false });
      setShowRuleModal(true);
    } else {
      nextTurn(currentScores, currentRules);
    }
  };

  const nextTurn = (currentScores, currentRules) => {
    resetTurn();
    if (isGameComplete(currentScores)) return;

    const nextP = (player + 1) % players.length;
    setPlayer(nextP);
    if (nextP === 0) startRound(currentRules);
  };

  const startRound = (currentRules) => {
    const nextRound = roundCount + 1;
    setRoundCount(nextRound);
    if (rulesMode.startsWith("CAOS")) {
      const interval = parseInt(rulesMode.split("_")[1]) || 4;
      if (nextRound % interval === 0) triggerChaosRule(currentRules);
    }
  };

  const doSelectTrap = (trapKey) => {
    if (!showTrapModal) return;
    if (CATEGORIES.some((c) => c.key === trapKey)) setTraps(prev => [...prev, trapKey]);
    setShowTrapModal(false);
    proceed(pending);
  };

  const doPlaceBet = (betKey) => {
    setShowBetModal(false);
    if (betMode === "NO" || rollsLeft !== 3 || rolling || !scores[player]) return;
    const isOpen = CATEGORIES.some((c) => c.key === betKey) && scores[player][betKey] === undefined;
    setBet(isOpen ? betKey : null);
  };

  const doApplyRule = (rule) => {
    if (!showRuleModal) return;
    const resolved = resolveRule(rule);
    const isDuplicate = resolved?.type === "special" && activeRules.some((r) => r.key === resolved.key);
    const rules = resolved && !isDuplicate ? [...activeRules, resolved] : activeRules;
    setActiveRules(rules);
    setShowRuleModal(false);
    proceed(pending, scores, rules);
  };

  // Vero solo quando anche l'ultimo popup e l'ultima bevuta sono stati gestiti
  const isGameOver = () => isGameComplete(scores) && !isWaitingForChoice;

  const getWinner = () => {
    const max = Math.max(...players.map((_, i) => totalScore(i)));
    return players.filter((_, i) => totalScore(i) === max).join(", ");
  };

  // Torna alle impostazioni; online la stanza resta aperta per la rivincita.
  const returnToSetup = () => {
    resetTurn();
    setSetup(true);
    setPlayers([]);
    setPlayerIds([]);
    setScores([]);
    setPlayer(0);
    setRoundCount(0);
    setTraps([]);
    setActiveRules([]);
    setLastPlayedCategory(null);
    setDrinkStats({});
    setShowManagementModal(false);
    if (!multiplayer) clear(saveName("yahtzee", sober));
  };

  const dropPlayer = (idx) => {
    if (players.length <= 2) {
      returnToSetup();
      return;
    }
    const remaining = players.length - 1;
    const without = (list) => list.filter((_, i) => i !== idx);
    setPlayers(without(players));
    setScores(without(scores));
    setPlayerIds(without(playerIds));
    if (idx < player) setPlayer(player - 1);
    if (idx === player) {
      // Era il suo turno: tocca a chi lo seguiva
      resetTurn();
      setPlayer(player % remaining);
      // Era anche l'ultimo del giro: ne comincia uno nuovo
      if (player === remaining && !isGameComplete(without(scores))) startRound(activeRules);
    }
  };

  const removePlayer = (idx) => {
    // Online è il server a togliere il giocatore: l'elenco aggiornato della
    // stanza fa poi scattare l'effetto qui sotto.
    if (multiplayer) multiplayer.kickPlayer(playerIds[idx]);
    else dropPlayer(idx);
  };

  // Identifica un lancio con cinque dadi uguali (null altrimenti): deriva dallo
  // stato condiviso, così l'animazione parte su tutti i telefoni.
  const yahtzeeRoll = !setup && !rolling && rollsLeft < 3 && hasOfAKind(getCounts(dice), 5)
    ? `${roundCount}-${player}-${rollsLeft}`
    : null;

  // Giocatore di turno che ha perso la connessione, se c'è
  const currentIsOffline = !setup && !!roomPlayers?.some((p) => p.id === playerIds[player] && !p.connected);

  // Host: toglie dalla partita chi non è più nella stanza, uno alla volta
  const goneIndex = isHost && !setup && roomPlayers
    ? playerIds.findIndex((id) => !roomPlayers.some((p) => p.id === id))
    : -1;
  if (goneIndex !== -1) dropPlayer(goneIndex);

  return {
    setup, playerNames, setPlayerNames, players, betMode, setBetMode, trapMode, setTrapMode, rulesMode, setRulesMode, betWithTrap, setBetWithTrap,
    dice, held, rollsLeft, player, scores, rolling, popup, popupDrinkers, bet, showBetModal, setShowBetModal,
    traps, showTrapModal, yahtzeeRoll, activeRules, showRuleModal,
    showManagementModal, setShowManagementModal, isHost, myId, playerIds, roundCount,
    popupPickerEvents: pending.pickers, showPlayerPicker, drinkStats,
    roomPlayers: roomPlayers ?? [],
    isMultiplayer: !!multiplayer,
    isMyTurn,
    currentIsOffline,
    getUpperScore, totalScore, startGame, restartGame, returnToSetup, removePlayer, handleRemoteAction,
    rollDice: () => play("ROLL_DICE"),
    toggleHold: (index) => play("TOGGLE_HOLD", { index }),
    selectCategory: (cat) => play("SELECT_CATEGORY", { cat }),
    handleClosePopup: () => play("CLOSE_POPUP"),
    selectTrap: (trapKey) => play("SELECT_TRAP", { trapKey }),
    placeBet: (betKey) => { setShowBetModal(false); play("PLACE_BET", { betKey }); },
    applyRule: (rule) => play("APPLY_RULE", { rule }),
    handlePickerDone: (picksLog) => play("PICKER_DONE", { picksLog }),
    isGameOver, getWinner,
  };
}
