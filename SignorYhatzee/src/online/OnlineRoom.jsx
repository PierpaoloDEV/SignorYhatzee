import { Suspense, useCallback, useRef, useState } from 'react';
import ConfirmModal from '../components/ConfirmModal';
import Modal from '../components/Modal';
import SoberToggle from '../components/SoberToggle';
import SoundToggle from '../components/SoundToggle';
import { GAMES, getGame } from '../games/catalog';
import { SCREENS } from '../games/screens';
import { SoberContext, useSober, useSoberTheme } from '../utils/sober';
import { OnlineContext } from './context';
import { useRoom } from './useRoom';
import './online.css';

const present = (members) => members.filter((m) => m.connected);

function Header({ title, onBack }) {
  return (
    <header className="game-header">
      <button className="icon-btn" onClick={onBack} aria-label="Indietro" title="Indietro">←</button>
      <h1 className="title">🌐 <span className="title-text">{title}</span></h1>
    </header>
  );
}

// Crea una stanza o entra con un codice
function Entry({ room, onExit }) {
  const { error, setError, isRejoining, createRoom, joinRoom, leaveRoom } = room;
  const sober = useSober();
  useSoberTheme(sober);
  const [mode, setMode] = useState('choice'); // choice | host | join
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const goTo = (next) => { setError(null); setMode(next); };

  let content;
  if (isRejoining) {
    content = (
      <>
        <p className="subtitle">📡 Rientro nella stanza…</p>
        <button className="btn btn-outline" onClick={leaveRoom}>Annulla</button>
      </>
    );
  } else if (mode === 'choice') {
    content = (
      <>
        <p className="subtitle">Una stanza per tutta la serata: ognuno gioca dal suo telefono</p>
        <button className="btn btn-primary btn-block" onClick={() => goTo('host')}>🌐 Crea una stanza</button>
        <button className="btn btn-outline btn-block" onClick={() => goTo('join')}>🤝 Entra con un codice</button>
      </>
    );
  } else {
    const joining = mode === 'join';
    content = (
      <>
        <p className="subtitle">{joining ? 'Inserisci il codice della stanza' : `Gli altri entreranno con il codice${sober ? '. Stanza senza alcol 🚱' : ''}`}</p>
        <input className="text-input" placeholder="Il tuo nome" aria-label="Il tuo nome" maxLength={16} value={name} onChange={(e) => setName(e.target.value)} />
        {joining && (
          <input
            className="text-input"
            placeholder="Codice stanza (6 cifre)"
            aria-label="Codice stanza"
            maxLength={6}
            inputMode="numeric"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          />
        )}
        <button
          className="btn btn-primary btn-block"
          disabled={!name.trim() || (joining && code.length < 6)}
          onClick={() => (joining ? joinRoom(code, name) : createRoom(name, sober))}
        >
          {joining ? 'Entra nella stanza' : 'Crea la stanza'}
        </button>
      </>
    );
  }

  return (
    <div className="app">
      <Header title="Gioca online" onBack={mode === 'choice' || isRejoining ? onExit : () => goTo('choice')} />
      <div className="panel">
        {content}
        {error && <p className="error-text">{error}</p>}
      </div>
    </div>
  );
}

function RoomCode({ code }) {
  const [copied, setCopied] = useState(false);
  // clipboard non esiste sulle pagine non https
  const copy = () => navigator.clipboard?.writeText(code).then(() => setCopied(true)).catch(() => {});
  return (
    <button className="room-code" onClick={copy}>
      <span className="option-label">Codice stanza</span>
      <strong>{code}</strong>
      <span className="hint">{copied ? '✅ Copiato!' : 'Tocca per copiarlo'}</span>
    </button>
  );
}

function Members({ room }) {
  return (
    <div className="player-tags">
      {room.members.map((m) => (
        <span key={m.id} className="player-tag">
          {m.id === room.hostId && '👑 '}{m.name}{m.id === room.me.id && ' (Tu)'}{!m.connected && ' 📡'}
        </span>
      ))}
    </div>
  );
}

