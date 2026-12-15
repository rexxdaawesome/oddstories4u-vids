// The Suez Canal as one three.js scene: sky, desert, sandy banks, canal water, the Great Bitter Lake, the Ever Given
// (hull, deckhouse, funnel, ~1000 containers), the convoy / the queue, tugs, a dredger, the digger, the football
// fields, the parking lot, and the cast. update(id, f, camera) poses everything for shot `id` at frame f.
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit } from "./build";
import { ctex, rep, rng, waterNear, waterFar, cloudHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, LFB, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import {
  FPS, D0, CW, BANK, LAKE, LAKE_R, LOT, DIGGER, SHOTS, ShotDef, V3, camAt, shipFor, onShip, Ship, HULL_TOP, QZ0, QGAP, QN, smooth, WEDGED,
} from "./story";

export const loadKit = () => Promise.resolve({} as Kit);

// ---------------- painted textures ----------------
const sandTex = () => ctex("sandHD", 1024, 1024, (g, r) => {
  g.fillStyle = "#e3c58f"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 900; i++) {
    const x = r() * 1024, y = r() * 1024, w = 20 + r() * 90, h = 4 + r() * 9;
    g.fillStyle = r() < 0.5 ? "rgba(214,178,118,0.55)" : "rgba(240,214,166,0.55)";
    g.beginPath(); g.ellipse(x, y, w, h, 0.15 * (r() - 0.5), 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? "rgba(180,142,90,0.5)" : "rgba(250,232,196,0.6)"; g.fillRect(r() * 1024, r() * 1024, 3, 3); }
});
const slopeTex = () => ctex("slopeHD", 512, 512, (g, r) => {
  g.fillStyle = "#d2b07a"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 400; i++) {
    const x = r() * 512, y = r() * 512;
    g.fillStyle = r() < 0.5 ? "rgba(178,140,88,0.6)" : "rgba(232,204,152,0.6)";
    g.beginPath(); g.ellipse(x, y, 8 + r() * 26, 3 + r() * 5, 0, 0, Math.PI * 2); g.fill();
  }
  // a few rip-rap stones near the water line
  for (let i = 0; i < 90; i++) { g.fillStyle = r() < 0.5 ? "#a99a86" : "#bfb19c"; g.beginPath(); g.ellipse(r() * 512, 440 + r() * 70, 9 + r() * 10, 6 + r() * 6, r(), 0, Math.PI * 2); g.fill(); }
});
const windowsTex = () => ctex("deckhouse", 512, 1024, (g) => {
  g.fillStyle = "#f2f0ea"; g.fillRect(0, 0, 512, 1024);
  for (let row = 0; row < 11; row++) {
    const y = 40 + row * 90;
    g.fillStyle = row === 0 ? "#2b3e55" : "#3d5470";
    if (row === 0) g.fillRect(10, y - 10, 492, 46);
    else for (let c = 0; c < 8; c++) g.fillRect(24 + c * 62, y, 38, 30);
    g.fillStyle = "#cfcac0"; g.fillRect(0, y + 52, 512, 6);
  }
});
const pitchTex = () => ctex("pitch", 512, 800, (g) => {
  for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? "#5fa548" : "#6db455"; g.fillRect(0, i * 80, 512, 80); }
  g.strokeStyle = "#f7f7f2"; g.lineWidth = 9;
  g.strokeRect(24, 24, 464, 752); g.beginPath(); g.moveTo(24, 400); g.lineTo(488, 400); g.stroke();
  g.beginPath(); g.arc(256, 400, 70, 0, Math.PI * 2); g.stroke();
  g.strokeRect(146, 24, 220, 110); g.strokeRect(146, 666, 220, 110);
});
const lotTex = () => ctex("lot", 1024, 1024, (g, r) => {
  g.fillStyle = "#6b6c72"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 3000; i++) { g.fillStyle = r() < 0.5 ? "rgba(90,90,96,0.6)" : "rgba(128,128,134,0.6)"; g.fillRect(r() * 1024, r() * 1024, 4, 4); }
  g.strokeStyle = "#f2f0e6"; g.lineWidth = 8;
  for (const y0 of [60, 640]) for (let i = 0; i <= 12; i++) { g.beginPath(); g.moveTo(40 + i * 78, y0); g.lineTo(40 + i * 78, y0 + 320); g.stroke(); }
});
const tireTex = () => ctex("tire", 64, 64, (g) => { g.fillStyle = "#2b2b30"; g.fillRect(0, 0, 64, 64); });

