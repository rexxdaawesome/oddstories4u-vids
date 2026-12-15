// "The Ship That Parked Sideways" (Ever Given, Suez Canal, 2021): OddStories4U 3D-world short.
// Timeline timed to the voice (videos/02-ever-given-suez/voice/words.json, voice_tight.wav, 108.2 s), ship physics and
// the camera grammar of the bridge short: slow push-ins on every hold, smootherstep glides, cuts on big reframes,
// 7-frame flip kicks on impacts.
export const FPS = 30;
export const TOTAL = 3250;
export const D0 = 5.0; // bank top above the water (m); build.ts reads it
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;
const rad = (d: number) => (d * Math.PI) / 180;

// ---------------- world layout ----------------
/** canal along z, water y = 0, water edge x = +-CW, bank top x = +-(CW + 15) at y = D0 */
export const CW = 55;
export const BANK = CW + 15;
export const LAKE: V3 = [-430, 0, 760]; export const LAKE_R = 330;
export const LOT: V3 = [420, D0, 260]; // the parking lot (analogy)
export const DET_BANK: V3 = [79, D0, 66]; // the detective's spot on the east bank, beside the bow
export const DIGGER: V3 = [71.5, D0, 86];
export const SHIP_L = 200, SHIP_B = 32, HULL_TOP = 14;

// ---------------- ship physics ----------------
/** heading h (rad) = angle from +z toward +x; bow = centre + 100 (sin h, cos h) */
export type Ship = { x: number; z: number; h: number; y: number; roll: number; place: "canal" | "lake" };
const BOW: [number, number] = [62, 80];
const H1 = rad(22), H2 = rad(38);
const T_WIND = 22.6, T_DIG = 25.06, T_TAIL = 28.58;
export const wedged = (): Ship => ({ x: BOW[0] - 100 * Math.sin(H2), z: BOW[1] - 100 * Math.cos(H2), h: H2, y: 0, roll: 0, place: "canal" });
/** story time tau (s) -> the Ever Given */
export const shipAt = (tau: number): Ship => {
  if (tau < T_WIND) return { x: 0, z: -25 + 5.2 * (tau - T_WIND), h: 0, y: 0, roll: 0, place: "canal" };
  if (tau < T_DIG) {
    const u = (tau - T_WIND) / (T_DIG - T_WIND), k = smooth(u);
    const h = H1 * k, x = BOW[0] - 100 * Math.sin(H1) - 0 + 0; // target centre x at contact
    const cx0 = 0, cx1 = BOW[0] - 100 * Math.sin(H1), cz0 = -25, cz1 = BOW[1] - 100 * Math.cos(H1);
    void x;
    return { x: cx0 + (cx1 - cx0) * k, z: cz0 + (cz1 - cz0) * u, h, y: 0, roll: -0.03 * Math.sin(Math.PI * u), place: "canal" };
  }
  if (tau < T_TAIL) {
    const u = (tau - T_DIG) / (T_TAIL - T_DIG), h = H1 + (H2 - H1) * easeOut(u ** 1.3);
    return { x: BOW[0] - 100 * Math.sin(h), z: BOW[1] - 100 * Math.cos(h), h, y: 0.4 * Math.sin(Math.PI * Math.min(1, u * 3)) * (1 - u), roll: 0.02 * Math.sin(u * 9) * (1 - u), place: "canal" };
  }
  return wedged();
};
/** refloat (shot 10, golden): tide lifts her, tugs heave, she swings straight */
export const refloat = (t: number): Ship => {
  const w = wedged(), lift = 1.6 * smooth((t - 52.0) / 1.6), u = smooth((t - 54.4) / 2.8);
  const h = H2 * (1 - u);
  // pivot around the middle while she swings back into the channel
  return { x: w.x * (1 - u), z: w.z + 14 * u, h, y: lift, roll: 0, place: "canal" };
};
export const LAKE_SHIP: Ship = { x: LAKE[0] + 40, z: LAKE[2] - 30, h: rad(-58), y: 0, roll: 0, place: "lake" };

