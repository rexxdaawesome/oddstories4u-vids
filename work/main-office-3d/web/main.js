import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import * as SP from './spaint.js';
import { SHOTS, TOTAL, shotAt, camAt, dofAt, LIGHTS, lightFor, actorsAt, worldAt, fxAt } from './story.js';

const W = 1080, H = 1920;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.08, 1500);
const rx = (a) => a * Math.PI / 180;

// ---------- materials ----------
const grad = (() => { const d = new Uint8Array([90, 90, 90, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (opts) => new THREE.MeshToonMaterial({ gradientMap: grad, ...opts });
const texM = (c, rx_ = 1, ry_ = 1, color = '#ffffff') => toon({ map: P.tex(c, rx_, ry_), color });
const M = {
  plank: texM(P.planks(1), 1, 6), beam: texM(P.beam(2), 1, 2), beamDark: texM(P.beam(3, [28, 36, 30]), 1, 2),
  rot: texM(P.rotten(4), 1, 1), rotB: texM(P.rotten(14), 1, 1),
  stone: texM(P.stone(4), 1, 1), stoneMoss: texM(P.mossy(P.stone(4), 5, 1.2), 1, 1),
  grass: texM(P.grass(6), 40, 40), dirt: texM(P.dirt(7), 6, 30), plaster: texM(P.plaster(8), 1, 1), plaster2: texM(P.plaster(18, 28), 1, 1),
  roof: texM(P.roof(9), 2, 2), marble: texM(P.marble(10), 1, 1), marbleTop: toon({ color: '#ece2cf' }),
  trunk: toon({ color: '#6a4a32' }), cypress: toon({ color: '#3f6b36' }), pine: toon({ color: '#5c8a3c' }), bush: toon({ color: '#6c9a42' }),
  hill: toon({ color: '#7aa64c' }), hillFar: toon({ color: '#86ad60' }), mount: toon({ color: '#8fa7b8' }), snow: toon({ color: '#f4f6fa' }),
  iron: toon({ color: '#5c5a57' }), bronze: toon({ color: '#b08a4a' }), wood: toon({ color: '#7a5434' }), door: toon({ color: '#5a3a24' }),
  window: toon({ color: '#2b2430' }), red: toon({ color: '#b8282b' }),
};

// helmet
const helmetIn = P.tex(P.helmetInside()); helmetIn.wrapS = helmetIn.wrapT = THREE.ClampToEdgeWrapping;
M.helmIn = new THREE.MeshToonMaterial({ gradientMap: grad, map: helmetIn, side: THREE.BackSide });
M.helmOut = toon({ color: '#8f8a7e' });

// ---------- ink / normal-depth contract ----------
const NOINK = 'noink'; // userData flag: never outlined (cards, fx, water handled specially)
const ndMat = new THREE.ShaderMaterial({
  vertexShader: `varying vec3 vN; varying float vD; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `varying vec3 vN; varying float vD; void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*.5+.5, vD); }`,
  side: THREE.DoubleSide,
});
const cardNd = (map) => new THREE.ShaderMaterial({
  uniforms: { map: { value: map } },
  vertexShader: `varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vD; void main(){ if(texture2D(map,vUv).a<.5) discard; gl_FragColor=vec4(0.,0.,0.,vD); }`,
  side: THREE.DoubleSide,
});
const waterNd = new THREE.ShaderMaterial({
  vertexShader: `varying float vD; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `varying float vD; void main(){ gl_FragColor=vec4(.5,1.,.5,vD); }`,
});

// ---------- helpers ----------
const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene, opts = {}) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = opts.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
};
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const uvScale = (geo, su, sv) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return geo; };
/** box with world-scaled UVs per face (texel density 1 tile per `t` metres) */
const tbox = (w, h, d, t = 2) => {
  const g = box(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / t, uv.getY(i) * dims[f][1] / t); }
  return g;
};

