// Suoni generati al momento, senza file audio: pesano niente e vanno anche offline.
// Si ascoltano tutti in /suoni.html, che non finisce nell'app.
import { vibrate } from './haptics';
import { load, save } from './storage';

const NOISE_SECONDS = 3;
const noises = new WeakMap(); // un fruscio per contesto, riusato da tutti i suoni

function noiseBuffer(ctx) {
  if (!noises.has(ctx)) {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * NOISE_SECONDS, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noises.set(ctx, buffer);
  }
  return noises.get(ctx);
}

// Un numero resta fermo; un elenco viene percorso nella durata del suono
function follow(param, values, t, dur) {
  const [first, ...rest] = [values].flat();
  param.setValueAtTime(first, t);
  rest.forEach((v, i) => param.exponentialRampToValueAtTime(v, t + (dur * (i + 1)) / rest.length));
}

function distortion(ctx, amount) {
  const shaper = ctx.createWaveShaper();
  shaper.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * amount));
  return shaper;
}

/**
 * Gli strumenti con cui sono fatti tutti i suoni. Opzioni comuni:
 * at, dur, attack, hold: tempi in secondi. vol: volume.
 * filters: [{ type, f, q, gain }], in parallelo: con più bande si imita una voce.
 * shake: [volte al secondo, profondità], tremolio del volume. drive: distorsione.
 */
function instruments(ctx, out, start) {
  const shape = (source, t, { dur, vol = 0.3, attack = 0.005, hold = 0, filters, shake, drive }) => {
    let node = source;
    const through = (next) => { node.connect(next); node = next; };
    if (drive) through(distortion(ctx, drive));
    if (filters) {
      const mix = ctx.createGain();
      filters.forEach(({ type = 'bandpass', f, q = 1, gain = 1 }) => {
        const filter = ctx.createBiquadFilter();
        const level = ctx.createGain();
        filter.type = type;
        filter.Q.value = q;
        level.gain.value = gain;
        follow(filter.frequency, f, t, dur);
        node.connect(filter).connect(level).connect(mix);
      });
      node = mix;
    }
    if (shake) {
      const [rate, depth] = shake;
      const lfo = ctx.createOscillator();
      const amount = ctx.createGain();
      const wobble = ctx.createGain();
      lfo.frequency.value = rate;
      amount.gain.value = depth / 2;
      wobble.gain.value = 1 - depth / 2;
      lfo.connect(amount).connect(wobble.gain);
      lfo.start(t);
      lfo.stop(t + dur);
      through(wobble);
    }
    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(0.0001, t);
    envelope.gain.exponentialRampToValueAtTime(vol, t + attack);
    envelope.gain.setValueAtTime(vol, t + attack + hold);
    envelope.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    through(envelope);
    node.connect(out);
  };

  // Nota: `f` in Hz. vibrato: [volte al secondo, ampiezza in centesimi di semitono]
  const tone = (f, { at = 0, dur = 0.2, type = 'sine', vibrato, ...rest }) => {
    const t = start + at;
    const osc = ctx.createOscillator();
    osc.type = type;
    follow(osc.frequency, f, t, dur);
    if (vibrato) {
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.value = vibrato[0];
      depth.gain.value = vibrato[1];
      lfo.connect(depth).connect(osc.detune);
      lfo.start(t);
      lfo.stop(t + dur);
    }
    shape(osc, t, { dur, ...rest });
    osc.start(t);
    osc.stop(t + dur + 0.02);
  };

  const noise = ({ at = 0, dur = 0.2, ...rest }) => {
    const t = start + at;
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer(ctx);
    source.loop = true;
    shape(source, t, { dur, ...rest });
    source.start(t, Math.random() * (NOISE_SECONDS - 1));
    source.stop(t + dur + 0.02);
  };

  // Le parti non armoniche danno il suono del metallo
  const bell = (f, { at = 0, dur = 0.8, vol = 0.2, parts = [1, 2.76, 5.4] }) =>
    parts.forEach((part, i) => tone(f * part, { at, dur: dur / (i * 0.7 + 1), vol: vol / (i + 1) }));
  // Ottone: [nota, inizio, durata]
  const brass = (notes, vol = 0.16) => notes.forEach(([f, at, dur]) => {
    tone(f, { at, dur, vol, type: 'sawtooth', attack: 0.02, hold: dur * 0.55, filters: [{ type: 'lowpass', f: [900, 2600, 1500] }] });
    tone(f * 1.004, { at, dur, vol: vol / 2, type: 'square', attack: 0.02, hold: dur * 0.55, filters: [{ type: 'lowpass', f: 1400 }] });
  });
  return { tone, noise, bell, brass };
}

