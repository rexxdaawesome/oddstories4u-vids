
// ---------------- School cast for "The Kid Who Called the Main Office" (appended after toonbase.js + roman.js) ----------------
// Odd Rick (locked OddStories4U mascot) redrawn with the claude-animated-shorts Pen: bean head, plum thick-thin ink,
// stick limbs, ink-dot hands. His own look is kept: spiky dark-brown hair with lime streaks, ears, big white round
// glasses with dot eyes, brown brows, soft blush, small smile, green suit, lime lapels/tie/pocket bars/button, white shirt,
// dark-green trousers, brown shoes.
const R_SKIN = "#fbdcc8", R_HAIR = "#3a2620", R_LIME = "#b8f01e", R_SUIT = "#3d7a1d", R_PANTS = "#285214", R_SHOE = "#5a3420",
  R_SHIRT = "#fbfbf6", R_BLUSH = "#f6a3a3";

const RICK_FACE = {
  neutral: { eye: "dot", brow: [0, -1], mouth: "smirk" }, happy: { eye: "happy", brow: [-3, -3], mouth: "grin" },
  shock: { eye: "pin", brow: [-8, -7], mouth: "O" }, stern: { eye: "dot", brow: [5, -3], mouth: "frown" },
  smug: { eye: "lid", brow: [2, -3], mouth: "smirk" }, talk: { eye: "dot", brow: [3, -2], mouth: "O" },
  shout: { eye: "pin", brow: [-6, -6], mouth: "laugh" }, sad: { eye: "dot", brow: [-4, 3], mouth: "frown" },
};

const rickArm = (side, pose, tcx, T, chin, HH, H, cx, hc, u) => {
  const s = [tcx + side * 0.85 * T.a, chin + 0.12 * HH], X = (k) => tcx + side * (T.a * 1.1 + k * u);
  switch (pose) {
    case "point": return [s, [X(28), s[1] - 0.02 * HH], [X(62), s[1] - 0.1 * HH]];
    case "up": return [s, [X(14), s[1] - 0.3 * HH], [X(22), s[1] - 0.75 * HH]];
    case "hip": return [s, [X(22), s[1] + 0.3 * HH], [tcx + side * T.a * 0.95, s[1] + 0.85 * HH]];
    case "hold": return [s, [X(6), s[1] + 0.45 * HH], [tcx + side * 0.35 * T.a, s[1] + 0.5 * HH]];         // clipboard / slip in front
    case "radio": return [s, [X(16), s[1] + 0.1 * HH], [cx + side * (H.a + 8 * u), hc + 0.2 * H.b]];   // walkie to the mouth
    case "stamp": return [s, [X(20), s[1] - 0.1 * HH], [X(16), s[1] - 0.45 * HH]];
    case "chin": return [s, [X(10), s[1] + 0.35 * HH], [cx + side * 10 * u, hc + 0.95 * H.b]];
    default: return [s, [X(4), s[1] + 0.48 * HH], [X(3), chin + 1.04 * HH]];
  }
};