/** the waiting queue south of the wreck (shots 7-10): ship k sits at z = QZ0 - k * QGAP */
export const QZ0 = -260, QGAP = 170, QN = 46;

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Place = "canal" | "lot";
export type Mode = "sail" | "wedge" | "wedged" | "refloat" | "lake" | "free" | "replay";
export type ShotDef = { id: number; a: number; b: number; light: Light; mode: Mode; tau: (t: number) => number; sunAz?: number; sunEl?: number };
const I = (t: number) => t;
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 236, light: "day", mode: "wedged", tau: I, sunAz: 110, sunEl: 52 }, // hook aerial
  { id: 2, a: 236, b: 336, light: "day", mode: "sail", tau: (t) => t + 1.5 }, // March, the Suez Canal
  { id: 3, a: 336, b: 608, light: "day", mode: "sail", tau: I }, // 400 m, football fields, 20,000 containers
  { id: 4, a: 608, b: 722, light: "day", mode: "wedge", tau: I }, // wind picks up, pushes her sideways
  { id: 5, a: 722, b: 880, light: "day", mode: "wedge", tau: I }, // nose digs in, tail swings
  { id: 6, a: 880, b: 975, light: "day", mode: "wedged", tau: I, sunAz: 110, sunEl: 55 }, // the canal is closed
  { id: 7, a: 975, b: 1092, light: "day", mode: "wedged", tau: I }, // tugs, dredgers
  { id: 8, a: 1092, b: 1342, light: "day", mode: "wedged", tau: I }, // the digger
  { id: 9, a: 1342, b: 1512, light: "day", mode: "wedged", tau: I }, // the queue
  { id: 10, a: 1512, b: 1722, light: "golden", mode: "refloat", tau: I, sunAz: 150, sunEl: 12 }, // six days later
  { id: 11, a: 1722, b: 1828, light: "day", mode: "free", tau: I }, // luckily
  { id: 12, a: 1828, b: 1904, light: "day", mode: "lake", tau: I }, // unluckily
  { id: 13, a: 1904, b: 2085, light: "day", mode: "sail", tau: (t) => 14 + (t - 63.5) * 0.5 }, // why did the wind win / giant wall
  { id: 14, a: 2085, b: 2310, light: "day", mode: "wedged", tau: I }, // the mattress (parking lot)
  { id: 15, a: 2310, b: 2600, light: "day", mode: "lake", tau: I }, // the bill
  { id: 16, a: 2600, b: 2830, light: "day", mode: "lake", tau: I, sunAz: 120, sunEl: 50 }, // parked in a lake
  { id: 17, a: 2830, b: 2990, light: "day", mode: "lake", tau: I }, // free tugboat
  { id: 18, a: 2990, b: TOTAL, light: "day", mode: "replay", tau: (t) => T_WIND + 0.2 + (t - 99.67) * 0.9 }, // you're the captain / what would you do?
];
/** crossfades (frames) at place/time changes; the hook ends on a white flash */
export const XFADE: Record<number, number> = { 10: 10, 11: 10, 14: 8, 15: 8, 16: 8 };
export const FLASH_AT = 236;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