const NOTE = { G3: 196, C4: 262, E4: 330, G4: 392, C5: 523, E5: 659, G5: 784, C6: 1047, E6: 1319, G6: 1568 };
const times = (n, run) => Array.from({ length: n }, (_, i) => run(i));

const clack = ({ tone, noise }, at, vol, pitch = 1) => {
  noise({ at, dur: 0.035, vol, attack: 0.001, filters: [{ f: 2600 * pitch, q: 2 }] });
  tone([950 * pitch, 520 * pitch], { at, dur: 0.045, vol: vol * 0.7, type: 'triangle', attack: 0.001 });
};
const thump = ({ tone, noise }, at, vol) => {
  tone([130, 42], { at, dur: 0.28, vol, attack: 0.002 });
  noise({ at, dur: 0.12, vol: vol * 0.5, attack: 0.001, filters: [{ type: 'lowpass', f: [900, 120] }] });
};
const snort = ({ tone, noise }, at, dur, pitch, vol = 0.5) => {
  const filters = [{ f: [420, 760, 380], q: 4 }, { f: [1150, 1700, 1000], q: 5, gain: 0.7 }];
  tone([pitch, pitch * 1.7, pitch * 0.9], { at, dur, vol, type: 'sawtooth', attack: 0.02, hold: dur * 0.4, shake: [34, 0.8], drive: 3, filters });
  noise({ at, dur, vol: vol * 0.45, attack: 0.02, hold: dur * 0.3, shake: [34, 0.9], filters });
};

