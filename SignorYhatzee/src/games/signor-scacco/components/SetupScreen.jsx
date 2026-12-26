import GameHeader from '../../../components/GameHeader';
import OptionPicker from '../../../components/OptionPicker';
import PlayerNames from '../../../components/PlayerNames';
import SetupPanel from '../../../components/SetupPanel';
import { useSober } from '../../../utils/sober';
import { KIND_OPTS } from '../texts';

const HINTS = {
  chess: ['Chi perde un pezzo beve, ogni due scacchi subiti si beve, chi prende matto beve di più.', 'Gli scacchi classici, con arrocco, en passant e promozione.'],
  dama: ['Dama italiana: mangiare è obbligatorio, e chi viene mangiato beve.', 'Dama italiana: mangiare è obbligatorio, e conta la presa migliore.'],
};

export default function SetupScreen({ state, onExit }) {
  const { game, setPlayerNames, setKind, setWhite, startGame } = state;
  const sober = useSober();
  const names = game.playerNames;
  const whiteOpts = [{ v: 'random', l: '🎲 A caso' }, ...[0, 1].map((i) => ({ v: i, l: names[i]?.trim() || `Giocatore ${i + 1}` }))];

  return (
    <div className="app">
      <GameHeader game="scacco" onBack={onExit} />
      <SetupPanel
        subtitle="Uno contro uno: chi gioca?"
        canStart={names.filter((n) => n.trim()).length >= 2}
        onStart={startGame}
        hint={HINTS[game.kind][sober ? 1 : 0]}
      >
        <PlayerNames names={names} onChange={setPlayerNames} max={2} />
        <div className="options">
          <OptionPicker label="Gioco" options={KIND_OPTS} value={game.kind} onChange={setKind} />
          <OptionPicker label="Ha i bianchi e inizia" options={whiteOpts} value={game.white} onChange={setWhite} />
        </div>
      </SetupPanel>
    </div>
  );
}