/** the Ever Given in shot `id` at time t */
export const shipFor = (id: number, t: number): Ship => {
  const s = SHOTS[id - 1], tau = s.tau(t);
  switch (s.mode) {
    case "sail": return shipAt(Math.min(tau, T_WIND - 0.01));
    case "wedge": case "replay": return shipAt(tau);
    case "wedged": return wedged();
    case "refloat": return refloat(t);
    case "free": return { x: 0, z: 40 + 5.5 * (t - 57.4), h: 0, y: 0, roll: 0, place: "canal" };
    case "lake": return LAKE_SHIP;
  }
};
export const BOW_AT = (sh: Ship): V3 => [sh.x + 100 * Math.sin(sh.h), sh.y, sh.z + 100 * Math.cos(sh.h)];
/** a point on the ship in its own frame (x along, y up, z to starboard) -> world */
export const onShip = (sh: Ship, lx: number, ly: number, lz: number): V3 => {
  const sx = Math.sin(sh.h), cz = Math.cos(sh.h);
  // local +x = (sin h, cos h); local +z = (-cos h, sin h) (the mesh's rotation.y = h - 90 deg)
  return [sh.x + lx * sx - lz * cz, sh.y + ly, sh.z + lx * cz + lz * sx];
};
export const KDIG = T_DIG, KTAIL = T_TAIL;

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mixC = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mixC(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const T = (f: number) => f / FPS;
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const shipC = (id: number, f: number) => shipFor(id, T(f));
const W = wedged();
const WB = BOW_AT(W);
const DB = DET_BANK;

// shot 1 (hook): high aerial over the wedged ship, the digger tiny at the bow; slow push, then a glide down toward the bow
const S1a = (f: number) => dolly([70, 400, -190], [0, 0, 0], pushK(f, 0, 0.0016), { fov: 44 });
const S1b = (f: number) => dolly([150, 62, 10], [62, 10, 78], pushK(f, 110, 0.0022), { fov: 40, roll: -0.03 });
// shot 2: establishing - the detective on the east bank, the canal and the convoy behind him
const S2a = (f: number) => dolly([DB[0] + 3, D0 + 1.9, DB[2] + 9], [DB[0] - 4, D0 + 3.2, DB[2] - 8], pushK(f, 236, 0.0018), { fov: 46 });
// shot 3: tracking alongside the sailing ship -> the football fields aerial -> the container wall from below
const S3a = (f: number) => { const sh = shipC(3, f); return dolly(add(onShip(sh, 0, 0, 0), [190, 60, 150]), onShip(sh, -10, 14, 0), pushK(f, 336, 0.0015), { fov: 40 }); };
const S3b = (f: number) => { const sh = shipC(3, f); return dolly(add(onShip(sh, 0, 0, 0), [260, 210, -60]), add(onShip(sh, 0, 0, 0), [70, 0, 0]), pushK(f, 432, 0.0015), { fov: 40 }); };
const S3c = (f: number) => { const sh = shipC(3, f); return dolly(onShip(sh, -30, 15, -30), onShip(sh, 10, 27, -6), pushK(f, 508, 0.003), { fov: 52, roll: 0.04 }); };
// shot 4: the detective in the wind -> the ship sliding sideways
const S4a = (f: number) => dolly([DB[0] - 2.6, D0 + 1.7, DB[2] - 5.8], [DB[0] + 0.2, D0 + 1.55, DB[2]], pushK(f, 608, 0.0025), { fov: 40 });
const S4b = (f: number) => dolly([150, 40, -60], [20, 10, 0], pushK(f, 672, 0.002), { fov: 44, roll: 0.03 });
// shot 5: the bow comes at the east bank and digs in -> the stern swings into the west bank
const S5a = (f: number) => dolly([88, D0 + 6, 118], [55, 9, 70], pushK(f, 722, 0.0018), { fov: 44 });
const S5b = (f: number) => dolly([-160, 34, -150], [-45, 10, -50], pushK(f, 806, 0.0022), { fov: 44, roll: -0.035 });
// shot 6: "The canal is closed": straight down-ish aerial
const S6a = (f: number) => dolly([30, 330, -120], [0, 0, 0], pushK(f, 880, 0.003, 0.006, 30), { fov: 40 });
// shot 7: tugs pulling at the stern -> the dredger at the bow
const S7a = (f: number) => dolly([-150, 30, -120], [-70, 6, -50], pushK(f, 975, 0.0022), { fov: 42 });
const S7b = (f: number) => dolly([0, 26, 200], [44, 6, 112], pushK(f, 1028, 0.0025), { fov: 42, roll: 0.03 });
// shot 8: low under the bow, the digger and the detective -> closer, hearts
const S8a = (f: number) => dolly([DIGGER[0] + 16, D0 + 1.2, DIGGER[2] + 24], [DIGGER[0] - 6, D0 + 10, DIGGER[2] - 4], pushK(f, 1092, 0.0016), { fov: 50 });
const S8b = (f: number) => dolly([DIGGER[0] + 9, D0 + 2.4, DIGGER[2] + 9.5], [DIGGER[0] + 1, D0 + 2.4, DIGGER[2]], pushK(f, 1220, 0.0025), { fov: 44, roll: -0.03 });
// shot 9: the queue, long lens from high behind the stern -> the detective, shocked, the queue behind him
const S9a = (f: number) => zoom([-40, 70, -70], [0, 6, -1400], 30, pushK(f, 1342, 0.003));
const S9b = (f: number) => dolly([DB[0] + 4.5, D0 + 1.9, DB[2] + 5], [DB[0], D0 + 1.65, DB[2]], pushK(f, 1443, 0.003, 0.007, 30), { fov: 40, roll: 0.04 });
// shot 10 (golden): wide from the west bank, the ship lifts and swings straight
const S10a = (f: number) => dolly([-150, 34, 120], [5, 8, 5], pushK(f, 1512, 0.0015), { fov: 44 });
const S10b = (f: number) => dolly([-130, 22, 100], [0, 8, 10], pushK(f, 1626, 0.002), { fov: 42 });
// shot 11: luckily: the detective cheers, ships sail past again
const S11a = (f: number) => dolly([DB[0] + 5, D0 + 1.6, DB[2] + 6], [DB[0] - 3, D0 + 2.6, DB[2] - 4], pushK(f, 1722, 0.0025), { fov: 46 });
// shot 12: unluckily: the Ever Given held in the lake, a patrol boat circling
const S12a = (f: number) => dolly([LAKE[0] + 190, 40, LAKE[2] - 190], [LAKE[0] + 40, 8, LAKE[2] - 30], pushK(f, 1828, 0.003), { fov: 40, roll: -0.03 });
// shot 13: why did the wind win? the detective thinking -> the broadside wall from the water, wind lines
const S13a = (f: number) => dolly([DB[0] - 4.2, D0 + 1.75, DB[2] - 2.8], [DB[0], D0 + 1.85, DB[2]], pushK(f, 1904, 0.0025), { fov: 38 });
const S13b = (f: number) => { const sh = shipC(13, f); return dolly(add(onShip(sh, 0, 0, 0), [70, 4, 0]), onShip(sh, 0, 22, 0), pushK(f, 1966, 0.0022), { fov: 58 }); };
// shot 14: the parking lot: a man and a mattress
const L = LOT;
const S14a = (f: number) => dolly([L[0] - 0.6, D0 + 1.6, L[2] + 13], [L[0] - 0.6, D0 + 1.3, L[2]], pushK(f, 2085, 0.002), { fov: 42 });
const S14b = (f: number) => dolly([L[0] + 6, D0 + 1.7, L[2] + 8], [L[0] + 6.5, D0 + 1.3, L[2]], pushK(f, 2216, 0.0025, 0.006, 30), { fov: 40, roll: 0.04 });
// shot 15: the bill (the detective by the lake), then the shrug
const S15a = (f: number) => dolly([DB[0] - 1.1, D0 + 2.2, DB[2] - 4.9], [DB[0] + 0.2, D0 + 1.15, DB[2]], pushK(f, 2310, 0.0022), { fov: 44 });
const S15b = (f: number) => dolly([DB[0] - 3.4, D0 + 1.8, DB[2] - 3.6], [DB[0], D0 + 1.85, DB[2]], pushK(f, 2442, 0.0025), { fov: 38, roll: -0.03 });
// shot 16: aerial of the lake right next to the canal
const S16a = (f: number) => dolly([260, 330, 720], [-200, 0, 730], pushK(f, 2600, 0.0018), { fov: 44 });
// shot 17: the free tugboat with a bow on it, the detective laughing
const S17a = (f: number) => dolly([DB[0] + 4, D0 + 1.6, DB[2] - 10], [DB[0] - 6, D0 + 3, DB[2] + 10], pushK(f, 2830, 0.0022), { fov: 46 });
// shot 18: the detective as the captain on the bridge wing, banks closing -> CU, pointing at the viewer
const S18a = (f: number) => { const sh = shipC(18, f); return dolly(onShip(sh, -63, HULL_TOP + 29.6, 22.5), onShip(sh, -69.5, HULL_TOP + 29.1, 16.6), pushK(f, 2990, 0.002), { fov: 44 }); };
const S18b = (f: number) => { const sh = shipC(18, f); return dolly(onShip(sh, -80, HULL_TOP + 30.4, 3), onShip(sh, 40, HULL_TOP + 10, -6), pushK(f, 3048, 0.0015), { fov: 54, roll: 0.03 }); };
const S18c = (f: number) => dolly([DB[0] - 2.6, D0 + 1.75, DB[2] - 2.9], [DB[0], D0 + 1.8, DB[2]], pushK(f, 3146, 0.002, 0.005, 30), { fov: 38 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }, { f: 104, dur: 40, s: S1b }],
  2: [{ f: 236, s: S2a }],
  3: [{ f: 336, s: S3a }, { f: 432, cut: true, s: S3b }, { f: 508, cut: true, s: S3c }],
  4: [{ f: 608, s: S4a }, { f: 672, cut: true, s: S4b }],
  5: [{ f: 722, s: S5a }, { f: 806, cut: true, s: S5b }],
  6: [{ f: 880, s: S6a }],
  7: [{ f: 975, s: S7a }, { f: 1028, cut: true, s: S7b }],
  8: [{ f: 1092, s: S8a }, { f: 1220, cut: true, s: S8b }],
  9: [{ f: 1342, s: S9a }, { f: 1443, cut: true, s: S9b }],
  10: [{ f: 1512, s: S10a }, { f: 1614, dur: 30, s: S10b }],
  11: [{ f: 1722, s: S11a }],
  12: [{ f: 1828, s: S12a }],
  13: [{ f: 1904, s: S13a }, { f: 1966, cut: true, s: S13b }],
  14: [{ f: 2085, s: S14a }, { f: 2216, cut: true, s: S14b }],
  15: [{ f: 2310, s: S15a }, { f: 2442, cut: true, s: S15b }],
  16: [{ f: 2600, s: S16a }],
  17: [{ f: 2830, s: S17a }],
  18: [{ f: 2990, s: S18a }, { f: 3048, cut: true, s: S18b }, { f: 3146, cut: true, s: S18c }],
};

