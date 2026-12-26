import { useState } from 'react';
import ConfirmModal from '../../../components/ConfirmModal';
import GameHeader from '../../../components/GameHeader';
import InfoButton from '../../../components/InfoButton';
import InfoList from '../../../components/InfoList';
import Modal from '../../../components/Modal';
import TurnNote from '../../../components/TurnNote';
import { forMode } from '../../../utils/sober';
import { COLOR_NAMES, RULES, eventText, resultText, sipsText } from '../texts';
import {
  DRAW_SIPS, LOSE_SIPS, REFUSED_SIPS, RETHINK_SIPS, canRethink, currentPlayer, isChecked, isOpen, movesOf, other, playerOf, sideOf,
} from '../utils/engine';
import Board from './Board';
import Piece from './Piece';

// Nome, colore, sorsi e pezzi mangiati
function Player({ game, player }) {
  const side = sideOf(game, player);
  const active = !game.result && currentPlayer(game) === player;
  return (
    <div className={`scacco-player ${active ? 'scacco-player--on' : ''}`}>
      <span className={`scacco-disc scacco-disc--${side}`} title={COLOR_NAMES[side]} />
      <strong>{game.players[player]}</strong>
      <span className="scacco-taken" role="img" aria-label={`Pezzi mangiati: ${game.taken[player].length}`}>
        {game.taken[player].map((type, i) => <Piece key={i} piece={other(side) + type} />)}
      </span>
      {!game.sober && <b>🍺 {game.drunk[player]}</b>}
    </div>
  );
}

function Message({ game, checked, eating }) {
  const news = eventText(game);
  if (news) {
    return (
      <p key={game.count} className="scacco-message scacco-message--news" role="status">
        {news.text}{news.drink && <strong>🍺 {news.drink}</strong>}
      </p>
    );
  }
  const name = game.players[currentPlayer(game)];
  return <p className="scacco-message">{checked ? `⚠️ ${name}, salva il re!` : eating ? `👊 ${name}, devi mangiare` : `Muove ${name}`}</p>;
}

function End({ game, canClose, host, onClose }) {
  const { icon, title, text, drink } = resultText(game);
  return (
    <div className="panel scacco-end" role="alert">
      <h2 className="event-title">{icon} {title}</h2>
      <p className="event-text">{text}.</p>
      {drink && <p className="event-text"><b>🍺 {drink}</b></p>}
      {canClose
        ? <button className="btn btn-primary btn-block" onClick={onClose}>🏆 Continua</button>
        : <p className="hint">⏳ Continua <b>{host}</b></p>}
    </div>
  );
}

export default function PlayScreen({ state, onExit }) {
  const { game, host, move, rethink, offerDraw, answerDraw, resign, closeGame, resetGame, can, online } = state;
  const { players, offer, result, sober } = game;
  const [asking, setAsking] = useState(null); // rethink | draw | resign
  const close = () => setAsking(null);

  const current = currentPlayer(game);
  const me = online ? players.indexOf(online.me.name) : -1;
  // Online ognuno vede i suoi pezzi in basso; su un telefono solo la scacchiera sta ferma
  const bottom = me >= 0 ? sideOf(game, me) : 'w';
  const moves = can('move') ? movesOf(game) : [];
  const checked = isChecked(game);
  const mover = 1 - current; // chi ha appena mosso
  const quitter = me >= 0 ? me : current; // l'host può arrendersi per chi non è collegato
  const drinks = (text) => (sober ? '' : text);

  const QUESTIONS = {
    rethink: { title: `↩ ${players[mover]}, ci ripensi?`, text: `La tua ultima mossa si annulla.${drinks(` Bevi ${sipsText(RETHINK_SIPS)}.`)} Vale una volta per partita.`, label: drinks('Bevo!') || 'Sì, annulla', run: rethink },
    draw: { title: `🤝 ${players[current]}, chiedi la patta?`, text: `Se ${players[mover]} accetta finisce pari${drinks(` e bevete tutti e due ${sipsText(DRAW_SIPS)}. Se dice di no bevi ${sipsText(REFUSED_SIPS)}`)}.`, label: 'Chiedi la patta', run: offerDraw },
    resign: { title: `🏳️ ${players[quitter]}, ti arrendi?`, text: `Vince ${players[1 - quitter]}${drinks(` e tu bevi ${sipsText(LOSE_SIPS)}`)}.`, label: 'Mi arrendo', run: () => resign(quitter) },
  };
  const question = isOpen(game) && QUESTIONS[asking];

  return (
    <div className="app scacco-screen">
      <GameHeader game="scacco" onBack={onExit} onNewGame={resetGame}>
        <InfoButton title="Regole di gioco"><InfoList items={forMode(RULES[game.kind], sober)} /></InfoButton>
      </GameHeader>

      <main className="app-main">
        <Player game={game} player={playerOf(game, other(bottom))} />
        <Board key={game.count} game={game} moves={moves} checked={checked} flipped={bottom === 'b'} onMove={({ from, path, promotion }) => move({ from, path, promotion })} />
        <Player game={game} player={playerOf(game, bottom)} />

        {result ? <End game={game} canClose={can('closeGame')} host={host} onClose={closeGame} /> : (
          <>
            <Message game={game} checked={checked} eating={game.kind === 'dama' && moves.some((m) => m.captured.length > 0)} />
            <TurnNote who={players[offer === null ? current : 1 - offer]} />
            <div className="btn-row scacco-actions">
              <button className="btn btn-outline" disabled={!canRethink(game) || !can('rethink')} onClick={() => setAsking('rethink')}>↩ Ci ripenso</button>
              <button className="btn btn-outline" disabled={!isOpen(game) || !can('offerDraw')} onClick={() => setAsking('draw')}>🤝 Patta</button>
              <button className="btn btn-outline" disabled={!isOpen(game) || !can('resign', quitter)} onClick={() => setAsking('resign')}>🏳️ Mi arrendo</button>
            </div>
          </>
        )}
      </main>

      {question && (
        <ConfirmModal title={question.title} text={question.text} confirmLabel={question.label} onConfirm={() => { close(); question.run(); }} onCancel={close} />
      )}
      {offer !== null && !result && (
        <Modal
          title={`🤝 ${players[offer]} chiede la patta`}
          actions={can('answerDraw') ? (
            <div className="btn-row">
              <button className="btn btn-outline" onClick={() => answerDraw(false)}>🙅 No, si gioca</button>
              <button className="btn btn-primary" onClick={() => answerDraw(true)}>🤝 Accetto</button>
            </div>
          ) : <p className="hint">⏳ Decide <b>{players[1 - offer]}</b></p>}
        >
          <p className="subtitle">{players[1 - offer]}, accetti?{drinks(` Se sì bevete tutti e due ${sipsText(DRAW_SIPS)}, se no ${players[offer]} ne beve ${REFUSED_SIPS}.`)}</p>
        </Modal>
      )}
    </div>
  );
}
