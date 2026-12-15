// The OddStories4U green detective mascot as a flat character card for the 3D world.
// A 1:1 Canvas2D port of the locked drawing in cartoon-shorts-studio `scripts/char.py` (locked 2026-12-06):
// same shapes, same colours, same outline weights, same expressions - so he looks identical to the 2D/soft-3D videos.
// Only the detective comes from there; every side character keeps the bean-head style of toon.ts.
//
// Design space: the same 600 x 1000 canvas as toon.ts (soles at y = 975), so a detective is placed exactly like any
// other cast member: `{ key, draw: (p) => detectiveFront(p, opts), x, y, z }` (see `detectivePlace` below).
// char.py draws him with feet at (0, 0) and about 660 units tall; here that is scaled by DET_K = 1.3 (about 860 units,
// ~1.86 m with cast.ts SU), which keeps his big-head mascot proportions next to the 3.5-head-tall bean cast.
import type { Pen } from "./toon";

export const DET = {
  INK: "#1b1b1f", SKIN: "#fbdcc8", SKIN_D: "#e9b9a0", HAIR: "#3a2620", LIME: "#b8f01e", SUIT: "#3d7a1d",
  SUIT_D: "#2f6215", PANTS: "#285214", SHOES: "#2b1d17", SHIRT: "#fbfbf6", BLUSH: "#f6a3a3", GOLD: "#f2cf1d",
  MOUTH: "#7a1f24", TONGUE: "#f07a86", TEAR: "#7cc4f0",
};
const { INK, SKIN, SKIN_D, HAIR, LIME, SUIT, SUIT_D, PANTS, SHOES, SHIRT, BLUSH, GOLD, MOUTH, TONGUE, TEAR } = DET;
const OW = 7;
export const DET_K = 1.3;

export type DetExpr = "neutral" | "smug" | "blink" | "happy" | "shocked" | "sad" | "thinking";
type XY = [number, number];
/** an arm: [hand, bend control], both relative to (0, top of torso), exactly like char.py's arm_l / arm_r */
export type DetArm = [XY, XY];

/** named arm poses (left arm = screen left). Mirror x for the other side. */
export const ARMS = {
  restL: [[-104, 185], [-102, 90]] as DetArm,
  restR: [[104, 185], [102, 90]] as DetArm,
  waveR: [[150, -70], [150, 40]] as DetArm,
  upR: [[118, -150], [128, -20]] as DetArm,
  pointR: [[200, 40], [140, 20]] as DetArm,
  hipR: [[86, 150], [150, 100]] as DetArm,
  chinR: [[24, 10], [120, 150]] as DetArm, // "thinking": hand on the chin
  holdR: [[70, 100], [130, 120]] as DetArm, // holds a prop in front of the belly
  shrugL: [[-150, 40], [-120, 120]] as DetArm,
  shrugR: [[150, 40], [120, 120]] as DetArm,
};
export const mirrorArm = ([[hx, hy], [cx, cy]]: DetArm): DetArm => [[-hx, hy], [-cx, cy]];

// ---------------- tiny SVG-like drawing layer on a Canvas2D context ----------------
type St = { fill?: string | null; stroke?: string; w?: number; cap?: CanvasLineCap; join?: CanvasLineJoin; alpha?: number };
const paint = (g: CanvasRenderingContext2D, p: Path2D, s: St) => {
  g.save();
  if (s.alpha !== undefined) g.globalAlpha *= s.alpha;
  if (s.fill) { g.fillStyle = s.fill; g.fill(p); }
  if (s.stroke && s.w) { g.lineWidth = s.w; g.strokeStyle = s.stroke; g.lineCap = s.cap ?? "butt"; g.lineJoin = s.join ?? "miter"; g.stroke(p); }
  g.restore();
};
const path = (g: CanvasRenderingContext2D, d: string, s: St) => paint(g, new Path2D(d), s);
const circle = (g: CanvasRenderingContext2D, cx: number, cy: number, r: number, s: St) => {
  const p = new Path2D(); p.arc(cx, cy, r, 0, Math.PI * 2); paint(g, p, s);
};
const ellipse = (g: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, s: St) => {
  const p = new Path2D(); p.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); paint(g, p, s);
};
const rect = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, s: St) => {
  const p = new Path2D(); p.roundRect(x, y, w, h, r); paint(g, p, s);
};
const n = (v: number) => v.toFixed(1);