function GamePicker({ room, onPick }) {
  const count = present(room.members).length;
  return (
    <div className="room-games">
      {GAMES.map(({ id, emoji, name, minPlayers }) => {
        const running = room.channels.quest?.game === id;
        const missing = minPlayers - count;
        return (
          <button key={id} className="room-game" data-game={id} disabled={!running && (!room.isHost || missing > 0)} onClick={() => onPick(id)}>
            <span className="room-game-icon">{emoji}</span>
            <strong>{name}</strong>
            {running && <small>In corso</small>}
            {!running && missing > 0 && <small>Servono {minPlayers} giocatori</small>}
          </button>
        );
      })}
    </div>
  );
}

// Quando non c'è un gioco aperto. visible: false mentre si guarda Signor Quest
function Home({ room, visible, onPick, onBack }) {
  useSoberTheme(room.sober && visible);
  return (
    <div className="app">
      <Header title="La stanza" onBack={onBack} />
      <div className="panel">
        <RoomCode code={room.code} />
        <Members room={room} />
      </div>
      <div className="panel">
        <p className="subtitle">{room.isHost ? 'A cosa giocate?' : "⏳ L'host sta scegliendo il gioco…"}</p>
        <GamePicker room={room} onPick={onPick} />
        <p className="hint">🎯 Signor Quest resta attivo mentre fate gli altri giochi</p>
      </div>
      {/* A gioco aperto non si cambia: le regole sono diverse */}
      {room.isHost && !room.channels.quest && <SoberToggle onChange={room.changeSober} />}
      {!room.isHost && room.sober && <p className="hint">🚱 Stanza astemia: si gioca senza alcol</p>}
    </div>
  );
}

function RoomMenu({ room, onCloseGame, onCloseQuest, onHome, onClose }) {
  const [confirming, setConfirming] = useState(null); // { title, text, label, run }
  const { isHost, channels, members, me } = room;
  const game = channels.game && getGame(channels.game.game);
  const ask = (title, text, label, run) => setConfirming({ title, text, label, run });

  return (
    <>
      <Modal
        top
        title={`🌐 Stanza ${room.code}`}
        onClose={onClose}
        actions={<button className="btn btn-outline btn-block" onClick={onClose}>Chiudi</button>}
      >
        <div className="info-list">
          {members.map((m) => (
            <div key={m.id} className="info-item manage-row">
              <b>{m.id === room.hostId && '👑 '}{m.name}{m.id === me.id && ' (Tu)'}{!m.connected && ' 📡'}</b>
              {isHost && m.id !== me.id && (
                <button className="btn btn-danger btn-small" onClick={() => ask(`Togliere ${m.name} dalla stanza?`, 'Potrà rientrare solo col codice.', 'Togli', () => room.kickPlayer(m.id))}>Togli</button>
              )}
            </div>
          ))}
        </div>
        <div className="room-menu">
          {isHost && game && (
            <button className="btn btn-primary btn-block" onClick={() => ask('Cambiare gioco?', `La partita di ${game.name} si chiude per tutti.`, 'Cambia gioco', () => { onCloseGame(); onClose(); })}>🎮 Cambia gioco</button>
          )}
          {isHost && channels.quest && (
            <button className="btn btn-outline btn-block" onClick={() => ask('Chiudere Signor Quest?', 'Missioni e punti andranno persi per tutti.', 'Chiudi', () => { onCloseQuest(); onClose(); })}>🎯 Chiudi Signor Quest</button>
          )}
          <SoundToggle className="btn btn-outline btn-block" withLabel />
          <button className="btn btn-outline btn-block" onClick={onHome}>🏠 Home (il posto resta tuo)</button>
          <button className="btn btn-danger btn-block" onClick={() => ask('Uscire dalla stanza?', 'Gli altri continueranno senza di te.', 'Esci', room.leaveRoom)}>🚪 Esci dalla stanza</button>
          {isHost && (
            <button className="btn btn-danger btn-block" onClick={() => ask('Chiudere la stanza?', 'Finisce tutto, per tutti.', 'Chiudi la stanza', room.closeRoom)}>🗑️ Chiudi la stanza</button>
          )}
        </div>
      </Modal>
      {confirming && (
        <ConfirmModal
          title={confirming.title}
          text={confirming.text}
          confirmLabel={confirming.label}
          onConfirm={() => { setConfirming(null); confirming.run(); }}
          onCancel={() => setConfirming(null)}
        />
      )}
    </>
  );
}

