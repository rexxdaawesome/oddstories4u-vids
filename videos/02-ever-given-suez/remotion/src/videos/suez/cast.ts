// Our cast as lit flat sprites in the canal world (from the bridge short's cast.ts: canvas pool, lit cards, contact
// blobs, blinks), plus the OddStories4U detective and this story's effect cards (wind, sand, hearts, the bill, the bow).
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxBurst, fxPuff, fxShadow, fxContact, Outfit, Expr, FrontOpts, SideOpts, INK } from "./toon";
import { FPS, D0, V3, smooth, clamp01, LOT, DET_BANK, DIGGER, SHOTS, onShip, HULL_TOP, shipFor, KDIG, KTAIL, BOW_AT } from "./story";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";
import { detectiveFront, detectiveSide, detectiveKey, DetFrontOpts, DetSideOpts, ARMS, mirrorArm, DetExpr } from "./detective";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
export const SU_SWING = 2.3 / 1830; // swing canvas: rope of 1830 units = 2.3 m
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
/** world roots that hold actors (to find the scene's sun when world.ts does not pass it) */
const ROOTS = new Set<THREE.Object3D>();

/** lit flat character: cardShade() material, receives shadows (dims to the bright floor only), casts its silhouette
 *  when world.ts says so (golden). Drawn after the contact blobs (renderOrder 1). */
export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    // rim width is in output pixels: tell the card shader the render height (1920 = 1080 x 1920 frame)
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
    ROOTS.add(parent);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
/** unlit effect card: hard cut-out (ink drawings), soft see-through (dust, mist) or a multiply ground blob */
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      // no mipmaps: at grazing views the mip chain averages the blob with its white surround and it fades out
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    }
    else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; geo?: "body" | "swing"; roll?: number; size?: [number, number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
/** sun = world direction TOWARD the sun (optional: when absent the scene's shadow-casting light is used) */
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
/** head-shape seed: 7 shapes, so marching soldiers in step still share canvases */
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
/** drawing resolution by distance: [canvas w, h, scale from the 600 x 1000 design]; sized for the 1440 x 2560 final */
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

// ---------------- light ----------------
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
let LNAME: "day" | "golden" = "day";
const sunOf = (root: THREE.Object3D) => {
  let s: THREE.DirectionalLight | null = null;
  root.traverse((o) => { if (!s && o instanceof THREE.DirectionalLight && o.castShadow) s = o; });
  return s as THREE.DirectionalLight | null;
};
/** the sun of the world that is calling: the attached root whose sun target sits on this camera's view axis */
const findSun = (cam: CamInfo, out: THREE.Vector3) => {
  if (cam.sun) return out.copy(cam.sun).normalize();
  let best: THREE.DirectionalLight | null = null, err = Infinity;
  for (const r of ROOTS) {
    if (!r.parent) continue;
    const s = sunOf(r);
    if (!s) continue;
    const d = tmp.copy(s.target.position).sub(cam.pos), e = Math.abs(d.dot(cam.right)) / (d.length() || 1);
    if (e < err) { err = e; best = s; }
  }
  return best ? out.copy(best.position).sub(best.target.position).normalize() : out;
};
/** canvas angle the sun comes FROM on an upright card facing the camera, in 45-degree steps (small texture cache) */
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

/** front / side view and mirroring for someone at (x, z) walking along (dx, dz); fs = foreshortening of the walk */
const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1;
  const c = (tx * dx + tz * dz) / tl;
  return { side: c < 0.57, mirror: dx * cam.right.x + dz * cam.right.z < 0, fs: Math.round(Math.sqrt(Math.max(0, 1 - c * c)) * 20) / 20 };
};

// ---------------- life: blinks and reaction timing ----------------
/** reference expression and action changes land 0-3 f before the word onset */
const LEAD = 2 / FPS;
/** eyelid 0 open .. 1 shut. Reference: gaps 0.5-2.3 s, 4-frame blink half / shut / shut / half, plus a blink across
 *  every expression swap (the shut frames hide the swap) */
const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number, swaps: number[] = []) => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) { const k = f - Math.round((ts - LEAD) * FPS) + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13)); // next blink 0.5-2.3 s later
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

type Who = { i: number; o: Outfit; okey: string };
/** one character drawing in the 600 x 1000 design space, sized by distance, lit from the scene's sun */
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts, scale = 1): Place & { tierKey: string } => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = seedOf(who.i);
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return {
    key, x, y, z, scale, mirror, tierKey: `${w}`,
    draw: (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)),
    size: [w, h, k],
  };
};