/** Odd Rick front view. opts: expr, blink, look, L, R (arm poses), tilt, headTilt, bob, talk (0..1 mouth), prop L/R */
export const rickFront = (p, opts = {}) => {
  const { expr = "neutral", blink = 0, look = 0, L = "hang", R = "hang", tilt = 0, headTilt = 0, bob = 0, light = rad(-120), step = 0 } = opts;
  const seed = 5, H = headBlob(seed, 118, 0), W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975, cx = 300;
  const torsoBot = sole - 1.38 * HH - bob * HH, chin = torsoBot - 1.08 * HH, hc = chin - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u;
  p.rot = null;
  // legs
  for (const side of [-1, 1]) {
    const up = step ? Math.max(0, Math.sin(Math.PI * 2 * (step + (side > 0 ? 0.5 : 0)))) * 30 : 0;
    const hx = cx + side * 16 * u, fx = cx + side * 22 * u, fy = sole - 4 * u - up;
    p.stroke(curve([hx, hipY], [(hx + fx) / 2 + side * 2 * u, (hipY + fy) / 2], [fx, fy]), 5.8 * u, mix(R_PANTS, INK, 0.35));
    p.stroke([[fx - side * 3 * u, fy], [fx + side * 14 * u, fy + 0.5 * u]], 9 * u + 3, INK);
    p.stroke([[fx - side * 3 * u, fy], [fx + side * 14 * u, fy + 0.5 * u]], 9 * u, R_SHOE);
  }
  p.rot = tilt ? [rad(tilt), cx, hipY] : null;
  const T = { a: (0.4 * W) / 1.06, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: 0.12, asym: 0, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = cx, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const arms = [rickArm(-1, L, tcx, T, chin, HH, H, cx, hc, u), rickArm(1, R, tcx, T, chin, HH, H, cx, hc, u)];
  const front = (pose) => pose === "hold" || pose === "chin";
  const armCol = mix(R_SUIT, INK, 0.45);
  const drawArm = (a, i) => {
    p.stroke(curve(a[0], a[1], a[2]), 5.2 * u, armCol);
    p.dot(a[2][0], a[2][1], 5.5 * u); HANDS[i] = p.P(a[2][0], a[2][1]);
    if ((i ? R : L) === "point") { const dx = a[2][0] - a[1][0], dy = a[2][1] - a[1][1], l = Math.hypot(dx, dy); p.stroke([a[2], [a[2][0] + dx / l * 14 * u, a[2][1] + dy / l * 14 * u]], 2.6 * u); }
  };
  arms.forEach((a, i) => { if (!front(i ? R : L)) drawArm(a, i); });
  // suit torso
  p.gradFill(tp, R_SUIT, mul(R_SUIT, SH_CLOTH), light);
  p.clip(tp, () => {
    const nv = chin + 0.55 * HH;
    p.poly([[tcx - 0.42 * T.a, chin - 0.1 * HH], [tcx + 0.42 * T.a, chin - 0.1 * HH], [tcx, nv]], R_SHIRT, 1.6 * u);      // shirt V
    p.poly([[tcx - 5 * u, chin + 0.02 * HH], [tcx + 5 * u, chin + 0.02 * HH], [tcx + 7 * u, nv - 0.08 * HH], [tcx, nv + 0.02 * HH], [tcx - 7 * u, nv - 0.08 * HH]], R_LIME, 1.6 * u); // tie
    for (const s of [-1, 1]) p.poly([[tcx + s * 0.42 * T.a, chin - 0.1 * HH], [tcx + s * 0.62 * T.a, chin + 0.05 * HH], [tcx + s * 0.3 * T.a, chin + 0.32 * HH], [tcx + s * 4 * u, nv + 0.04 * HH]], R_LIME, 1.6 * u); // lapels
    for (const s of [-1, 1]) p.poly(rrect(tcx + s * 0.5 * T.a - 9 * u, torsoBot - 0.42 * HH, tcx + s * 0.5 * T.a + 9 * u, torsoBot - 0.37 * HH, 1.5 * u), R_LIME, 1.2 * u); // pocket bars
    p.ell(tcx, torsoBot - 0.26 * HH, 3.4 * u, 3.4 * u, R_LIME, 1.2 * u);       // button
  });
  p.inkRing(tp, ow, thick);
  arms.forEach((a, i) => { if (front(i ? R : L)) drawArm(a, i); });
  // head
  const [cpx, cpy] = rotAbout([cx, chin], rad(tilt), [cx, hipY]);
  const Ah = tilt + headTilt;
  p.rot = Ah ? [rad(Ah), cx, chin, cpx - cx, cpy - chin] : null;
  const hp = blobPts(cx, hc, H);
  // spiky hair mass behind the head
  const spikes = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26, a = rad(175 + t * 190), r = i % 2 ? 1.02 : 1.36 + 0.12 * Math.sin(i * 2.3);
    spikes.push([cx + Math.cos(a) * H.a * r * 1.02, hc - 0.08 * HH + Math.sin(a) * H.b * r * 1.05]);
  }
  p.poly(spikes, R_HAIR, 0); p.inkRing(spikes, ow * 0.9, thick, 0.3);
  // ears
  for (const s of [-1, 1]) { const ep = ellPts(cx + s * 0.98 * H.a, hc + 0.05 * H.b, 0.16 * H.a, 0.22 * H.b, 0, 360, 0, 24); p.shadedFill(ep, R_SKIN, mul(R_SKIN, SH_SKIN), light, 0.2 * H.a); p.poly(ep, null, ow * 0.7); }
  p.shadedFill(hp, R_SKIN, mul(R_SKIN, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  // fringe: spiky bangs + lime streaks
  const fringe = [];
  for (let i = 0; i <= 14; i++) { const t = i / 14, x = cx - 1.02 * H.a + t * 2.04 * H.a, top = hc - 1.05 * H.b + 0.25 * H.b * Math.pow(2 * t - 1, 2); fringe.push([x, i % 2 ? top + 0.42 * H.b : top + 0.18 * H.b]); }
  const fr = [[cx + 1.06 * H.a, hc - 0.1 * H.b], [cx + 0.9 * H.a, hc - 0.95 * H.b], [cx, hc - 1.22 * H.b], [cx - 0.9 * H.a, hc - 0.95 * H.b], [cx - 1.06 * H.a, hc - 0.1 * H.b], ...fringe];
  p.clip(hp.concat([]), () => {});
  p.poly([[cx - 1.08 * H.a, hc - 0.2 * H.b], ...fringe, [cx + 1.08 * H.a, hc - 0.2 * H.b], [cx + 0.95 * H.a, hc - 1.0 * H.b], [cx, hc - 1.25 * H.b], [cx - 0.95 * H.a, hc - 1.0 * H.b]], R_HAIR, ow * 0.8);
  for (const k of [-0.45, 0.1, 0.55]) p.poly([[cx + k * H.a - 6 * u, hc - 1.05 * H.b], [cx + k * H.a + 9 * u, hc - 1.12 * H.b], [cx + (k + 0.12) * H.a, hc - 0.62 * H.b]], R_LIME, 1.4 * u);
  // blush
  for (const s of [-1, 1]) p.ell(cx + s * 0.55 * H.a, hc + 0.38 * H.b, 0.16 * H.a, 0.08 * H.b, R_BLUSH + "aa", 0);
  // glasses + eyes
  const F = RICK_FACE[expr] || RICK_FACE.neutral, lid = lidOf(blink), gy = hc - 0.02 * H.b, gr = 17 * u, ex = 22 * u;
  for (const s of [-1, 1]) {
    const x = cx + s * ex;
    p.ell(x, gy, gr, gr, "#ffffff", 3.2 * u);
    const lx = x + look * 4 * u;
    if (lid >= 1) p.stroke([[x - 7 * u, gy], [x + 7 * u, gy]], 3.4 * u);
    else if (F.eye === "happy") p.arc(x, gy + 3 * u, 7 * u, 5 * u, 200, 340, 3.4 * u);
    else if (F.eye === "lid") { p.ell(lx, gy, 4.5 * u, 4.5 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, gy], [x + 9 * u, gy]], 3 * u); }
    else if (F.eye === "pin") p.dot(lx, gy, 2.8 * u);
    else p.ell(lx, gy + u, 4.4 * u, 5.6 * u, INK, 0);
    const [dI, dO] = F.brow, by = gy - gr - 7 * u;
    taper(p, [x - s * 10 * u, by + dI * u], [x + s * 10 * u, by + dO * u], 5.5 * u, 2.5 * u, R_HAIR);
  }
  p.stroke([[cx - ex + gr, gy - 2 * u], [cx + ex - gr, gy - 2 * u]], 3 * u);
  mouth(p, opts.talk > 0.5 ? "O" : F.mouth, cx + 2 * u, hc + 0.5 * H.b, u, opts.talk > 0.5 ? 0.7 : 1);
  p.rot = null;
};