// ---------------- geometry helpers ----------------
/** flat quad at height y covering x0..x1, z0..z1, facing up */
const flat = (x0: number, x1: number, z0: number, z1: number, y: number, u: number, v: number) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(Array(6).fill([0, 1, 0]).flat(), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
};
/** bank slope strip from (xw, 0) at the water to (xt, D0) at the top, along z0..z1 (faces up) */
const slope = (xw: number, xt: number, z0: number, z1: number) => {
  const g = new THREE.BufferGeometry(), yb = -2.5, xb = xw - ((xt - xw) / D0) * 2.5, L = (z1 - z0) / 12;
  let p = [xb, yb, z0, xt, D0, z0, xt, D0, z1, xb, yb, z0, xt, D0, z1, xb, yb, z1];
  let uv = [0, 0, 1, 0, 1, L, 0, 0, 1, L, 0, L];
  if (xt < xw) { // mirrored side: reverse the winding so the face points up
    const P = (i: number) => p.slice(i * 3, i * 3 + 3), U = (i: number) => uv.slice(i * 2, i * 2 + 2);
    const order = [0, 2, 1, 3, 5, 4];
    p = order.flatMap(P); uv = order.flatMap(U);
  }
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
};
const beamBetween = (a: THREE.Vector3, b: THREE.Vector3, th: number) => {
  const g = new THREE.BoxGeometry(th, a.distanceTo(b), th);
  const m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5),
    new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()), V(1, 1, 1));
  return g.applyMatrix4(m);
};
const C = (hex: string) => lam("c" + hex, () => ({ color: hex }));

/** hull outline seen from above (x along the ship, y = starboard), bow at +x */
const hullShape = (L: number, B: number) => {
  const s = new THREE.Shape(), h = L / 2, b = B / 2;
  s.moveTo(-h, -b * 0.92);
  s.quadraticCurveTo(-h, -b, -h + 4, -b);
  s.lineTo(h - 58, -b);
  s.bezierCurveTo(h - 26, -b, h - 5, -b * 0.3, h, 0);
  s.bezierCurveTo(h - 5, b * 0.3, h - 26, b, h - 58, b);
  s.lineTo(-h + 4, b);
  s.quadraticCurveTo(-h, b, -h, b * 0.92);
  s.closePath();
  return s;
};
/** a hull slab from y0 to y1 (shape plane -> horizontal) */
const hullSlab = (L: number, B: number, y0: number, y1: number) => {
  const g = new THREE.ExtrudeGeometry(hullShape(L, B), { depth: y1 - y0, bevelEnabled: false, curveSegments: 10 });
  g.rotateX(Math.PI / 2); // shape y -> world z, extrusion -> -y
  g.translate(0, y1, 0);
  return g;
};

const CONT = ["#2f7d4f", "#b8403a", "#2f5f9e", "#d9822b", "#2c8c8c", "#8a8d90", "#7a2f3a", "#d9b43a", "#e8e4da", "#4a6b8a"];

