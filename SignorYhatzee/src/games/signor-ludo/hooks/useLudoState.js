import { useCallback, useEffect, useRef, useState } from "react";
import { useAutosave, useSaved } from "../../../hooks/useAutosave";
import { useGame } from "../../../hooks/useGame";
import { uniqueNames } from "../../../utils/players";
import { changeSip } from "../../../utils/sips";
import { useSober } from "../../../utils/sober";
import { COLORS, advanceTurn, applyMove, applyRoll, closePopup, newGame, selectDie } from "../utils/engine";

const ROLL_MS = 700; // quanto dura il suono del dado
const AUTO_MOVE_MS = 400;
const AUTO_ADVANCE_MS = 800;

const SETUP = {
  screen: "setup",
  playerNames: ["", "", "", ""],
  pawnsCount: 4,
  diceCount: 1,
};

export function useLudoState() {
  const sober = useSober();
  const readSaved = useSaved("ludo");
  const [game, setGame, latest] = useGame(() => ({ ...SETUP, ...readSaved() }));
  const [rolling, setRolling] = useState(false);
  const [autoPlaying, setAutoPlaying] = useState(false); // mossa o cambio turno automatico in arrivo
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);
  useAutosave("ludo", game, { playing: game.screen !== "setup", busy: rolling || autoPlaying });

  const stopTimers = () => {
    clearTimeout(timer.current);
    setRolling(false);
    setAutoPlaying(false);
  };

  const startGame = () => {
    stopTimers();
    setGame((g) => {
      const unique = uniqueNames(g.playerNames);
      const playerNames = g.playerNames.map((n) => (n.trim() ? unique.shift() : ""));
      return newGame({ ...g, playerNames, sober });
    });
  };

  const resetGame = () => {
    stopTimers();
    setGame(({ playerNames, pawnsCount, diceCount }) => ({ ...SETUP, playerNames, pawnsCount, diceCount }));
  };

  const rollDice = () => {
    if (rolling || game.hasRolled || game.popup || game.ended) return;
    setRolling(true);

    timer.current = setTimeout(() => {
      const dice = Array.from({ length: game.diceCount }, () => Math.floor(Math.random() * 6) + 1);
      const { game: rolled, auto } = applyRoll(latest.current, dice);
      setRolling(false);
      setGame(rolled);
      if (!auto) return;

      setAutoPlaying(true);
      timer.current = setTimeout(() => {
        setAutoPlaying(false);
        // Aggiornamento funzionale: nel frattempo il popup può essere stato chiuso.
        setGame((g) => (auto.type === "move" ? applyMove(g, auto.tokenId) : advanceTurn(g, auto.extra)));
      }, auto.type === "move" ? AUTO_MOVE_MS : AUTO_ADVANCE_MS);
    }, ROLL_MS);
  };

  const handleTokenClick = useCallback(
    (id) => setGame((g) => (g.selectableTokens.includes(id) ? applyMove(g, id) : g)),
    [setGame],
  );

  const patch = (key) => (value) => setGame((g) => ({ ...g, [key]: value }));

  return {
    ...game,
    rolling,
    color: COLORS[game.currentPlayer],
    setPlayerNames: patch("playerNames"),
    setPawnsCount: patch("pawnsCount"),
    setDiceCount: patch("diceCount"),
    setActiveDie: (index) => !autoPlaying && setGame((g) => selectDie(g, index)),
    handleTokenClick,
    handleClosePopup: (to) => setGame((g) => closePopup(g, to)),
    changeSips: (player, delta) => setGame((g) => ({ ...g, drunk: changeSip(g.drunk ?? [], player, delta, COLORS.length) })),
    startGame,
    resetGame,
    rollDice,
  };
}
