import { memo } from 'react';
import { FOLDS, MAP_HEIGHT, MAP_WIDTH, SPIKES, TURNS, bodyShape, halfWidth, onBend, pointAt } from '../utils/dragonPath';

const range = (n) => Array.from({ length: n }, (_, i) => i);
// Numeri a caso ma sempre uguali: il disegno non cambia da un telefono all'altro
const noise = (i, seed) => { const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5; return x - Math.floor(x); };

const STARS = range(150).map((i) => ({ cx: noise(i, 2) * MAP_WIDTH, cy: noise(i, 3) * MAP_HEIGHT * 0.62, r: 0.6 + noise(i, 4) * 1.4 }));

// Cosa c'è nello spazio libero di fianco a ogni curva, dal basso: [emoji, dx, dy, grandezza]
const SCENERY = [
  [['🏠', -40, 34, 34], ['🏡', 18, 44, 38], ['🌲', 62, 36, 32]],
  [['🌲', -52, 26, 34], ['🌳', -8, 34, 38], ['🦉', 34, 4, 22]],
  [['🏰', 10, 22, 58]],
  [['🌲', -44, 26, 32], ['⛺', 4, 32, 30], ['🔥', 36, 38, 20]],
  [['🦇', -26, -8, 24], ['🦇', 26, 16, 18]],
  [['🐐', 6, 14, 26]],
  [['🦅', 8, 0, 34]],
  [['☁️', -22, 10, 46], ['☁️', 34, -14, 32]],
  [['☁️', 14, 14, 50]],
  [],
  [['🌙', 16, 0, 46]],
  [['⭐', -20, 10, 20], ['✨', 24, -10, 24]],
  [['☄️', 14, 0, 34]],
  [],
];

// Cime e colline, da quelle più lontane: [altezza da terra, colore, forma]
const LAND = [
  [1120, '#2b2f63', 'l45-70 40 45 55-95 60 100 45-55 50 60 65-80 V'],
  [860, '#27406b', 'l60-60 50 50 45-75 70 85 60-60 75 60 V'],
  [520, '#1c4a55', 'q60-60 130-10 t130-20 t110 20 V'],
  [270, '#17513f', 'q80-50 170-5 t190-15 V'],
  [110, '#123f2c', 'q90-34 180 0 t180-6 V'],
];

const LEG = 'M-14-8C-16 10-10 20-2 22h20c2-6-4-8-10-8 0-8 4-14 6-22z';
const WING = 'M0 30C-8-8 30-30 104-26 92-12 94 2 102 10 86 8 78 16 78 28 64 20 52 24 48 36 36 30 24 34 20 44z';

// Testa del drago, guarda a sinistra. Il collo si attacca in (100, 44)
function Head() {
  return (
    <g stroke="#052e16" strokeWidth="2.5" strokeLinejoin="round">
      <g className="drago-breath">
        <path d="M8 58C-8 50-22 58-34 50c4 10 0 14-6 18 14 0 12 8 6 14 18-2 34-8 44-18z" fill="#f97316" stroke="#7c2d12" />
        <path d="M8 60c-10-3-18 0-24-1 2 6 0 8-2 12 12 0 20-4 27-9z" fill="#fde047" stroke="none" />
      </g>
      <path d="M70 14C74-2 88-14 106-16 98-6 94 6 90 20zM54 14C56 2 64-6 76-10 72 0 72 8 70 16z" fill="#fef3c7" />
      <path d="M98 64C76 80 44 82 18 70l-4-10c26 4 50 2 72-10z" fill="#15803d" />
      <path d="M104 20C90 4 64 4 50 18 38 24 16 28 6 42c-2 8 2 14 12 15 22 2 46 4 88 12z" fill="#16a34a" />
      <path d="M22 57l4 9 5-8zM36 58l4 9 5-8zM50 59l4 8 5-7z" fill="#fff" strokeWidth="1.2" />
      <path d="M46 26c8-8 18-8 24-3-4 9-16 12-24 3z" fill="#fde047" />
      <path d="M58 20v12M42 21c8-7 20-10 30-4" fill="none" strokeWidth="4" />
      <circle cx="15" cy="42" r="3" fill="#052e16" />
      <path d="M78 30c8-2 14 0 18 4M76 42c8-2 14 0 20 3" fill="none" stroke="#86efac" strokeWidth="3" />
    </g>
  );
}