// ---------- sky ----------
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, sunSize: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 top, hor, sunDir, sunCol; uniform float sunSize; varying vec3 vP;
    void main(){ float h = clamp(vP.y,0.,1.); vec3 c = mix(hor, top, pow(h, .55)); if(vP.y<0.) c = hor;
      float s = dot(normalize(vP), normalize(sunDir)); c += sunCol * (smoothstep(1.-sunSize, 1.-sunSize*.6, s) + .35*pow(max(s,0.), 24.)*step(.001,sunSize));
      gl_FragColor = vec4(c,1.); }`,
}));
sky.userData.sky = true; scene.add(sky);

// ---------- lights ----------
const hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffffff', 2); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2;
scene.add(sun); scene.add(sun.target);
scene.fog = new THREE.Fog('#ffffff', 40, 600);

// ---------- world: a school (science room 114, main office, hallway, social studies) ----------
const DECK = 0;
const world = new THREE.Group(); scene.add(world);
const waterU = { t: { value: 0 }, deep: { value: new THREE.Color() }, shal: { value: new THREE.Color() }, glint: { value: new THREE.Color() } };
const basic = (c, rx_ = 1, ry_ = 1) => new THREE.MeshBasicMaterial({ map: P.tex(c, rx_, ry_), fog: false, toneMapped: false });
const SM = {
  tile: texM(SP.tiles(1), 1, 1), tileB: texM(SP.tiles(2, '#e8e0cc', '#c9b99a', 6), 1, 1), carpet: texM(SP.carpet(3), 1, 1),
  wallSci: texM(SP.wall(2, '#eef0e6', '#7fa7c9'), 1, 1), wallOff: texM(SP.wall(4, '#f3ead8', '#5f9a8a'), 1, 1),
  wallHall: texM(SP.wall(6, '#efe9dc', '#c4664a'), 1, 1), wallSoc: texM(SP.wall(8, '#f6ecd2', '#b98a4e'), 1, 1),
  ceil: toon({ color: '#f4f2ec' }), lampM: new THREE.MeshBasicMaterial({ color: '#fffbe8', fog: false }),
  blue: toon({ color: '#3b82c4' }), lab: toon({ color: '#2d3238' }), labBody: toon({ color: '#8aa0a8' }), wood: texM(SP.wood(4), 1, 1),
  woodD: texM(SP.wood(5, 42), 1, 1), metal: toon({ color: '#a7b0ba' }), dark: toon({ color: '#26262b' }), white: toon({ color: '#f4f4f0' }),
  chair: toon({ color: '#d3542f' }), chairB: toon({ color: '#3f78c8' }), glass: toon({ color: '#d9f0fb', transparent: true, opacity: 0.75 }),
  liqG: toon({ color: '#5fd07e' }), liqP: toon({ color: '#ff7aa8' }), liqB: toon({ color: '#5aa8f0' }), plant: toon({ color: '#4f8f3a' }), pot: toon({ color: '#c46a3a' }),
  bell: toon({ color: '#c9302c' }), gold: toon({ color: '#e0b43a' }), cab: toon({ color: '#9aa5b1' }),
  sky: basic(SP.sky()), board: texM(SP.board()), periodic: texM(SP.periodic()), map: texM(SP.worldMap()), cork: texM(SP.cork()),
  clock: texM(SP.clock(2, 55)), clockO: texM(SP.clock(3, 4)), lockA: texM(SP.lockers(5, '#3d7fc4'), 1, 1), lockB: texM(SP.lockers(6, '#3d7fc4'), 1, 1),
  door: texM(SP.door(true)), doorS: texM(SP.door(true, '#a8743e')),
  signOff: texM(SP.sign('MAIN OFFICE', '#2f5d55')), signSci: texM(SP.sign('ROOM 114', '#24425c', '#fff', 512, 192, 90)), signSoc: texM(SP.sign('SOCIAL STUDIES', '#7a4a1e', '#fff', 1024, 256, 96)),
  p1: texM(SP.poster('ATOMS', 'are everywhere!', '#ffcf4a')), p2: texM(SP.poster('READ!', 'it\'s magic', '#9fe0a8')), p3: texM(SP.poster('BE KIND', 'every day', '#ffb3c7')),
  p4: texM(SP.poster('HISTORY', 'repeats itself', '#cfe8ff')), p5: texM(SP.poster('GO TIGERS', 'pep rally fri', '#ff9a5a')),
};
const plane = (w, h, mat, x, y, z, ry = 0, parent = world) => { const m = add(new THREE.PlaneGeometry(w, h), mat, x, y, z, parent, { cast: false }); m.rotation.y = ry; return m; };
const tboxM = (w, h, d, t, mat, x, y, z, parent = world, ry = 0) => { const m = add(tbox(w, h, d, t), mat, x, y, z, parent); m.rotation.y = ry; return m; };
/** a room: floor, ceiling with light panels, four walls (inward), x0..x1, z0..z1 */
const room = (x0, x1, z0, z1, h, floorM, wallM, ceilLamps = true) => {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
  const fl = add(tbox(w, 0.1, d, 1.2), floorM, cx, -0.05, cz, world, { cast: false });
  const ce = add(box(w, 0.1, d), SM.ceil, cx, h + 0.05, cz, world, { cast: false });
  if (ceilLamps) for (let x = x0 + 2; x < x1 - 1; x += 3.2) for (let z = z0 + 2; z < z1 - 1; z += 3.2) add(box(1.2, 0.04, 0.6), SM.lampM, x, h - 0.01, z, world, { cast: false }).userData.ndSkip = false;
  const wm = (m, wl) => { const c = m.clone(); c.map = m.map.clone(); c.map.repeat.set(wl / 3.2, h / 3.2); c.map.needsUpdate = true; return c; };
  add(box(w, h, 0.2), wm(wallM, w), cx, h / 2, z0 - 0.1, world, { cast: false });
  add(box(w, h, 0.2), wm(wallM, w), cx, h / 2, z1 + 0.1, world, { cast: false });
  add(box(0.2, h, d), wm(wallM, d), x0 - 0.1, h / 2, cz, world, { cast: false });
  add(box(0.2, h, d), wm(wallM, d), x1 + 0.1, h / 2, cz, world, { cast: false });
};
/** window on a wall facing +ry with a painted sky behind */
const windowOn = (x, y, z, w, h, ry) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; world.add(g);
  plane(w, h, SM.sky, 0, 0, 0.0, 0, g); for (const s of [-1, 1]) add(box(0.08, h, 0.12), SM.white, s * w / 2, 0, 0.02, g); add(box(w, 0.08, 0.12), SM.white, 0, h / 2, 0.02, g); add(box(w + 0.2, 0.1, 0.25), SM.white, 0, -h / 2, 0.08, g); add(box(0.06, h, 0.1), SM.white, 0, 0, 0.02, g); return g; };
const picture = (mat, w, h, x, y, z, ry) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; world.add(g); add(box(w, h, 0.04), mat, 0, 0, 0.02, g, { cast: false }); return g; };

// ---- the classroom phone (user's photo): charcoal body, handset on the left, face texture, curly cord ----
const phoneCanvas = () => { const c = document.createElement('canvas'); c.width = 600; c.height = 900; return c; };
const makePhone = (parent) => {
  const g = new THREE.Group(); parent.add(g);
  const c = phoneCanvas(), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const faceM = new THREE.MeshBasicMaterial({ map: t, toneMapped: false, fog: true }), bodyM = toon({ color: '#2c2c31' });
  add(box(0.24, 0.36, 0.045), [bodyM, bodyM, bodyM, bodyM, faceM, bodyM], 0, 0, 0.0225, g);
  const hs = add(new THREE.CapsuleGeometry(0.034, 0.27, 6, 12), toon({ color: '#26262b' }), -0.075, 0, 0.07, g); hs.scale.set(1, 1, 0.75);
  for (const s of [-1, 1]) add(box(0.07, 0.06, 0.05), toon({ color: '#202024' }), -0.075, s * 0.15, 0.08, g);
  const pts = []; for (let i = 0; i <= 80; i++) { const t_ = i / 80; pts.push(new THREE.Vector3(-0.075 + 0.018 * Math.cos(t_ * 50), -0.18 - t_ * 0.32, 0.07 + 0.018 * Math.sin(t_ * 50))); }
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 240, 0.006, 6), toon({ color: '#151518' }), 0, 0, 0, g);
  g.userData.canvas = c; g.userData.tex = t; g.userData.key = ''; return g;
};
const setPhone = (ph, st) => { const k = JSON.stringify(st); if (k === ph.userData.key) return; ph.userData.key = k; SP.phoneFace(ph.userData.canvas, st); ph.userData.tex.needsUpdate = true; };

// ===== SCIENCE ROOM 114: x -6..6, z -5..5 =====
room(-6, 6, -5, 5, 3.2, SM.tile, SM.wallSci);
plane(3.4, 1.6, SM.board, -0.8, 1.7, -4.98); add(box(3.6, 0.06, 0.12), SM.metal, -0.8, 0.88, -4.94);
plane(2.0, 1.33, SM.periodic, 3.4, 1.9, -4.98);
const sciClock = add(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 32), [SM.white, SM.clock, SM.white], 2.6, 2.75, -4.96, world); sciClock.rotation.x = Math.PI / 2;
plane(0.7, 0.93, SM.p1, -4.6, 1.75, -4.98);
for (const z of [-3, 0.2, 3.2]) windowOn(-5.98, 1.75, z, 2.2, 1.5, Math.PI / 2);
// lab benches with beakers
const bench = (x, z) => { tboxM(2.6, 0.08, 0.95, 1, SM.lab, x, 0.92, z); tboxM(2.4, 0.86, 0.8, 1, SM.labBody, x, 0.44, z);
  [[-0.8, SM.liqG, 0.22], [-0.35, SM.liqP, 0.3], [0.5, SM.liqB, 0.25]].forEach(([dx, m, h]) => { add(new THREE.CylinderGeometry(0.07, 0.09, h, 14), SM.glass, x + dx, 0.96 + h / 2, z - 0.1); add(new THREE.CylinderGeometry(0.075, 0.085, h * 0.55, 14), m, x + dx, 0.96 + h * 0.28, z - 0.1); });
  for (const s of [-0.7, 0.7]) { add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 16), SM.chair, x + s, 0.62, z + 0.75); add(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 8), SM.metal, x + s, 0.3, z + 0.75); } };
for (const [x, z] of [[-2.8, -1.6], [1.0, -1.6], [-2.8, 1.4], [1.0, 1.4]]) bench(x, z);
// door on the right wall (x=6) with the blue frame from the photo, phone mounted on the frame
const SCI_DOOR_Z = -2.4;
add(box(0.12, 2.35, 1.3), SM.blue, 5.98, 1.175, SCI_DOOR_Z);
{ const dm = add(box(0.05, 2.2, 1.0), [SM.woodD, SM.door, SM.woodD, SM.woodD, SM.woodD, SM.woodD], 5.93, 1.1, SCI_DOOR_Z); }
add(box(0.1, 2.6, 0.34), SM.blue, 5.97, 1.3, SCI_DOOR_Z + 0.85);   // wide blue frame strip the phone hangs on
const wallPhone = makePhone(world); wallPhone.position.set(5.9, 1.42, SCI_DOOR_Z + 0.85); wallPhone.rotation.y = -Math.PI / 2;
plane(0.7, 0.26, SM.signSci, 5.97, 2.55, SCI_DOOR_Z, -Math.PI / 2);
add(box(0.5, 1.6, 0.9), SM.dark, 5.7, 0.8, SCI_DOOR_Z + 1.65);    // the black cabinet next to the phone in the photo
plane(0.6, 0.8, SM.p3, 5.97, 1.7, 2.8, -Math.PI / 2);

// ===== MAIN OFFICE: x 34..46, z -5..5 =====
const OX = 40;
room(OX - 6, OX + 6, -5, 5, 3.2, SM.carpet, SM.wallOff);
plane(3.0, 0.75, SM.signOff, OX, 2.55, -4.98);
plane(1.6, 1.2, SM.cork, OX - 3.3, 1.7, -4.98);
const offClock = add(new THREE.CylinderGeometry(0.26, 0.26, 0.06, 32), [SM.white, SM.clockO, SM.white], OX + 2.6, 2.55, -4.96); offClock.rotation.x = Math.PI / 2;
for (let i = 0; i < 3; i++) { tboxM(0.6, 1.4, 0.7, 1, SM.cab, OX + 3.8 + i * 0.65, 0.7, -4.5); for (let k = 0; k < 3; k++) add(box(0.5, 0.36, 0.02), SM.metal, OX + 3.8 + i * 0.65, 0.3 + k * 0.42, -4.14); }
windowOn(OX + 5.98, 1.7, -1.5, 2.2, 1.5, -Math.PI / 2);
// desk + chair + monitor + desk phone
tboxM(2.4, 0.07, 1.0, 1, SM.wood, OX - 0.6, 0.8, -1.2); tboxM(2.3, 0.76, 0.9, 1, SM.woodD, OX - 0.6, 0.38, -1.2);
{ const mo = add(box(0.6, 0.38, 0.04), SM.dark, OX - 1.45, 1.1, -1.35); mo.rotation.y = 0.5; add(box(0.08, 0.2, 0.08), SM.dark, OX - 1.45, 0.9, -1.35); }
const deskPhone = makePhone(world); deskPhone.position.set(OX + 0.05, 0.9, -1.05); deskPhone.rotation.set(-1.1, 0, 0);
// tall front counter
tboxM(5.5, 1.15, 0.5, 1, SM.woodD, OX - 0.2, 0.575, 1.4); tboxM(5.7, 0.06, 0.62, 1, SM.wood, OX - 0.2, 1.18, 1.4);
add(new THREE.CylinderGeometry(0.22, 0.17, 0.4, 12), SM.pot, OX - 4.8, 0.2, -4.2); add(new THREE.SphereGeometry(0.42, 12, 10), SM.plant, OX - 4.8, 0.75, -4.2);

// ===== HALLWAY: x 78..82, z -16..16 =====
const HX = 80;
room(HX - 2, HX + 2, -16, 16, 3.2, SM.tileB, SM.wallHall);
for (let z = -14; z < 14; z += 2.05) for (const s of [-1, 1]) { if (s > 0 && Math.abs(z + 9.8) < 1.4) continue; const l = add(box(0.45, 2.0, 2.0), [SM.lockA, SM.lockA, SM.metal, SM.metal, SM.lockB, SM.lockB], HX + s * 1.78, 1.0, z + 1); }
const SOC_DOOR_Z = -9.8;
add(box(0.14, 2.4, 1.3), SM.blue, HX + 1.95, 1.2, SOC_DOOR_Z); add(box(0.06, 2.2, 1.0), SM.doorS, HX + 1.9, 1.1, SOC_DOOR_Z);
plane(1.4, 0.35, SM.signSoc, HX + 1.92, 2.6, SOC_DOOR_Z, -Math.PI / 2);
plane(0.6, 0.8, SM.p5, HX - 1.97, 2.55, 3, Math.PI / 2);
const bellG = new THREE.Group(); bellG.position.set(HX - 1.95, 2.75, -2); world.add(bellG);
{ const b = add(new THREE.SphereGeometry(0.18, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), SM.bell, 0.12, 0, 0, bellG); b.rotation.z = -Math.PI / 2; add(new THREE.SphereGeometry(0.04, 8, 8), SM.gold, 0.32, 0, 0, bellG); }

// ===== SOCIAL STUDIES: x 114..126, z -5..5 (door on the left wall x=114) =====
const SX = 120;
room(SX - 6, SX + 6, -5, 5, 3.2, SM.tile, SM.wallSoc);
plane(3.2, 1.8, SM.map, SX + 0.6, 1.8, -4.98);
plane(0.7, 0.93, SM.p4, SX + 3.6, 1.75, -4.98);
for (const z of [-2.5, 1.5]) windowOn(SX + 5.98, 1.75, z, 2.2, 1.5, -Math.PI / 2);
add(new THREE.SphereGeometry(0.28, 20, 14), SM.liqB, SX - 4.2, 1.38, -4.4); add(new THREE.CylinderGeometry(0.05, 0.2, 0.3, 12), SM.gold, SX - 4.2, 1.0, -4.4); tboxM(1.2, 0.85, 0.6, 1, SM.woodD, SX - 4.2, 0.42, -4.4);
tboxM(1.8, 0.07, 0.8, 1, SM.wood, SX + 2.6, 0.8, -3.6); tboxM(1.7, 0.76, 0.7, 1, SM.woodD, SX + 2.6, 0.38, -3.6); // teacher desk
const SDESKS = [];
for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { const x = SX - 2 + c * 2.0, z = -1.6 + r * 1.9; tboxM(0.95, 0.05, 0.62, 1, SM.wood, x, 0.74, z); add(box(0.04, 0.72, 0.04), SM.metal, x - 0.4, 0.36, z - 0.25); add(box(0.04, 0.72, 0.04), SM.metal, x + 0.4, 0.36, z - 0.25); add(box(0.04, 0.72, 0.04), SM.metal, x - 0.4, 0.36, z + 0.25); add(box(0.04, 0.72, 0.04), SM.metal, x + 0.4, 0.36, z + 0.25); add(box(0.5, 0.05, 0.45), SM.chairB, x, 0.45, z + 0.55); SDESKS.push([x, z]); }
// swinging door: pivot at the hinge
const socDoor = new THREE.Group(); socDoor.position.set(SX - 5.97, 0, -2.0 - 0.5); world.add(socDoor);
add(box(0.06, 2.2, 1.0), [SM.woodD, SM.woodD, SM.woodD, SM.woodD, SM.doorS, SM.doorS], 0, 1.1, 0.5, socDoor);
add(box(0.14, 2.4, 0.12), SM.blue, SX - 5.98, 1.2, -2.0 - 0.56); add(box(0.14, 2.4, 0.12), SM.blue, SX - 5.98, 1.2, -2.0 + 0.56); add(box(0.14, 0.12, 1.2), SM.blue, SX - 5.98, 2.3, -2.0);
add(box(0.02, 2.2, 1.0), new THREE.MeshBasicMaterial({ color: '#efe6d2' }), SX - 6.25, 1.1, -2.0); // lit hallway behind the door

// ---------- cards ----------
const CW = 1200, CH = 2000, CM = 2.25; // canvas px, card height in metres (design 600x1000 -> 2.25 m)
const cardGeo = new THREE.PlaneGeometry(CM * 0.6, CM); cardGeo.translate(0, CM / 2 - CM * 0.025, 0);
const blobTex = P.tex(P.radial('20,14,30', 0.6));
class Card {
  constructor(scale = 1) {
    [this.c, this.g] = (() => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; return [c, c.getContext('2d')]; })();
    this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4;
    this.mat = new THREE.MeshBasicMaterial({ map: this.t, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, fog: true });
    this.mesh = new THREE.Mesh(cardGeo, this.mat); this.mesh.userData.nd = cardNd(this.t); this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.t, alphaTest: 0.5 });
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, fog: true }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.userData.ndSkip = true; this.blob.renderOrder = 1;
    scene.add(this.mesh); scene.add(this.blob); this.key = ''; this.mesh.visible = this.blob.visible = false;
  }
  draw(key, fn) {
    if (key === this.key) return; this.key = key;
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CW, CH); g.setTransform(CW / 600, 0, 0, CH / 1000, 0, 0);
    const p = new T.Pen(g); fn(p); this.t.needsUpdate = true;
  }
}
const cards = []; const getCard = (i) => cards[i] || (cards[i] = new Card());

// ---------- render targets & post ----------
const rtColor = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
const rtNd = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const rtInk = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new THREE.PlaneGeometry(2, 2);
const fs = (mat) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(fsGeo, mat)); return s; };
const inkU = { col: { value: rtColor.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, px: { value: 1.6 }, fogCol: { value: new THREE.Color() },
  sat: { value: 1.08 }, lift: { value: new THREE.Color(0, 0, 0) }, gain: { value: new THREE.Color(1, 1, 1) }, vig: { value: 0.22 }, flash: { value: 0 } };
const inkScene = fs(new THREE.ShaderMaterial({ uniforms: inkU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D col, nd; uniform vec2 res; uniform float px, sat, vig, flash; uniform vec3 fogCol, lift, gain; varying vec2 vUv;
  float edgeAt(vec2 uv, float r){
    vec4 c = texture2D(nd, uv); if (dot(c.rgb,c.rgb) < .01) return 0.; float d = c.a; vec3 n = c.rgb*2.-1.;
    float e = 0.; float rr = r * clamp(7./d, .62, 1.25);
    for (int i=0;i<16;i++){ float a = float(i)*.785398 + (i>7 ? .39 : 0.); float k = i>7 ? .5 : 1.;
      vec2 o = vec2(cos(a), sin(a))*rr*k/res; vec4 s = texture2D(nd, uv+o);
      float ds = s.a; bool card = dot(s.rgb,s.rgb) < .01;
      if (card && ds > 0.) continue;            // character cards: never outlined by the world ink
      if (card) ds = 1e4;                        // sky
      vec3 ns = s.rgb*2.-1.;
      e = max(e, smoothstep(.006, .02, (ds - d)/d));                           // depth jump, near side only
      if (!card && abs(ds-d)/d < .06) e = max(e, smoothstep(.88, .72, dot(n, ns)) * .9); // crease
    }
    return e * (1. - smoothstep(140., 520., d)*.8);
  }
  void main(){
    vec3 c = texture2D(col, vUv).rgb;
    float e = edgeAt(vUv, px);
    c = mix(c, vec3(.012,.01,.014), e);
    if (flash < -0.5) c = vec3(e);
    float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat);
    c = c*gain + lift;
    vec2 q = vUv-.5; c *= 1. - vig*dot(q*vec2(1.,.75), q*vec2(1.,.75))*2.2;
    c = mix(c, vec3(1.), flash);
    gl_FragColor = vec4(c,1.); }` }));