/** ground shadow under a standing / sitting card (review rounds 2-4), multiply, blue-violet: a TIGHT contact pool right under
 *  the feet (~.5 on screen at the core) so nobody floats, plus by day (cards cast no real shadow) a lighter soft tail
 *  stretched AWAY from the sun, length ~1.6 m / tan(sun elevation), capped. Golden: world.ts casts real card shadows. */
const CONTACT: Record<"day" | "golden", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h; // feet at v = .2 of the card
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c,
      w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc,
    w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};

export type Stage = { places: Place[]; fx: FxPlace[] };

// ---------------- the OddStories4U detective (locked mascot, detective.ts) ----------------
export type DetPlace = {
  x: number; y: number; z: number; t: number; dx?: number; dz?: number; scale?: number;
  front?: DetFrontOpts; side?: DetSideOpts; forceFront?: boolean; noBlob?: boolean;
};
export const detective = (cam: CamInfo, d: DetPlace, out: Stage) => {
  const sc = d.scale ?? 1, moving = !!(d.dx || d.dz);
  const view = d.forceFront || !moving ? { side: false, mirror: false } : viewOf(cam, d.x, d.z, d.dx ?? 0, d.dz ?? 0);
  const size = tier(cam.pos.distanceTo(tmp.set(d.x, d.y + 1.2, d.z)) / sc);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror);
  const fo: DetFrontOpts = { blink: lidAt(d.t, 4242) >= 0.5, ...d.front, light }, so: DetSideOpts = { ...d.side, light };
  out.places.push({
    key: view.side ? detectiveKey("S", so) : detectiveKey("F", fo), x: d.x, y: d.y, z: d.z, scale: sc, mirror, size,
    draw: (p) => (view.side ? detectiveSide(p, so) : detectiveFront(p, fo)),
  });
  if (!d.noBlob) blob(out, d.x, d.y, d.z, sc);
};