// Una zampa attaccata sotto al corpo, a s di strada dalla coda
function Leg({ s, flip, drink }) {
  const { x, y } = pointAt(s);
  return (
    <g transform={`translate(${x} ${y + halfWidth(s) + 6}) scale(${flip ? -1.35 : 1.35} 1.35)`}>
      <path d={LEG} fill="#15803d" stroke="#052e16" strokeWidth="2.5" />
      <path d="M16 22l6 4M9 22l5 5M2 22l4 5" stroke="#fef3c7" strokeWidth="3" strokeLinecap="round" />
      {drink && <text x="24" y="26" fontSize="30">{drink}</text>}
    </g>
  );
}

// Il braccio alzato vicino alla testa: brinda a chi sta per arrivare
function Arm({ drink }) {
  return (
    <g transform="translate(-6 9)" strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d="M268 200Q222 268 172 236" stroke="#052e16" strokeWidth="25" />
      <path d="M268 200Q222 268 172 236" stroke="#15803d" strokeWidth="19" />
      <g className="drago-cheers">
        <text x="142" y="222" fontSize="56" fill="#fff">{drink}</text>
        <path d="M157 222l15-4M157 232l17-3M160 242l15-2" stroke="#052e16" strokeWidth="11" />
        <path d="M157 222l15-4M157 232l17-3M160 242l15-2" stroke="#22b455" strokeWidth="6.5" />
      </g>
    </g>
  );
}

// Le ali si aprono verso sinistra, dove tra una curva e l'altra c'è spazio
function Wing({ s, fill }) {
  const { x, y } = pointAt(s);
  return (
    <g transform={`translate(${x} ${y - 46}) scale(-1.45 1.45)`}>
      <path d={WING} fill={fill} stroke="#052e16" strokeWidth="3" strokeLinejoin="round" />
      <path d="M4 26C22 2 50-14 98-23M10 32C32 14 54 6 76 26M16 38c10-8 20-10 32-4" fill="none" stroke="#22c55e" strokeOpacity=".45" strokeWidth="2.5" />
    </g>
  );
}

// Lo sfondo e il drago, senza caselle: non cambia mai
function DragonArt({ sober }) {
  const drink = sober ? '🥛' : '🍺';
  return (
    <g aria-hidden="true">
      <defs>
        <linearGradient id="drago-sky" x2="0" y2="1">
          <stop offset="0" stopColor="#0b1026" />
          <stop offset=".35" stopColor="#1e1b4b" />
          <stop offset=".62" stopColor="#3b2f6b" />
          <stop offset="1" stopColor="#1f5a5e" />
        </linearGradient>
      </defs>
      <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="url(#drago-sky)" />
      <g fill="#fff" opacity=".8">{STARS.map((star, i) => <circle key={i} {...star} />)}</g>
      {LAND.map(([up, fill, shape]) => <path key={up} d={`M0 ${MAP_HEIGHT - up}${shape}${MAP_HEIGHT}H0z`} fill={fill} />)}
      {SCENERY.map((items, k) => items.map(([emoji, dx, dy, size], i) => (
        <text key={`${k}-${i}`} x={(k % 2 ? 92 : 250) + dx} y={TURNS[k].y + dy} fontSize={size}>{emoji}</text>
      )))}
      <Wing s={onBend(8, 0.68)} fill="#14532d" />
      <Wing s={onBend(8, 0.42)} fill="#166534" />
      <path d={SPIKES} fill="#f59e0b" stroke="#78350f" strokeWidth="1.5" strokeLinejoin="round" />
      {[3, 10].map((bend) => [0.35, 0.65].map((t) => <Leg key={`${bend}-${t}`} s={onBend(bend, t)} flip={(bend % 2 === 0) === (t < 0.5)} drink={bend === 3 && t > 0.5 && drink} />))}
      <Arm drink={drink} />
      <path d="M194 2238L172 2224L176 2239L168 2252z" fill="#f59e0b" stroke="#052e16" strokeWidth="2.5" strokeLinejoin="round" />
      <path d={bodyShape(3)} fill="#052e16" />
      <path d={bodyShape(0)} fill="#16a34a" />
      <path d={bodyShape(-7)} fill="#22b455" />
      <path d={FOLDS} fill="none" stroke="#15803d" strokeWidth="3" strokeLinecap="round" />
      <g transform="translate(75 65) scale(1.3)"><Head /></g>
    </g>
  );
}

export default memo(DragonArt);