const dofU = { src: { value: rtInk.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, focus: { value: 5 }, cinf: { value: 0 }, near: { value: 1 } };
const dofScene = fs(new THREE.ShaderMaterial({ uniforms: dofU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D src, nd; uniform vec2 res; uniform float focus, cinf, near; varying vec2 vUv;
  float coc(vec2 uv){ float d = texture2D(nd, uv).a; if (d <= 0.) d = 2000.; float k = 1. - focus/d; return k > 0. ? cinf*k : min(-k*cinf*near, cinf*1.4); }
  void main(){
    float c0 = coc(vUv);
    if (cinf < .5 || c0 < .6) { gl_FragColor = linearToOutputTexel(vec4(texture2D(src, vUv).rgb, 1.)); return; }
    vec3 acc = vec3(0.); float wsum = 0.;
    for (int i=0;i<48;i++){ float fi = float(i); float r = sqrt((fi+.5)/48.); float a = fi*2.39996;
      vec2 o = vec2(cos(a), sin(a))*r*c0/res; float cs = coc(vUv+o);
      float w = smoothstep(r*c0-1.5, r*c0+.5, cs + .5);
      acc += texture2D(src, vUv+o).rgb*w; wsum += w; }
    gl_FragColor = linearToOutputTexel(vec4(acc/max(wsum,1e-3), 1.)); }` }));
// final copy with sRGB handled by the renderer output (we render to screen with linear->sRGB in the shader chunk)
dofScene.children[0].material.toneMapped = false;

// ---------- per-frame state ----------
const tmpV = new THREE.Vector3();
function applyLight(L, f) {
  hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemi;
  sun.color.set(L.sun); sun.intensity = L.sunI;
  scene.fog.color.set(L.fog); scene.fog.near = L.fogNear; scene.fog.far = L.fogFar;
  skyU.top.value.set(L.skyTop); skyU.hor.value.set(L.skyHor); skyU.sunCol.value.set(L.sunDisc || '#000'); skyU.sunSize.value = L.sunSize || 0;
  inkU.sat.value = L.sat; inkU.gain.value.set(L.gain || '#ffffff'); inkU.lift.value.set(L.lift || '#000000');
  waterU.deep.value.set(L.waterDeep); waterU.shal.value.set(L.waterShal); waterU.glint.value.set(L.glint);
}
function placeSun(L, focus) {
  // sun direction from azimuth/elevation in world space
  const az = rx(L.az), el = rx(L.el); tmpV.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  skyU.sunDir.value.copy(tmpV);
  sun.position.copy(focus).addScaledVector(tmpV, 80); sun.target.position.copy(focus);
  const ext = L.shadowExt || 30, sc = sun.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 200; sc.updateProjectionMatrix();
}

function worldState(S, f) {
  setPhone(wallPhone, S.phone); setPhone(deskPhone, S.desk);
  const r = S.deskRing || 0; deskPhone.position.set(OX + 0.05 + r * 0.012 * Math.sin(f * 2.7), 0.9 + Math.abs(Math.sin(f * 1.9)) * 0.03 * r, -1.05); deskPhone.rotation.z = r * 0.06 * Math.sin(f * 3.1);
  bellG.rotation.x = (S.bell || 0) * 0.25 * Math.sin(f * 2.4);
  socDoor.rotation.y = -(S.door || 0) * 1.6;
}

function drawActors(list, cam) {
  cards.forEach((c) => { c.mesh.visible = c.blob.visible = false; });
  list.forEach((a, i) => {
    const c = getCard(i);
    c.draw(a.key, a.draw);
    c.mesh.visible = true; c.mesh.position.set(a.x, a.y, a.z);
    const s = a.s || 1; c.mesh.scale.set(s * (a.flip ? -1 : 1), s, s);
    c.mesh.rotation.set(0, Math.atan2(cam.position.x - a.x, cam.position.z - a.z) + (a.yaw || 0), a.roll || 0);
    c.mat.color.set(a.tint || '#ffffff'); c.mat.opacity = a.alpha ?? 1;
    c.mesh.castShadow = a.shadow !== false;
    c.mesh.renderOrder = a.order || 2;
    if (a.blob !== false && a.y < DECK + 0.5) { c.blob.visible = true; c.blob.position.set(a.x, (a.ground ?? DECK) + 0.02, a.z); c.blob.scale.set(0.95 * s, 0.6 * s, 1); }
  });
}

const swapForNd = (on) => {
  scene.traverse((o) => {
    if (!o.isMesh) return;
    if (on) {
      o.userData.mat0 = o.material;
      if (o.userData.ndSkip) { o.userData.vis0 = o.visible; o.visible = false; return; }
      if (o === sky || o.userData.sky) { o.userData.vis0 = o.visible; o.visible = false; return; }
      o.material = o.userData.nd || ndMat;
    } else {
      o.material = o.userData.mat0; if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; }
    }
  });
};

window.renderFrame = (f) => {
  const S = shotAt(f), L = lightFor(S, f), C = camAt(f);
  applyLight(L, f);
  camera.position.set(...C.pos); camera.up.set(0, 1, 0); camera.lookAt(...C.look); camera.rotateZ(rx(C.roll || 0));
  camera.fov = C.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const W_ = worldAt(f); worldState(W_, f);
  placeSun(L, new THREE.Vector3(...(C.shadowAt || C.look)));
  drawActors([...actorsAt(f, T), ...fxAt(f, T)], camera);
  sky.position.copy(camera.position);

  // pass A: colour
  renderer.setRenderTarget(rtColor); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  // pass B: normal + depth
  const fog = scene.fog; scene.fog = null; const sm = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false; renderer.shadowMap.autoUpdate = false;
  swapForNd(true); renderer.setRenderTarget(rtNd); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); swapForNd(false);
  scene.fog = fog; renderer.shadowMap.enabled = sm; renderer.shadowMap.autoUpdate = true;
  if (window.DEBUG_ND) { const dm = new THREE.MeshBasicMaterial({ map: rtNd.texture }); const ds = fs(dm); renderer.setRenderTarget(null); renderer.render(ds, fsCam); return true; }
  // ink + grade
  const D = dofAt(f);
  inkU.px.value = 2.5; inkU.flash.value = window.DEBUG_E ? -1 : (C.flash || 0); inkU.vig.value = L.vig ?? 0.22;
  renderer.setRenderTarget(rtInk); renderer.render(inkScene, fsCam);
  // lens
  dofU.focus.value = D.focus; dofU.cinf.value = D.cinf; dofU.near.value = D.near ?? 1;
  renderer.setRenderTarget(null); renderer.render(dofScene, fsCam);
  return true;
};
window.TOTAL = TOTAL;
window.ready = true;