/** a container ship as one group: local +x = bow, y up (waterline 0), +z = starboard. full = the Ever Given's detail */
const makeShip = (L: number, B: number, seed: number, full: boolean, hullCol = "#2c5e45") => {
  const G = new THREE.Group(), r = rng(seed), k = L / 200;
  const top = HULL_TOP * k;
  const red = C("#a8362f"), hull = C(hullCol), deck = C("#8f8b84"), white = C("#f2f0ea"), dark = C("#2a2d33");
  const add = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => { const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; mesh.receiveShadow = true; G.add(mesh); return mesh; };
  add(hullSlab(L, B, -10 * k, 0.8 * k), [red, red]);
  add(hullSlab(L, B, 0.8 * k, top), [deck, hull]);
  // white boot-top line just above the waterline
  add(hullSlab(L * 1.002, B * 1.01, 0.6 * k, 1.3 * k), [white, white]);
  // deckhouse (accommodation + bridge) near the stern, bridge wings across the full beam, funnel behind
  const dhx0 = -L / 2 + 16 * k, dhx1 = dhx0 + 14 * k, dhTop = top + 27.4 * k;
  const winM = full ? lam("deckhouseM", () => ({ map: windowsTex() })) : white;
  add(boxGeo(V(dhx0, top, -B * 0.42), V(dhx1, dhTop - 1.2 * k, B * 0.42)), winM);
  add(boxGeo(V(dhx0 + 1 * k, dhTop - 3.2 * k, -B / 2 - 0.6 * k), V(dhx1 - 1 * k, dhTop - 1.2 * k, B / 2 + 0.6 * k)), white); // wings
  add(boxGeo(V(dhx0 + 1 * k, dhTop - 1.2 * k, -B * 0.3), V(dhx1 - 1 * k, dhTop, B * 0.3)), white);
  add(boxGeo(V(dhx0 + 3 * k, dhTop, -0.4), V(dhx0 + 4 * k, dhTop + 6 * k, 0.4)), dark); // mast
  const fx0 = -L / 2 + 4 * k;
  add(boxGeo(V(fx0, top, -4.5 * k), V(fx0 + 8 * k, top + 22 * k, 4.5 * k)), C(full ? "#2c5e45" : "#c8c4ba"));
  add(boxGeo(V(fx0 - 0.2, top + 22 * k, -4.7 * k), V(fx0 + 8.2 * k, top + 24 * k, 4.7 * k)), dark);
  // forecastle bulwark at the bow
  add(boxGeo(V(L / 2 - 30 * k, top, -B * 0.36), V(L / 2 - 22 * k, top + 3 * k, B * 0.36)), deck);
  // containers
  const cl = 12.2 * k, ch = 2.6 * k, cw = 2.44 * k, gap = 0.3 * k;
  const boxes: { x: number; y: number; z: number; c: string }[] = [];
  for (let bx = dhx1 + 1.2 * k; bx + cl < L / 2 - 31 * k; bx += cl + gap * 2) {
    const xm = bx + cl / 2;
    const taper = xm > L / 2 - 60 * k ? Math.max(0.45, 1 - (xm - (L / 2 - 60 * k)) / (60 * k)) : 1;
    const cols = Math.floor((B * 0.94 * taper) / (cw + gap));
    const tallest = full ? 8 : 6;
    for (let c = 0; c < cols; c++) {
      const z = -((cols - 1) / 2) * (cw + gap) + c * (cw + gap);
      const n = Math.max(2, Math.round(tallest - (1 - taper) * 4 - r() * 1.6));
      for (let j = 0; j < n; j++) boxes.push({ x: xm, y: top + ch / 2 + j * (ch + 0.08 * k), z, c: CONT[Math.floor(r() * CONT.length)] });
    }
  }
  // container ends are painted panels: one instanced box mesh per ship, coloured per instance
  const cm = new THREE.InstancedMesh(new THREE.BoxGeometry(cl, ch, cw), lam("containerM", () => ({ color: "#ffffff", map: rep(ctex("ribs", 256, 64, (g) => {
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, 256, 64);
    g.fillStyle = "rgba(0,0,0,0.16)"; for (let i = 0; i < 32; i++) g.fillRect(i * 8 + 5, 0, 3, 64);
    g.fillStyle = "rgba(0,0,0,0.22)"; g.fillRect(0, 0, 256, 4); g.fillRect(0, 60, 256, 4);
  }), 1, 1) })), boxes.length);
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  boxes.forEach((b, i) => { cm.setMatrixAt(i, m4.makeTranslation(b.x, b.y, b.z)); cm.setColorAt(i, col.set(b.c)); });
  cm.castShadow = true; cm.receiveShadow = true;
  G.add(cm);
  return G;
};

