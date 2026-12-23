import { useState } from 'react';
import GameHeader from '../../../components/GameHeader';
import PassPhone from '../../../components/PassPhone';
import { shuffle } from '../../../utils/players';
import { IDEAS, MAX_LENGTH } from '../constants';
import { nextWriter, targetOf } from '../utils/engine';
import RulesInfo from './RulesInfo';

function WriteForm({ target, initial = '', onWrite }) {
  const [text, setText] = useState(initial);
  const submit = (e) => {
    e.preventDefault();
    if (text.trim()) onWrite(text);
  };
  return (
    <form className="panel personaggio-form" style={{ '--player-color': target.color }} onSubmit={submit}>
      <p className="subtitle">Pensa un personaggio per</p>
      <p className="pass-phone-name">{target.name}</p>
      <input
        className="text-input"
        placeholder="Es. Batman, Cleopatra…"
        aria-label={`Personaggio per ${target.name}`}
        maxLength={MAX_LENGTH}
        autoComplete="off"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <button type="button" className="btn btn-outline btn-block" onClick={() => setText(shuffle(IDEAS.filter((idea) => idea !== text))[0])}>🎲 Dammi un'idea</button>
      <button type="submit" className="btn btn-primary btn-block" disabled={!text.trim()}>✅ Conferma</button>
      <p className="hint">Reale o di fantasia, ma che {target.name} conosca: sarai tu a rispondere alle sue domande.</p>
    </form>
  );
}

// Un telefono solo: passa di mano, e ognuno scrive senza farsi vedere
function WriteInTurn({ game, author, write }) {
  const [ready, setReady] = useState(false);
  const player = game.players[author];
  const target = game.players[targetOf(game, author)];
  if (!ready) {
    return <PassPhone player={player} hint={`${target.name} non deve guardare!`} label={`✍️ Sono ${player.name}`} onReady={() => setReady(true)} />;
  }
  return <WriteForm target={target} onWrite={(text) => write(author, text)} />;
}

// Online: scrivono tutti insieme, ognuno sul suo telefono
function WriteTogether({ state, isHere }) {
  const { game, online, secret, write, writeRandom } = state;
  const [editing, setEditing] = useState(false);
  const me = game.players.findIndex((p) => p.name === online.me.name);
  const target = me >= 0 ? targetOf(game, me) : null;
  const missing = game.players.flatMap((p, i) => (p.ready ? [] : [i]));
  const nameOf = (i) => game.players[i].name;

  return (
    <>
      {me >= 0 && (!game.players[me].ready || editing) && (
        <WriteForm
          target={game.players[target]}
          initial={secret?.[target] ?? ''}
          onWrite={(text) => { setEditing(false); write(me, text); }}
        />
      )}
      {me >= 0 && game.players[me].ready && !editing && (
        <div className="panel personaggio-form" style={{ '--player-color': game.players[target].color }}>
          <p className="subtitle">Per <b>{nameOf(target)}</b> hai scelto</p>
          <p className="personaggio-name">{secret?.[target]}</p>
          <button className="btn btn-outline btn-block" onClick={() => setEditing(true)}>✏️ Cambia</button>
        </div>
      )}
      {me < 0 && <p className="subtitle">✍️ Stanno scegliendo i personaggi</p>}
      <p className="hint">⏳ Mancano: <b>{missing.map(nameOf).join(', ')}</b></p>
      {online.isHost && missing.filter((i) => !isHere(nameOf(i))).map((i) => (
        <button key={i} className="btn btn-outline btn-small" onClick={() => writeRandom(i)}>📡 {nameOf(i)} non è collegato: 🎲 scegli a caso</button>
      ))}
    </>
  );
}

export default function WriteScreen({ state, isHere, onExit }) {
  const { game, online, write, resetGame } = state;
  const author = nextWriter(game);
  return (
    <div className="app">
      <GameHeader game="personaggio" onBack={onExit} onNewGame={resetGame}><RulesInfo /></GameHeader>
      <main className="app-main">
        {online
          ? <WriteTogether state={state} isHere={isHere} />
          : <WriteInTurn key={author} game={game} author={author} write={write} />}
      </main>
    </div>
  );
}
