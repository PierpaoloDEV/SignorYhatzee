const withDrink = (name, sober) => (sober ? name : { [name]: 0, drink: 0.7 });

/** Un telefono solo: la finestra che si apre, o il sorso appena dato con quella di prima */
export function popupSound(popup, before, sober) {
  const giving = before?.type === 'give';
  switch (popup?.type) {
    case 'give': return giving && before.from === popup.from ? 'drink' : 'yes';
    case 'caught': return withDrink('yes', sober);
    case 'wrong': return withDrink('no', sober);
    case 'last': return 'trombone';
    default: return giving && 'drink';
  }
}

const NEWS = { done: 'yes', rejected: 'no', caught: 'gong', wrong: 'no', end: 'win' };

/** Online: gli avvisi arrivati dal numero `from` in poi. Il sorso lo sente solo chi beve */
export function newsSound({ news }, me, from) {
  const sounds = news.filter((n) => n.id >= from).map((n) => (n.type === 'sip' && n.player === me ? 'drink' : NEWS[n.type]));
  return sounds.filter(Boolean).at(-1);
}