/** a harbour tug: red hull, white wheelhouse, black fenders; local +x = bow */
const makeTug = (L = 28, hullCol = "#c8423a") => {
  const G = new THREE.Group(), k = L / 28;
  const add = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => { const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; mesh.receiveShadow = true; G.add(mesh); return mesh; };
  add(hullSlab(L, 10 * k, -2 * k, 2.4 * k), [C("#9b8f80"), C(hullCol)]);
  add(hullSlab(L * 1.02, 10.4 * k, 1.6 * k, 2.4 * k), [C("#2a2d33"), C("#2a2d33")]);
  add(boxGeo(V(-2 * k, 2.4 * k, -3.2 * k), V(6 * k, 6.4 * k, 3.2 * k)), C("#f2f0ea"));
  add(boxGeo(V(-1 * k, 6.4 * k, -2.6 * k), V(5 * k, 9 * k, 2.6 * k)), C("#f2f0ea"));
  add(boxGeo(V(-0.6 * k, 7.4 * k, -2.65 * k), V(4.6 * k, 8.4 * k, 2.65 * k)), C("#2b3e55"));
  add(boxGeo(V(-5 * k, 2.4 * k, -1 * k), V(-3 * k, 8 * k, 1 * k)), C("#2a2d33"));
  return G;
};
/** the dredger: a long barge with a crane boom and a discharge pipe */
const makeDredger = () => {
  const G = new THREE.Group();
  const add = (g: THREE.BufferGeometry, m: THREE.Material) => { const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; mesh.receiveShadow = true; G.add(mesh); return mesh; };
  add(boxGeo(V(-30, -2, -9), V(30, 3, 9)), C("#3c6e9e"));
  add(boxGeo(V(-28, 3, -6), V(-14, 11, 6)), C("#f2f0ea"));
  add(boxGeo(V(-27, 9, -6.05), V(-15, 10, 6.05)), C("#2b3e55"));
  add(beamBetween(V(10, 3, 0), V(34, 18, 0), 1.6), C("#e8b03a"));
  add(beamBetween(V(34, 18, 0), V(44, -1, 0), 1.1), C("#2a2d33"));
  add(beamBetween(V(-2, 3, 6), V(-2, 9, 18), 1.2), C("#4a4d55"));
  return G;
};
/** the hero digger: tracks, cab, boom, stick, bucket (posed per frame) */
class Digger {
  g = new THREE.Group(); boom = new THREE.Group(); stick = new THREE.Group(); bucket = new THREE.Group(); body = new THREE.Group();
  constructor() {
    const yel = C("#f0b429"), dark = C("#2a2d33"), glass = C("#2b3e55");
    const add = (par: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material) => { const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; mesh.receiveShadow = true; par.add(mesh); };
    add(this.g, boxGeo(V(-2.4, 0, -1.6), V(2.4, 0.9, -0.7)), dark);
    add(this.g, boxGeo(V(-2.4, 0, 0.7), V(2.4, 0.9, 1.6)), dark);
    this.g.add(this.body); this.body.position.y = 0.9;
    add(this.body, boxGeo(V(-1.9, 0, -1.4), V(1.6, 1.1, 1.4)), yel);
    add(this.body, boxGeo(V(-0.2, 1.1, 0.05), V(1.5, 2.9, 1.35)), yel);
    add(this.body, boxGeo(V(0.3, 1.6, 0.04), V(1.52, 2.7, 1.36)), glass);
    add(this.body, boxGeo(V(-2.2, 0.2, -1.3), V(-1.7, 1.3, 1.3)), dark);
    this.body.add(this.boom); this.boom.position.set(1.2, 1.0, -0.6);
    add(this.boom, boxGeo(V(0, -0.3, -0.3), V(4.6, 0.3, 0.3)), yel);
    this.boom.add(this.stick); this.stick.position.set(4.6, 0, 0);
    add(this.stick, boxGeo(V(0, -0.22, -0.22), V(3.0, 0.22, 0.22)), yel);
    this.stick.add(this.bucket); this.bucket.position.set(3.0, 0, 0);
    add(this.bucket, boxGeo(V(-0.2, -0.9, -0.55), V(0.6, 0.1, 0.55)), dark);
  }
  pose(t: number) {
    const u = 0.5 + 0.5 * Math.sin(t * 2.4);
    this.boom.rotation.z = 0.55 - 0.5 * u;
    this.stick.rotation.z = -1.25 + 0.6 * u;
    this.bucket.rotation.z = -0.4 - 0.9 * u;
  }
}
/** a parked car: body, cabin, 4 wheels */
const car = (b: Batch, x: number, z: number, yaw: number, col: string) => {
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, D0, z);
  const add = (g: THREE.BufferGeometry, mat: THREE.Material) => b.add(g, mat, m);
  add(boxGeo(V(-2.2, 0.35, -0.9), V(2.2, 1.05, 0.9)), C(col));
  add(boxGeo(V(-1.2, 1.05, -0.8), V(1.0, 1.65, 0.8)), C(col));
  add(boxGeo(V(-1.1, 1.12, -0.81), V(0.9, 1.55, 0.81)), C("#3d5470"));
  for (const [wx, wz] of [[-1.4, -0.85], [1.4, -0.85], [-1.4, 0.85], [1.4, 0.85]]) {
    const w = new THREE.CylinderGeometry(0.38, 0.38, 0.3, 14); w.rotateX(Math.PI / 2); w.translate(wx, 0.38, wz);
    add(w, lam("tireM", () => ({ map: tireTex() })));
  }
};
/** a date palm */
const palm = (b: Batch, x: number, z: number, h: number, r: () => number) => {
  const trunk = C("#8a6a48"), leaf = C("#4f8a3c");
  const tilt = (r() - 0.5) * 0.25;
  const top = V(x + tilt * h, D0 + h, z);
  b.add(beamBetween(V(x, D0, z), top, 0.5), trunk);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + r(), e = V(top.x + Math.cos(a) * 3.6, top.y - 1.4, top.z + Math.sin(a) * 3.6);
    const g = new THREE.BufferGeometry();
    const side = V(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(0.7);
    g.setAttribute("position", new THREE.Float32BufferAttribute([top.x, top.y, top.z, e.x + side.x, e.y + 0.6, e.z + side.z, e.x - side.x, e.y + 0.6, e.z - side.z,
      top.x, top.y, top.z, e.x - side.x, e.y + 0.6, e.z - side.z, e.x + side.x, e.y + 0.6, e.z + side.z], 3));
    g.computeVertexNormals();
    b.add(g, leaf);
  }
};
/** a flat-roofed house */
const house = (b: Batch, x: number, z: number, w: number, d: number, h: number, col: string) => {
  b.add(boxGeo(V(x - w / 2, D0, z - d / 2), V(x + w / 2, D0 + h, z + d / 2)), C(col));
  b.add(boxGeo(V(x - w / 2 - 0.2, D0 + h, z - d / 2 - 0.2), V(x + w / 2 + 0.2, D0 + h + 0.5, z + d / 2 + 0.2)), C("#cbbba0"));
  for (let i = 0; i < Math.floor(w / 3); i++) b.add(boxGeo(V(x - w / 2 + 1 + i * 3, D0 + h * 0.45, z - d / 2 - 0.05), V(x - w / 2 + 2.2 + i * 3, D0 + h * 0.75, z - d / 2)), C("#3d5470"));
};