const limb = (g: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, w: number, cx?: number, cy?: number) => {
  const d = cx === undefined ? `M${n(x1)},${n(y1)} L${n(x2)},${n(y2)}` : `M${n(x1)},${n(y1)} Q${n(cx)},${n(cy!)} ${n(x2)},${n(y2)}`;
  path(g, d, { stroke: INK, w: w + 12, cap: "round" });
  path(g, d, { stroke: color, w, cap: "round" });
};
const hand = (g: CanvasRenderingContext2D, x: number, y: number, r = 17) => circle(g, x, y, r, { fill: SKIN, stroke: INK, w: 6 });
const shoe = (g: CanvasRenderingContext2D, x: number, y: number, dx = 0) => ellipse(g, x + dx, y, 31, 15, { fill: SHOES, stroke: INK, w: 5 });

/** gold-rimmed magnifying glass; rot in degrees, like char.py */
export const magnifier = (g: CanvasRenderingContext2D, x: number, y: number, rot = -30, k = 1) => {
  g.save(); g.translate(x, y); g.rotate((rot * Math.PI) / 180); g.scale(k, k);
  rect(g, -8, 0, 16, 70, 6, { fill: "#7a4a2a", stroke: INK, w: 5 });
  circle(g, 0, -34, 40, { fill: "rgba(191,232,176,0.85)", stroke: INK, w: 6 });
  circle(g, 0, -34, 34, { stroke: GOLD, w: 8 });
  path(g, "M-16,-50 q8,-10 20,-10", { stroke: "#ffffff", w: 6, cap: "round" });
  g.restore();
};

