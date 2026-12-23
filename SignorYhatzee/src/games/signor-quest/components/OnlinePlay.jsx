import { useState } from 'react';
import ConfirmModal from '../../../components/ConfirmModal';
import GameHeader from '../../../components/GameHeader';
import Modal from '../../../components/Modal';
import { useSound } from '../../../hooks/useSound';
import { SKIP_SIPS, accuseWait, canAct, endOf, isAccused } from '../utils/engine';
import { timeLeft, useNow } from '../utils/time';
import PlayerButtons from '../../../components/PlayerButtons';
import QuestCard from './QuestCard';
import RulesInfo from './RulesInfo';

function AccuseModal({ game, me, now, onAccuse, onClose }) {
  const [accused, setAccused] = useState(null);
  const [guess, setGuess] = useState('');
  const cancel = <button className="btn btn-outline btn-block" onClick={onClose}>Annulla</button>;

  if (accused === null) {
    return (
      <Modal top title="Chi accusi?" onClose={onClose} actions={cancel}>
        <PlayerButtons
          players={game.players}
          except={me}
          waitOf={(i) => {
            if (isAccused(game, i)) return 'occupato';
            const wait = accuseWait(game, me, i, now);
            return wait > 0 ? `tra ${timeLeft(wait)}` : null;
          }}
          onPick={setAccused}
        />
      </Modal>
    );
  }
  const { name, color } = game.players[accused];
  return (
    <Modal
      top
      color={color}
      title={`👉 Accusi ${name}`}
      actions={(
        <>
          <button className="btn btn-primary btn-block" disabled={!guess.trim()} onClick={() => onAccuse(accused, guess)}>🚨 Accusa!</button>
          {cancel}
        </>
      )}
    >
      <textarea
        className="text-input"
        rows={2}
        maxLength={140}
        value={guess}
        placeholder="Cosa sta cercando di fare? Basta il senso"
        aria-label="La tua accusa"
        onChange={(e) => setGuess(e.target.value)}
      />
    </Modal>
  );
}

// Online: la mia missione, i miei tasti e i punti di tutti
export default function OnlinePlay({ state, onExit }) {
  const { game, secret, online, resetGame, finish, reveal, startAccuse, skip, withdraw, join } = state;
  const now = useNow();
  const [shown, setShown] = useState(false);
  useSound(shown, (on) => on && 'psst');
  const [open, setOpen] = useState(null); // 'accuse' | 'skip' | 'end'
  const close = () => setOpen(null);
  const me = game.players.findIndex((p) => p.name === online.me.name);
  const free = online.isConnected && me >= 0 && canAct(game, me);
  const mine = game.trials.find((t) => (t.type === 'accuse' ? t.by : t.player) === me);

  return (
    <div className="app">
      <GameHeader game="quest" onBack={onExit} onNewGame={resetGame}><RulesInfo /></GameHeader>
      <main className="app-main">
        <div className="turn-banner">
          {game.endsAt === null ? <span>🏁 {endOf(game).l}</span> : <span>⏳ Mancano <strong>{timeLeft(game.endsAt - now)}</strong></span>}
        </div>

        {me < 0 && !game.ending && (
          <button className="btn btn-primary" onClick={() => join(online.me.name)}>🎯 Entra anche tu</button>
        )}
        {me >= 0 && !game.ending && (
          <div className="panel" style={{ '--player-color': game.players[me].color }}>
            <p className="subtitle">La tua missione segreta</p>
            {shown && secret
              ? <QuestCard quest={secret} />
              : <p className="hint">Nascosta: guardala quando nessuno sbircia 🤫</p>}
            <button className="btn btn-outline btn-block" onClick={() => setShown(!shown)}>{shown ? '🙈 Nascondi' : '👀 Mostra'}</button>
            {mine ? (
              <>
                <p className="hint">⏳ {mine.type === 'accuse' ? `Aspetti la risposta di ${game.players[mine.player].name}` : 'Gli altri stanno votando la tua missione'}</p>
                <button className="btn btn-outline btn-block" onClick={() => withdraw(me)}>↩ Ritira</button>
              </>
            ) : (
              <>
                <button className="btn btn-primary btn-block" disabled={!free} onClick={() => { setShown(false); reveal(me); }}>✅ Missione compiuta</button>
                <button className="btn btn-gold btn-block" disabled={!free} onClick={() => setOpen('accuse')}>👉 Accuso qualcuno</button>
                <button className="btn btn-outline btn-block" disabled={!free} onClick={() => setOpen('skip')}>🔄 Cambio missione</button>
              </>
            )}
          </div>
        )}
        {game.ending && <p className="subtitle">🏆 I vincitori stanno distribuendo gli ultimi sorsi…</p>}

        <div className="quest-scores">
          {game.players.map((p) => (
            <span key={p.name} className="player-card" style={{ '--player-color': p.color }}>
              <strong>{p.name}</strong><small>🏆 {p.points}{!game.sober && ` · 🍺 ${p.drunk}`}</small>
            </span>
          ))}
        </div>
        {online.isHost && !game.ending && <button className="btn btn-outline btn-small" onClick={() => setOpen('end')}>🏁 Termina la partita</button>}
      </main>

      {open === 'accuse' && free && (
        <AccuseModal game={game} me={me} now={now} onAccuse={(player, guess) => { close(); startAccuse(me, player, guess); }} onClose={close} />
      )}
      {open === 'skip' && (
        <ConfirmModal
          title="Cambiare missione?"
          text={`${game.sober ? 'Perdi 1 punto, se ne hai,' : `Bevi ${SKIP_SIPS} sorso`} e ne ricevi un'altra.`}
          confirmLabel={game.sober ? '🔄 Cambio' : '🍺 Bevo e cambio'}
          onConfirm={() => { close(); setShown(false); skip(me); }}
          onCancel={close}
        />
      )}
      {open === 'end' && (
        <ConfirmModal
          title="Terminare la partita?"
          text="Si passa alla classifica e si scoprono tutte le missioni."
          confirmLabel="Termina"
          onConfirm={() => { close(); finish(); }}
          onCancel={close}
        />
      )}
    </div>
  );
}
