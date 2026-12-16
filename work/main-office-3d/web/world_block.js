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
const sciClock = add(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 32), [SM.white, SM.clock, SM.white], 2.6, 2.75, -4.96, world); sciClock.rotation.x = Math.PI / 2; sciClock.rotation.y = Math.PI;
{ const uv = sciClock.geometry.attributes.uv; }
plane(0.7, 0.93, SM.p1, -4.6, 1.75, -4.98);
for (const z of [-3, 0.2, 3.2]) windowOn(-5.98, 1.75, z, 2.2, 1.5, Math.PI / 2);
// lab benches with beakers
const bench = (x, z) => { tboxM(2.6, 0.08, 0.95, 1, SM.lab, x, 0.92, z); tboxM(2.4, 0.86, 0.8, 1, SM.labBody, x, 0.44, z);
  [[-0.8, SM.liqG, 0.22], [-0.35, SM.liqP, 0.3], [0.5, SM.liqB, 0.25]].forEach(([dx, m, h]) => { add(new THREE.CylinderGeometry(0.07, 0.09, h, 14), SM.glass, x + dx, 0.96 + h / 2, z - 0.1); add(new THREE.CylinderGeometry(0.075, 0.085, h * 0.55, 14), m, x + dx, 0.96 + h * 0.28, z - 0.1); });
  for (const s of [-0.7, 0.7]) { add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 16), SM.chair, x + s, 0.62, z + 0.75); add(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 8), SM.metal, x + s, 0.3, z + 0.75); } };
for (const [x, z] of [[-2.8, -1.6], [1.0, -1.6], [-2.8, 1.4], [1.0, 1.4]]) bench(x, z);
// door on the right wall (x=6) with the blue frame from the photo, phone mounted on the frame
const SCI_DOOR_Z = -2.4;
add(box(0.12, 2.35, 1.3), SM.blue, 5.98, 1.175, SCI_DOOR_Z); add(box(0.06, 2.2, 1.0), SM.door, 5.93, 1.1, SCI_DOOR_Z).rotation.y = 0;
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
const offClock = add(new THREE.CylinderGeometry(0.26, 0.26, 0.06, 32), [SM.white, SM.clockO, SM.white], OX + 2.6, 2.55, -4.96); offClock.rotation.x = Math.PI / 2; offClock.rotation.y = Math.PI;
for (let i = 0; i < 3; i++) { tboxM(0.6, 1.4, 0.7, 1, SM.cab, OX + 3.8 + i * 0.65, 0.7, -4.5); for (let k = 0; k < 3; k++) add(box(0.5, 0.36, 0.02), SM.metal, OX + 3.8 + i * 0.65, 0.3 + k * 0.42, -4.14); }
windowOn(OX + 5.98, 1.7, -1.5, 2.2, 1.5, -Math.PI / 2);
// desk + chair + monitor + desk phone
tboxM(2.4, 0.07, 1.0, 1, SM.wood, OX - 0.6, 0.8, -1.2); tboxM(2.3, 0.76, 0.9, 1, SM.woodD, OX - 0.6, 0.38, -1.2);
add(box(0.6, 0.38, 0.04), SM.dark, OX - 1.2, 1.1, -1.45); add(box(0.08, 0.2, 0.08), SM.dark, OX - 1.2, 0.9, -1.45);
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
export_SDESKS: ;
const SDESKS = [];
for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { const x = SX - 2 + c * 2.0, z = -1.6 + r * 1.9; tboxM(0.95, 0.05, 0.62, 1, SM.wood, x, 0.74, z); add(box(0.04, 0.72, 0.04), SM.metal, x - 0.4, 0.36, z - 0.25); add(box(0.04, 0.72, 0.04), SM.metal, x + 0.4, 0.36, z - 0.25); add(box(0.04, 0.72, 0.04), SM.metal, x - 0.4, 0.36, z + 0.25); add(box(0.04, 0.72, 0.04), SM.metal, x + 0.4, 0.36, z + 0.25); add(box(0.5, 0.05, 0.45), SM.chairB, x, 0.45, z + 0.55); SDESKS.push([x, z]); }
// swinging door: pivot at the hinge
const socDoor = new THREE.Group(); socDoor.position.set(SX - 5.97, 0, -2.0 - 0.5); world.add(socDoor);
add(box(0.06, 2.2, 1.0), [SM.woodD, SM.woodD, SM.woodD, SM.woodD, SM.doorS, SM.doorS], 0, 1.1, 0.5, socDoor);
add(box(0.14, 2.4, 0.12), SM.blue, SX - 5.98, 1.2, -2.0 - 0.56); add(box(0.14, 2.4, 0.12), SM.blue, SX - 5.98, 1.2, -2.0 + 0.56); add(box(0.14, 0.12, 1.2), SM.blue, SX - 5.98, 2.3, -2.0);
add(box(0.02, 2.2, 1.0), new THREE.MeshBasicMaterial({ color: '#efe6d2' }), SX - 6.25, 1.1, -2.0); // lit hallway behind the door