const KICKS: [number, number][] = [[KDIG, 1.6], [KTAIL, 1.3], [33.04, 0.4], [104.0, 0.0]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(T(f));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const Ld = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * Ld * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const detEyes = (): V3 => [DB[0], D0 + 1.75, DB[2]];
export const DOF: Dof[] = [
  { f: 0, cInf: 0 },
  { f: 236, cInf: 7, focus: detEyes },
  { f: 336, cInf: 0 },
  { f: 508, cInf: 6 },
  { f: 608, cInf: 12, focus: detEyes },
  { f: 672, cInf: 0 },
  { f: 1092, cInf: 6, focus: () => [DIGGER[0], D0 + 3, DIGGER[2]] },
  { f: 1220, cInf: 11, focus: () => [DIGGER[0] + 1, D0 + 2.2, DIGGER[2]] },
  { f: 1342, cInf: 0 },
  { f: 1443, cInf: 13, focus: detEyes },
  { f: 1512, cInf: 0 },
  { f: 1722, cInf: 10, focus: detEyes },
  { f: 1828, cInf: 0 },
  { f: 1904, cInf: 13, focus: detEyes },
  { f: 1966, cInf: 0 },
  { f: 2085, cInf: 8, focus: () => [LOT[0] + 1.5, D0 + 1.4, LOT[2]] },
  { f: 2216, cInf: 11, focus: () => [LOT[0] + 6.5, D0 + 1.4, LOT[2]] },
  { f: 2310, cInf: 10, focus: () => [DB[0], D0 + 1.3, DB[2]] },
  { f: 2442, cInf: 13, focus: detEyes },
  { f: 2600, cInf: 0 },
  { f: 2830, cInf: 9, focus: detEyes },
  { f: 2990, cInf: 8 },
  { f: 3048, cInf: 0 },
  { f: 3146, cInf: 14, focus: detEyes },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export { W as WEDGED, WB as WEDGED_BOW };
