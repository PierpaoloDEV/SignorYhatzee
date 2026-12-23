import { useState } from 'react';
import ConfirmModal from '../../../components/ConfirmModal';
import EventModal from '../../../components/EventModal';
import GameHeader from '../../../components/GameHeader';
import InfoList from '../../../components/InfoList';
import Modal from '../../../components/Modal';
import PlayerButtons from '../../../components/PlayerButtons';
import TurnBanner from '../../../components/TurnBanner';
import { MAX_QUESTION } from '../constants';
import { usePersonaggioSounds } from '../hooks/usePersonaggioSounds';
import { GIVE_UP_SIPS, NO_SIPS, answererOf, knownBy } from '../utils/engine';
import RulesInfo from './RulesInfo';

const REPLIES = { yes: '✅', no: '❌', guessed: '🎉' };
const ENDS = { guessed: '🏆', gaveUp: '🏳️' };
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// Chi è chi: null al posto del personaggio che chi guarda non deve sapere
function Characters({ game, known }) {
  return (
    <InfoList
      items={game.players.map((p, i) => ({
        title: p.end ? `${ENDS[p.end.type]} ${p.name}` : p.name,
        text: known[i] ?? '❓ Sta a te scoprirlo',
        note: `${game.sober ? '' : `🍺 ${p.drunk} · `}${plural(p.questions, 'domanda', 'domande')}`,
        color: p.color,
      }))}
    />
  );
}

// Un telefono solo: prima si dice chi guarda, così non vede il suo
function WhoIsWho({ game, onClose }) {
  const [viewer, setViewer] = useState(null);
  const player = game.players[viewer];
  return (
    <Modal
      top
      title={player ? `👀 Guarda solo ${player.name}` : '👀 Chi guarda?'}
      onClose={onClose}
      actions={<button className="btn btn-outline btn-block" onClick={onClose}>{player ? '🙈 Nascondi' : 'Annulla'}</button>}
    >
      {player
        ? <Characters game={game} known={knownBy(game, player.name)} />
        : <PlayerButtons players={game.players} onPick={setViewer} />}
    </Modal>
  );
}

// Com'è andata l'ultima domanda. La chiave fa ripartire l'animazione
function LastReply({ game }) {
  if (!game.last) return null;
  const { player, reply } = game.last;
  const { name, questions } = game.players[player];
  return (
    <p key={`${player}-${questions}`} className={`personaggio-reply personaggio-reply--${reply}`}>
      {reply === 'yes' ? <>✅ Sì! <b>{name}</b> può fare un'altra domanda</> : <>❌ No! {game.sober ? <><b>{name}</b> passa il turno</> : <>🍺 <b>{name}</b> beve {plural(NO_SIPS, 'sorso', 'sorsi')}</>}</>}
    </p>
  );
}

function AnswerButtons({ asker, sober, answer }) {
  const [confirming, setConfirming] = useState(false);
  return (
    <>
      <div className="btn-row">
        <button className="btn btn-primary" onClick={() => answer('yes')}>✅ Sì</button>
        <button className="btn btn-danger" onClick={() => answer('no')}>❌ No{!sober && ', beve'}</button>
      </div>
      <button className="btn btn-gold btn-block" onClick={() => setConfirming(true)}>🎉 Ha indovinato!</button>
      {confirming && (
        <ConfirmModal
          title={`${asker} ha detto il nome giusto?`}
          text="Il personaggio si scopre e non si torna indietro."
          confirmLabel="🎉 Sì, giusto"
          onConfirm={() => { setConfirming(false); answer('guessed'); }}
          onCancel={() => setConfirming(false)}
        />
      )}
    </>
  );
}

// Online, per chi non è in chiamata: la domanda compare a tutti
function AskForm({ onAsk }) {
  const [text, setText] = useState('');
  const submit = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    onAsk(text);
    setText('');
  };
  return (
    <form className="personaggio-ask" onSubmit={submit}>
      <input
        className="text-input"
        placeholder="Scrivila, se non siete a voce"
        aria-label="La tua domanda"
        maxLength={MAX_QUESTION}
        autoComplete="off"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <button type="submit" className="btn btn-primary" disabled={!text.trim()} aria-label="Invia la domanda">➤</button>
    </form>
  );
}

