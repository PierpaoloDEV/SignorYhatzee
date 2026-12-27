import { useCallback, useEffect, useRef, useState } from 'react';
import { useAutosave, useSaved } from '../../../hooks/useAutosave';
import { uniqueNames } from '../../../utils/players';
import { BOARD_SIZE, MAX_PLAYERS, MIN_PLAYERS, PAWN_COLORS, ROLL_ANIM_MS, ROLL_RESULT_PAUSE_MS } from '../constants';
import { addSips, changeSip, cleanSips } from '../../../utils/sips';
import { useSober } from '../../../utils/sober';
import { cellsFor } from '../constants/cells';
import { addLastingEffect, applyLanding, savedByShield, shieldedPlayers, startTurnEffects } from '../utils/effects';

export function useDragoGame() {
  const cells = cellsFor(useSober());
  const readSaved = useSaved('drago');
  const [saved] = useState(() => readSaved() || {});
  const [phase, setPhase] = useState(saved.phase || 'setup'); // 'setup' | 'playing' | 'over'
  const [playerNames, setPlayerNames] = useState(saved.playerNames || ['', '']);
  const [players, setPlayers] = useState(saved.players || []); // [{ name, color, position }]
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState(saved.currentPlayerIndex || 0);
  const [lastRoll, setLastRoll] = useState(saved.lastRoll || null);
  const [rolling, setRolling] = useState(false); // animazione di lancio (breve)
  const [resolving, setResolving] = useState(false); // lancio + pausa risultato, fino all'apertura del modale
  const [activeCell, setActiveCell] = useState(saved.activeCell || null);
  const [eventModalOpen, setEventModalOpen] = useState(saved.eventModalOpen || false);
  const [lastingEffects, setLastingEffects] = useState(saved.lastingEffects || []);

  const [drunk, setDrunk] = useState(saved.drunk || []); // sorsi di ognuno
  const [saves, setSaves] = useState(saved.saves || []); // chi è stato salvato dalla Squama sull'ultima casella
  const rollTimer = useRef(null);
  useEffect(() => () => clearTimeout(rollTimer.current), []);

  useAutosave(
    'drago',
    { phase, playerNames, players, currentPlayerIndex, lastRoll, activeCell, eventModalOpen, lastingEffects, saves, drunk },
    { playing: phase !== 'setup', busy: resolving },
  );

  const startGame = useCallback(() => {
    const names = uniqueNames(playerNames).slice(0, MAX_PLAYERS);
    if (names.length < MIN_PLAYERS) return;

    setPlayers(names.map((name, i) => ({
      name,
      color: PAWN_COLORS[i % PAWN_COLORS.length],
      position: 0,
    })));
    setCurrentPlayerIndex(0);
    setLastRoll(null);
    setRolling(false);
    setResolving(false);
    setActiveCell(null);
    setEventModalOpen(false);
    setLastingEffects([]);
    setDrunk([]);
    setPhase('playing');
  }, [playerNames]);

  const landOn = useCallback((index) => {
    const cell = cells[index];
    const shielded = shieldedPlayers(lastingEffects);
    setPlayers(applyLanding(players, currentPlayerIndex, index, cell, shielded));
    setSaves(savedByShield(players, currentPlayerIndex, index, cell, shielded));
    setLastingEffects((prev) => addLastingEffect(prev, currentPlayerIndex, cell));
    setActiveCell(cell);
    setEventModalOpen(true);
  }, [cells, players, currentPlayerIndex, lastingEffects]);

  // L'animazione del dado gira per prima; il risultato resta visibile per
  // una pausa (ROLL_RESULT_PAUSE_MS) e solo dopo la pedina avanza davvero.
  // Il modale della casella si vede quando ci è arrivata camminando (useWalk).
  const rollDice = useCallback(() => {
    if (eventModalOpen || resolving || players.length === 0) return;

    setResolving(true);
    setRolling(true);
    rollTimer.current = setTimeout(() => {
      const roll = 1 + Math.floor(Math.random() * 6);
      setLastRoll(roll);
      setRolling(false);

      rollTimer.current = setTimeout(() => {
        landOn(Math.min(players[currentPlayerIndex].position + roll, BOARD_SIZE - 1));
        setResolving(false);
      }, ROLL_RESULT_PAUSE_MS);
    }, ROLL_ANIM_MS);
  }, [currentPlayerIndex, players, eventModalOpen, resolving, landOn]);

  // sips: chi ha bevuto per questa casella
  const closeEventModal = useCallback((sips) => {
    setDrunk((d) => addSips(d, cleanSips(sips, players.length)));
    // Se la casella ha spostato il giocatore, vale anche quella d'arrivo
    const { position } = players[currentPlayerIndex];
    if (position !== activeCell.numero - 1) {
      landOn(position);
      return;
    }

    setEventModalOpen(false);
    if (position === BOARD_SIZE - 1) {
      setPhase('over'); // chi raggiunge l'ultima casella vince e la partita finisce
      return;
    }
    const nextIndex = (currentPlayerIndex + 1) % players.length;
    setLastingEffects((prev) => startTurnEffects(prev, nextIndex));
    setCurrentPlayerIndex(nextIndex);
  }, [players, currentPlayerIndex, activeCell, landOn]);

  const resetGame = useCallback(() => {
    clearTimeout(rollTimer.current); // un lancio ancora in corso non vale più
    setPhase('setup');
    setPlayers([]);
    setCurrentPlayerIndex(0);
    setLastRoll(null);
    setRolling(false);
    setResolving(false);
    setActiveCell(null);
    setEventModalOpen(false);
  }, []);

  return {
    phase,
    playerNames,
    setPlayerNames,
    players,
    currentPlayerIndex,
    lastRoll,
    rolling,
    resolving,
    activeCell,
    eventModalOpen,
    lastingEffects,
    saves,
    drunk,
    changeSips: (player, delta) => setDrunk((d) => changeSip(d, player, delta, players.length)),
    startGame,
    rollDice,
    closeEventModal,
    resetGame,
  };
}
