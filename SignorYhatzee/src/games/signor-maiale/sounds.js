// Quali suoni fa la corsa: { nome: secondi d'attesa }, a tempo con le animazioni di signor-maiale.css
import { DEATHS } from './constants';
import { ownersOf } from './utils/engine';

const SIREN_S = 1.4; // la sirena suona da sola, poi cade l'atomica
export const EXTRA_S = { nuke: SIREN_S, rewind: 1 }; // catastrofi più lunghe: vedi --wait nel CSS

// Le scene di DEATHS: quasi tutte colpiscono a 0,9 secondi
export const DEATH_SOUNDS = {
  grinder: { squeal: 0.5, pop: 1.1 },
  piano: { fall: 0.22 }, // il tonfo arriva 0,68 secondi dopo il fischio
  tractor: { squeal: 0.4, pop: 0.9 },
  bolt: { bolt: 0.4, squeal: 0.6 },
  abduct: { ufo: 0.1, squeal: 0.6 },
  mine: { explosion: 0.9 },
  butcher: { step: 0.9, squeal: 0.95 },
  grill: { squeal: 0.4, psst: 0.9 },
  shot: { shot: 0.4, squeal: 0.5 },
  dino: { roar: 0.1, squeal: 0.8 },
  shark: { roar: 0.1, squeal: 0.8 },
  toilet: { fall: 0.22 },
  missile: { explosion: 0.9 },
  nuked: { squeal: 0.2 },
  meteor: { explosion: 0.9 },
  wolves: { squeal: 0.5 },
  dragon: { squeal: 0.5 },
  snap: { squeal: 0.3 },
  cooked: { step: 0.45, squeal: 0.5, pop: 0.9 },
  sick: { cough: 0.1, squeal: 0.8 },
};

const HAPPY = { oink: 0.3 };
const WEIRD = { ufo: 0 };
// Gli eventi che non ci sono restano muti: si sente quello che li accompagna
export const EVENT_SOUNDS = {
  drink: HAPPY, give: HAPPY, boost: HAPPY, dope: HAPPY, munchies: HAPPY, released: HAPPY, magnet: HAPPY, zombie: HAPPY,
  slip: { pop: 0.4 }, revenge: { pop: 0.4 }, lane: { pop: 0.4 }, fight: { pop: 0.4 },
  bomb: { explosion: 0.4 },
  police: { siren: 0 },
  joint: { psst: 0.2 },
  ufo: WEIRD, portal: WEIRD, mushroom: WEIRD,
  love: { yes: 0.3 }, star: { yes: 0.3 },
  toast: { ding: 0.3 },
  fart: { fart: 0.2 },
  plague: { cough: 0.2 }, cure: { yes: 0.4 },
  granny: { squeal: 0.3 }, escaped: HAPPY,
  reborn: { yes: 0.6 }, swapped: HAPPY,
};
// Quando si fermano i rulli
export const SLOT_SOUNDS = { up: { slot: 0, yes: 1.15 }, down: { slot: 0, no: 1.15 }, beer: { slot: 0, ding: 1.15 } };

export const DISASTER_SOUNDS = {
  nuke: { siren: 0, explosion: SIREN_S + 0.85 },
  meteor: { explosion: 0.95 },
  wolves: { howl: 0 },
  dragon: { roar: 0.4 },
  snap: { step: 0.75 },
  tornado: { wind: 0 },
  blackhole: { ufo: 0.3 },
  tsunami: { wave: 0 },
  zombie: { zombie: 0.2 },
  flip: { ufo: 0.2 },
  swap: { dice: 0.6, ding: 2 },
  rewind: { rewind: 0, bolt: 1.2 },
};

const MAX_EVENTS = 3; // in un giro può succedere di tutto: oltre, si sentirebbe solo confusione

function eventSounds({ log, pigs }) {
  const scenes = [
    ...log.filter((l) => l.type === 'death').map((l) => DEATH_SOUNDS[DEATHS[pigs[l.pig].death]?.scene]),
    ...log.map((l) => (l.type === 'slot' ? SLOT_SOUNDS[l.win] : EVENT_SOUNDS[l.type])),
  ].filter(Boolean);
  return Object.assign({}, ...[...new Set(scenes)].slice(0, MAX_EVENTS).reverse());
}

/** Mentre qualcosa si muove sulla pista */
export function phaseSounds(phase, game) {
  switch (phase) {
    case 'run': return game.winners?.length > 0 ? { gallop: 0, finish: 0.75 } : 'gallop';
    case 'disaster': return DISASTER_SOUNDS[game.disaster];
    case 'event': return eventSounds(game);
    case 'throw': return { drink: 0.6 }; // quando la birra arriva
    default: return null;
  }
}

/** Quando si apre una finestra */
export function popupSounds(game) {
  const popup = game.queue[0];
  switch (popup?.type) {
    case 'drink': return 'drink';
    case 'disaster': return Object.keys(popup.sips).length > 0 && 'drink';
    case 'death': return ownersOf(game, popup.pig).length > 0 && 'trombone';
    case 'strayWin': return 'trombone';
    default: return null;
  }
}