const RECIPES = {
  // Comuni
  dice: (s) => {
    let at = 0;
    times(9, (i) => { clack(s, at, 0.5 - i * 0.03, 0.8 + Math.random() * 0.5); at += 0.035 + i * 0.011 + Math.random() * 0.015; });
    clack(s, at + 0.05, 0.5, 0.75);
  },
  tap: ({ tone }) => tone([520, 780], { dur: 0.06, vol: 0.22, type: 'triangle', attack: 0.002 }),
  turn: ({ bell }) => { bell(NOTE.G5, { dur: 0.5, vol: 0.22, parts: [1, 2, 3] }); bell(NOTE.C6 * 1.122, { at: 0.13, dur: 0.8, vol: 0.24, parts: [1, 2, 3] }); },
  drink: ({ tone, bell }) => {
    times(4, (i) => tone([170 + i * 18, 430 + i * 35], { at: i * 0.17, dur: 0.13, vol: 0.5, attack: 0.02 }));
    [2350, 3120].forEach((f, i) => bell(f, { at: 0.78 + i * 0.02, dur: 0.7, vol: 0.14, parts: [1, 1.52, 2.4] }));
  },
  drip: ({ tone }) => {
    times(3, (i) => tone([520, 1250], { at: i * 0.16, dur: 0.07, vol: 0.4 / (i * 2 + 1), attack: 0.004 }));
    tone([330, 311], { at: 0.6, dur: 0.8, vol: 0.2, type: 'triangle', attack: 0.05, vibrato: [5, 25] });
  },
  win: (s) => {
    s.brass([[NOTE.G4, 0, 0.13], [NOTE.C5, 0.14, 0.13], [NOTE.E5, 0.28, 0.13], [NOTE.G5, 0.42, 0.26], [NOTE.E5, 0.7, 0.13], [NOTE.G5, 0.84, 0.75]]);
    s.brass([[NOTE.C5, 0.84, 0.75], [NOTE.E5, 0.84, 0.75]], 0.09);
    times(8, (i) => s.bell(NOTE.C6 * (1 + (i % 3) * 0.25), { at: 0.9 + i * 0.07, dur: 0.3, vol: 0.05, parts: [1, 2] }));
  },

  // Signor Maiale
  start: ({ brass }) => {
    const { G4, C5, E5, G5 } = NOTE;
    brass([G4, C5, E5, G5, G5, G5, E5, E5, E5, C5, E5, C5, G4].map((f, i) => [f, [0, 0.13, 0.26, 0.39, 0.6, 0.72, 0.84, 1.05, 1.17, 1.29, 1.42, 1.55, 1.68][i], i === 12 ? 0.6 : 0.13]));
  },
  gallop: ({ tone, noise }) => times(3, (i) => [0, 0.09, 0.18].forEach((beat, j) => {
    const at = i * 0.32 + beat;
    tone([210 - j * 25, 80], { at, dur: 0.07, vol: 0.45, attack: 0.002 });
    noise({ at, dur: 0.05, vol: 0.3, attack: 0.001, filters: [{ f: 700 + j * 150, q: 1.5 }] });
  })),
  finish: ({ bell, noise }) => {
    times(7, (i) => bell(2100, { at: i * 0.09, dur: 0.35, vol: 0.13, parts: [1, 1.48, 2.3] }));
    noise({ at: 0.1, dur: 1.7, vol: 0.32, attack: 0.4, hold: 0.4, shake: [11, 0.35], filters: [{ f: [700, 1300, 900], q: 1 }, { f: 2400, q: 2, gain: 0.4 }] });
  },
  oink: (s) => { snort(s, 0, 0.2, 125); snort(s, 0.27, 0.3, 150); },
  squeal: ({ tone, noise }) => {
    const filters = [{ f: [1300, 2300, 1500], q: 2 }, { f: 3400, q: 3, gain: 0.6 }];
    tone([700, 1750, 1500, 1900, 600], { dur: 0.75, vol: 0.42, type: 'sawtooth', attack: 0.02, hold: 0.4, vibrato: [17, 130], drive: 2, filters });
    noise({ dur: 0.7, vol: 0.12, attack: 0.03, hold: 0.3, filters });
  },
  fart: ({ tone, noise }) => {
    tone([115, 78, 96, 62, 70, 48], { dur: 0.85, vol: 0.6, type: 'sawtooth', attack: 0.01, hold: 0.45, vibrato: [23, 160], shake: [31, 0.7], drive: 3, filters: [{ type: 'lowpass', f: [700, 420, 520, 300], q: 3 }] });
    noise({ dur: 0.7, vol: 0.1, attack: 0.02, hold: 0.2, shake: [31, 0.9], filters: [{ f: 600, q: 2 }] });
  },
  explosion: ({ tone, noise }) => {
    noise({ dur: 2.2, vol: 0.9, attack: 0.003, hold: 0.35, drive: 3, filters: [{ type: 'lowpass', f: [6000, 900, 260, 120] }] });
    tone([150, 30], { dur: 1.3, vol: 0.8, attack: 0.002, hold: 0.15 });
    times(6, () => noise({ at: 0.25 + Math.random() * 0.8, dur: 0.05, vol: 0.12, attack: 0.001, filters: [{ f: 1800, q: 2 }] }));
  },
  shot: ({ tone, noise }) => {
    noise({ dur: 0.07, vol: 0.9, attack: 0.001, filters: [{ type: 'highpass', f: 900 }] });
    noise({ dur: 0.9, vol: 0.5, attack: 0.001, hold: 0.06, filters: [{ type: 'lowpass', f: [4000, 700, 250] }] });
    tone([230, 45], { dur: 0.16, vol: 0.8, attack: 0.001 });
  },
  bolt: ({ noise }) => {
    times(7, (i) => noise({ at: i * 0.03 + Math.random() * 0.015, dur: 0.03 + Math.random() * 0.04, vol: 0.45, attack: 0.001, filters: [{ type: 'highpass', f: 1500 + Math.random() * 1500 }] }));
    noise({ at: 0.18, dur: 2.2, vol: 1, attack: 0.03, hold: 0.7, shake: [9, 0.6], drive: 2, filters: [{ type: 'lowpass', f: [1500, 420, 160] }] });
  },
  ufo: ({ tone }) => {
    tone([420, 620, 980, 1500], { dur: 1.5, vol: 0.28, attack: 0.1, hold: 0.8, vibrato: [8, 260] });
    tone([210, 310, 490, 750], { dur: 1.5, vol: 0.14, type: 'triangle', attack: 0.1, hold: 0.8, vibrato: [8, 260] });
  },
  roar: ({ tone, noise }) => {
    const filters = [{ f: [280, 620, 300], q: 2 }, { f: [900, 1500, 800], q: 3, gain: 0.6 }, { type: 'lowpass', f: 180, gain: 0.7 }];
    tone([85, 150, 120, 55], { dur: 1.5, vol: 0.55, type: 'sawtooth', attack: 0.1, hold: 0.6, shake: [26, 0.6], drive: 4, filters });
    noise({ dur: 1.5, vol: 0.4, attack: 0.12, hold: 0.5, shake: [26, 0.7], filters });
  },
  fall: (s) => {
    s.tone([1700, 380], { dur: 0.65, vol: 0.2, attack: 0.03, hold: 0.5 });
    thump(s, 0.68, 0.9);
    s.bell(310, { at: 0.68, dur: 0.6, vol: 0.12, parts: [1, 1.7, 2.9] });
  },

  // Catastrofi
  siren: ({ tone }) => tone([380, 880, 380, 880, 360], { dur: 2.3, vol: 0.32, type: 'sawtooth', attack: 0.15, hold: 1.8, filters: [{ type: 'lowpass', f: 1500 }] }),
  howl: ({ tone }) => [[0, 1, 0.3], [0.45, 1.26, 0.16], [0.8, 0.8, 0.13]].forEach(([at, pitch, vol]) => {
    const f = [290, 540, 610, 600, 580, 330].map((n) => n * pitch);
    tone(f, { at, dur: 1.9, vol, attack: 0.25, hold: 1, vibrato: [5, 28] });
    tone(f.map((n) => n * 2), { at, dur: 1.9, vol: vol / 5, attack: 0.3, hold: 0.9, vibrato: [5, 28] });
  }),
  wind: ({ noise }) => {
    noise({ dur: 2.8, vol: 0.7, attack: 0.6, hold: 1.1, filters: [{ f: [260, 900, 420, 1250, 300], q: 5 }] });
    noise({ dur: 2.8, vol: 0.35, attack: 0.6, hold: 1.1, filters: [{ type: 'lowpass', f: 300 }] });
  },
  wave: ({ noise }) => {
    noise({ dur: 2.7, vol: 0.65, attack: 1.1, hold: 0.15, filters: [{ type: 'lowpass', f: [200, 1200, 4500, 1500, 300] }] });
    noise({ at: 1.1, dur: 1.5, vol: 0.18, attack: 0.08, filters: [{ type: 'highpass', f: 3500 }] });
  },
  zombie: ({ tone, noise }) => {
    const filters = [{ f: [320, 700, 640, 300], q: 4 }, { f: [850, 1150, 1000, 700], q: 5, gain: 0.6 }];
    tone([82, 105, 92, 64], { dur: 2, vol: 0.6, type: 'sawtooth', attack: 0.25, hold: 0.9, vibrato: [4, 90], shake: [19, 0.45], drive: 2, filters });
    noise({ dur: 2, vol: 0.18, attack: 0.3, hold: 0.8, filters });
  },
  // Il ticchettio accelera, il nastro si riavvolge e l'orologio batte tre colpi
  rewind: (s) => {
    let at = 0;
    for (let i = 0, gap = 0.2; at < 1.25; i++, gap *= 0.86) { clack(s, at, 0.4, i % 2 ? 0.95 : 1.35); at += Math.max(gap, 0.045); }
    const { C5, E5, G5, C6, E6, G6 } = NOTE;
    [G6, E6, C6, G5, E6, C6, G5, E5, C6, G5, E5, C5].forEach((f, i) => s.tone([f * 1.03, f], { at: 1.3 + i * 0.07, dur: 0.16, vol: 0.2, type: 'triangle', attack: 0.05 }));
    s.noise({ at: 1.25, dur: 0.95, vol: 0.3, attack: 0.5, filters: [{ f: [500, 3200, 700], q: 2 }] });
    [G5, E5, C5].forEach((f, i) => s.bell(f, { at: 2.2 + i * 0.4, dur: 0.9, vol: 0.24 }));
  },

  // Gli altri eventi della corsa
  slot: (s) => {
    let at = 0;
    while (at < 1.05) { clack(s, at, 0.2, 1.7); at += 0.055; }
    [0.6, 0.85, 1.1].forEach((stop, i) => { clack(s, stop, 0.5, 0.8); s.bell(NOTE.E5 * (1 + i * 0.25), { at: stop, dur: 0.3, vol: 0.12, parts: [1, 2] }); });
  },
  cough: ({ tone, noise }) => [[0, 0.5], [0.24, 0.4], [0.62, 0.55]].forEach(([at, vol]) => {
    const filters = [{ f: [700, 480], q: 2 }, { f: [1500, 1000], q: 3, gain: 0.6 }];
    noise({ at, dur: 0.17, vol, attack: 0.008, hold: 0.03, filters });
    tone([210, 120], { at, dur: 0.15, vol: vol * 0.6, type: 'sawtooth', attack: 0.008, shake: [40, 0.6], drive: 2, filters });
  }),

  // Gli altri giochi
  tick: (s) => clack(s, 0, 0.4, 1.25),
  // Signor Case: chiave, ganci, coperchio, luce. A tempo con OPEN_MS
  unlock: (s) => {
    [0, 0.09, 0.2].forEach((at, i) => clack(s, at, 0.25, 1.6 + i * 0.3));
    [0.4, 0.47].forEach((at) => { clack(s, at, 0.6, 0.7); s.bell(NOTE.G4 * 1.5, { at, dur: 0.18, vol: 0.1 }); });
    s.noise({ at: 0.52, dur: 0.75, vol: 0.35, attack: 0.3, filters: [{ f: [350, 2600], q: 1.5 }] });
    thump(s, 0.98, 0.35);
    [NOTE.G5, NOTE.C6].forEach((f, i) => s.bell(f, { at: 1 + i * 0.09, dur: 0.6, vol: 0.12, parts: [1, 2] }));
  },
  ding: ({ bell }) => bell(NOTE.E6, { dur: 1, vol: 0.24, parts: [1, 2, 3] }),
  trombone: ({ tone }) => [[233, 0, 0.3], [220, 0.34, 0.3], [208, 0.68, 0.3], [[196, 185], 1.02, 1]].forEach(([f, at, dur], i) =>
    tone(f, { at, dur, vol: 0.34, type: 'sawtooth', attack: 0.04, hold: dur * 0.6, vibrato: i === 3 ? [6, 55] : undefined, filters: [{ type: 'lowpass', f: [450, 1500, 500], q: 2 }] })),
  step: (s) => clack(s, 0, 0.45, 0.6),
  pop: ({ tone, noise }) => {
    tone([300, 1300], { dur: 0.07, vol: 0.5, attack: 0.002 });
    noise({ dur: 0.03, vol: 0.3, attack: 0.001, filters: [{ f: 1500 }] });
    tone([900, 180], { at: 0.12, dur: 0.4, vol: 0.22, type: 'triangle', attack: 0.01, hold: 0.15, vibrato: [14, 80] });
  },
  yahtzee: (s) => {
    const { C5, E5, G5, C6, E6, G6 } = NOTE;
    [C5, E5, G5, C6, E6, G6].forEach((f, i) => s.tone(f, { at: i * 0.075, dur: 0.22, vol: 0.18, type: 'square', filters: [{ type: 'lowpass', f: 3000 }] }));
    [C6, E6, G6].forEach((f) => s.tone(f, { at: 0.5, dur: 1, vol: 0.13, type: 'square', hold: 0.25, vibrato: [7, 20], filters: [{ type: 'lowpass', f: 3000 }] }));
    times(10, (i) => s.bell(2000 + Math.random() * 1800, { at: 0.5 + i * 0.07, dur: 0.25, vol: 0.05, parts: [1, 2] }));
  },
  psst: ({ noise }) => {
    noise({ dur: 0.03, vol: 0.4, attack: 0.001, filters: [{ f: 1200 }] });
    noise({ at: 0.04, dur: 0.38, vol: 0.4, attack: 0.03, hold: 0.24, filters: [{ f: 6500, q: 1.5 }] });
    noise({ at: 0.45, dur: 0.05, vol: 0.45, attack: 0.001, filters: [{ f: 4000, q: 1 }] });
  },
  gong: ({ tone, noise }) => {
    [1, 1.47, 1.98, 2.43, 3.11, 4.2].forEach((part, i) => tone(98 * part, { dur: 3 / (i * 0.3 + 1), vol: 0.34 / (i * 0.5 + 1), attack: 0.01 + i * 0.02, vibrato: [3 + i, 8] }));
    noise({ dur: 0.9, vol: 0.12, attack: 0.02, filters: [{ f: [500, 1600, 700], q: 1 }] });
  },
  yes: ({ bell }) => { bell(NOTE.E5, { dur: 0.35, vol: 0.24, parts: [1, 2, 3] }); bell(NOTE.C6, { at: 0.1, dur: 0.7, vol: 0.26, parts: [1, 2, 3] }); },
  no: ({ tone }) => [0, 0.2].forEach((at, i) => [139, 147].forEach((f) =>
    tone(f, { at, dur: i ? 0.42 : 0.15, vol: 0.2, type: 'sawtooth', hold: i ? 0.32 : 0.09, filters: [{ type: 'lowpass', f: 1300 }] }))),
};

