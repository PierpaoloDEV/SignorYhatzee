import { useState } from 'react';
import ConfirmModal from '../../../components/ConfirmModal';
import GameHeader from '../../../components/GameHeader';
import Modal from '../../../components/Modal';
import { useSound } from '../../../hooks/useSound';
import { SKIP_SIPS, accuseWait, endOf, isTimeUp } from '../utils/engine';
import { timeLeft, useNow } from '../utils/time';
import PlayerButtons from '../../../components/PlayerButtons';
import Popup from './Popup';
import QuestCard from './QuestCard';
import { PickQuest } from './QuestHand';
import RulesInfo from './RulesInfo';

// Cosa può fare un giocatore. step: menu → pick → reveal | accuse → judge | skip
function PlayerMenu({ state, player, now, onClose }) {
  const { game, review, complete, accuse, skip } = state;
  const [step, setStep] = useState('menu');
  const [slot, setSlot] = useState(null); // la missione da rivelare
  const [accused, setAccused] = useState(null);
  useSound(step === 'judge', (judging) => judging && 'gong');
  const { name, color, quests } = game.players[player];
  const one = quests.length === 1;
  const cancel = <button className="btn btn-outline btn-block" onClick={onClose}>Annulla</button>;
  const act = (move) => () => { onClose(); move(); };

  if (step === 'skip') {
    return (
      <PickQuest
        hidden
        player={game.players[player]}
        title={one ? 'Cambiare missione?' : 'Quale missione cambi?'}
        text={`${name} ${game.sober ? 'perde 1 punto, se ne ha,' : `beve ${SKIP_SIPS} sorso`} e ne riceve un'altra.`}
        confirmLabel={game.sober ? '🔄 Cambio' : '🍺 Bevo e cambio'}
        onConfirm={(i) => act(() => skip(player, i))()}
        onClose={onClose}
      />
    );
  }

  if (step === 'pick') {
    return (
      <PickQuest
        hidden
        player={game.players[player]}
        title="Quale hai compiuto?"
        confirmLabel="📣 Falla vedere a tutti"
        onConfirm={(i) => { setSlot(i); setStep('reveal'); }}
        onClose={onClose}
      />
    );
  }

  if (step === 'reveal') {
    return (
      <Modal
        color={color}
        title={`La missione di ${name}`}
        actions={(
          <div className="btn-row">
            <button className="btn btn-outline" onClick={act(() => complete(player, slot, false))}>👎 Non vale</button>
            <button className="btn btn-primary" onClick={act(() => complete(player, slot, true))}>👍 Vale!</button>
          </div>
        )}
      >
        <QuestCard quest={quests[slot]} />
        <p className="hint">Leggetela tutti: ce l'ha fatta davvero? Se non siete d'accordo, votate.</p>
      </Modal>
    );
  }

  if (step === 'accuse') {
    return (
      <Modal color={color} title={`Chi accusa ${name}?`} onClose={onClose} actions={cancel}>
        <PlayerButtons
          players={game.players}
          except={player}
          waitOf={(i) => {
            const wait = accuseWait(game, player, i, now);
            return wait > 0 ? `tra ${timeLeft(wait)}` : null;
          }}
          onPick={(i) => { setAccused(i); setStep('judge'); }}
        />
      </Modal>
    );
  }

  if (step === 'judge') {
    const target = game.players[accused];
    const alone = target.quests.length === 1;
    return (
      <PickQuest
        hidden
        player={target}
        title={`👉 ${name} accusa ${target.name}`}
        text={`${name}, di' ad alta voce cosa sta cercando di fare ${target.name}.`}
        hint={`${alone ? '' : 'Se ha indovinato, tocca la missione scoperta. '}Rispondi sinceramente: a fine partita si vedono tutte!`}
        noneLabel="😇 Sbagliato"
        confirmLabel="😱 Beccato"
        onNone={act(() => accuse(player, accused, null))}
        onConfirm={(i) => act(() => accuse(player, accused, i))()}
        onClose={onClose}
      />
    );
  }

  return (
    <Modal color={color} title={name} onClose={onClose} actions={cancel}>
      <div className="quest-menu">
        <button className="btn btn-primary btn-block" onClick={() => { setSlot(0); setStep(one ? 'reveal' : 'pick'); }}>✅ Missione compiuta: rivelala</button>
        <button className="btn btn-gold btn-block" onClick={() => setStep('accuse')}>👉 Accuso qualcuno</button>
        <button className="btn btn-outline btn-block" onClick={act(() => review(player))}>👀 Rileggo {one ? 'la mia missione' : 'le mie missioni'}</button>
        <button className="btn btn-outline btn-block" onClick={() => setStep('skip')}>🔄 Cambio {one ? '' : 'una '}missione</button>
      </div>
    </Modal>
  );
}

export default function PlayScreen({ state, onExit }) {
  const { game, resetGame, finish } = state;
  const now = useNow();
  const [player, setPlayer] = useState(null);
  const [ending, setEnding] = useState(false);
  const timeUp = isTimeUp(game, now);
  useSound(timeUp, (up) => up && 'gong');
  const { l: goal } = endOf(game);

  return (
    <div className="app">
      <GameHeader game="quest" onBack={onExit} onNewGame={resetGame}><RulesInfo /></GameHeader>
      <main className="app-main">
        <div className="turn-banner">
          {game.endsAt === null ? <span>🏁 {goal}</span> : <span>⏳ {timeUp ? 'Tempo scaduto!' : <>Mancano <strong>{timeLeft(game.endsAt - now)}</strong></>}</span>}
        </div>
        <p className="subtitle">Missione compiuta, o sospetti di qualcuno?<br />Tocca il <strong>tuo</strong> nome.</p>
        <PlayerButtons players={game.players} noteOf={(i) => `🏆 ${game.players[i].points}${game.sober ? '' : ` · 🍺 ${game.players[i].drunk}`}`} onPick={setPlayer} />
        <button className="btn btn-outline btn-small" onClick={() => setEnding(true)}>🏁 Termina la partita</button>
      </main>

      {player !== null && <PlayerMenu key={player} state={state} player={player} now={now} onClose={() => setPlayer(null)} />}
      {ending && (
        <ConfirmModal
          title="Terminare la partita?"
          text="Si passa alla classifica e si scoprono tutte le missioni."
          confirmLabel="Termina"
          onConfirm={() => { setEnding(false); finish(); }}
          onCancel={() => setEnding(false)}
        />
      )}
      {game.queue.length > 0 && <Popup state={state} />}
      {timeUp && !game.ending && game.queue.length === 0 && player === null && (
        <Modal title="⏰ Tempo scaduto!" actions={<button className="btn btn-gold btn-block" onClick={finish}>🏆 Classifica</button>}>
          <p className="subtitle">Le missioni ancora in corso non valgono più.</p>
        </Modal>
      )}
    </div>
  );
}