// ---------------- effect drawings ----------------
const rad = (d: number) => (d * Math.PI) / 180;
/** wind streak with a curl, on a 600 x 160 canvas */
const fxWind = (p: Pen, k: number) => {
  const g = p.g, pts: [number, number][] = [];
  for (let i = 0; i <= 30; i++) { const u = i / 30; pts.push([20 + 520 * u, 80 + 14 * Math.sin(u * 7 + k)]); }
  const c: [number, number] = [540, 80];
  for (let i = 0; i <= 18; i++) { const a = rad(-90 + i * 22), r = 46 - i * 1.6; pts.push([c[0] + r * Math.cos(a) - 20, c[1] - 46 + 46 + r * Math.sin(a)]); }
  g.lineCap = "round"; g.lineJoin = "round";
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.strokeStyle = "rgba(255,255,255,0.92)"; g.lineWidth = 13; g.stroke();
};
/** heart on a 200 x 200 canvas */
const fxHeart = (p: Pen) => {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 40; i++) { const t = (i / 40) * Math.PI * 2; pts.push([100 + 72 * Math.sin(t) ** 3, 96 - (58 * Math.cos(t) - 22 * Math.cos(2 * t) - 9 * Math.cos(3 * t) - 4 * Math.cos(4 * t))]); }
  p.poly(pts, "#ff4f6d", 9);
  p.ell(70, 70, 14, 10, "#ffd0d8", 0);
};
/** thumbs-up like icon in a white circle, 220 x 220 */
const fxLike = (p: Pen) => {
  p.ell(110, 110, 96, 96, "#3f8cff", 9);
  p.poly([[62, 104], [92, 104], [92, 166], [62, 166]], "#ffffff", 7);
  p.poly([[100, 104], [124, 54], [140, 60], [132, 98], [168, 98], [172, 112], [160, 166], [100, 166]], "#ffffff", 7);
};
/** the bill: a long paper strip with lines and dollar signs (no words), 300 x 1000 */
const fxBill = (p: Pen) => {
  p.poly([[20, 20], [280, 20], [280, 960], [250, 990], [220, 960], [190, 990], [160, 960], [130, 990], [100, 960], [70, 990], [40, 960], [20, 975]], "#fbf8f0", 8);
  for (let i = 0; i < 13; i++) {
    const y = 120 + i * 62;
    p.stroke([[50, y], [50 + 90 + ((i * 37) % 60), y]], 8, "#9aa3b5");
    p.stroke([[200, y], [250, y]], 8, "#9aa3b5");
  }
  p.stroke([[40, 880], [260, 880]], 6, INK);
  dollar(p, 150, 60, 1.0);
  dollar(p, 210, 918, 0.8);
};
const dollar = (p: Pen, x: number, y: number, k: number) => {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 30; i++) { const u = i / 30, a = rad(-30 + 300 * u); pts.push([x + 26 * k * Math.cos(a) * (u < 0.5 ? 1 : -1), y - 16 * k + 32 * k * u + 6 * k * Math.sin(a)]); }
  p.stroke(pts, 9 * k, "#2f8a4f");
  p.stroke([[x, y - 46 * k], [x, y + 46 * k]], 7 * k, "#2f8a4f");
};
/** the bill's paper lying on the ground (flat, seen from above), 300 x 1000 */
const fxBillFloor = (p: Pen) => {
  p.poly([[20, 0], [280, 0], [280, 1000], [20, 1000]], "#fbf8f0", 8);
  for (let i = 0; i < 15; i++) { const y = 40 + i * 64; p.stroke([[50, y], [50 + 80 + ((i * 53) % 90), y]], 8, "#9aa3b5"); p.stroke([[200, y], [250, y]], 8, "#9aa3b5"); }
};
/** a giant red gift bow, 400 x 300 */
const fxBow = (p: Pen) => {
  const red = "#e0353f";
  p.poly([[200, 150], [40, 50], [20, 150], [40, 250]], red, 9);
  p.poly([[200, 150], [360, 50], [380, 150], [360, 250]], red, 9);
  p.poly([[190, 160], [130, 290], [170, 290], [200, 200]], red, 8);
  p.poly([[210, 160], [270, 290], [230, 290], [200, 200]], red, 8);
  p.ell(200, 150, 38, 36, "#c22632", 9);
};
/** a quilted mattress, 500 x 800 (upright) */
const fxMattress = (p: Pen) => {
  p.poly([[40, 40], [460, 40], [460, 760], [40, 760]], "#e9eef7", 10);
  p.poly([[40, 40], [460, 40], [460, 90], [40, 90]], "#bcd0ee", 8);
  p.poly([[40, 710], [460, 710], [460, 760], [40, 760]], "#bcd0ee", 8);
  for (let i = 1; i < 6; i++) for (let j = 1; j < 4; j++) p.dot(40 + j * 105, 90 + i * 104, 7, "#9fb0cf");
};
/** sand spray, 400 x 300, t in 0..1 */
const fxSand = (p: Pen, t: number) => {
  for (let i = 0; i < 9; i++) {
    const a = rad(200 + i * 17), d = 40 + 150 * t * (0.7 + 0.3 * ((i * 7) % 3) / 2), r = (38 + 14 * (i % 3)) * (1 - 0.55 * t);
    p.ell(200 + d * Math.cos(a), 250 + d * 0.8 * Math.sin(a), r, r * 0.8, `rgba(226,196,140,${(1 - t * 0.9).toFixed(3)})`, 0);
  }
};
/** dredge spout (water + sand arc), 600 x 300 */
const fxSpout = (p: Pen, ph: number) => {
  for (let i = 0; i < 14; i++) {
    const u = ((i / 14 + ph) % 1), x = 40 + 520 * u, y = 260 - 420 * u * (1 - u) * 1.6, r = 18 + 20 * u;
    p.ell(x, y, r, r * 0.8, u < 0.5 ? "rgba(190,160,110,0.9)" : "rgba(200,225,235,0.85)", 0);
  }
};

const q2 = (v: number) => Math.round(v * 30) / 30;
const LEADT = 2 / FPS;
const at = (t: number, ts: number) => t >= ts - LEADT;

