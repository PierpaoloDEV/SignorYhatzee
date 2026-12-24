// Le skin dei maiali: disegni di profilo che guardano a destra. Tutte hanno lo stesso
// corpo, e aggiungono strati: back (dietro), wear (tagliato sul corpo), over (sopra al corpo),
// behindHead, eye, mouth, hat e front (davanti a tutto).
const K = '#3b1526'; // contorno
const P = { skin: '#f9a8c0', dark: '#ec7f9f', snout: '#f58aa8' };
const line = (width) => `stroke="${K}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"`;
const o = line(1.8);
const leg = (x, c, shoe) => `<path d="M${x} 52v11h6.5V52z" fill="${c}" ${o}/>${shoe ? `<path d="M${x - .6} 59.5h7.4l2.6 3.2v2H${x - .6}z" fill="${shoe}" ${o}/>` : `<path d="M${x} 60.5h6.5V64H${x}z" fill="${K}"/>`}`;
const BODY = 'M12 45c0-9 8-14 20-14 13 0 22 5 22 14s-8 13-21 13S12 54 12 45z';
const draw = (s) => {
  const c = { ...P, ...s.skin };
  const [near, far] = s.legs ? [s.legs, s.legs] : [c.skin, c.dark];
  return `<svg viewBox="-6 -6 92 74" xmlns="http://www.w3.org/2000/svg">
  <defs><clipPath id="b"><path d="${BODY}"/></clipPath></defs>
  ${s.back ?? ''}
  <path d="M13 43c-6 1-8-4-5-6s6 2 3 4-8 0-8-4" fill="none" stroke="${K}" stroke-width="4"/><path d="M13 43c-6 1-8-4-5-6s6 2 3 4-8 0-8-4" fill="none" stroke="${c.dark}" stroke-width="1.8"/>
  ${leg(22, far, s.shoes)}${leg(45, far, s.shoes)}
  <path d="${BODY}" fill="${c.skin}"/><g clip-path="url(#b)"><path d="M8 52c14 6 34 6 48-1v12H8z" fill="${c.dark}" opacity=".45"/>${s.wear ?? ''}</g><path d="${BODY}" fill="none" ${o}/>
  ${leg(15, near, s.shoes)}${leg(38, near, s.shoes)}
  ${s.over ?? ''}
  ${s.behindHead ?? ''}
  <path d="M58 19c1-5 5-8 8-8 1 4 0 8-3 11z" fill="${c.dark}" ${o}/>
  <circle cx="57" cy="32" r="14" fill="${c.skin}" ${o}/>
  <path d="M47 24c-3-5-3-10-1-13 5 1 9 5 9 10z" fill="${c.skin}" ${o}/><path d="M49 21c-1-3-1-5-.6-6.5 2 1 3.6 3 4 5z" fill="${c.dark}"/>
  <ellipse cx="70" cy="35" rx="5" ry="6" fill="${c.snout}" ${o}/><ellipse cx="69.5" cy="33.5" rx=".9" ry="1.5" fill="${K}"/><ellipse cx="72.3" cy="34" rx=".8" ry="1.4" fill="${K}"/>
  <circle cx="53" cy="37" r="3" fill="#fb7185" opacity=".5"/>
  ${s.mouth ?? `<path d="M60 41c2 2 4 2 6 1" fill="none" ${o}/>`}
  ${s.eye ?? `<circle cx="60" cy="28.5" r="3.2" fill="#fff" ${line(1.2)}/><circle cx="61" cy="28.7" r="1.6" fill="${K}"/>`}
  ${s.hat ?? ''}${s.front ?? ''}</svg>`;
};
const shut = `<path d="M57 29c1.5-2 4.5-2 6 0" fill="none" ${o}/>`;
const wear = (c) => `<path d="M8 28h50v32H8z" fill="${c}"/>`;
const link = (x, y, r) => `<rect x="${x - 5}" y="${y - 2.8}" width="10" height="5.6" rx="2.8" transform="rotate(${r} ${x} ${y})" fill="#dc2626" ${line(1.3)}/>`;