/** sharp tips, curved valleys (char.py _spiky) */
const spiky = (pts: [number, number, number][]) => {
  const N = pts.length, mid = (a: number[], b: number[]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const s = mid(pts[N - 1], pts[0]);
  let d = `M${n(s[0])},${n(s[1])}`;
  for (let i = 0; i < N; i++) {
    const [x, y, tip] = pts[i];
    if (tip) d += ` L${n(x)},${n(y)}`;
    else { const m = mid([x, y], pts[(i + 1) % N]); d += ` Q${n(x)},${n(y)} ${n(m[0])},${n(m[1])}`; }
  }
  return d + " Z";
};

const HAIR_PTS: [number, number, number][] = [[-100, 16, 0], [-130, -8, 1], [-108, -40, 0], [-138, -74, 1], [-98, -92, 0], [-104, -140, 1],
  [-58, -122, 0], [-30, -172, 1], [2, -132, 0], [50, -166, 1], [68, -120, 0], [124, -124, 1],
  [108, -80, 0], [142, -52, 1], [110, -30, 0], [130, 4, 1], [102, 10, 0], [92, -28, 0],
  [68, -48, 0], [48, -30, 1], [24, -54, 0], [-2, -32, 1], [-28, -54, 0], [-54, -34, 1],
  [-78, -50, 0], [-96, -14, 0]];

const hairFront = (g: CanvasRenderingContext2D, x: number, y: number, s = 1) => {
  path(g, spiky(HAIR_PTS.map(([a, b, t]) => [x + a * s, y + b * s, t])), { fill: HAIR, stroke: INK, w: OW, join: "round" });
  const P = (a: number, b: number) => `${n(x + a * s)},${n(y + b * s)}`;
  for (const d of [`M${P(-88, -92)} Q${P(-34, -150)} ${P(40, -138)} Q${P(-20, -132)} ${P(-74, -84)} Z`,
    `M${P(-40, -76)} Q${P(20, -118)} ${P(104, -96)} Q${P(26, -100)} ${P(-28, -68)} Z`,
    `M${P(-118, -28)} Q${P(-112, -64)} ${P(-84, -80)} Q${P(-104, -56)} ${P(-108, -24)} Z`])
    path(g, d, { fill: LIME, stroke: INK, w: 3 * s, join: "round" });
};

const BROWS: Record<DetExpr, number[][]> = {
  neutral: [[-56, -36, -36, -46, -16, -38], [16, -38, 36, -46, 56, -36]],
  blink: [[-56, -36, -36, -46, -16, -38], [16, -38, 36, -46, 56, -36]],
  happy: [[-56, -42, -36, -54, -16, -44], [16, -44, 36, -54, 56, -42]],
  shocked: [[-56, -50, -36, -64, -16, -54], [16, -54, 36, -64, 56, -50]],
  sad: [[-56, -34, -36, -40, -16, -52], [16, -52, 36, -40, 56, -34]],
  smug: [[-56, -38, -36, -44, -16, -38], [16, -44, 36, -58, 56, -48]],
  thinking: [[-56, -34, -36, -30, -16, -28], [16, -48, 36, -60, 56, -52]],
};

/** his head (front), r = 100 is the locked size. `blink` closes the eyes over any expression (for blink cycles). */
export const detectiveFace = (g: CanvasRenderingContext2D, x: number, y: number, r = 100, expr: DetExpr = "neutral", look: XY = [0, 0], blink = false) => {
  const s = r / 100, P = (a: number, b: number) => `${n(x + a * s)},${n(y + b * s)}`, [lx, ly] = look;
  for (const sg of [-1, 1]) { // ears
    circle(g, x + sg * 98 * s, y + 12 * s, 20 * s, { fill: SKIN, stroke: INK, w: 6 * s });
    path(g, `M${P(sg * 100, 2)} Q${P(sg * 108, 12)} ${P(sg * 100, 22)}`, { stroke: SKIN_D, w: 5 * s, cap: "round" });
  }
  circle(g, x, y, r, { fill: SKIN, stroke: INK, w: OW });
  const bl = expr === "happy" || expr === "shocked" ? 0.9 : 0.7;
  for (const sg of [-1, 1]) ellipse(g, x + sg * 56 * s, y + 42 * s, 15 * s, 8 * s, { fill: BLUSH, alpha: bl });
  const ex = 36, ey = 6, lr = 31, eyes: DetExpr = blink ? "blink" : expr;
  for (const sg of [-1, 1]) {
    const cx = x + sg * ex * s, cy = y + ey * s;
    circle(g, cx, cy, lr * s, { fill: "#ffffff" });
    if (eyes === "happy") path(g, `M${n(cx - 13 * s)},${n(cy + 5 * s)} Q${n(cx)},${n(cy - 12 * s)} ${n(cx + 13 * s)},${n(cy + 5 * s)}`, { stroke: INK, w: 6 * s, cap: "round" });
    else if (eyes === "blink") path(g, `M${n(cx - 12 * s)},${n(cy + 2 * s)} L${n(cx + 12 * s)},${n(cy + 2 * s)}`, { stroke: INK, w: 6 * s, cap: "round" });
    else {
      let px = lx, py = ly, rx = 10, ry = 12;
      if (expr === "shocked") { rx = 8; ry = 9; }
      if (expr === "sad") py += 4;
      if (expr === "thinking") { px = 10; py = -9; }
      if (expr === "smug") px += 6;
      ellipse(g, cx + px * s, cy + py * s, rx * s, ry * s, { fill: INK });
      circle(g, cx + (px + 3) * s, cy + (py - 4) * s, 3.5 * s, { fill: "#ffffff" });
    }
  }
  for (const sg of [-1, 1]) { // glasses
    const cx = x + sg * ex * s, cy = y + ey * s;
    circle(g, cx, cy, lr * s, { stroke: INK, w: 7 * s });
    path(g, `M${n(cx + sg * lr * s)},${n(cy - 4 * s)} L${n(x + sg * 94 * s)},${n(y - 2 * s)}`, { stroke: INK, w: 6 * s, cap: "round" });
  }
  path(g, `M${P(-6, 0)} Q${P(0, -6)} ${P(6, 0)}`, { stroke: INK, w: 6 * s });
  for (const [a1, b1, a2, b2, a3, b3] of BROWS[expr])
    path(g, `M${P(a1, b1)} Q${P(a2, b2)} ${P(a3, b3)}`, { stroke: HAIR, w: 9 * s, cap: "round" });
  const line = (d: string) => path(g, d, { stroke: INK, w: 6 * s, cap: "round" });
  if (expr === "neutral" || expr === "blink") line(`M${P(-16, 54)} Q${P(0, 66)} ${P(16, 54)}`);
  else if (expr === "smug") line(`M${P(-14, 58)} Q${P(8, 68)} ${P(24, 50)}`);
  else if (expr === "happy") {
    path(g, `M${P(-28, 48)} Q${P(0, 54)} ${P(28, 48)} Q${P(22, 82)} ${P(0, 84)} Q${P(-22, 82)} ${P(-28, 48)} Z`, { fill: MOUTH, stroke: INK, w: 6 * s, join: "round" });
    path(g, `M${P(-24, 51)} Q${P(0, 57)} ${P(24, 51)} L${P(22, 60)} Q${P(0, 65)} ${P(-22, 60)} Z`, { fill: "#ffffff" });
    path(g, `M${P(-12, 76)} Q${P(0, 68)} ${P(12, 76)} Q${P(0, 84)} ${P(-12, 76)} Z`, { fill: TONGUE });
  } else if (expr === "shocked") {
    ellipse(g, x, y + 64 * s, 14 * s, 18 * s, { fill: MOUTH, stroke: INK, w: 6 * s });
    ellipse(g, x, y + 74 * s, 8 * s, 6 * s, { fill: TONGUE });
    for (const [a, b, c, d] of [[88, -96, 112, -128], [104, -78, 140, -96], [110, -56, 146, -60]]) {
      path(g, `M${P(a, b)} L${P(c, d)}`, { stroke: INK, w: 16 * s, cap: "round" });
      path(g, `M${P(a, b)} L${P(c, d)}`, { stroke: GOLD, w: 8 * s, cap: "round" });
    }
  } else if (expr === "sad") {
    line(`M${P(-16, 66)} Q${P(0, 54)} ${P(16, 66)}`);
    path(g, `M${P(44, 36)} q${n(-10 * s)},${n(18 * s)} 0,${n(24 * s)} q${n(10 * s)},${n(-6 * s)} 0,${n(-24 * s)} Z`, { fill: TEAR, stroke: INK, w: 3.5 * s });
  } else if (expr === "thinking") line(`M${P(-4, 62)} Q${P(10, 56)} ${P(22, 60)}`);
  hairFront(g, x, y, s);
};

const torsoFront = (g: CanvasRenderingContext2D, x: number, top: number, w = 156, h = 200) => {
  const l = x - w / 2, rg = x + w / 2, bot = top + h;
  path(g, `M${l + 12},${top + 30} Q${l + 16},${top} ${l + 48},${top} L${rg - 48},${top} Q${rg - 16},${top} ${rg - 12},${top + 30} ` +
    `L${rg},${bot - 16} Q${rg},${bot} ${rg - 16},${bot} L${l + 16},${bot} Q${l},${bot} ${l},${bot - 16} Z`, { fill: SUIT, stroke: INK, w: OW, join: "round" });
  const vb = top + 108;
  path(g, `M${x - 30},${top + 2} L${x + 30},${top + 2} L${x},${vb} Z`, { fill: SHIRT, stroke: INK, w: 5, join: "round" });
  path(g, `M${x - 30},${top + 2} L${x - 8},${top + 26} L${x},${top + 8} L${x + 8},${top + 26} L${x + 30},${top + 2}`, { fill: SHIRT, stroke: INK, w: 4, join: "round" });
  path(g, `M${x - 9},${top + 12} L${x + 9},${top + 12} L${x + 6},${top + 28} L${x - 6},${top + 28} Z`, { fill: LIME, stroke: INK, w: 4 });
  path(g, `M${x - 6},${top + 28} L${x + 6},${top + 28} L${x + 13},${vb - 8} L${x},${vb + 8} L${x - 13},${vb - 8} Z`, { fill: LIME, stroke: INK, w: 4, join: "round" });
  for (const sg of [-1, 1]) { // lapels with lime trim, lime pocket flaps
    path(g, `M${x + sg * 30},${top + 2} L${x + sg * 50},${top + 44} L${x + sg * 32},${top + 52} L${x + sg * 4},${vb + 4} L${x + sg * 20},${top + 10} Z`, { fill: SUIT_D, stroke: INK, w: 5, join: "round" });
    path(g, `M${x + sg * 30},${top + 6} L${x + sg * 46},${top + 44} L${x + sg * 30},${top + 52} L${x + sg * 6},${vb}`, { stroke: LIME, w: 5, join: "round" });
    rect(g, x + (sg > 0 ? 24 : -60), top + 128, 36, 12, 3, { fill: LIME, stroke: INK, w: 3 });
  }
  circle(g, x, vb + 34, 7, { fill: LIME, stroke: INK, w: 3 });
};

export type DetFrontOpts = {
  expr?: DetExpr; armL?: DetArm; armR?: DetArm; legs?: [XY, XY]; bob?: number; headTilt?: number; look?: XY;
  magnifier?: "l" | "r" | null; blink?: boolean;
  /** 0..1 walk phase seen from the front (feet lift in turn, small bob); overrides legs/bob */
  walk?: number;
  /** canvas angle the key light comes FROM (cast.ts light2D); adds a soft painted shadow on the far side. null = flat */
  light?: number | null;
};

/** front view, in the toon.ts 600 x 1000 design space (soles at 975) */
export const detectiveFront = (p: Pen, o: DetFrontOpts = {}) => {
  const g = p.g;
  g.save(); g.translate(300, 975); g.scale(DET_K, DET_K);
  let { legs = [[0, 0], [0, 0]] as [XY, XY], bob = 0 } = o;
  if (o.walk !== undefined) {
    const a = o.walk * Math.PI * 2;
    legs = [[0, -Math.max(0, Math.sin(a)) * 26], [0, -Math.max(0, -Math.sin(a)) * 26]];
    bob = -Math.abs(Math.sin(a)) * 8;
  }
  const hip = -200 + bob, top = hip - 195;
  const [[lfx, lfy], [rfx, rfy]] = legs;
  limb(g, -32, hip - 10, -36 + lfx, -12 + lfy, PANTS, 26);
  limb(g, 32, hip - 10, 36 + rfx, -12 + rfy, PANTS, 26);
  shoe(g, -36 + lfx, lfy, -8); shoe(g, 36 + rfx, rfy, 8);
  torsoFront(g, 0, top);
  const hands: XY[] = [];
  for (const [sg, arm] of [[-1, o.armL ?? ARMS.restL], [1, o.armR ?? ARMS.restR]] as [number, DetArm][]) {
    const [[hx, hy], [cx, cy]] = arm;
    limb(g, sg * 64, top + 32, hx, top + hy - 14, SUIT, 26, cx, top + cy);
    hands.push([hx, top + hy]);
  }
  const hy0 = top - 92;
  g.save(); g.translate(0, top); g.rotate(((o.headTilt ?? 0) * Math.PI) / 180); g.translate(0, -top);
  detectiveFace(g, 0, hy0, 100, o.expr ?? "neutral", o.look ?? [0, 0], o.blink);
  g.restore();
  hands.forEach(([hx, hy], i) => {
    circle(g, hx, hy - 12, 15, { fill: SHIRT, stroke: INK, w: 4 });
    hand(g, hx, hy);
    if (o.magnifier === (i === 0 ? "l" : "r")) magnifier(g, hx, hy - 6, i === 0 ? 200 : 160);
  });
  g.restore();
  if (o.light !== undefined && o.light !== null) paintShade(g, o.light);
};

export type DetSideOpts = {
  expr?: "neutral" | "happy" | "shocked"; walk?: number; stride?: number; bob?: number; arm?: XY; magnifier?: boolean;
  light?: number | null;
};

/** profile, facing screen-right (mirror the card for left). walk = 0..1 phase. */
export const detectiveSide = (p: Pen, o: DetSideOpts = {}) => {
  const g = p.g, stride = o.stride ?? 40;
  g.save(); g.translate(300, 975); g.scale(DET_K, DET_K);
  const hip = -200 + (o.bob ?? 0), top = hip - 195, hy = top - 92;
  let f1 = -18, f2 = 20, l1 = 0, l2 = 0, ax = 16, ac = 24;
  if (o.walk !== undefined) {
    const w = o.walk * Math.PI * 2, sw = Math.sin(w);
    f1 = -stride * sw; f2 = stride * sw;
    l1 = Math.min(0, Math.cos(w)) * stride * 0.45; l2 = -Math.max(0, Math.cos(w)) * stride * 0.45;
    ax = 16 - 50 * sw; ac = 24 - 30 * sw;
  }
  if (o.arm) [ax, ac] = o.arm;
  limb(g, -6, hip - 10, f1, -12 + l1, PANTS, 26); shoe(g, f1, l1, 14);
  limb(g, 8, hip - 10, f2, -12 + l2, PANTS, 26); shoe(g, f2, l2, 14);
  const l = -54, rg = 54, bot = top + 200;
  path(g, `M${l + 4},${top + 30} Q${l + 8},${top} ${l + 40},${top} L${rg - 30},${top} Q${rg},${top} ${rg + 4},${top + 34} ` +
    `L${rg + 10},${bot - 16} Q${rg + 10},${bot} ${rg - 8},${bot} L${l + 14},${bot} Q${l - 2},${bot} ${l - 2},${bot - 16} Z`, { fill: SUIT, stroke: INK, w: OW, join: "round" });
  path(g, `M${rg - 24},${top + 2} L${rg + 2},${top + 4} L${rg + 4},${top + 44} Z`, { fill: SHIRT, stroke: INK, w: 4, join: "round" });
  path(g, `M${rg - 4},${top + 10} L${rg + 8},${top + 12} L${rg + 14},${top + 92} L${rg + 4},${top + 104} L${rg - 2},${top + 90} Z`, { fill: LIME, stroke: INK, w: 4, join: "round" });
  path(g, `M${rg - 18},${top + 6} L${rg - 2},${top + 60} L${rg + 6},${top + 112}`, { stroke: LIME, w: 5 });
  rect(g, rg - 34, top + 128, 36, 12, 3, { fill: LIME, stroke: INK, w: 3 });
  limb(g, 0, top + 34, ax, top + 171, SUIT, 26, ac, top + 100);
  circle(g, ax, top + 173, 15, { fill: SHIRT, stroke: INK, w: 4 });
  hand(g, ax, top + 185);
  if (o.magnifier) magnifier(g, ax + 4, top + 178, 170);
  // head in profile
  circle(g, 0, hy, 100, { fill: SKIN, stroke: INK, w: OW });
  ellipse(g, 96, hy + 14, 9, 12, { fill: SKIN, stroke: INK, w: 5 });
  ellipse(g, 66, hy + 42, 15, 8, { fill: BLUSH, alpha: 0.75 });
  const back: [number, number, number][] = [[92, -58, 0], [84, -118, 1], [40, -128, 0], [14, -170, 1], [-20, -134, 0], [-64, -158, 1], [-74, -110, 0],
    [-132, -100, 1], [-110, -60, 0], [-142, -24, 1], [-106, 0, 0], [-126, 44, 1], [-86, 50, 0], [-68, 26, 0],
    [-54, -12, 0], [-32, -46, 0], [0, -58, 0], [34, -48, 1], [52, -70, 0], [70, -56, 1]];
  path(g, spiky(back.map(([a, b, t]) => [a, hy + b, t])), { fill: HAIR, stroke: INK, w: OW, join: "round" });
  path(g, `M-64,${hy - 112} Q0,${hy - 152} 76,${hy - 102} Q4,${hy - 128} -52,${hy - 100} Z`, { fill: LIME, stroke: INK, w: 3 });
  path(g, `M-108,${hy - 44} Q-90,${hy - 86} -46,${hy - 92} Q-84,${hy - 74} -96,${hy - 38} Z`, { fill: LIME, stroke: INK, w: 3 });
  circle(g, -14, hy + 14, 21, { fill: SKIN, stroke: INK, w: 6 });
  path(g, `M-20,${hy + 4} Q-6,${hy + 14} -20,${hy + 24}`, { stroke: SKIN_D, w: 5 });
  ellipse(g, 68, hy + 4, 14, 30, { fill: "#ffffff" });
  const expr = o.expr ?? "neutral";
  if (expr === "shocked") ellipse(g, 70, hy + 4, 6, 8, { fill: INK });
  else if (expr === "happy") path(g, `M58,${hy + 8} Q68,${hy - 6} 78,${hy + 8}`, { stroke: INK, w: 6, cap: "round" });
  else { ellipse(g, 72, hy + 4, 8, 11, { fill: INK }); circle(g, 75, hy - 1, 3, { fill: "#ffffff" }); }
  ellipse(g, 70, hy + 4, 16, 31, { stroke: INK, w: 7 });
  path(g, `M54,${hy} L-2,${hy - 2}`, { stroke: INK, w: 6, cap: "round" });
  const by = hy - (expr === "shocked" ? 52 : 40);
  path(g, `M50,${by} Q66,${by - 10} 86,${by - 2}`, { stroke: HAIR, w: 9, cap: "round" });
  if (expr === "happy") path(g, `M56,${hy + 52} Q78,${hy + 76} 94,${hy + 46} Z`, { fill: MOUTH, stroke: INK, w: 5, join: "round" });
  else if (expr === "shocked") ellipse(g, 80, hy + 60, 10, 13, { fill: MOUTH, stroke: INK, w: 5 });
  else path(g, `M62,${hy + 56} Q78,${hy + 62} 90,${hy + 50}`, { stroke: INK, w: 6, cap: "round" });
  g.restore();
  if (o.light !== undefined && o.light !== null) paintShade(g, o.light);
};

/** soft painted shadow on the side away from the light, over everything already drawn (source-atop keeps the
 *  silhouette), so the flat mascot sits in the lit 3D world like the bean cast. Ink stays near-black. */
const paintShade = (g: CanvasRenderingContext2D, light: number) => {
  const dx = Math.cos(light), dy = Math.sin(light), cx = 300, cy = 560, R = 420;
  g.save();
  g.globalCompositeOperation = "source-atop";
  const gr = g.createLinearGradient(cx + dx * R, cy + dy * R, cx - dx * R, cy - dy * R);
  gr.addColorStop(0, "rgba(40,30,80,0)"); gr.addColorStop(0.55, "rgba(40,30,80,0)"); gr.addColorStop(1, "rgba(40,30,80,0.22)");
  g.fillStyle = gr; g.fillRect(0, 0, 600, 1000);
  g.restore();
};

/** cache key for the cast.ts canvas pool (round floats so idle wobble does not redraw every frame) */
export const detectiveKey = (view: "F" | "S", o: object) =>
  `DET|${view}|` + JSON.stringify(o, (_k, v) => (typeof v === "number" ? Math.round(v * 60) / 60 : v));