// Correzioni di volume, misurate: senza, un'esplosione coprirebbe tutto e il vento non si sentirebbe
const LEVELS = {
  dice: 2.1, tap: 2.2, turn: 1.25, drink: 1.8, drip: 1.6, start: 1.4, gallop: 1.7, finish: 2.1, oink: 3.2, fart: 0.7, explosion: 0.42,
  shot: 0.5, ufo: 0.9, howl: 0.8, cough: 3.2, slot: 1.7, wind: 2.6, zombie: 2.6, step: 3, psst: 1.3, gong: 0.9, yes: 1.2, unlock: 1.6,
};

// Quanto vibra il telefono, in millesimi: gli altri suoni non vibrano
const VIBRATIONS = {
  tap: 20, turn: 200, ding: 60, unlock: 120, drink: 60, win: 300, yahtzee: 300, gong: 150, no: 100, pop: 50,
  squeal: 80, explosion: 350, shot: 120, bolt: 250, roar: 200, fall: 120, howl: 150, wind: 250, wave: 250, zombie: 200, siren: 150, rewind: 200, slot: 60, cough: 80,
};

export const SOUND_NAMES = Object.keys(RECIPES);

export function renderSound(name, ctx, out = ctx.destination, start = ctx.currentTime) {
  const level = ctx.createGain();
  level.gain.value = LEVELS[name] ?? 1;
  level.connect(out);
  RECIPES[name](instruments(ctx, level, start));
}