// ---------- kids / adults built on romanFront ----------
Object.assign(OUTFITS, {
  jayden: { tunic: "#f0862a", skin: "#f5c9a0", hair: "#2b1d16" },
  marcus: { tunic: "#3f78c8", skin: "#a8724c", hair: "#16100c" },
  kidA: { tunic: "#d64f6b", skin: "#ffe2c2", hair: "#c9862f" },
  kidB: { tunic: "#56a15a", skin: "#ecd0b6", hair: "#4a2e1e" },
  kidC: { tunic: "#8a62c4", skin: "#c99067", hair: "#1e1714" },
  kidD: { tunic: "#e0b437", skin: "#f5c9a0", hair: "#6b3b22" },
  sec: { tunic: "#8a5bc4", skin: "#ffe2c2", hair: "#6b3b22", dress: "#7a4fb0" },
  teacher: { tunic: "#3f6a6f", skin: "#ecd0b6", hair: "#4a3020", moustache: "#4a3020" },
});
/** kid / adult card: romanFront + hood strings for kids, a bun for the secretary */
export const person = (p, key, opts = {}) => {
  const O = OUTFITS[key], seed = opts.seed ?? 3;
  if (O.dress) { const H = headBlob(seed, 118, opts.facing || 0), hc = headCenter(seed); p.ell(300, hc - H.b * 0.95, 0.42 * H.a, 0.36 * H.b, O.hair, 5); }
  romanFront(p, key, opts);
};

