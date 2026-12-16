// Shot plan for "The Kid Who Called the Main Office" - timed to voice.mp3 (86.78 s, 30 fps, 2603 frames).
// Word times from faster-whisper (work/words.json). Every reaction lands 0-3 frames before its word.
import { M, camFromKeys, idle, blinkAt, walk, q, clamp, lerp, lerp3, ramp } from './motion.js';
export const FPS = 30, TOTAL = 2603, DECK = 0;
const OX = 40, HX = 80, SX = 120;
const PH = [5.9, 1.42, -1.55];          // wall phone (science room), faces -x
const KEY = [5.86, 1.48, -1.48];        // MAIN OFFICE key on its face
const DPH = [OX + 0.05, 0.9, -1.05];    // desk phone (office)
const LCD = [OX + 0.09, 0.955, -1.16];  // desk phone screen

export const SHOTS = [
  { id: 'hook', a: 0, b: 124, light: 'room' },
  { id: 'class', a: 125, b: 295, light: 'room' },
  { id: 'phone', a: 296, b: 530, light: 'room' },
  { id: 'look', a: 531, b: 655, light: 'room' },
  { id: 'dont', a: 656, b: 730, light: 'room' },
  { id: 'press', a: 731, b: 880, light: 'room' },
  { id: 'office', a: 881, b: 1083, light: 'office' },
  { id: 'coffee', a: 1084, b: 1148, light: 'office' },
  { id: 'radio', a: 1149, b: 1325, light: 'office' },
  { id: 'trace', a: 1326, b: 1500, light: 'office' },
  { id: 'hall', a: 1501, b: 1660, light: 'room' },
  { id: 'door', a: 1661, b: 1745, light: 'room' },
  { id: 'walkin', a: 1746, b: 1870, light: 'tense' },
  { id: 'speech', a: 1871, b: 2054, light: 'tense' },
  { id: 'silence', a: 2055, b: 2160, light: 'tense' },
  { id: 'hand', a: 2161, b: 2265, light: 'tense' },
  { id: 'point', a: 2266, b: 2292, light: 'tense' },
  { id: 'jshock', a: 2293, b: 2310, light: 'tense' },
  { id: 'writeup', a: 2311, b: 2395, light: 'office' },
  { id: 'award', a: 2396, b: 2500, light: 'golden' },
  { id: 'end', a: 2501, b: 2602, light: 'golden' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

// ---------- lights (interior: a high "ceiling" key, warm fill; fog = wall colour, far) ----------
const base = { az: 125, el: 62, sky: '#fff4e2', ground: '#a8988a', hemi: 1.3, sun: '#fff1dc', sunI: 1.9, fog: '#e9e4d8', fogNear: 40, fogFar: 260,
  skyTop: '#3f80d4', skyHor: '#c3daf2', sat: 1.1, waterDeep: '#000', waterShal: '#000', glint: '#000', vig: 0.2, shadowExt: 7 };
export const LIGHTS = {
  room: { ...base },
  office: { ...base, az: 60, sky: '#f2f6ff', hemi: 1.25, sun: '#fff6e6', sunI: 1.8, sat: 1.08 },
  tense: { ...base, az: 160, el: 50, sky: '#dfe6f5', ground: '#7d7a86', hemi: 1.05, sun: '#f3f0ff', sunI: 1.6, sat: 1.0, vig: 0.34, gain: '#eef0ff' },
  golden: { ...base, az: 20, el: 24, sky: '#ffe2c0', ground: '#9a6c58', hemi: 1.2, sun: '#ffbe78', sunI: 2.3, sat: 1.14, gain: '#fff2e2', vig: 0.24 },
};
export const lightFor = (S, f) => ({ ...LIGHTS[S.light] });

// ---------- cameras ----------
const CAMS = {
  hook: [
    { f: 0, pos: [5.6, 1.48, -1.47], look: [5.9, 1.48, -1.47], fov: 40 },
    { f: 22, pos: [5.56, 1.48, -1.47], look: [5.9, 1.48, -1.47], fov: 38 },
    { f: 78, pos: [1.7, 1.3, -1.5], look: [5.6, 1.05, -1.5], fov: 42, ease: 'easeOut' },
    { f: 124, pos: [1.95, 1.3, -1.5], look: [5.6, 1.07, -1.5], fov: 40 },
  ],
  class: [
    { f: 125, pos: [-5.2, 2.3, 4.4], look: [1.2, 0.9, -2.4], fov: 52 },
    { f: 184, pos: [-4.4, 2.1, 3.8], look: [1.4, 0.95, -2.6], fov: 50 },
    { f: 214, pos: [1.7, 2.35, -2.5], look: [2.6, 2.72, -4.96], fov: 30 },
    { f: 295, pos: [1.85, 2.38, -2.9], look: [2.6, 2.72, -4.96], fov: 28 },
  ],
  phone: [
    { f: 296, pos: [1.8, 1.65, 1.2], look: [5.9, 1.2, -1.7], fov: 48 },
    { f: 360, pos: [3.9, 1.48, -1.25], look: [5.9, 1.4, -1.55], fov: 42 },
    { f: 392, pos: [4.05, 1.48, -1.3], look: [5.9, 1.42, -1.55], fov: 40 },
    { f: 440, pos: [5.1, 1.47, -1.5], look: [5.9, 1.45, -1.52], fov: 36 },
    { f: 486, pos: [5.6, 1.48, -1.47], look: [5.9, 1.48, -1.47], fov: 34, ease: 'back' },
    { f: 530, pos: [5.62, 1.48, -1.47], look: [5.9, 1.48, -1.47], fov: 32 },
  ],
  look: [
    { f: 531, pos: [1.9, 1.25, -1.5], look: [5.6, 1.05, -1.5], fov: 40 },
    { f: 655, pos: [2.25, 1.25, -1.5], look: [5.6, 1.07, -1.5], fov: 38 },
  ],
  dont: [
    { f: 656, pos: [2.9, 1.15, -0.85], look: [5.15, 1.0, -1.05], fov: 34 },
    { f: 730, pos: [3.1, 1.15, -0.86], look: [5.15, 1.02, -1.05], fov: 31, roll: -3 },
  ],
  press: [
    { f: 731, pos: [2.9, 1.3, -1.75], look: [5.6, 1.15, -1.75], fov: 40 },
    { f: 836, pos: [3.25, 1.32, -1.72], look: [5.6, 1.2, -1.72], fov: 37 },
    { f: 880, pos: [3.6, 1.34, -1.68], look: [5.6, 1.25, -1.68], fov: 34, roll: 4 },
  ],
  office: [
    { f: 881, pos: [OX - 3.6, 2.0, 3.9], look: [OX - 0.2, 0.95, -1.2], fov: 48 },
    { f: 925, pos: [OX - 3.2, 1.9, 3.5], look: [OX - 0.2, 0.95, -1.2], fov: 46 },
    { f: 962, pos: [OX - 0.55, 1.45, 0.55], look: [OX + 0.05, 0.95, -1.05], fov: 40, ease: 'easeOut' },
    { f: 1083, pos: [OX - 0.45, 1.42, 0.35], look: [OX + 0.05, 0.95, -1.05], fov: 37 },
  ],
  coffee: [
    { f: 1084, pos: [OX - 0.75, 1.5, 0.9], look: [OX - 0.45, 1.3, -2.0], fov: 36 },
    { f: 1148, pos: [OX - 0.7, 1.5, 0.6], look: [OX - 0.45, 1.3, -2.0], fov: 34 },
  ],
  radio: [
    { f: 1149, pos: [OX + 0.7, 1.55, 0.4], look: [OX + 1.85, 1.45, -1.7], fov: 40 },
    { f: 1200, pos: [OX + 0.85, 1.58, 0.1], look: [OX + 1.85, 1.55, -1.7], fov: 38 },
    { f: 1214, pos: [OX + 0.9, 1.6, 0.1], look: [OX + 1.85, 1.52, -1.7], fov: 40, ease: 'easeOut' },
    { f: 1325, pos: [OX + 0.95, 1.6, -0.05], look: [OX + 1.85, 1.52, -1.7], fov: 37, roll: 3 },
  ],
  trace: [
    { f: 1326, pos: [OX + 0.12, 1.42, -0.6], look: [LCD[0], LCD[1] - 0.04, LCD[2]], fov: 40 },
    { f: 1378, pos: [OX + 0.1, 1.3, -0.82], look: LCD, fov: 36 },
    { f: 1392, pos: [OX + 0.095, 1.2, -0.98], look: LCD, fov: 34, ease: 'back' },
    { f: 1500, pos: [OX + 0.093, 1.17, -1.02], look: LCD, fov: 31 },
  ],
  hall: [
    { f: 1501, pos: [HX - 0.6, 1.6, 7.5], look: [HX - 0.4, 1.4, -4], fov: 46 },
    { f: 1555, pos: [HX - 0.5, 1.55, 6.6], look: [HX - 0.2, 1.3, -4], fov: 46 },
    { f: 1660, pos: [HX - 0.2, 1.5, -4.2], look: [HX + 1.4, 1.2, -9.8], fov: 46, path: [[HX - 0.4, 1.55, 1.5]] },
  ],
  door: [
    { f: 1661, pos: [SX + 4.6, 2.1, 4.1], look: [SX - 3.2, 1.0, -1.8], fov: 50 },
    { f: 1745, pos: [SX + 4.2, 2.0, 3.7], look: [SX - 3.6, 1.05, -2.0], fov: 46 },
  ],
  walkin: [
    { f: 1746, pos: [SX - 2.0, 0.95, 0.5], look: [SX - 5.6, 1.45, -2.1], fov: 46 },
    { f: 1870, pos: [SX - 2.3, 0.95, 0.1], look: [SX - 4.8, 1.5, -2.5], fov: 42 },
  ],
  speech: [
    { f: 1871, pos: [SX - 2.7, 1.72, -1.0], look: [SX - 4.6, 1.62, -2.75], fov: 38 },
    { f: 1950, pos: [SX - 2.95, 1.72, -1.3], look: [SX - 4.6, 1.64, -2.75], fov: 35 },
    { f: 2018, pos: [SX - 3.4, 1.7, -1.85], look: [SX - 4.6, 1.66, -2.75], fov: 32, ease: 'easeOut' },
    { f: 2054, pos: [SX - 3.5, 1.7, -1.95], look: [SX - 4.6, 1.66, -2.75], fov: 30, roll: -4 },
  ],
  silence: [
    { f: 2055, pos: [SX - 4.6, 2.2, -4.2], look: [SX + 0.6, 0.85, 1.0], fov: 50 },
    { f: 2160, pos: [SX - 4.2, 2.1, -3.8], look: [SX + 0.6, 0.85, 1.0], fov: 46 },
  ],
  hand: [
    { f: 2161, pos: [SX + 3.7, 1.55, 0.5], look: [SX + 2.0, 1.3, 2.62], fov: 44 },
    { f: 2265, pos: [SX + 3.45, 1.5, 0.95], look: [SX + 2.0, 1.3, 2.62], fov: 39 },
  ],
  point: [
    { f: 2266, pos: [SX + 3.5, 1.4, 1.0], look: [SX + 2.0, 1.25, 2.62], fov: 40 },
    { f: 2292, pos: [SX + 3.4, 1.4, 1.15], look: [SX + 2.0, 1.25, 2.62], fov: 37 },
  ],
  jshock: [
    { f: 2293, pos: [SX - 0.1, 1.6, -3.1], look: [SX, 0.95, -1.18], fov: 34, roll: -4 },
    { f: 2310, pos: [SX - 0.05, 1.58, -2.85], look: [SX, 0.95, -1.18], fov: 30, roll: -5 },
  ],
  writeup: [
    { f: 2311, pos: [OX - 0.1, 1.4, 4.85], look: [OX - 0.1, 1.15, 1.0], fov: 46 },
    { f: 2395, pos: [OX - 0.1, 1.38, 4.5], look: [OX - 0.1, 1.15, 1.0], fov: 43 },
  ],
  award: [
    { f: 2396, pos: [SX - 1.0, 1.3, 0.6], look: [SX - 2.2, 1.1, -3.2], fov: 42 },
    { f: 2500, pos: [SX - 1.3, 1.3, -0.2], look: [SX - 2.2, 1.1, -3.2], fov: 38 },
  ],
  end: [
    { f: 2501, pos: [SX + 1.05, 1.25, 1.15], look: [SX - 0.6, 0.98, -1.75], fov: 46 },
    { f: 2602, pos: [SX + 0.8, 1.22, 0.6], look: [SX - 0.55, 0.98, -1.75], fov: 38, roll: 3 },
  ],
};
const KICKS = [{ f: 90, a: 0.03 }, { f: 773, a: 0.03 }, { f: 810, a: 0.03 }, { f: 993, a: 0.04 }, { f: 1019, a: 0.04 }, { f: 1061, a: 0.04 }, { f: 1074, a: 0.04 },
  { f: 1100, a: 0.03 }, { f: 1219, a: 0.03 }, { f: 1462, a: 0.04 }, { f: 1725, a: 0.04 }, { f: 1954, a: 0.03 }, { f: 2283, a: 0.04 }, { f: 2295, a: 0.05 }, { f: 2337, a: 0.04 }, { f: 2453, a: 0.03 }];
// spam: tiny kicks every 3 frames
for (let f = 838; f < 880; f += 3) KICKS.push({ f, a: 0.012 });
const CUTS_FLASH = [881, 1501, 1661, 2311, 2396];
export const camAt = (f) => {
  const S = shotAt(f), c = camFromKeys(CAMS[S.id], f, { kicks: KICKS });
  const fl = CUTS_FLASH.find((x) => f >= x && f < x + 6);
  c.flash = fl !== undefined ? (1 - (f - fl) / 6) * (fl === 881 ? 0.85 : 0.45) : 0;
  if (S.id === 'hall') { // start on the ringing bell, then lead Jayden down the hall (camera ahead of him, looking back)
    const w = walkJ(f), t = M.smooth(ramp(f, 1540, 1572));
    const follow = { pos: [HX + 0.35, 1.45, w.z - 3.3], look: [HX - 0.1, 1.05, w.z] };
    const cr = Math.max(0, f - 1501); c.pos = lerp3([HX + 0.7 - cr * 0.006, 1.7 - cr * 0.004, -5.4 + cr * 0.012], follow.pos, t); c.look = lerp3([HX - 1.9, 2.6 - cr * 0.002, -2.0], follow.look, t); c.fov = lerp(40, 44, t); c.roll = 0; }
  c.shadowAt = c.look;
  return c;
};

// ---------- lens ----------
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const S = shotAt(f), C = camAt(f);
  switch (S.id) {
    case 'hook': return { focus: f < 30 ? dist(C.pos, KEY) : dist(C.pos, [5.35, 1.3, -2.0]), cinf: lerp(14, 6, M.smooth(ramp(f, 26, 70))) };
    case 'class': return { focus: dist(C.pos, f < 190 ? [1.0, 1.0, -2.3] : [2.6, 2.72, -4.96]), cinf: f < 190 ? 0 : 12 };
    case 'phone': return { focus: dist(C.pos, f < 360 ? [5.9, 1.3, -1.8] : KEY), cinf: f < 360 ? 4 : 12 };
    case 'look': return { focus: dist(C.pos, [5.35, 1.3, -2.0]), cinf: 7 };
    case 'dont': return { focus: dist(C.pos, MARC_DOOR) , cinf: 12 };
    case 'press': return { focus: dist(C.pos, [5.4, 1.35, -1.8]), cinf: 10 };
    case 'office': return { focus: dist(C.pos, DPH), cinf: f < 930 ? 0 : 11 };
    case 'coffee': return { focus: dist(C.pos, [OX - 0.45, 1.45, -2.0]), cinf: 12 };
    case 'radio': return { focus: dist(C.pos, [OX + 1.85, 1.6, -1.7]), cinf: 12 };
    case 'trace': return { focus: dist(C.pos, LCD), cinf: 14 };
    case 'hall': return { focus: f < 1560 ? 4 : dist(C.pos, [HX, 1.2, walkJ(f).z]), cinf: f < 1560 ? 0 : 6 };
    case 'door': return { focus: dist(C.pos, [SX - 5.9, 1.2, -2.0]), cinf: 0 };
    case 'walkin': return { focus: dist(C.pos, [rickWalk(f)[0], 1.6, rickWalk(f)[2]]), cinf: 9 };
    case 'speech': return { focus: dist(C.pos, [SX - 4.6, 1.65, -2.75]), cinf: 13 };
    case 'silence': return { focus: 6, cinf: 0 };
    case 'hand': return { focus: dist(C.pos, [SX + 2.0, 1.1, 2.62]), cinf: 10 };
    case 'point': return { focus: dist(C.pos, [SX + 2.0, 1.0, 2.62]), cinf: 12 };
    case 'jshock': return { focus: dist(C.pos, [SX, 0.95, -1.18]), cinf: 13 };
    case 'writeup': return { focus: dist(C.pos, [OX - 0.4, 1.2, 2.3]), cinf: 7 };
    case 'award': return { focus: dist(C.pos, [SX - 2.2, 1.2, -3.2]), cinf: 10 };
    case 'end': return { focus: dist(C.pos, [SX, 1.0, -1.18]), cinf: 10 };
  }
  return { focus: 10, cinf: 0 };
};

// ---------- world state ----------
const PRESSES = [742, 773, 810];
const pressAt = (f) => { // 0..1 key travel
  let p = 0;
  for (const t of PRESSES) { const d = f - t; if (d >= 0 && d < 6) p = Math.max(p, 1 - Math.abs(d - 2) / 3); }
  if (f >= 836 && f <= 880) p = Math.max(p, (f % 3) < 2 ? 1 : 0.2);
  return clamp(p);
};
const callCount = (f) => f < 742 ? 0 : f < 773 ? 1 : f < 810 ? 2 : f < 836 ? 2 : Math.min(47, 2 + Math.floor((f - 836) * 45 / 40));
export const worldAt = (f) => {
  const S = shotAt(f), W = {};
  // wall phone
  if (S.id === 'hook') W.phone = { lcd: ['CALLING...', 'MAIN OFFICE'], lit: 1, press: f < 40 ? ((f % 4) < 2 ? 1 : 0.3) : 0 };
  else if (['class', 'phone', 'look', 'dont'].includes(S.id)) W.phone = { lcd: ['2:55 PM', 'ROOM 114'], lit: S.id === 'phone' && f > 478 ? 0.35 + 0.25 * Math.sin(f * 0.5) : 0, press: 0 };
  else { const n = callCount(f); W.phone = { lcd: n ? ['MAIN OFFICE', `CALLS: ${n}`] : ['2:55 PM', 'ROOM 114'], lit: n ? 1 : 0, press: q(pressAt(f), 1) }; }
  // desk phone in the office
  const ringing = f >= 940 && f < 1330;
  const n = Math.min(47, Math.max(1, Math.floor((f - 940) / 5)));
  W.desk = { lcd: f < 940 ? ['3:02 PM', 'OFFICE'] : f < 1330 ? ['INCOMING', `ROOM 114 x${n}`] : f < 1381 ? ['TRACING...', ''] : f < 1462 ? ['ROOM 114', ''] : ['ROOM 114', 'SCIENCE'], lit: ringing ? ((f % 6) < 3 ? 1 : 0.3) : f >= 1381 ? 1 : 0, press: 0 };
  W.deskRing = ringing ? 1 : 0;
  if (S.id === 'writeup') { W.desk = { lcd: ['3:20 PM', 'OFFICE'], lit: 0, press: 0 }; W.deskRing = 0; }
  W.bell = S.id === 'hall' && f >= 1518 && f < 1560 ? 1 : 0;
  W.door = S.id === 'door' ? M.back(ramp(f, 1716, 1732)) : ['walkin', 'speech', 'silence', 'hand', 'point', 'jshock'].includes(S.id) ? 1 : 0;
  return W;
};

// ---------- actors ----------
const SKID = 0.74, SADULT = 0.86;
const keyOf = (who, o) => who + JSON.stringify(o);
const kid = (who, o, pos, extra = {}) => ({ key: keyOf(who, o), draw: (p) => { T_.person(p, who, o); if (o.prop) T_.propAt(p, o.prop, o.pi ?? 1, o.pk ?? 1.3); }, x: pos[0], y: pos[1], z: pos[2], s: SKID, ...extra });
const adult = (who, o, pos, extra = {}) => ({ key: keyOf(who, o), draw: (p) => { T_.person(p, who, o); if (o.prop) T_.propAt(p, o.prop, o.pi ?? 1, o.pk ?? 1.2); }, x: pos[0], y: pos[1], z: pos[2], s: SADULT, ...extra });
const rick = (o, pos, extra = {}) => ({ key: keyOf('rick', o), draw: (p) => { T_.rickFront(p, o); if (o.prop) T_.propAt(p, o.prop, o.pi ?? 1, o.pk ?? 1.2); }, x: pos[0], y: pos[1], z: pos[2], s: SADULT, ...extra });
let T_ = null;
const life = (f, seed, o = {}) => { const i = idle(f, seed); return { seed, blink: blinkAt(f, seed), bob: q(i.bob, 3), tilt: q(i.tilt, 1), headTilt: q(i.headTilt, 1), ...o }; };
const talk = (f, a, b) => (f >= a && f <= b && (f % 6) < 3 ? 1 : 0);
const SIT = -0.3, SIT_LAB = -0.12;

const J_DOOR = [5.4, 0, -2.0], MARC_DOOR = [5.15, 0, -1.02];
const walkJ = (f) => { const w = walk(f, 1545, 1.5, 0.55); return { z: -2.4 - w.dist, phase: w.phase }; };
const rickWalk = (f) => { const t = M.smooth(ramp(f, 1758, 1840)); return [lerp(SX - 6.3, SX - 4.6, t), 0, lerp(-2.0, -2.75, t)]; };
// social studies seats (desk centres from world: x = SX-2+c*2, z = -1.6+r*1.9); kids sit just behind their desk
const seat = (c, r) => [SX - 2 + c * 2.0, SIT, -1.6 + r * 1.9 + 0.42];
const classKids = (f, o = {}) => [
  kid('kidA', life(f, 21, { expr: o.e || 'neutral' }), seat(0, 0)), kid('kidB', life(f, 22, { expr: o.e || 'smile' }), seat(2, 0)),
  kid('kidC', life(f, 23, { expr: o.e || 'neutral' }), seat(0, 1)), kid('kidD', life(f, 24, { expr: o.e || 'smile' }), seat(1, 1)),
  kid('kidA', life(f, 25, { expr: o.e || 'neutral', seed: 26 }), seat(2, 1)), kid('kidC', life(f, 27, { expr: o.e || 'whistle', seed: 28 }), seat(0, 2)),
  kid('kidB', life(f, 29, { expr: o.e || 'neutral', seed: 30 }), seat(1, 2)),
];

export const actorsAt = (f, T) => {
  T_ = T; const S = shotAt(f), out = [];
  const tint = S.light === 'golden' ? '#ffe6cc' : S.light === 'tense' ? '#eef0ff' : '#ffffff';
  const push = (a) => { a.tint = a.tint || tint; out.push(a); };
  switch (S.id) {
    case 'hook': case 'look': case 'press': {
      const spam = S.id === 'press' && f >= 836, pressing = S.id === 'hook' || (S.id === 'press' && f >= 740);
      const lift = q(pressAt(f) * 0.12, 2);
      const jE = S.id === 'hook' ? 'grin' : S.id === 'look' ? 'smile' : spam ? 'laugh' : 'grin';
      push(kid('jayden', life(f, 11, { expr: jE, R: pressing ? 'reach' : 'hang', lift, look: S.id === 'look' ? 1 : 0.6, facing: 1, tilt: spam ? q(3 * Math.sin(f * 1.3), 1) : 0 }), J_DOOR));
      const mE = S.id === 'press' ? (f >= 836 ? 'shock' : 'nervous') : S.id === 'look' ? (f >= 600 ? 'nervous' : 'neutral') : 'nervous';
      push(kid('marcus', life(f, 12, { expr: mE, look: S.id === 'look' && f >= 600 ? -1 : -0.6, facing: -1, L: S.id === 'press' && f >= 836 ? 'cheek' : 'hang', R: S.id === 'press' && f >= 836 ? 'cheek' : 'hang' }), MARC_DOOR));
      break;
    }
    case 'class': {
      push(adult('teacher', life(f, 31, { expr: 'neutral', R: f < 200 ? 'point' : 'hang', facing: 1, talk: 0 }), [-0.4, 0, -4.2]));
      push(kid('jayden', life(f, 11, { expr: 'smile', look: 0.6 }), [0.55, SIT_LAB, -2.3], { blob: false }));
      push(kid('marcus', life(f, 12, { expr: 'neutral', look: -0.4 }), [1.45, SIT_LAB, -2.3], { blob: false }));
      push(kid('kidA', life(f, 21, { expr: 'whistle' }), [-3.3, SIT_LAB, -2.3], { blob: false }));
      push(kid('kidB', life(f, 22, { expr: 'neutral' }), [-2.3, SIT_LAB, -2.3], { blob: false }));
      push(kid('kidC', life(f, 23, { expr: 'smile' }), [-3.3, SIT_LAB, 0.7], { blob: false }));
      push(kid('kidD', life(f, 24, { expr: 'neutral' }), [0.6, SIT_LAB, 0.7], { blob: false }));
      break;
    }
    case 'phone': break;
    case 'dont': {
      push(kid('marcus', life(f, 12, { expr: f >= 668 ? 'nervous' : 'shock', L: f >= 668 ? 'cheek' : 'hang', look: -1, facing: -1 }), MARC_DOOR));
      push(kid('jayden', life(f, 11, { expr: 'grin', look: 1, facing: 1 }), J_DOOR));
      break;
    }
    case 'office': case 'coffee': case 'radio': {
      const spill = S.id === 'coffee' ? M.easeOut(ramp(f, 1096, 1108)) : f > 1148 ? 1 : 0;
      const secE = S.id === 'office' ? (f > 990 ? 'shock' : f > 945 ? 'nervous' : 'smile') : 'shock';
      push(adult('sec', life(f, 41, { expr: secE, L: spill > 0.5 ? 'up' : 'hang', R: 'up', prop: spill > 0.5 ? null : 'mug', pi: 0, facing: 1 }), [OX - 0.45, 0, -2.05]));
      const grab = f >= 1160, shout = S.id === 'radio' && f >= 1205;
      const rE = S.id === 'office' ? (f > 990 ? 'shock' : 'neutral') : shout ? 'shout' : 'shock';
      push(rick(life(f, 5, { expr: rE, R: grab ? 'radio' : 'hang', L: shout ? 'up' : 'hang', prop: grab ? 'radio' : null, pk: 1.25, talk: shout ? talk(f, 1210, 1300) : 0, headTilt: shout ? q(4 * Math.sin(f * 0.6), 1) : 0 }), [OX + 1.85, 0, -1.7]));
      break;
    }
    case 'trace': break;
    case 'hall': {
      const w = walkJ(f);
      const turn = w.z < -8.9;
      push(kid('jayden', life(f, 11, { expr: 'whistle', step: f >= 1556 && !turn ? q(w.phase, 2) : 0, R: 'hip', facing: turn ? 1 : 0 }), [HX + (turn ? 0.6 : 0.1), 0, Math.max(-9.3, w.z)]));
      const w2 = walk(f, 1560, 1.3, 0.55);
      push(kid('marcus', life(f, 12, { expr: 'nervous', step: f >= 1575 ? q(w2.phase, 2) : 0 }), [HX - 0.6, 0, 0.2 - w2.dist]));
      push(kid('kidB', life(f, 22, { expr: 'smile', seed: 33 }), [HX - 1.1, 0, -13.5]));
      break;
    }
    case 'door': case 'walkin': case 'speech': case 'silence': case 'hand': case 'point': case 'jshock': {
      const tense = ['speech', 'silence', 'hand', 'point', 'jshock'].includes(S.id);
      const ks = classKids(f, { e: tense ? 'nervous' : null }); ks.forEach((k) => { k.blob = false; push(k); });
      // Jayden front-middle, Marcus back-right
      const jE = S.id === 'jshock' ? 'shock' : S.id === 'door' ? (f > 1722 ? 'shock' : 'whistle') : tense ? (S.id === 'point' ? 'nervous' : 'nervous') : 'nervous';
      push(kid('jayden', life(f, 11, { expr: jE, look: S.id === 'jshock' ? 1 : 0, tilt: S.id === 'jshock' ? q(2 * Math.sin(f * 2), 1) : 0 }), [SX, S.id === 'jshock' ? SIT + 0.16 : SIT, -1.6 + 0.42], { blob: false }));
      const up = S.id === 'hand' ? M.back(ramp(f, 2176, 2186)) : S.id === 'point' || S.id === 'jshock' ? 1 : 0;
      const mE = S.id === 'point' ? 'stern' : S.id === 'hand' ? (f > 2200 ? 'smile' : 'nervous') : tense ? 'nervous' : 'neutral';
      push(kid('marcus', life(f, 12, { expr: mE, L: up > 0.5 && S.id === 'hand' ? 'up' : S.id === 'point' && f >= 2280 ? 'point' : 'hang', look: S.id === 'point' ? -1 : 0, facing: S.id === 'point' ? -1 : 0 }), [SX + 2.0, lerp(SIT, 0, Math.min(1, up)), 2.2 + 0.42], { blob: false }));
      if (S.id !== 'door') {
        const p = S.id === 'walkin' ? rickWalk(f) : [SX - 4.6, 0, -2.75];
        const wk = S.id === 'walkin' && f < 1840 ? q(((f - 1758) / 22) % 1, 2) : 0;
        push(rick(life(f, 5, { expr: S.id === 'speech' ? (f > 2015 ? 'shout' : 'stern') : 'stern', R: 'hold', prop: 'clipboard', pk: 1.15, step: wk, talk: S.id === 'speech' ? talk(f, 1876, 2045) : 0, L: S.id === 'speech' && f > 2015 ? 'point' : 'hang' }), p));
      }
      break;
    }
    case 'writeup': {
      const slip = M.back(ramp(f, 2330, 2340));
      push(kid('jayden', life(f, 11, { expr: 'pained', R: slip > 0.3 ? 'belly' : 'hang', prop: slip > 0.3 ? 'slip' : null, pk: 1.3 * slip }), [OX - 0.5, 0, 2.3]));
      push(rick(life(f, 5, { expr: 'stern', L: 'hip' }), [OX + 0.5, 0, 1.95]));
      break;
    }
    case 'award': case 'end': {
      const aw = S.id === 'end' ? 1 : M.back(ramp(f, 2448, 2458));
      push(kid('marcus', life(f, 12, { expr: S.id === 'end' ? 'smile_closed' : aw > 0.3 ? 'grin' : 'smile', R: aw > 0.3 ? 'belly' : 'hang', prop: aw > 0.3 ? 'award' : null, pk: 1.3 * Math.min(1, aw), facing: S.id === 'end' ? 1 : 0 }), [SX - 2.2, 0, -3.2]));
      if (S.id === 'award') push(rick(life(f, 5, { expr: 'happy', L: 'hold', prop: 'clipboard', pi: 0, pk: 1.1 }), [SX - 3.0, 0, -3.55]));
      const ks = classKids(f, { e: 'grin' }); ks.forEach((k) => { k.blob = false; push(k); });
      push(kid('jayden', life(f, 11, { expr: 'stern', look: -1, facing: -1 }), [SX, S.id === 'jshock' ? SIT + 0.16 : SIT, -1.6 + 0.42], { blob: false }));
      break;
    }
  }
  return out;
};

// ---------- 2D effects ----------
const FX = (key, draw, pos, s, extra = {}) => ({ key, draw, x: pos[0], y: pos[1], z: pos[2], s, blob: false, shadow: false, order: 5, ...extra });
export const fxAt = (f, T) => {
  const S = shotAt(f), out = [];
  if (S.id === 'press') {
    for (const t0 of [...PRESSES, 836, 846, 856, 866]) { const d = f - t0; if (d >= 0 && d < 10) { const t = q(d / 10, 2); out.push(FX('tick' + t, (p) => T.fxTicks(p, t), [5.82, 1.18, -1.48], 0.28)); } }
  }
  if (S.id === 'office' || S.id === 'coffee') {
    [993, 1019, 1061, 1074].forEach((t0, i) => { const d = f - t0; if (d >= 0 && d < 16) { const t = q(d / 16, 2); out.push(FX('ring' + i + t, (p) => T.fxText(p, 'RING!', t), [DPH[0] + (i % 2 ? 0.45 : -0.45), 1.45 + (i % 2) * 0.15, DPH[2] + 0.1], 0.42)); } });
    if (f >= 940 && S.id === 'office') { const t = q(((f - 940) % 14) / 14, 2); out.push(FX('wave' + t, (p) => { p.g.translate(0, 200); T.fxRing(p, t); }, [DPH[0], 0.8, DPH[2] + 0.05], 0.3)); }
  }
  if (S.id === 'coffee' && f >= 1098 && f < 1125) { const t = q((f - 1098) / 27, 2); out.push(FX('coffee' + t, (p) => T.fxCoffee(p, t), [OX - 0.3, 1.0, -1.8], 0.6)); }
  if (S.id === 'radio' && f >= 1205) for (const [t0, txt] of [[1212, '?!'], [1250, '?!'], [1286, '?!']]) { const d = f - t0; if (d >= 0 && d < 18) { const t = q(d / 18, 2); out.push(FX('q' + t0 + t, (p) => T.fxText(p, txt, t, '#ffde59'), [OX + 1.55, 2.25, -1.55], 0.35)); } }
  if (S.id === 'hall' && f >= 1518 && f < 1560) { const t = q(((f - 1518) % 14) / 14, 2); out.push(FX('bell' + t, (p) => T.fxRing(p, t), [HX - 1.75, 2.55, -2], 0.7)); }
  if (S.id === 'silence' || S.id === 'jshock') out.push(FX('sweat', (p) => T.fxSweat(p), [SX + 0.22, 1.25 - ((f % 30) / 30) * 0.08, -1.18], 0.12));
  if (S.id === 'jshock') { const t = q((f - 2293) / 17, 2); out.push(FX('burst' + t, (p) => { p.g.translate(50, 250); T.fxBurst(p, t, '#ffe9a8'); }, [SX + 0.05, 0.6, -1.25], 1.0, { order: 1 })); }
  if (S.id === 'award' && f >= 2450 || S.id === 'end') { const t = q((f * 0.02) % 6.283, 2); out.push(FX('spark' + t, (p) => T.fxSpark(p, t), [SX - 2.2, 0.9, -3.1], 0.9)); }
  return out;
};
