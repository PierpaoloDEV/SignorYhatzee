import { useState } from 'react';
import GameHeader from '../../../components/GameHeader';
import Modal from '../../../components/Modal';
import OptionPicker from '../../../components/OptionPicker';
import PlayerNames from '../../../components/PlayerNames';
import SetupPanel from '../../../components/SetupPanel';
import { END_OPTS, HAND_OPTS, LEVELS, LEVEL_OPTS, MAX_PLAYERS, MIN_PLAYERS } from '../constants';
import RulesInfo from './RulesInfo';

function CustomQuests({ quests, onAdd, onRemove, onClose }) {
  const [text, setText] = useState('');
  const [level, setLevel] = useState(1);
  const add = () => {
    onAdd({ text: text.trim(), level });
    setText('');
  };

  return (
    <Modal
      top
      title="✍️ Le vostre missioni"
      onClose={onClose}
      actions={<button className="btn btn-outline btn-block" onClick={onClose}>Chiudi</button>}
    >
      <div className="quest-form">
        <textarea
          className="text-input"
          rows={2}
          maxLength={140}
          value={text}
          placeholder="Es. Fai arrabbiare {nome} parlando di calcio"
          aria-label="Testo della missione"
          onChange={(e) => setText(e.target.value)}
        />
        <p className="hint">Scrivi {'{nome}'} e diventerà un giocatore a caso.</p>
        <OptionPicker label="Difficoltà" options={LEVEL_OPTS} value={level} onChange={setLevel} />
        <button className="btn btn-primary btn-block" disabled={!text.trim() || quests.some((q) => q.text === text.trim())} onClick={add}>➕ Aggiungi</button>
        {quests.map((q, i) => (
          <div key={q.text} className="player-row">
            <div className="info-item quest-custom" style={{ '--item-color': LEVELS[q.level].color }}>{q.text}</div>
            <button className="icon-btn" aria-label={`Rimuovi: ${q.text}`} onClick={() => onRemove(i)}>✕</button>
          </div>
        ))}
      </div>
    </Modal>
  );
}

export default function SetupScreen({ state, onExit }) {
  const { game, setPlayerNames, setEnd, setHand, startGame, customQuests, addCustom, removeCustom } = state;
  const [writing, setWriting] = useState(false);
  const canStart = game.playerNames.filter((n) => n.trim()).length >= MIN_PLAYERS;

  return (
    <div className="app">
      <GameHeader game="quest" onBack={onExit}><RulesInfo /></GameHeader>
      <SetupPanel
        subtitle={`Inserisci i giocatori (da ${MIN_PLAYERS} a ${MAX_PLAYERS})`}
        canStart={canStart}
        startLabel="🎯 Distribuisci le missioni"
        onStart={startGame}
        hint={state.online
          ? 'Ognuno riceve le missioni sul suo telefono. Resta attivo mentre fate gli altri giochi.'
          : 'Si gioca in sottofondo: intanto chiacchierate o fate un altro gioco. La partita resta salvata.'}
      >
        <PlayerNames names={game.playerNames} onChange={setPlayerNames} min={MIN_PLAYERS} max={MAX_PLAYERS} />
        <OptionPicker label="🎯 Missioni a persona" options={HAND_OPTS} value={game.hand} onChange={setHand} />
        <OptionPicker label="🏁 Quando finisce" options={END_OPTS} value={game.end} onChange={setEnd} />
        <button className="btn btn-outline btn-block" onClick={() => setWriting(true)}>
          ✍️ Le vostre missioni{customQuests.length > 0 && ` (${customQuests.length})`}
        </button>
      </SetupPanel>
      {writing && <CustomQuests quests={customQuests} onAdd={addCustom} onRemove={removeCustom} onClose={() => setWriting(false)} />}
    </div>
  );
}