// ---------------- the mattress man (shot 14) ----------------
const MATT: Outfit = { jacket: "#e07b39", pants: "#3b4a6a", boots: "#4a3426", hat: "cap", cap: "#2f6fb5" };
const mattress = (cam: CamInfo, t: number, out: Stage) => {
  // he walks left into the wind, then the wind takes the mattress (and him) to the right
  const u = smooth((t - 70.9) / 4.5), x = LOT[0] - 0.6 * smooth((t - 69.5) / 1.4) + 8.4 * u ** 1.4, z = LOT[2];
  const pose = 0.5 + 0.5 * smooth((t - 70.5) / 0.6);
  const so: SideOpts = { mode: "push", pose, expr: t > 73.2 ? "shock" : "nervous", blink: lidAt(t, 31) };
  const d = cam.pos.distanceTo(tmp.set(x, D0 + 1.2, z)), [w, h, k] = tier(d), light = light2D(cam, true);
  const s2: SideOpts = { ...so, light, seed: 3 };
  out.places.push({ key: `M|${fkey(s2)}`, x, y: D0, z, mirror: true, size: [w, h, k], draw: (p) => bodySide(p, MATT, s2) });
  blob(out, x, D0, z);
  // the mattress: upright in front of him (screen left), tipping with the gusts
  const tilt = -0.12 - 0.18 * u + 0.06 * Math.sin(t * 5.3);
  out.fx.push({ key: "mattress", cw: 500, ch: 800, draw: fxMattress, x: x - 0.95, y: D0 + 1.12 + 0.05 * Math.sin(t * 4), z: z - 0.05, w: 1.25, h: 2.0, rot: tilt });
  // wind streaks blowing left to right
  for (let i = 0; i < 6; i++) {
    const ph = ((t * 0.9 + i * 0.23) % 1), y = D0 + 0.5 + ((i * 0.37) % 1) * 2.4;
    out.fx.push({ key: `wind${i % 3}`, cw: 600, ch: 160, draw: (p) => fxWind(p, i % 3), x: LOT[0] - 9 + 20 * ph, y, z: z + 2.5 + (i % 3), w: 3.2, h: 0.85, soft: true });
  }
};

/** wind streaks drifting across a point of interest (soft cards facing the camera) */
const windAt = (t: number, c: V3, n: number, spread: number, size: number, out: Stage, dir = 1) => {
  for (let i = 0; i < n; i++) {
    const ph = ((t * 0.55 + i * 0.137) % 1), a = (i * 0.618) % 1, b = (i * 0.381) % 1;
    out.fx.push({ key: `wind${i % 3}`, cw: 600, ch: 160, draw: (p) => fxWind(p, i % 3),
      x: c[0] + dir * (ph - 0.5) * spread, y: c[1] + (a - 0.3) * spread * 0.35, z: c[2] + (b - 0.5) * spread * 0.6, w: size, h: size * 0.27, soft: true });
  }
};