const SETTING = 'muted';
let muted = load(SETTING) === true;
export const isMuted = () => muted;
export function setMuted(value) {
  muted = value;
  save(SETTING, value);
}

const TOO_LATE_MS = 500; // un suono che non è riuscito a partire non serve più
let output = null; // si crea al primo suono: prima di un tocco i telefoni non lo permettono
const voices = new Map(); // l'ultimo di ogni suono: se si ripete, quello vecchio tace

function start(name) {
  const { ctx, limiter } = output;
  const now = ctx.currentTime + 0.02;
  const voice = ctx.createGain();
  voice.connect(limiter);
  voices.get(name)?.gain.setTargetAtTime(0, now, 0.015);
  voices.set(name, voice);
  renderSound(name, ctx, voice, now);
}

/** Suona e fa vibrare. Coi suoni spenti vibra soltanto. */
export function playSound(name, { silent = muted } = {}) {
  // Aprendo l'app su una partita già in corso nessuno ha ancora toccato niente
  if (navigator.userActivation?.hasBeenActive === false) return;
  if (VIBRATIONS[name]) vibrate(VIBRATIONS[name]);
  const Context = window.AudioContext ?? window.webkitAudioContext;
  if (silent || !Context) return;
  if (!output) {
    const ctx = new Context();
    // Più suoni insieme non devono gracchiare
    const limiter = ctx.createDynamicsCompressor();
    limiter.connect(ctx.destination);
    output = { ctx, limiter };
  }
  if (output.ctx.state === 'running') {
    start(name);
    return;
  }
  const asked = Date.now();
  output.ctx.resume().then(() => { if (Date.now() - asked < TOO_LATE_MS) start(name); }, () => {});
}