const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#e6dcc6", 90, 1500);
  private WU: Record<string, THREE.IUniform>;
  private water: THREE.Mesh;
  private sunDisc: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private clouds: THREE.Mesh[] = [];
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private ship: THREE.Group;
  private convoy = new THREE.Group(); private queue = new THREE.Group();
  private tugs: THREE.Group[] = []; private ropes: THREE.Mesh[] = [];
  private freeTug: THREE.Group; private patrol: THREE.Group;
  private dredger: THREE.Group; private digger = new Digger();
  private fields = new THREE.Group();
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(_kit: Kit) {
    const R = this.root;
    // ---- sky + light ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(3000, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunDisc.frustumCulled = false; this.sunDisc.layers.set(NOINK); R.add(this.sunDisc);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.3, d = 2100 + (i % 3) * 200;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 420 + (i % 4) * 90;
      m.position.set(Math.cos(a) * d, 380 + (i % 4) * 110, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- desert, banks, lake shore (static) ----
    const b = new Batch();
    const sand = lam("sand", () => ({ map: rep(sandTex(), 1, 1) }));
    const sandM = lam("sandBig", () => ({ map: (() => { const t = rep(sandTex(), 1, 1); return t; })() }));
    const slopeM = lam("slope", () => ({ map: slopeTex() }));
    void sand;
    // east desert: one slab; west desert: a shape with the lake hole
    b.add(flat(BANK, 4000, -4000, 4000, D0, 3930 / 40, 8000 / 40), sandM);
    {
      const sh = new THREE.Shape();
      sh.moveTo(-4000, -4000); sh.lineTo(-BANK, -4000); sh.lineTo(-BANK, 4000); sh.lineTo(-4000, 4000); sh.closePath();
      const hole = new THREE.Path(); hole.absarc(LAKE[0], -LAKE[2], LAKE_R, 0, Math.PI * 2, true); sh.holes.push(hole);
      const g = new THREE.ShapeGeometry(sh, 64); g.rotateX(-Math.PI / 2); g.translate(0, D0, 0);
      const uv = g.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 40, uv.getY(i) / 40);
      b.add(g, sandM);
      // lake shore: a sloped ring from the water up to the desert
      const ring = new THREE.CylinderGeometry(LAKE_R, LAKE_R - 14, D0 + 2.5, 96, 1, true);
      ring.translate(LAKE[0], (D0 - 2.5) / 2, LAKE[2]);
      // flip faces to look inward
      const idx = ring.index!; for (let i = 0; i < idx.count; i += 3) { const a = idx.getX(i); idx.setX(i, idx.getX(i + 2)); idx.setX(i + 2, a); }
      ring.computeVertexNormals();
      b.add(ring, slopeM);
    }
    b.add(slope(CW, BANK, -4000, 4000), slopeM);
    b.add(slope(-CW, -BANK, -4000, 4000), slopeM);
    // dunes far out
    const r = rng(77);
    for (let i = 0; i < 46; i++) {
      const side = i % 2 ? 1 : -1, x = side * (260 + r() * 1700), z = -3000 + r() * 6000;
      if (Math.hypot(x - LAKE[0], z - LAKE[2]) < LAKE_R + 120 || Math.hypot(x - LOT[0], z - LOT[2]) < 160) continue;
      const g = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
      const rx = 60 + r() * 140, ry = 8 + r() * 26, rz = 40 + r() * 90;
      g.scale(rx, ry, rz); g.rotateY(r() * Math.PI); g.translate(x, D0 - 1, z);
      const uv = g.attributes.uv as THREE.BufferAttribute; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * 8, uv.getY(k) * 3);
      b.add(g, sandM);
    }
    // a village + palms on the west bank, a few palms on the east
    for (let i = 0; i < 26; i++) {
      const x = -BANK - 30 - r() * 160, z = 260 + r() * 380;
      house(b, x, z, 8 + r() * 10, 7 + r() * 6, 4 + r() * 6, ["#e9dcc2", "#dcc7a2", "#f0e6d2", "#d8b98e"][i % 4]);
    }
    for (let i = 0; i < 60; i++) {
      const west = i % 3 !== 0, x = west ? -BANK - 12 - r() * 200 : BANK + 40 + r() * 120, z = west ? 180 + r() * 520 : -300 + r() * 160;
      palm(b, x, z, 9 + r() * 6, r);
    }
    // the parking lot (analogy): asphalt, cars, lamp posts
    b.add(flat(LOT[0] - 30, LOT[0] + 30, LOT[2] - 22, LOT[2] + 22, D0 + 0.03, 1, 1), lam("lot", () => ({ map: lotTex() })));
    const cars = ["#c94a3f", "#3f6fb5", "#e8e4da", "#3b3d44", "#d9b43a", "#5d7a3a", "#8c3b4a"];
    for (let i = 0; i < 12; i++) if (i !== 5 && i !== 6) car(b, LOT[0] - 26 + i * 4.6, LOT[2] + 14, Math.PI / 2, cars[i % 7]);
    for (let i = 0; i < 12; i++) if (i % 3 === 0) car(b, LOT[0] - 26 + i * 4.6, LOT[2] - 16, Math.PI / 2, cars[(i + 3) % 7]);
    for (const x of [-18, 12]) {
      b.add(boxGeo(V(LOT[0] + x - 0.12, D0, LOT[2] + 8 - 0.12), V(LOT[0] + x + 0.12, D0 + 7, LOT[2] + 8 + 0.12)), C("#5b5e66"));
      b.add(boxGeo(V(LOT[0] + x - 0.12, D0 + 6.8, LOT[2] + 8 - 0.12), V(LOT[0] + x + 1.6, D0 + 7.1, LOT[2] + 8 + 0.12)), C("#5b5e66"));
    }
    b.build(R);

    // ---- the football fields (shot 3 only): 4 pitches in a row on the east bank, 50 m each ----
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(flat(BANK + 14, BANK + 46, -140 + i * 51, -90 + i * 51, D0 + 0.05, 1, 1), lam("pitch", () => ({ map: pitchTex() })));
      m.receiveShadow = true; this.fields.add(m);
    }
    R.add(this.fields);

    // ---- water ----
    const wNear = waterNear(), wFar = waterFar();
    for (const t of [wNear, wFar]) { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 16; t.needsUpdate = true; }
    this.WU = {
      wNearC: { value: new THREE.Color() }, wMidC: { value: new THREE.Color() }, wFarC: { value: new THREE.Color() },
      wCrest: { value: new THREE.Color() }, wTrough: { value: new THREE.Color() }, wGlint: { value: new THREE.Color() },
      wShade: { value: new THREE.Vector3(0.5, 0.56, 0.72) }, wNearTex: { value: wNear }, wFarTex: { value: wFar }, wTime: { value: 0 },
    };
    const waterM = new THREE.MeshLambertMaterial({ color: 0xffffff });
    waterM.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.WU);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vWP;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", WATER_DECL)
        .replace("#include <map_fragment>", WATER_COL)
        .replace("#include <lights_fragment_begin>", "float sunVis = 1.0;\n" + LFB)
        .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n  reflectedLight.directDiffuse = diffuseColor.rgb * mix(wShade, vec3(1.0), sunVis);\n  reflectedLight.indirectDiffuse = vec3(0.0);");
    };
    waterM.customProgramCacheKey = () => "canal1";
    this.water = new THREE.Mesh(flat(-4000, 4000, -4000, 4000, 0, 1, 1), waterM);
    this.water.receiveShadow = true;
    R.add(this.water);

    // ---- ships ----
    this.ship = makeShip(200, 32, 5, true);
    R.add(this.ship);
    const hulls = ["#2c5e45", "#7a2f3a", "#2f4f7e", "#3b3d44", "#a8362f", "#2c5e45", "#5a6b7a"];
    for (let k = 0; k < QN; k++) {
      const L = 150 + ((k * 37) % 60), s = makeShip(L, 26 + (k % 3) * 3, 100 + k, false, hulls[k % hulls.length]);
      s.position.set(((k * 13) % 7) - 3, 0, QZ0 - k * QGAP); s.rotation.y = -Math.PI / 2;
      this.queue.add(s);
    }
    for (let k = 0; k < 9; k++) {
      const L = 160 + ((k * 23) % 40), s = makeShip(L, 28, 300 + k, false, hulls[(k + 3) % hulls.length]);
      s.position.set(0, 0, k < 4 ? -440 - k * 520 : 500 + (k - 4) * 520); s.rotation.y = -Math.PI / 2;
      this.convoy.add(s);
    }
    R.add(this.queue, this.convoy);
    for (let i = 0; i < 4; i++) { const tg = makeTug(28, i % 2 ? "#c8423a" : "#e07b39"); this.tugs.push(tg); R.add(tg); }
    const ropeM = C("#ece6d6");
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1, 0.35).translate(0, 0.5, 0), ropeM); m.castShadow = true; this.ropes.push(m); R.add(m); }
    this.freeTug = makeTug(24, "#c8423a"); R.add(this.freeTug);
    this.patrol = makeTug(18, "#e8e4da"); R.add(this.patrol);
    this.dredger = makeDredger(); R.add(this.dredger);
    this.digger.g.position.set(...DIGGER); this.digger.g.rotation.y = Math.atan2(62 - DIGGER[0], 80 - DIGGER[2]) - Math.PI / 2; R.add(this.digger.g);
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(s.sunAz ?? L.az), el = THREE.MathUtils.degToRad(s.sunEl ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  private place(o: THREE.Object3D, sh: Ship) {
    o.position.set(sh.x, sh.y, sh.z); o.rotation.set(0, sh.h - Math.PI / 2, 0); o.rotateX(sh.roll);
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.3; cam.far = 6000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    // ---- light rig ----
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.2 + 10, 14, 420);
    this.sun.position.copy(focus).addScaledVector(sunDir, 1200); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 200; sc.far = 2400; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias * (Rr / 30); this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky, fog, sun, clouds ----
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden";
    this.sunDisc.visible = showSun;
    if (showSun) { this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 2600); this.sunDisc.scale.setScalar(2 * 2600 * Math.tan(THREE.MathUtils.degToRad(1.7))); }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z); mat.map = this.cloudMaps[s.light][i % 4];
    }
    // ---- water ----
    const W = this.WU, wc = K.water;
    untone(wc.near, W.wNearC.value); untone(wc.mid, W.wMidC.value); untone(wc.far, W.wFarC.value);
    untone(wc.crest, W.wCrest.value); untone(wc.trough, W.wTrough.value); untone(wc.glint, W.wGlint.value);
    W.wShade.value.set(...wc.shade); W.wTime.value = t;

    // ---- ships and boats ----
    const sh = shipFor(id, t);
    this.place(this.ship, sh);
    this.water.position.y = s.mode === "refloat" ? sh.y : 0;
    const blocked = s.mode === "wedged" || s.mode === "refloat" || id === 14 || (s.mode === "wedge" && t > 24);
    this.queue.visible = blocked;
    this.convoy.visible = !blocked;
    if (!blocked) this.convoy.position.z = s.mode === "free" ? 5.5 * (t - 57.4) : 5.2 * (s.tau(t) - 22.6);
    this.fields.visible = id === 3;
    // tugs at the wreck (shots 1, 6-10) pulling on lines; the free tug (17); the patrol boat (12)
    const tugsOn = s.mode === "wedged" && id !== 14 || s.mode === "refloat";
    const heave = s.mode === "refloat" ? smooth((t - 54.2) / 1.0) : 0;
    const TUGS: [number, number, number, number][] = [[-96, -10, -60, -40], [-90, 10, -40, 50], [70, -20, 40, -50], [-60, 20, -10, 75]]; // ship-local attach (x, z), offset in world (dx, dz)
    this.tugs.forEach((tg, i) => {
      tg.visible = tugsOn;
      this.ropes[i].visible = tugsOn;
      if (!tugsOn) return;
      const [ax, az, ox, oz] = TUGS[i], a = onShip(sh, ax, HULL_TOP - 2, az);
      const pull = 1 + 0.12 * heave + 0.03 * Math.sin(t * 1.3 + i);
      const p = V(a[0] + ox * pull, 0, a[2] + oz * pull);
      tg.position.set(p.x, 0.15 * Math.sin(t * 1.7 + i), p.z);
      tg.rotation.set(0, Math.atan2(p.x - a[0], p.z - a[2]) - Math.PI / 2, 0.02 * Math.sin(t * 1.3 + i)); // bow away from the ship
      const st = p.clone().add(V(-(p.x - a[0]), 0, -(p.z - a[2])).normalize().multiplyScalar(13)); st.y = 3;
      const end = V(...a), d = end.clone().sub(st), len = d.length();
      const rope = this.ropes[i];
      rope.position.copy(st); rope.scale.set(1, len, 1);
      rope.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
    });
    this.dredger.visible = s.mode === "wedged" && id !== 14;
    this.dredger.position.set(44, 0, 124); this.dredger.rotation.y = 2.2;
    this.freeTug.visible = id === 17;
    if (id === 17) { this.freeTug.position.set(35, 0.1 * Math.sin(t * 2), 150 - 5 * (t - 94.33)); this.freeTug.rotation.y = Math.PI / 2; }
    this.patrol.visible = id === 12 || id === 16;
    { const a = t * 0.12; this.patrol.position.set(LAKE_SHIP_X() + Math.cos(a) * 150, 0, LAKE_SHIP_Z() + Math.sin(a) * 150); this.patrol.rotation.y = -a - Math.PI / 2; }
    this.digger.g.visible = s.mode === "wedged" && id !== 14;
    this.digger.pose(t);

    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right, sun: sunDir });
    if (id === 7 || id === 1 || id === 6) spout(t, st);
    if (id === 17) bowFx(this.freeTug, cam, st);
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e = this.fx(fi++);
      e.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e.use(!!p.soft);
      e.mesh.visible = true;
      e.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e.mesh.quaternion.copy(cam.quaternion); e.mesh.rotateZ(p.rot ?? 0); }
      e.mesh.scale.set(p.w, p.h, 1);
      fused.push(e);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e of fused) e.bind();
    return focus;
  }
}