// Un gioco dentro la stanza: gli passa la rete attraverso OnlineContext
function Channel({ room, name, visible, toRoom, onExit }) {
  const { publish: publishTo, channels, actions } = room;
  const channel = channels[name];
  const { game } = channel;
  const lastSave = useRef(channel.save);
  const publish = useCallback(
    (data) => publishTo(name, { game, save: lastSave.current, ...data }),
    [publishTo, name, game],
  );
  const Screen = SCREENS[game];
  const net = {
    me: room.me,
    members: room.members,
    isHost: room.isHost,
    isConnected: room.isConnected,
    channel,
    visible,
    toRoom,
    publish,
    keepSave: (data) => { lastSave.current = data; },
    nextAction: actions.find((a) => a.channel === name && a.game === game) ?? null,
    consume: room.consumeAction,
    send: (action, args, seq) => room.sendAction(name, game, action, args, seq),
  };

  if (!Screen || (!room.isHost && !channel.view)) {
    return visible && <div className="app"><p className="subtitle room-wait">⏳ Un attimo…</p></div>;
  }
  return (
    <OnlineContext.Provider value={net}>
      <Suspense fallback={<div className="app" />}>
        <Screen onExit={onExit} />
      </Suspense>
    </OnlineContext.Provider>
  );
}

function Room({ room, onExit }) {
  const { game, quest } = room.channels;
  const [tab, setTab] = useState(game ? 'game' : 'quest');
  const [menu, setMenu] = useState(false);
  // Un gioco appena aperto passa davanti da solo, su tutti i telefoni
  const [last, setLast] = useState({ game: game?.game, quest: quest?.game });
  if (last.game !== game?.game || last.quest !== quest?.game) {
    setLast({ game: game?.game, quest: quest?.game });
    if (game && last.game !== game.game) setTab('game');
    else if (quest && !last.quest) setTab('quest');
  }
  const onQuest = tab === 'quest' && !!quest;

  const open = (id) => {
    if (id === 'quest' && quest) { setTab('quest'); return; }
    const { maxPlayers, slots = 0 } = getGame(id);
    const playerNames = present(room.members).slice(0, maxPlayers).map((m) => m.name);
    while (playerNames.length < slots) playerNames.push('');
    room.openChannel(id === 'quest' ? 'quest' : 'game', id, { playerNames });
  };
  const closeGame = () => { room.closeChannel('game'); setTab('game'); };
  const closeQuest = () => { room.closeChannel('quest'); setTab('game'); };
  // Cambiando host il gioco riparte dal salvataggio, coi compiti nuovi
  const role = room.isHost ? 'host' : 'guest';

  return (
    <div className={quest && !onQuest ? 'room--quest' : ''}>
      <div hidden={onQuest} data-game={game?.game ?? 'online'}>
        {game
          ? <Channel key={`${game.game}-${role}`} room={room} name="game" visible={!onQuest} toRoom={closeGame} onExit={() => setMenu(true)} />
          : <Home room={room} visible={!onQuest} onPick={open} onBack={() => setMenu(true)} />}
      </div>
      {quest && (
        <div data-game="quest">
          <Channel key={`quest-${role}`} room={room} name="quest" visible={onQuest} toRoom={closeQuest} onExit={() => setTab('game')} />
        </div>
      )}
      {quest && !onQuest && (
        <button className="quest-button" data-game="quest" onClick={() => setTab('quest')} aria-label="Apri Signor Quest" title="Signor Quest">🎯</button>
      )}
      {menu && <RoomMenu room={room} onCloseGame={closeGame} onCloseQuest={closeQuest} onHome={onExit} onClose={() => setMenu(false)} />}
      {room.notification && <div className="system-notification">{room.notification}</div>}
      {!room.isConnected && <div className="system-notification">📡 Connessione persa, riconnessione in corso…</div>}
    </div>
  );
}

export default function OnlineRoom({ onExit }) {
  const room = useRoom();
  if (!room.code) return <Entry room={room} onExit={onExit} />;
  return (
    <SoberContext.Provider value={room.sober}>
      <Room key={room.code} room={room} onExit={onExit} />
    </SoberContext.Provider>
  );
}