// ---------- props held at a hand (call after drawing the character, HANDS holds the hand points) ----------
export const propAt = (p, kind, i = 1, k = 1) => {
  const [x, y] = HANDS[i], g = p.g; g.save(); g.translate(x, y); g.scale(k, k);
  const P0 = (pts) => pts;
  switch (kind) {
    case "clipboard":
      p.poly(rrect(-58, -30, 58, 120, 8), "#a8743e", 5); p.poly(rrect(-46, -14, 46, 110, 3), "#ffffff", 3);
      p.poly(rrect(-20, -38, 20, -22, 4), "#c9ccd2", 3);
      for (let j = 0; j < 7; j++) p.stroke([[-34, 8 + j * 14], [j === 3 ? 10 : 30, 8 + j * 14]], 3, j === 3 ? "#d8272f" : "#8a8f99");
      break;
    case "radio":
      p.poly(rrect(-20, -46, 20, 40, 7), "#2b2b31", 4); p.stroke([[12, -46], [14, -96]], 6); p.dot(14, -98, 6);
      p.poly(rrect(-12, -34, 12, -12, 3), "#9fd06a", 2); for (let j = 0; j < 3; j++) p.stroke([[-12, 0 + j * 9], [12, 0 + j * 9]], 3, "#55555e");
      break;
    case "mug":
      p.poly([[-26, -38], [26, -38], [22, 28], [-22, 28]], "#f4f1ea", 4); p.arc(34, -6, 14, 16, -90, 90, 7);
      p.ell(0, -38, 26, 7, "#6b3a1c", 3);
      break;
    case "slip":
      p.poly([[-48, -36], [48, -40], [52, 60], [-44, 64]], "#ffb3c7", 4);
      g.font = "900 22px Arial Black, Arial"; g.fillStyle = "#b0213f"; g.textAlign = "center"; g.fillText("WRITE-UP", 2, -10);
      for (let j = 0; j < 3; j++) p.stroke([[-30, 14 + j * 14], [32, 12 + j * 14]], 3, "#c86b85");
      break;
    case "award":
      p.poly(rrect(-64, -46, 64, 46, 6), "#fff8e1", 5); p.poly(rrect(-56, -38, 56, 38, 4), null, 3);
      g.font = "900 16px Arial Black, Arial"; g.fillStyle = "#3a2a10"; g.textAlign = "center"; g.fillText("STUDENT OF", 0, -12); g.fillText("THE MONTH", 0, 8);
      p.ell(38, 26, 14, 14, "#f2c230", 3); p.poly([[30, 36], [24, 56], [34, 50], [40, 58], [44, 38]], "#d8272f", 2);
      break;
  }
  g.restore();
};

// ---------- 2D effect cards ----------
/** big "RING!" burst text */
export const fxText = (p, txt, t, col = "#ffffff") => {
  const g = p.g; g.save(); g.translate(300, 500); const s = 0.6 + 0.5 * M_back(Math.min(1, t * 3)); g.scale(s, s); g.rotate(-0.12);
  g.font = "900 150px Arial Black, Arial"; g.textAlign = "center"; g.lineJoin = "round"; g.lineWidth = 26; g.strokeStyle = INK; g.strokeText(txt, 0, 0);
  g.fillStyle = col; g.fillText(txt, 0, 0); g.restore();
};
const M_back = (t, s = 1.7) => { t = Math.max(0, Math.min(1, t)) - 1; return t * t * ((s + 1) * t + s) + 1; };
/** coffee splash (brown droplets arc), t 0..1 */
export const fxCoffee = (p, t) => {
  for (let i = 0; i < 9; i++) { const a = rad(200 + i * 16), d = 60 + 260 * t, x = 300 + Math.cos(a) * d, y = 520 + Math.sin(a) * d * 0.8 + 260 * t * t; p.ell(x, y, 26 - i, 30 - i, "#7a4320", 5); }
  p.ell(300, 520 + 40 * t, 70 * (1 - t * 0.4), 40, "#8a4c24", 6);
};
/** motion ticks around a pressed button */
export const fxTicks = (p, t) => { for (let i = 0; i < 7; i++) { const a = rad(-80 + i * 26), r0 = 120 + 40 * t, r1 = 220 + 60 * t; p.line([[300 + Math.cos(a) * r0, 500 + Math.sin(a) * r0], [300 + Math.cos(a) * r1, 500 + Math.sin(a) * r1]], "#ffffff", 16); } };
/** sparkles */
export const fxSpark = (p, t) => { for (let i = 0; i < 6; i++) { const a = t * 2 + i * 1.05, x = 300 + Math.cos(a) * 200, y = 500 + Math.sin(a * 1.3) * 260, r = 30 + 12 * Math.sin(t * 9 + i), pts = []; for (let k = 0; k < 8; k++) { const rr = k % 2 ? r * 0.3 : r, b = rad(k * 45); pts.push([x + rr * Math.cos(b), y + rr * Math.sin(b)]); } p.poly(pts, "#ffe066", 5); } };
/** sweat drop */
export const fxSweat = (p) => p.poly([[300, 380], [350, 520], [300, 580], [250, 520]], "#9fd4ff", 10);
