import { useSound } from '../../../hooks/useSound';

const AFTER_NO = 0.7; // secondi: prima si sente il no, poi chi beve, poi di chi è il turno
const AFTER_DRINK = 2;

export function usePersonaggioSounds({ game, online, can }) {
  const { turn, players, last, popup, question, sober } = game;
  useSound(last && `${last.player}-${players[last.player].questions}`, (reply) => {
    if (!reply) return null;
    if (last.reply === 'yes') return 'yes';
    return sober ? 'no' : { no: 0, drink: AFTER_NO };
  });

  useSound(popup && popup.player, (player) => {
    if (player === null) return null;
    if (players[player].end.type === 'guessed') return 'finish';
    return sober ? 'trombone' : { trombone: 0, drink: AFTER_DRINK };
  });

  // Online: tocca a me fare la domanda, o rispondere
  let myMove = null;
  if (online && !popup) {
    if (players[turn].name === online.me.name) myMove = `ask-${turn}`;
    else if (can('answer')) myMove = `answer-${turn}-${question}`;
  }
  useSound(myMove, (move) => {
    if (!move) return null;
    if (last?.reply !== 'no' || question) return 'turn';
    return { turn: sober ? AFTER_NO : AFTER_DRINK };
  }, { onMount: true, always: true });
}