function OnlineTurn({ state, answerer }) {
  const { game, online, secret, can, ask, answer, skip } = state;
  const asker = game.players[game.turn];
  const { name } = online.me;
  const asking = name === asker.name;
  const askerAway = !online.members.some((m) => m.name === asker.name && m.connected);

  return (
    <>
      <p className="subtitle">{asking ? 'Tu sei' : <><b>{asker.name}</b> è</>}</p>
      <p className="personaggio-name">{(!asking && secret?.[game.turn]) || '❓'}</p>
      {game.question && <p className="personaggio-question">«{game.question}»</p>}
      {asking && (game.question
        ? <p className="hint">⏳ Aspetta la risposta di <b>{answerer.name}</b></p>
        : <p className="turn-note">👉 Fai una domanda! Risponde {answerer.name}</p>)}
      {asking && !can('answer') && <AskForm onAsk={ask} />}
      {!asking && !askerAway && (
        can('answer')
          ? <p className="turn-note">👉 {asker.name} chiede a te: rispondi</p>
          : <p className="hint">⏳ Risponde <b>{answerer.name}</b></p>
      )}
      {!online.isConnected && <p className="hint">📡 Connessione persa, sto rientrando…</p>}
      {askerAway && <p className="hint">📡 <b>{asker.name}</b> non è collegato</p>}
      {askerAway && online.isHost && <button className="btn btn-outline btn-block" onClick={skip}>⏭️ Salta il turno</button>}
      {can('answer') && !askerAway && <AnswerButtons asker={asker.name} sober={game.sober} answer={answer} />}
    </>
  );
}

// Le domande scritte: di chi sta giocando e le mie
function WrittenQuestions({ game, me }) {
  return [...new Set([game.turn, me])].map((player) => {
    const log = game.log.filter((l) => l.player === player);
    if (log.length === 0) return null;
    return (
      <div key={player} className="panel">
        <h3 className="section-title">{player === me ? 'Le tue domande' : `Domande di ${game.players[player].name}`}</h3>
        <InfoList color={game.players[player].color} items={log.map(({ text, reply }, i) => ({ key: i, text: `${REPLIES[reply]} ${text}` }))} />
      </div>
    );
  });
}

export default function PlayScreen({ state, isHere, onExit }) {
  const { game, online, secret, can, answer, giveUp, closePopup, resetGame } = state;
  const [open, setOpen] = useState(null); // 'who' | 'giveUp'
  usePersonaggioSounds(state);
  const close = () => setOpen(null);
  const asker = game.players[game.turn];
  const answerer = game.players[answererOf(game, isHere)];
  const ended = game.popup && game.players[game.popup.player];

  return (
    <div className="app">
      <GameHeader game="personaggio" onBack={onExit} onNewGame={resetGame}><RulesInfo /></GameHeader>
      <main className="app-main">
        <TurnBanner name={asker.name} color={asker.color}><small>{plural(asker.questions, 'domanda', 'domande')}</small></TurnBanner>
        <LastReply game={game} />

        <div className="panel personaggio-turn" style={{ '--player-color': asker.color }}>
          {online ? <OnlineTurn state={state} answerer={answerer} /> : (
            <>
              <p className="subtitle">Tieni tu il telefono, <b>{answerer.name}</b></p>
              <p className="personaggio-prompt"><b>{asker.name}</b> ti fa una domanda</p>
              <AnswerButtons key={game.turn} asker={asker.name} sober={game.sober} answer={answer} />
              <button className="btn btn-outline btn-block" onClick={() => setOpen('who')}>👀 Chi è chi?</button>
            </>
          )}
          {can('giveUp') && <button className="btn btn-outline btn-small" onClick={() => setOpen('giveUp')}>🏳️ {online?.me.name === asker.name ? 'Mi arrendo' : `${asker.name} si arrende`}</button>}
        </div>

        {online && (
          <>
            <WrittenQuestions game={game} me={game.players.findIndex((p) => p.name === online.me.name)} />
            <div className="panel">
              <h3 className="section-title">Chi è chi</h3>
              <Characters game={game} known={secret ?? []} />
            </div>
          </>
        )}
      </main>

      {ended && (
        <EventModal
          icon={ended.end.type === 'guessed' ? '🎉' : '🏳️'}
          label={ended.end.type === 'guessed' ? 'Indovinato!' : 'Si arrende'}
          title={ended.name}
          text={ended.end.type === 'guessed'
            ? `Era ${ended.character}, scoperto in ${plural(ended.questions, 'domanda', 'domande')}. Gli altri continuano!`
            : `Era ${ended.character}!${game.sober ? '' : ` Beve ${GIVE_UP_SIPS} sorsi.`}`}
          color={ended.color}
          waitFor={can('closePopup') ? null : asker.name}
          onClose={closePopup}
        />
      )}
      {open === 'who' && <WhoIsWho game={game} onClose={close} />}
      {open === 'giveUp' && (
        <ConfirmModal
          title={`${asker.name}, ti arrendi?`}
          text={`${game.sober ? 'Scopri' : `Bevi ${GIVE_UP_SIPS} sorsi, scopri`} chi eri e sei fuori.`}
          confirmLabel="🏳️ Mi arrendo"
          onConfirm={() => { close(); giveUp(); }}
          onCancel={close}
        />
      )}
    </div>
  );
}