// ---------------- everything with a face, per shot ----------------
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  const [dx, , dz] = DET_BANK;
  const det = (front: DetFrontOpts, o: Partial<DetPlace> = {}) => detective(cam, { x: dx, y: D0, z: dz, t, front, ...o }, out);
  switch (id) {
    case 1: case 6: case 7: det({ expr: "neutral", magnifier: "r", armR: ARMS.waveR }); break;
    case 2: det({ expr: "smug", magnifier: "r", armR: ARMS.waveR, look: [-6, 0] }); break;
    case 3: break;
    case 4: {
      const sway = 4 * Math.sin(t * 6);
      det({ expr: at(t, 22.48) ? "shocked" : "neutral", armL: mirrorArm(ARMS.upR), armR: at(t, 22.48) ? ARMS.shrugR : ARMS.hipR, headTilt: -6 + sway });
      windAt(t, [dx, D0 + 1.6, dz], 9, 7, 1.1, out);
      windAt(t, [10, 20, -10], 14, 160, 30, out);
      break;
    }
    case 5: {
      det({ expr: "shocked", armL: ARMS.shrugL, armR: ARMS.shrugR });
      const sh = shipFor(5, t), bow = BOW_AT(sh);
      const u = (t - KDIG) / 1.2;
      if (u >= 0 && u < 1) for (const [ox, oz, k] of [[0, 0, 1], [-6, 8, 0.8], [5, -10, 0.9]] as const)
        out.fx.push({ key: `sand${q2(u)}`, cw: 400, ch: 300, draw: (p) => fxSand(p, q2(u)), x: bow[0] - 6 + ox, y: 4 + 3 * k, z: bow[2] - 4 + oz, w: 16 * k, h: 12 * k, soft: true });
      const v = (t - KTAIL) / 1.2;
      if (v >= 0 && v < 1) {
        const st: V3 = onShip(sh, -100, 0, 0);
        for (const [ox, oz, k] of [[0, 0, 1], [6, -6, 0.8]] as const)
          out.fx.push({ key: `sand${q2(v)}`, cw: 400, ch: 300, draw: (p) => fxSand(p, q2(v)), x: st[0] + ox, y: 6 + 4 * k, z: st[2] + oz, w: 24 * k, h: 18 * k, soft: true });
      }
      break;
    }
    case 8: {
      const hero = at(t, 41.4);
      det({ expr: hero ? "happy" : "neutral", armR: hero ? ARMS.upR : ARMS.waveR, magnifier: hero ? null : "r" }, { x: DIGGER[0] + 4, z: DIGGER[2] + 6 });
      if (hero) for (let i = 0; i < 9; i++) {
        const age = ((t - 41.3) * 0.55 + i * 0.111) % 1, pop = Math.min(1, age * 6) * (age > 0.8 ? (1 - age) / 0.2 : 1);
        if (pop < 0.03) continue;
        const like = i % 3 === 0, sz = (like ? 0.75 : 0.6) * pop;
        out.fx.push({ key: like ? "like" : "heart", cw: like ? 220 : 200, ch: like ? 220 : 200, draw: like ? fxLike : fxHeart,
          x: DIGGER[0] - 1.5 + ((i * 0.618) % 1) * 4, y: D0 + 3.5 + age * 4.5, z: DIGGER[2] - 1 + ((i * 0.37) % 1) * 2, w: sz, h: sz, rot: 0.3 * Math.sin(age * 7 + i) });
      }
      break;
    }
    case 9: det({ expr: "shocked", armL: ARMS.shrugL, armR: ARMS.shrugR, headTilt: 4 }); break;
    case 11: { const j = Math.abs(Math.sin(t * 7)) * 18; det({ expr: "happy", armL: mirrorArm(ARMS.upR), armR: ARMS.upR, legs: [[0, -j], [0, -j]], bob: -j }); break; }
    case 13: {
      det({ expr: "thinking", armR: ARMS.chinR, magnifier: "l", armL: [[-150, -40], [-150, 60]] });
      if (t > 65.4) { const sh = shipFor(13, t); windAt(t, onShip(sh, 0, 22, 0) as V3, 16, 90, 16, out); }
      break;
    }
    case 14: mattress(cam, t, out); break;
    case 15: {
      const shrug = at(t, 81.4);
      det(shrug ? { expr: at(t, 83.9) ? "smug" : "sad", armL: ARMS.shrugL, armR: ARMS.shrugR } : { expr: "shocked", armR: ARMS.upR, armL: ARMS.hipR ? mirrorArm(ARMS.hipR) : undefined });
      if (!shrug) {
        // the bill hangs from his raised right hand to the sand, then runs along the ground toward the lens
        const rx = cam.right.x, rz = cam.right.z, hx = dx + rx * 0.5, hz = dz + rz * 0.5;
        const unroll = smooth((t - 77.3) / 1.6);
        const fwdx = cam.pos.x - dx, fwdz = cam.pos.z - dz, fl = Math.hypot(fwdx, fwdz), fx = fwdx / fl, fz = fwdz / fl;
        out.fx.push({ key: "bill", cw: 300, ch: 1000, draw: fxBill, x: hx + fx * 0.12, y: D0 + 1.53 - 0.78, z: hz + fz * 0.12, w: 0.48, h: 1.6 });
        const L = 3.2 * unroll;
        if (L > 0.05) out.fx.push({ key: "billFloor", cw: 300, ch: 1000, draw: fxBillFloor, x: hx + fx * (0.12 + L / 2), y: D0 + 0.03, z: hz + fz * (0.12 + L / 2), w: 0.48, h: L, flat: true, rot: Math.atan2(-fx, -fz) + Math.PI });
      }
      break;
    }
    case 17: det({ expr: "happy", armR: ARMS.pointR, armL: mirrorArm(ARMS.hipR), headTilt: 5 * Math.sin(t * 9) }); break;
    case 18: {
      if (t < 104.9) {
        const sh = shipFor(18, t), p = onShip(sh, -69.5, HULL_TOP + 27.4, 16.6);
        detective(cam, { x: p[0], y: p[1], z: p[2], t, front: { expr: "shocked", armL: mirrorArm(ARMS.upR), armR: ARMS.upR }, noBlob: true }, out);
        windAt(t, [p[0], p[1] + 1.5, p[2]], 8, 10, 1.6, out);
      } else det(at(t, 106.48) ? { expr: "happy", armR: ARMS.waveR } : { expr: "smug", armR: ARMS.pointR, headTilt: -4 });
      break;
    }
  }
  return out;
};
export { FPS };
