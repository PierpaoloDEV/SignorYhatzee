import { useState } from 'react';
import EventModal from '../../../components/EventModal';
import GameHeader from '../../../components/GameHeader';
import InfoButton from '../../../components/InfoButton';
import InfoList from '../../../components/InfoList';
import Modal from '../../../components/Modal';
import PlayerButtons from '../../../components/PlayerButtons';
import TurnNote from '../../../components/TurnNote';
import { BRAVE_SIPS, MEMORY_SIPS, MISS_SIPS, itemsFor } from '../constants';
import { messageText, pendingText, plural, rulesFor } from '../texts';
import { canGive, canRemember, canUse, isAlive, isLastRound, roundOf } from '../utils/engine';
import ItemIcon from './ItemIcon';
import ItemModal from './ItemModal';
import PeekModal from './PeekModal';
import Shell from './Shell';
import Table from './Table';

function Rules({ game }) {
  const items = Object.values(itemsFor(game.sober)).map(({ id, name, text }) => ({ key: id, title: <><ItemIcon item={id} /> {name}</>, text }));
  return (
    <>
      <InfoList items={rulesFor(game)} />
      <h3 className="section-title">Gli oggetti</h3>
      <InfoList items={items} />
    </>
  );
}

function Controls({ state, onAim, onItem, onMemory }) {
  const { game, shoot, online } = state;
  const { players, turn, sober, double, braveGives, missDrinks } = game;
  const me = players[turn];
  const items = itemsFor(sober);
  const brave = braveGives ? `A vuoto: fai bere ${BRAVE_SIPS}` : 'Carico: perdi una vita';
  return (
    <div className="roulette-controls">
      {/* Online di chi è il turno lo dice già TurnNote */}
      {(!online || double) && (
        <h2 className="roulette-turn" style={{ '--player-color': me.color }}>
          {!online && <>Tocca a <strong>{me.name}</strong></>}{!online && double && ' · '}{double && '✌️ due spari'}
        </h2>
      )}
      <div className="btn-row">
        <button className="btn btn-primary" onClick={() => shoot(turn)}>🦆 Su di me<small>{sober ? 'A vuoto: peschi un oggetto' : brave}</small></button>
        <button className="btn roulette-danger" onClick={onAim}>🎯 Su un altro<small>{missDrinks && !sober ? `A vuoto: bevi ${MISS_SIPS}` : 'Carico: perde una vita'}</small></button>
      </div>
      {me.items.length > 0 && (
        <div className="roulette-items">
          {me.items.map((item, i) => (
            <button key={i} className="roulette-item" disabled={!canUse(game, item)} onClick={() => onItem(item)}>
              <span aria-hidden="true"><ItemIcon item={item} /></span>{items[item].name}
            </button>
          ))}
        </div>
      )}
      <button className="btn btn-outline btn-small" disabled={!canRemember(game)} onClick={onMemory}>
        🧠 {sober ? 'Rivedi i colpi, una volta a ricarica' : `Non ti ricordi i colpi? Bevi ${MEMORY_SIPS}`}
      </button>
    </div>
  );
}

export default function PlayScreen({ state, onExit }) {
  const { game, stage, shoot, playItem, remember, closePeek, proceed, resetGame, can, online, secret } = state;
  const { players, turn, pending, sober, rounds, count } = game;
  const [asking, setAsking] = useState(null); // 'aim', 'memory' o l'oggetto da usare
  const close = () => setAsking(null);

  const idle = !stage && !pending;
  const mine = idle && can('shoot');
  const waitFor = players[pending?.from ?? turn].name;
  const { items } = roundOf(game);

  const aim = () => {
    const targets = players.flatMap((_, i) => (i !== turn && isAlive(game, i) ? [i] : []));
    if (targets.length === 1) shoot(targets[0]);
    else setAsking('aim');
  };
  // Il colpo visto di nascosto: agli altri telefoni arriva a parte, e può metterci un attimo
  const peeked = online && !online.isHost ? secret : pending;
  const giving = pending && pending.type !== 'peek' && !stage && pendingText(game);

  return (
    <div className="app roulette-screen">
      <GameHeader game="roulette" onBack={onExit} onNewGame={resetGame}>
        <InfoButton title="Regole di gioco"><Rules game={game} /></InfoButton>
      </GameHeader>

      <main className="app-main">
        <p className="hint">
          {rounds.length > 1 && `Manche ${game.round + 1} di ${rounds.length} · `}{plural(items, 'oggetto', 'oggetti')}{rounds.length > 1 && isLastRound(game) ? ' · a 1 vita niente cure' : ' a ricarica'}
        </p>
        <Table game={game} stage={stage} />
        <p className="roulette-message" role="status">{messageText(game, stage)}</p>
        <TurnNote who={waitFor} busy={!!stage && game.event.type !== 'item'} />
        {mine && <Controls state={state} onAim={aim} onItem={setAsking} onMemory={() => { remember(); setAsking('memory'); }} />}
      </main>

      {mine && asking === 'aim' && (
        <Modal top title="🎯 Su chi la punti?" onClose={close} actions={<button className="btn btn-outline btn-block" onClick={close}>Annulla</button>}>
          <PlayerButtons
            players={players}
            except={turn}
            noteOf={(i) => '⚡'.repeat(players[i].lives)}
            waitOf={(i) => (isAlive(game, i) ? null : '💀')}
            onPick={(i) => { close(); shoot(i); }}
          />
        </Modal>
      )}
      {mine && players[turn].items.includes(asking) && (
        <ItemModal key={`${asking}-${count}`} game={game} item={asking} onClose={close} onUse={(choice) => { close(); playItem(choice); }} />
      )}
      {mine && asking === 'memory' && (
        <Modal top title={sober ? '🧠 Allora, smemorato…' : '🧠 Allora, ubriacone…'} onClose={close} actions={<button className="btn btn-primary btn-block" onClick={close}>Ah, giusto</button>}>
          <p className="option-label">Caricati</p>
          <p>{Array.from({ length: game.loaded.live + game.loaded.blank }, (_, i) => <Shell key={i} live={i < game.loaded.live} />)}</p>
          <p className="option-label">Già usciti</p>
          <p>{game.spent.length > 0 ? game.spent.map((live, i) => <Shell key={i} live={live} />) : 'Nessuno'}</p>
        </Modal>
      )}

      {pending?.type === 'peek' && peeked && !stage && can('closePeek') && (
        <PeekModal key={count} item={pending.item} player={players[pending.from]} secret={peeked} isPrivate={!!online} onClose={closePeek} />
      )}
      {giving && (
        <EventModal
          key={count}
          icon={giving.icon}
          color={players[pending.from].color}
          title={giving.title}
          text={giving.text}
          closeLabel={sober ? 'Continua' : null}
          waitFor={can('proceed') ? undefined : players[pending.from].name}
          onClose={() => proceed()}
        >
          {!sober && can('proceed') && (
            <PlayerButtons players={players} except={pending.from} waitOf={(i) => (canGive(game, i) ? null : '💀')} onPick={proceed} />
          )}
        </EventModal>
      )}
    </div>
  );
}