const DRAWINGS = [
  { id: 'poliziotto', name: 'Poliziotto', shoes: '#111827',
    wear: `${wear('#1d4ed8')}<path d="M8 51h50v4H8z" fill="#111827"/><path d="M27 50h7v6h-7z" fill="#fbbf24"/>`,
    behindHead: `<path d="M17 32v-4a7 7 0 0 1 14 0v3z" fill="#ef4444" ${o}/><path d="M24 21v10h7v-4a7 7 0 0 0-7-6z" fill="#3b82f6"/><path d="M17 32v-4a7 7 0 0 1 14 0v3z" fill="none" ${o}/><path d="M13 19l-4-3M24 15v-5M35 19l4-3" stroke="#fde047" stroke-width="2.2" stroke-linecap="round"/>`,
    over: `<path d="M30 36l1.7 3.5 3.9.5-2.8 2.7.7 3.9-3.5-1.9-3.5 1.9.7-3.9-2.8-2.7 3.9-.5z" fill="#fbbf24" ${line(1.2)}/>`,
    eye: `<path d="M52 25.5h17l-1.5 6c-1 2-4.5 2-5.5 0l-.6-2.5h-1.5l-.9 2.5c-1 2.3-5.5 2.3-6.5 0z" fill="#334155" ${o}/><path d="M55 27.5h3M64 27.5h2" stroke="#e2e8f0" stroke-width="1.5"/>`,
    mouth: `<path d="M56 40.5c2-3 7-3 10 0-2 2-8 2-10 0z" fill="#78350f" ${line(1.2)}/>`,
    hat: `<path d="M43 14C44 5 55 2 63 4c7 1 9 6 7 11z" fill="#1e40af" ${o}/><path d="M45 14h24v6H45z" fill="#111827" ${o}/><path d="M60 19c6-1 12 0 16 4-5 1-11 1-16-1z" fill="#111827" ${o}/><circle cx="60" cy="10.5" r="3.2" fill="#fbbf24" ${line(1.2)}/>` },
  { id: 'giurassico', name: 'Giurassico', shoes: '#4d7c0f',
    back: `<path d="M20 40C8 42 1 34-2 22c-5 14 2 32 20 34z" fill="#65a30d" ${o}/>`,
    wear: `${wear('#65a30d')}<path d="M8 50c14 5 34 5 48 0v12H8z" fill="#d9f99d"/><path d="M16 38h5M26 42h5M36 37h5M20 45h4" stroke="#3f6212" stroke-width="2.4" stroke-linecap="round"/>`,
    behindHead: `<path d="M13 37l1-8 6 4 2-8 7 5 4-8 6 6 3-7 5 8z" fill="#f97316" ${o}/>`,
    hat: `<path d="M41 40C36 13 46 1 59 2c13 0 19 8 18 17l-2.5 2-2.5-3-3 3.5-3-3.5-3 3.5-3-3.5-2.5 3.5c-3 8-2 15 2 21-6 5-14 2-18.5-2.5z" fill="#65a30d" ${o}/><path d="M57.5 21.5l2.5-3.5 3 3.5 3-3.5 3 3.5 3-3.5 2.5 3" fill="#fff" ${line(1.1)}/><circle cx="59" cy="10" r="3.6" fill="#fde047" ${line(1.2)}/><path d="M59.5 7.5v5" ${line(1.7)}/><circle cx="73" cy="11" r="1" fill="${K}"/><path d="M41 17l-6-4 1 7-4 3 7 2z" fill="#f97316" ${o}/>` },
  { id: 'alieno', name: 'Alieno', shoes: '#7c3aed', skin: { skin: '#a7f3a0', dark: '#5fcf6d', snout: '#5fcf6d' },
    wear: `${wear('#94a3b8')}<path d="M8 48h50v4H8z" fill="#7c3aed"/><path d="M18 28v32M44 28v32" stroke="#cbd5e1" stroke-width="3"/>`,
    over: `<circle cx="31" cy="41" r="5" fill="#22d3ee" ${o}/><path d="M28.5 39.5c1-1.5 2-2 3.5-2" stroke="#fff" stroke-width="1.3" fill="none" stroke-linecap="round"/>`,
    eye: `<ellipse cx="60.5" cy="28" rx="4.2" ry="6.2" transform="rotate(24 60.5 28)" fill="#0f172a" ${line(1)}/><ellipse cx="62" cy="25.5" rx="1.2" ry="1.9" fill="#fff"/><ellipse cx="50.5" cy="29" rx="3" ry="4.6" transform="rotate(-14 50.5 29)" fill="#0f172a"/><ellipse cx="51.3" cy="27" rx=".8" ry="1.3" fill="#fff"/>`,
    hat: `<path d="M53 18C52 10 49 7 45 4M62 18c0-8 2-11 6-14" fill="none" stroke="${K}" stroke-width="4" stroke-linecap="round"/><path d="M53 18C52 10 49 7 45 4M62 18c0-8 2-11 6-14" fill="none" stroke="#5fcf6d" stroke-width="1.7" stroke-linecap="round"/><circle cx="45" cy="2.5" r="3.5" fill="#e879f9" ${o}/><circle cx="68.5" cy="2.5" r="3.5" fill="#e879f9" ${o}/>` },
  { id: 'spiderpork', name: 'Spiderpork', shoes: '#dc2626', skin: { skin: '#dc2626', dark: '#1d4ed8', snout: '#f58aa8' },
    wear: `<path d="M8 48c14 5 34 5 48 0v12H8z" fill="#1d4ed8"/><path d="M34 30v20M24 30l-4 20M44 31l4 18M14 34l-5 14M8 38c14 5 34 5 50 0M8 45c14 5 34 5 50 0" stroke="${K}" stroke-width=".9" fill="none"/>`,
    over: `<ellipse cx="32" cy="42.5" rx="2.4" ry="3.3" fill="${K}"/><circle cx="32" cy="38.5" r="1.7" fill="${K}"/><path d="M31 40l-5-3-2 2M31 42h-6l-2 3M31 44l-4 3v3M33 40l5-3 2 2M33 42h6l2 3M33 44l4 3v3" fill="none" stroke="${K}" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>`,
    mouth: ' ',
    hat: `<path d="M65 32L44 25M65 32L50 19.5M65 32L58 18M65 32l1-10M65 32L43.5 34M65 32L48 42.5M65 32l-7 14M60 21.5c-3 3-4.5 7-3.5 13 .5 2 1.5 4 3 5.5M54 19c-4 5-6 10-4.5 17 .7 3 2 5 4 7.5" fill="none" stroke="${K}" stroke-width=".9"/><path d="M52.5 27c3-6 9-7.5 13.5-6 .5 8-4 12-9 11.5-2.5-.5-4-2.5-4.5-5.5z" fill="#fff" stroke="${K}" stroke-width="2.6" stroke-linejoin="round"/>`,
    front: `<path d="M44 62c10 2 22-2 34-14M66 55l2 4M71 51.5l3 3.5" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>` },
  { id: 'tastierista', name: "Anni '80",
    over: `<g transform="rotate(-9 32 46)"><rect x="13" y="40" width="38" height="12" rx="2" fill="#f472b6" ${o}/><rect x="16" y="43.5" width="32" height="8" fill="#fff"/>${[20, 24, 28, 32, 36, 40, 44].map((x) => `<path d="M${x} 43.5v8" stroke="${K}" stroke-width=".7"/><path d="M${x} 43.5v4.5" stroke="${K}" stroke-width="2"/>`).join('')}</g>`,
    eye: `<path d="M51 25h19l-1.5 6c-1 2-5 2-6 0l-.7-2.5h-1.6L59.5 31c-1 2.5-6 2.5-7 0z" fill="#0f172a" ${o}/><path d="M54 27l3 0M64 27l2.5 0" stroke="#f472b6" stroke-width="1.5"/>`,
    hat: `<path d="M46 31C41 12 66 6 68 21" fill="none" stroke="${K}" stroke-width="5.5"/><path d="M46 31C41 12 66 6 68 21" fill="none" stroke="#f472b6" stroke-width="2.8"/><rect x="43" y="26" width="7.5" height="12" rx="3.5" fill="#be185d" ${o}/>` },
  { id: 'velocista', name: 'Velocista', shoes: '#fde047',
    wear: `<path d="M18 26h30l2 34H18z" fill="#38bdf8"/><path d="M18 26h4v34h-4zM45 26h4v34h-4z" fill="#0369a1"/>`,
    over: `<rect x="25" y="37" width="16" height="12" rx="1" fill="#fff" ${line(1.2)}/><text x="33" y="46.6" font-size="10" font-weight="900" text-anchor="middle" fill="${K}" font-family="Arial">1</text>`,
    hat: `<path d="M44 25c7-5 18-6 25-1l.8 4.2c-8-4-18-4-26.5.8z" fill="#38bdf8" ${o}/><path d="M44 27l-8-3 1 5-4 2 11 .5z" fill="#38bdf8" ${o}/>`,
    front: `<path d="M50 45l3 8 5-7" fill="none" stroke="#dc2626" stroke-width="2.5"/><circle cx="53.5" cy="54" r="4.2" fill="#fbbf24" ${o}/>`,
    back: `<path d="M1 48h7M-1 54h9M2 60h6" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>` },
  { id: 'pittore', name: 'Pittore',
    wear: `${wear('#92400e')}<path d="M8 50h50v3H8z" fill="#fbbf24"/>`,
    over: `<path d="M20 44c0-6 8-8 15-6 6 2 6 9 1 10-3 0-3-2-5-1s0 4-4 4-7-3-7-7z" fill="#fde68a" ${o}/><circle cx="25" cy="42" r="1.9" fill="#ef4444"/><circle cx="30.5" cy="40.5" r="1.9" fill="#3b82f6"/><circle cx="36" cy="43" r="1.9" fill="#22c55e"/>`,
    mouth: `<path d="M50 40c4 2 10 0 15-1 2 6-1 15-7 22-1-3-2-3-3 0-5-6-8-13-5-21z" fill="#f1f5f9" ${o}/><path d="M56 45v8M60 45l-1 8" stroke="#94a3b8" stroke-width="1.2"/><path d="M59 40c3-3 6-2 8 0" fill="none" stroke="#f1f5f9" stroke-width="3"/>`,
    hat: `<path d="M41 21C39 9 54 4 65 8c8 3 7 11 3 13-8-3-18-3-27 0z" fill="#fbbf24" ${o}/><path d="M43 20.5c8-3 17-3 25 .2" fill="none" stroke="#92400e" stroke-width="2.6"/><path d="M53 7l-1-4" ${o}/>`,
    front: `<path d="M56 23l7-2" stroke="#e2e8f0" stroke-width="2.6" stroke-linecap="round"/>` },
  { id: 'cavaliere', name: 'Cavaliere', shoes: '#94a3b8',
    wear: `${wear('#cbd5e1')}<path d="M20 28v32M46 28v32" stroke="#64748b" stroke-width="1.5"/><path d="M8 51h50v10H8z" fill="#94a3b8"/>`,
    over: `<path d="M24 36h17v9c0 6-5 9-8.5 11-3.5-2-8.5-5-8.5-11z" fill="#4ade80" ${o}/><path d="M32.5 37v18M25 44h15" stroke="#fff" stroke-width="2.8"/>`,
    hat: `<path d="M48 13C40 0 26 6 25 17c6-5 12-3 20 3z" fill="#4ade80" ${o}/><path d="M42 40C39 20 47 11 57 11s15 7 15 14H57v6l3 11c-7 4-13 3-18-2z" fill="#cbd5e1" ${o}/><path d="M55 20h18v5H55z" fill="#94a3b8" ${o}/><circle cx="53" cy="22.5" r="2.2" fill="#fbbf24" ${line(1)}/><path d="M46 34h7M46 38h9" stroke="#64748b" stroke-width="1.3"/>`,
    front: `<path d="M30 60L79 46" stroke="${K}" stroke-width="4.6" stroke-linecap="round"/><path d="M30 60L73 47.7" stroke="#b45309" stroke-width="2.2"/><path d="M71 45l9-1-7 6z" fill="#e2e8f0" ${line(1.2)}/>` },
  { id: 'pugile', name: 'Pugile',
    wear: `<path d="M8 28h17l3 32H8z" fill="#fb923c"/><path d="M24 28l4 32" stroke="#fff" stroke-width="3"/>`,
    eye: `<path d="M55.5 27.5a4 4 0 0 0 8 0z" fill="#fff" ${line(1.2)}/><circle cx="60.5" cy="28.8" r="1.5" fill="${K}"/><path d="M54 24.5l10 3" ${line(2.6)}/>`,
    mouth: `<path d="M60 42c2-1.5 4-1.5 6-.5" fill="none" ${o}/><g transform="rotate(-25 53 37)"><rect x="48" y="35" width="10" height="4.4" rx="2" fill="#fde68a" ${line(1.1)}/></g>`,
    hat: `<path d="M43 25c1-9 8-13 15-13 6 0 11 3 12.5 9-9-2-19-1-27.5 4z" fill="#fb923c" ${o}/><path d="M44 24l-10-3 3 5-5 4 12-1z" fill="#fb923c" ${o}/><circle cx="52" cy="17.5" r="1.4" fill="#fff"/><circle cx="58" cy="15.5" r="1.4" fill="#fff"/><circle cx="64" cy="17.5" r="1.4" fill="#fff"/>`,
    front: `<path d="M35 56c0-5 12-5 14 0 3 0 4 4 1 6-2 5-14 5-15 0z" fill="#dc2626" ${o}/><path d="M35 55h9" stroke="#fff" stroke-width="2.6"/><path d="M49 51l13 1" stroke="${K}" stroke-width="8.5" stroke-linecap="round"/><path d="M49 51l13 1" stroke="${P.skin}" stroke-width="5"/><path d="M62 47c1-5 13-5 14 1 3 1 3 5 0 7-3 4-13 4-14-1z" fill="#dc2626" ${o}/><path d="M62.5 47.5v7" stroke="#fff" stroke-width="2.8"/>` },
  { id: 'hotdog', name: 'Hot dog',
    over: `<path d="M8 40c0-13 46-14 48-1l-2 6H10z" fill="#d97706" ${o}/><path d="M7 49c0-4 4-6 8-6h34c5 0 8 3 7 7-1 8-10 10-24 10S8 57 7 49z" fill="#f59e0b" ${o}/><path d="M8 41.5c6-4 42-4 48 0 1 5-1 7-4 7H12c-4 0-5-3-4-7z" fill="#dc2626" ${o}/><path d="M11 44.5l5-3 5 4 5-4 5 4 5-4 5 4 5-4 5 3" fill="none" stroke="#fde047" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>${[[16, 35], [24, 32.5], [33, 32], [41, 33.5]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.7" ry=".9" fill="#fef3c7"/>`).join('')}`,
    front: `${link(45.5, 42, 58)}${link(52, 47.3, 22)}${link(60.5, 47.3, -20)}`,
    hat: `<path d="M50 14l3-9h11l2 9c-5-2-11-2-16 0z" fill="#fff" ${o}/><path d="M50 14c5-2 11-2 16 0v-3c-5-1.6-10-1.6-15 0z" fill="#f87171" ${o}/>` },
  { id: 'mortadella', name: 'Mortadella', skin: { skin: '#f7a1ae', dark: '#e8798f' },
    wear: `${[[18, 38, 2.6], [27, 35, 1.9], [36, 41, 2.8], [23, 47, 2.3], [31, 52, 2], [45, 37, 2.2], [47, 47, 2.5], [16, 50, 1.7], [40, 52, 1.7]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffe4e6"/>`).join('')}${[[22, 41], [32, 46], [41, 35], [28, 41], [43, 43], [19, 45]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.9" ry="1.2" transform="rotate(30 ${x} ${y})" fill="#65a30d"/>`).join('')}`,
    eye: `<circle cx="60" cy="28.5" r="4.6" fill="#e0f2fe" stroke="#ca8a04" stroke-width="1.9"/><circle cx="61" cy="28.7" r="1.7" fill="${K}"/><path d="M58 33c-2 5-3 8-7 11" fill="none" stroke="#ca8a04" stroke-width="1.2"/>`,
    mouth: `<path d="M66 40c-4-2-6 1-9 0-1 3 3 5 6 3 3 2 7 1 8-2-2 1-3 0-5-1z" fill="#57231a" ${line(1)}/>`,
    hat: `<path d="M46 18C45 5 67 3 68 16z" fill="#2dd4bf" ${o}/><path d="M46.5 16c7-3 14-4 21.5-2.5" stroke="#0f766e" stroke-width="3.2" fill="none"/><path d="M41 19c9-5 21-6 31-2" fill="none" stroke="${K}" stroke-width="5" stroke-linecap="round"/><path d="M41 19c9-5 21-6 31-2" fill="none" stroke="#2dd4bf" stroke-width="2" stroke-linecap="round"/>`,
    front: `<path d="M55 49l-8-4v9zM55 49l8-4v9z" fill="#2dd4bf" ${o}/><circle cx="55" cy="49" r="2.2" fill="#0f766e" ${line(1)}/>` },
  { id: 'tuba', name: 'Suonatore',
    wear: `<path d="M8 45h50v16H8z" fill="#65a30d"/><path d="M20 28v20M42 28v20" stroke="#65a30d" stroke-width="4"/><path d="M8 45h50" stroke="#bef264" stroke-width="2.5"/>`,
    behindHead: `<path d="M24 42c-8-4-9-13-5-20" fill="none" stroke="${K}" stroke-width="9"/><path d="M24 42c-8-4-9-13-5-20" fill="none" stroke="#fbbf24" stroke-width="5.5"/><path d="M5 9c10 5 22 5 32 0-1 9-7 15-13 17h-6C12 24 6 18 5 9z" fill="#fbbf24" ${o}/><ellipse cx="21" cy="9.5" rx="16" ry="4" fill="#b45309" ${o}/>`,
    hat: `<path d="M46 17l5-12c4-2 9-1 12 2l4 8c-7-2-14-1-21 2z" fill="#65a30d" ${o}/><path d="M46.5 16c7-3 14-4 20-2.5" fill="none" stroke="#bef264" stroke-width="3"/><path d="M41 20c9-5 21-6 31-2" fill="none" stroke="${K}" stroke-width="5" stroke-linecap="round"/><path d="M41 20c9-5 21-6 31-2" fill="none" stroke="#65a30d" stroke-width="2" stroke-linecap="round"/><path d="M50 13C44 9 43 3 45-1c5 2 8 8 7 13z" fill="#f8fafc" ${line(1.3)}/>`,
    front: `<ellipse cx="33" cy="46" rx="12" ry="8.5" fill="none" stroke="${K}" stroke-width="7"/><ellipse cx="33" cy="46" rx="12" ry="8.5" fill="none" stroke="#fbbf24" stroke-width="3.8"/><path d="M44 49c8 3 15 1 21-5" fill="none" stroke="${K}" stroke-width="5.5" stroke-linecap="round"/><path d="M44 49c8 3 15 1 21-5" fill="none" stroke="#fbbf24" stroke-width="2.6" stroke-linecap="round"/><path d="M29 42v8M33 41.5v9M37 42v8" stroke="${K}" stroke-width="3.4" stroke-linecap="round"/><path d="M29 42v8M33 41.5v9M37 42v8" stroke="#fef3c7" stroke-width="1.5" stroke-linecap="round"/>` },
  { id: 'natale', name: 'Natalizio', shoes: '#1f2937',
    wear: `${wear('#dc2626')}<path d="M8 47h50v4H8z" fill="#1f2937"/><path d="M28 46h8v6h-8z" fill="#fbbf24"/>`,
    behindHead: `<path d="M3 44C-1 28 10 20 20 22c10 1 13 12 8 20z" fill="#92400e" ${o}/><path d="M15 23l3-6 6 6" fill="#92400e" ${o}/><path d="M14 23.5l11 1" stroke="#fbbf24" stroke-width="2.6"/>`,
    mouth: `<path d="M48 38c5 3 12 2 17 0 2 5-1 11-7 14-7 0-11-7-10-14z" fill="#fff" ${o}/>`,
    hat: `<path d="M46 18C46 6 58 1 68 17z" fill="#dc2626" ${o}/><path d="M50 8c-7-4-13 0-15 8l5 2c1-4 4-5 7-4z" fill="#dc2626" ${o}/><circle cx="37" cy="19" r="3.8" fill="#fff" ${o}/><rect x="43" y="15" width="28" height="6" rx="3" fill="#fff" ${o}/>` },
  { id: 'ninja', name: 'Ninja',
    wear: `${wear('#475569')}<path d="M8 47h50v4H8z" fill="#dc2626"/>`, shoes: '#475569',
    behindHead: `<path d="M44 40L14 17" stroke="${K}" stroke-width="6" stroke-linecap="round"/><path d="M36 34L15 18" stroke="#e2e8f0" stroke-width="3"/><path d="M43 39l-10-7.6" stroke="#dc2626" stroke-width="3.6"/><path d="M36 27l-6 8" stroke="#fbbf24" stroke-width="3"/>`,
    hat: `<path d="M43 33C41 18 48 17 57 17s13 5 14 9H51l-1 7h14l2 9c-8 7-21 4-23-9z" fill="#475569" ${o}/><path d="M44 22c8-4 18-4 25 0" stroke="#dc2626" stroke-width="3.5" fill="none"/><path d="M44 22l-10-4 3 5-5 3 12-1z" fill="#dc2626" ${o}/>`,
    eye: `<path d="M56 28h8.5c0 4-7 5-8.5 0z" fill="#fff" ${line(1.2)}/><circle cx="61" cy="29.3" r="1.3" fill="${K}"/>`, mouth: ' ' },
  { id: 'pirata', name: 'Pirata',
    wear: `<path d="M8 28h50v32H8z" fill="#fff"/>${[14, 24, 34, 44, 54].map((x) => `<path d="M${x} 26v36" stroke="#dc2626" stroke-width="4.5"/>`).join('')}`,
    eye: `<path d="M44 23l25 4" ${o}/><path d="M55 25.5l10 1.5c0 7-9 8-10-1.5z" fill="#0f172a" ${o}/>`,
    hat: `<path d="M38 20C44 16 46 4 57 3c11 1 12 10 18 14-12-3-25-2-37 3z" fill="#1f2937" ${o}/><path d="M40 19c12-5 23-6 34-2.5" stroke="#fbbf24" stroke-width="1.8" fill="none"/><circle cx="57" cy="9" r="3" fill="#fff"/><path d="M52 14l10-2M52 12l10 2" stroke="#fff" stroke-width="1.5"/>`,
    front: `<path d="M64 60c8-2 12-9 11-17-3 6-7 10-13 13z" fill="#e2e8f0" ${o}/><path d="M59 54l7 8" stroke="#fbbf24" stroke-width="3" stroke-linecap="round"/>` },
  { id: 'astronauta', name: 'Astronauta', shoes: '#e2e8f0',
    wear: `${wear('#f1f5f9')}<path d="M8 50h50v10H8z" fill="#cbd5e1"/>`,
    behindHead: `<rect x="9" y="22" width="24" height="17" rx="4" fill="#94a3b8" ${o}/><path d="M13 28h16M13 32h16" stroke="#475569" stroke-width="1.6"/>`,
    over: `<rect x="22" y="40" width="15" height="9" rx="2" fill="#475569" ${o}/><circle cx="26" cy="44.5" r="1.6" fill="#ef4444"/><circle cx="30" cy="44.5" r="1.6" fill="#22c55e"/><circle cx="34" cy="44.5" r="1.6" fill="#fbbf24"/>`,
    front: `<circle cx="59" cy="29" r="20" fill="#bae6fd" opacity=".32"/><circle cx="59" cy="29" r="20" fill="none" stroke="${K}" stroke-width="4.6"/><circle cx="59" cy="29" r="20" fill="none" stroke="#f1f5f9" stroke-width="2.2"/><path d="M66 14c4 2 7 6 8 10" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round"/>` },
  { id: 'eroe', name: 'Super Porco', shoes: '#dc2626',
    wear: `${wear('#2563eb')}<path d="M8 50h50v10H8z" fill="#dc2626"/>`,
    behindHead: `<path d="M50 38C34 24 18 26 0 20c4 7 2 11 5 15-3 4 0 9 0 14 12 1 28-1 45-7z" fill="#dc2626" ${o}/><path d="M44 36C30 30 18 31 9 28M44 39c-12 2-24 4-34 4" fill="none" stroke="#991b1b" stroke-width="1.5"/>`,
    front: `<path d="M40 43h14l2.5 4-9.5 9-9.5-9z" fill="#fbbf24" ${o}/><text x="47" y="51.8" font-size="8.5" font-weight="900" text-anchor="middle" fill="#dc2626" font-family="Arial">P</text>`,
    eye: `<path d="M44 25c8-3 18-3 25 0v5c-3 4-8 4-10 1-4 2-11 1-15-1z" fill="#dc2626" ${o}/><ellipse cx="60.5" cy="28" rx="3" ry="2.3" fill="#fff"/><circle cx="61.3" cy="28" r="1.3" fill="${K}"/>` },
  { id: 'unicorno', name: 'Unicorno', skin: { skin: '#fdf2f8', dark: '#f5d0fe', snout: '#fbcfe8' }, shoes: '#fbbf24',
    behindHead: `<path d="M54 13c-10-2-15 4-14 10-5 3-5 9-2 12-3 4-1 9 3 10l12-9z" fill="#f472b6" ${o}/><path d="M50 14c-6 2-7 8-5 14-3 4-2 9 0 13" fill="none" stroke="#a78bfa" stroke-width="3.5"/><path d="M52 18c-3 3-4 8-2 14" fill="none" stroke="#38bdf8" stroke-width="3"/>`,
    eye: shut,
    hat: `<path d="M56 18l7-19 3.5 20z" fill="#fbbf24" ${o}/><path d="M58.5 13l7 1.5M60.5 7.5l5 1" stroke="${K}" stroke-width="1.2"/>`,
    over: `<path d="M26 39l1.8 3.8 4.2.5-3 2.9.8 4.2-3.8-2.1-3.8 2.1.8-4.2-3-2.9 4.2-.5z" fill="#f0abfc" ${line(1.2)}/><circle cx="39" cy="50" r="1.6" fill="#38bdf8"/><circle cx="38" cy="38" r="1.6" fill="#a78bfa"/>` },
  { id: 'vichingo', name: 'Vichingo',
    wear: `${wear('#78350f')}<path d="M8 50l4 6 4-6 4 6 4-6 4 6 4-6 4 6 4-6 4 6 4-6 4 6 4-6v14H8z" fill="#d6b48a"/>`,
    over: `<circle cx="29" cy="44" r="10" fill="#b91c1c" ${o}/><path d="M29 34v20M19 44h20" stroke="#fbbf24" stroke-width="2.5"/><circle cx="29" cy="44" r="3.2" fill="#cbd5e1" ${o}/>`,
    mouth: `<path d="M47 38c5 4 13 2 18 0 2 6-1 9-3 11l-3 9-4-8c-5-1-9-6-8-12z" fill="#ea580c" ${o}/><path d="M56 51h6" stroke="#fbbf24" stroke-width="2.4"/>`,
    hat: `<path d="M48 14C39 16 34 9 36-1c3 5 7 6 14 6zM67 13c8 1 12-6 10-14-3 5-6 6-11 6z" fill="#fef3c7" ${o}/><path d="M44 21C43 1 70-1 71 19z" fill="#94a3b8" ${o}/><path d="M43 18c9-3 20-4 29-1.5v5c-9-2-20-1-29 2z" fill="#fbbf24" ${o}/><path d="M60 19l1 8 3-.5-.5-8z" fill="#fbbf24" ${line(1.2)}/>` },
  { id: 'evaso', name: 'Evaso',
    back: `<path d="M18 60c-5 3-9 2-14 0" fill="none" stroke="${K}" stroke-width="4" stroke-dasharray="4 1.5"/><path d="M18 60c-5 3-9 2-14 0" fill="none" stroke="#94a3b8" stroke-width="1.6" stroke-dasharray="4 1.5"/><circle cx="1" cy="58" r="6" fill="#334155" ${o}/><path d="M-1.5 56a3 3 0 0 1 2.5-1.5" stroke="#e2e8f0" stroke-width="1.5" fill="none" stroke-linecap="round"/>`,
    wear: `${wear('#f8fafc')}${[12, 21, 30, 39, 48].map((x) => `<path d="M${x} 26c-2 12-2 22 0 36" stroke="#1f2937" stroke-width="4.5" fill="none"/>`).join('')}`,
    over: `<rect x="22" y="39" width="17" height="8" rx="1" fill="#fff" ${line(1.2)}/><path d="M25 41.5v3M28 41.5v3M31 41.5v3M34 41.5v3M36.5 41.5v3" stroke="${K}" stroke-width="1.3"/>`,
    eye: `<path d="M52 24c5-3 12-3 17 0v6c-3 3-8 3-10 1-2 1-5 1-7-1z" fill="#111827" ${o}/><ellipse cx="60.5" cy="27.5" rx="3" ry="2.3" fill="#fff"/><circle cx="59" cy="27.5" r="1.3" fill="${K}"/>`,
    hat: `<path d="M46 18c0-3 0-8 1-11 6-3 14-3 20 0l1 10c-7-2-15-2-22 1z" fill="#f8fafc" ${o}/><path d="M46.5 13c6-2.5 14-2.5 21-.5" stroke="#1f2937" stroke-width="3.6" fill="none"/>` },
  { id: 'mummia', name: 'Mummia', skin: { skin: '#f5efd8', dark: '#cfc49d', snout: '#f58aa8' },
    back: `<path d="M16 38C8 34 6 28-2 30c4 2 4 5 9 9z" fill="#f5efd8" ${o}/>`,
    wear: `<path d="M8 36l50 8M8 44l50 6M8 52l50 4M20 28L10 60M34 28l-9 34M50 28l-8 34" stroke="#a89b6c" stroke-width="1.3"/>`,
    eye: `<path d="M50 25l19-2 1 6-19 4z" fill="#1c1917" ${line(1.2)}/><circle cx="61" cy="27.5" r="2.6" fill="#fde047"/><circle cx="61.6" cy="27.5" r="1" fill="#dc2626"/>`,
    mouth: `<path d="M48 37l16 3M49 41l11 2" stroke="#a89b6c" stroke-width="1.3"/>`,
    hat: `<path d="M47 21l20-2M53 18.5l12 4" stroke="#a89b6c" stroke-width="1.3"/><path d="M46 16l12-3" stroke="${K}" stroke-width="5"/><path d="M46 16l12-3" stroke="#f5efd8" stroke-width="2.4"/>`,
    front: `<path d="M47 45c4 4 3 10 8 13l3-4c-4-2-3-7-6-10z" fill="#f5efd8" ${o}/>` },
  { id: 'robot', name: 'Robot', skin: { skin: '#cbd5e1', dark: '#94a3b8', snout: '#64748b' },
    wear: `<path d="M20 28v32M46 28v32" stroke="#64748b" stroke-width="1.5"/>${[[16, 38], [16, 50], [50, 38], [50, 50]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.2" fill="#475569"/>`).join('')}`,
    over: `<rect x="24" y="36" width="18" height="13" rx="2" fill="#0f172a" ${o}/><path d="M26 43h3l2-4 3 7 2-3h4" stroke="#22d3ee" stroke-width="1.5" fill="none" stroke-linejoin="round"/>`,
    behindHead: `<path d="M8 33l7-1-1-6" ${o} fill="none"/><path d="M17 33l3-8h6l3 6z" fill="#f59e0b" ${o}/>`,
    eye: `<rect x="50" y="24" width="19" height="8" rx="3" fill="#111827" ${o}/><path d="M59 28h7" stroke="#ef4444" stroke-width="3.2" stroke-linecap="round"/>`,
    mouth: `<path d="M55 40h9M57 38v4M60 38v4M63 38v4" stroke="${K}" stroke-width="1.3"/><circle cx="46" cy="34" r="2" fill="#64748b" ${line(1.1)}/>`,
    hat: `<path d="M57 18V7" ${line(2.6)}/><circle cx="57" cy="4.5" r="3.8" fill="#ef4444" ${o}/><path d="M49 1.5l-3-2M65 1.5l3-2" stroke="#fca5a5" stroke-width="1.8" stroke-linecap="round"/>` },
  { id: 'ape', name: 'Ape', legs: '#3f3f46',
    back: `<path d="M14 46l-13 5 14 4z" fill="#3f3f46" ${o}/>`,
    wear: `${wear('#fde047')}${[15, 27, 39, 51].map((x) => `<path d="M${x} 26c-2 12-2 22 0 36" stroke="#27272a" stroke-width="6" fill="none"/>`).join('')}`,
    over: `<path d="M34 34C28 18 14 6 7 12c-6 7 8 20 27 22zM36 34C36 20 28 5 21 6c-7 3 2 20 15 28z" fill="#dbeafe" opacity=".88" ${o}/>`,
    hat: `<path d="M53 18C52 10 49 6 44 5M62 18c0-8 2-12 7-13" fill="none" ${line(2.4)}/><circle cx="43.5" cy="5" r="3" fill="#fde047" ${o}/><circle cx="69.5" cy="5" r="3" fill="#fde047" ${o}/>` },
  { id: 'diavoletto', name: 'Diavoletto', skin: { skin: '#ef4444', dark: '#b91c1c', snout: '#f87171' },
    back: `<path d="M13 45C2 46-1 38 2 29" fill="none" stroke="${K}" stroke-width="4.6" stroke-linecap="round"/><path d="M13 45C2 46-1 38 2 29" fill="none" stroke="#b91c1c" stroke-width="2"/><path d="M-3 31L3 21l5 11z" fill="#b91c1c" ${o}/>`,
    behindHead: `<path d="M34 36C32 22 22 12 9 12c3 4 2 7 1 10 4-1 6 1 7 5 4-2 6 0 7 5 4-1 7 0 10 4z" fill="#7f1d1d" ${o}/>`,
    eye: `<path d="M55 27a4.2 4.2 0 0 0 9 1.5z" fill="#fde047" ${line(1.2)}/><circle cx="60.5" cy="29.2" r="1.3" fill="${K}"/><path d="M53.5 24.5l11.5 3.5" ${line(2.6)}/>`,
    mouth: `<path d="M55 40c4 3 8 3 11 0-1 5-9 6-11 0z" fill="#fff" ${line(1.2)}/><path d="M56 46l2 8 4-8z" fill="#1c1917" ${o}/>`,
    hat: `<path d="M51 19C46 14 45 7 48 1c2 6 6 9 10 16zM63 18c1-6 5-9 6-16 5 6 4 14-1 19z" fill="#fef3c7" ${o}/>`,
    front: `<path d="M71 66V48M65 42c0 8 12 8 12 0M71 40v9" fill="none" stroke="${K}" stroke-width="4.8" stroke-linecap="round"/><path d="M71 65V48M65 42c0 8 12 8 12 0M71 40v9" fill="none" stroke="#fbbf24" stroke-width="2.2" stroke-linecap="round"/>` },
  { id: 'bagnante', name: 'Al mare', shoes: '#06b6d4',
    back: `<path d="M8 47C1 46-1 38 3 34c-3 0-6-1-8-3 2-2 5-3 7-3 1-7 12-8 14-1 1 5-3 8-3 13z" fill="#fde047" ${o}/><path d="M3 34c-3 0-6-1-8-3 2-2 5-3 7-3z" fill="#f97316" ${o}/><circle cx="7" cy="27.5" r="1.5" fill="${K}"/>`,
    over: `<path d="M8 43c10 5 38 5 48 0 4 2 4 10 0 12-10 5-38 5-48 0-4-3-4-10 0-12z" fill="#fde047" ${o}/><path d="M11 47c10 4 32 4 42 0" stroke="#fef9c3" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
    eye: `<path d="M44 27l8 1" ${line(3)}/><rect x="51" y="22" width="18" height="12" rx="4.5" fill="#67e8f9" ${line(2.4)}/><circle cx="60" cy="28" r="2.7" fill="#fff"/><circle cx="61" cy="28" r="1.5" fill="${K}"/>`,
    mouth: `<path d="M63 41c-9 5-19 2-20-9V3" fill="none" stroke="${K}" stroke-width="5.5" stroke-linecap="round"/><path d="M63 41c-9 5-19 2-20-9V3" fill="none" stroke="#f97316" stroke-width="2.7" stroke-linecap="round"/>` },
  { id: 'nonnina', name: 'Nonnina', shoes: '#a78bfa',
    wear: `${wear('#a78bfa')}${[[15, 40], [25, 35], [33, 43], [22, 48], [43, 37], [42, 49], [32, 53]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.3" fill="#fff"/><circle cx="${x}" cy="${y}" r="1" fill="#f59e0b"/>`).join('')}`,
    over: `<path d="M30 33c8-4 18-3 25 3l-9 17c-3-8-9-14-16-20z" fill="#f1f5f9" ${o}/><path d="M36 34l10 13M43 33l6 10" stroke="#cbd5e1" stroke-width="1.3"/>`,
    eye: `<circle cx="60" cy="28.5" r="5" fill="#e0f2fe" stroke="${K}" stroke-width="1.7"/><circle cx="61" cy="29" r="1.7" fill="${K}"/><path d="M55 28l-9 1" ${line(1.5)}/>`,
    hat: `<circle cx="43" cy="9" r="6.5" fill="#e2e8f0" ${o}/><path d="M39 9c2-3 6-3 8 0" stroke="#94a3b8" stroke-width="1.3" fill="none"/><path d="M42 27C40 11 52 6 60 8c7 1 11 6 11 12-7-4-13-4-17-1-5 1-9 4-12 8z" fill="#e2e8f0" ${o}/><path d="M47 20c3-5 8-7 14-7" stroke="#94a3b8" stroke-width="1.3" fill="none"/>`,
    front: `<g transform="rotate(-38 65 56)"><rect x="53" y="54.5" width="24" height="3" rx="1.5" fill="#92400e" ${o}/><rect x="57" y="52" width="16" height="8" rx="3" fill="#d6a56a" ${o}/></g>` },
];

// skin: null è il maiale base, l'emoji di sempre
export const SKINS = [
  { id: null, name: 'Base' },
  ...DRAWINGS.map((s) => ({ id: s.id, name: s.name, image: `data:image/svg+xml,${encodeURIComponent(draw(s))}` })),
];

export const skinOf = (id) => SKINS.find((s) => s.id === id) ?? SKINS[0];