const LAKE_SHIP_X = () => LAKE[0] + 40, LAKE_SHIP_Z = () => LAKE[2] - 30;
/** the dredger's spout of sand and water */
const spout = (t: number, st: ReturnType<typeof stage>) => {
  const ph = Math.round(((t * 0.8) % 1) * 30) / 30;
  st.fx.push({ key: `spout${ph}`, cw: 600, ch: 300, draw: (p) => spoutDraw(p, ph), x: 50, y: 9, z: 118, w: 22, h: 11, soft: true });
};
const spoutDraw = (p: import("./toon").Pen, ph: number) => {
  for (let i = 0; i < 16; i++) {
    const u = (i / 16 + ph) % 1, x = 40 + 520 * u, y = 270 - 230 * Math.sin(Math.PI * u), r = 14 + 18 * u;
    p.ell(x, y, r, r * 0.8, u < 0.6 ? "rgba(176,140,92,0.95)" : "rgba(150,190,205,0.9)", 0);
  }
};
/** the giant red bow on the free tug's wheelhouse */
const bowFx = (tug: THREE.Group, _cam: THREE.Camera, st: ReturnType<typeof stage>) => {
  st.fx.push({ key: "giftbow", cw: 400, ch: 300, draw: (p) => {
    const red = "#e0353f";
    p.poly([[200, 150], [40, 50], [20, 150], [40, 250]], red, 9);
    p.poly([[200, 150], [360, 50], [380, 150], [360, 250]], red, 9);
    p.poly([[190, 160], [130, 290], [170, 290], [200, 200]], red, 8);
    p.poly([[210, 160], [270, 290], [230, 290], [200, 200]], red, 8);
    p.ell(200, 150, 38, 36, "#c22632", 9);
  }, x: tug.position.x, y: tug.position.y + 11.2, z: tug.position.z + 1.5, w: 7, h: 5.2 });
};

const WATER_DECL = `#include <common>
varying vec3 vWP;
uniform vec3 wNearC, wMidC, wFarC, wCrest, wTrough, wGlint, wShade;
uniform sampler2D wNearTex, wFarTex;
uniform float wTime;`;
const WATER_COL = `
  vec3 wV = vWP - cameraPosition;
  float wd = length(wV);
  float wDep = asin(clamp(-wV.y / wd, 0.0, 1.0));
  float wf = 1.0 - smoothstep(0.0, 0.42, wDep);
  vec3 wc = mix(mix(wNearC, wMidC, smoothstep(0.0, 0.55, wf)), wFarC, smoothstep(0.55, 1.0, wf));
  vec2 wp = vWP.xz + vec2(0.0, 0.35 * wTime);
  vec4 mk = mix(texture2D(wNearTex, wp / 26.0), texture2D(wFarTex, wp / 160.0 + 0.37), smoothstep(60.0, 300.0, wd));
  wc = mix(wc, wTrough, mk.g * 0.6);
  wc = mix(wc, wCrest, mk.r * 0.45);
  wc = mix(wc, wGlint, mk.b * (0.3 + 0.5 * wf));
  diffuseColor.rgb = wc;`;
export { WEDGED };
