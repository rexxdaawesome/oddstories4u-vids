// Painted canvas textures for the school sets (flat colour, dark seams, a little grime), our own.
import { rng } from './paint.js';
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
const grime = (g, w, h, r, n = 260, a = 0.05) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(60,40,30,${a * r()})`; g.beginPath(); g.ellipse(r() * w, r() * h, 2 + r() * 14, 2 + r() * 10, r() * 3, 0, 7); g.fill(); } };
const text = (g, t, x, y, size, col, align = 'center', font = 'Arial Black, Arial') => { g.font = `900 ${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(t, x, y); };

export function tiles(seed = 1, a = '#e6e2d6', b = '#cfd6d2', n = 8) {
  const [c, g] = cv(512, 512), r = rng(seed), s = 512 / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 3 === 0 ? b : a; g.fillRect(i * s, j * s, s, s); }
  grime(g, 512, 512, r, 300, 0.04);
  g.strokeStyle = 'rgba(70,60,55,.55)'; g.lineWidth = 3; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(512, i * s); g.stroke(); }
  return c;
}
export function wall(seed = 2, top = '#eef0e6', bot = '#7fa7c9') {
  const [c, g] = cv(512, 512), r = rng(seed);
  g.fillStyle = top; g.fillRect(0, 0, 512, 512); g.fillStyle = bot; g.fillRect(0, 330, 512, 182);
  g.fillStyle = 'rgba(30,30,40,.7)'; g.fillRect(0, 326, 512, 8);
  for (let y = 0; y < 330; y += 42) { g.fillStyle = 'rgba(80,80,90,.08)'; g.fillRect(0, y, 512, 3); } // painted block courses
  grime(g, 512, 512, r, 160, 0.04);
  return c;
}
export function carpet(seed = 3) { const [c, g] = cv(256, 256), r = rng(seed); g.fillStyle = '#5c6f8a'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.07)'; g.fillRect(r() * 256, r() * 256, 2, 2); } return c; }
export function wood(seed = 4, L = 58) { const [c, g] = cv(256, 256), r = rng(seed); g.fillStyle = hsl(32, 45, L); g.fillRect(0, 0, 256, 256); for (let k = 0; k < 26; k++) { g.strokeStyle = hsl(28, 40, L - 10 - r() * 8, .5); g.lineWidth = 1 + r() * 2; g.beginPath(); const y = r() * 256; g.moveTo(0, y); g.bezierCurveTo(90, y + r() * 8 - 4, 170, y + r() * 8 - 4, 256, y + r() * 6 - 3); g.stroke(); } return c; }
export function board() { const [c, g] = cv(1024, 512); g.fillStyle = '#f7f8f6'; g.fillRect(0, 0, 1024, 512); g.strokeStyle = '#2f6fb0'; g.lineWidth = 7; g.font = '700 54px Comic Sans MS, Arial'; g.fillStyle = '#2f6fb0'; g.fillText('H2O = water', 70, 120); g.fillStyle = '#c0392b'; g.fillText('Lab safety!!', 70, 220); g.strokeStyle = '#3d9a52'; g.beginPath(); g.arc(760, 260, 110, 0, 7); g.stroke(); for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(760 + Math.cos(i) * 110, 260 + Math.sin(i) * 110, 22, 0, 7); g.stroke(); } g.fillStyle = '#2f6fb0'; g.font = '700 40px Comic Sans MS, Arial'; g.fillText('HW: p. 114', 70, 420); return c; }
export function periodic() { const [c, g] = cv(768, 512), cols = ['#f7a1a1', '#ffd27a', '#9fe0a8', '#9cc9ff', '#d4b0ff', '#ffb27a']; g.fillStyle = '#ffffff'; g.fillRect(0, 0, 768, 512); text(g, 'PERIODIC TABLE OF ELEMENTS', 384, 40, 34, '#34495e'); for (let r = 0; r < 7; r++) for (let k = 0; k < 18; k++) { if (r === 0 && k > 0 && k < 17) continue; if (r < 3 && k > 1 && k < 12) continue; g.fillStyle = cols[(k + r) % 6]; g.fillRect(16 + k * 41.5, 80 + r * 58, 38, 52); text(g, ['H', 'He', 'Li', 'C', 'N', 'O', 'Na', 'Fe', 'Cu', 'Ag'][(k + r) % 10], 35 + k * 41.5, 106 + r * 58, 18, '#2b2b33'); } g.strokeStyle = '#34495e'; g.lineWidth = 12; g.strokeRect(0, 0, 768, 512); return c; }
export function clock(h = 2, m = 55) { const [c, g] = cv(256, 256); g.translate(128, 128); g.rotate(-Math.PI / 2); g.translate(-128, -128); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill(); g.lineWidth = 14; g.strokeStyle = '#2b2b33'; g.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.lineWidth = i % 3 ? 4 : 8; g.beginPath(); g.moveTo(128 + Math.sin(a) * 92, 128 - Math.cos(a) * 92); g.lineTo(128 + Math.sin(a) * 106, 128 - Math.cos(a) * 106); g.stroke(); } const ha = (h % 12 + m / 60) / 12 * Math.PI * 2, ma = m / 60 * Math.PI * 2; g.lineCap = 'round'; g.lineWidth = 12; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(ha) * 56, 128 - Math.cos(ha) * 56); g.stroke(); g.lineWidth = 8; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(ma) * 86, 128 - Math.cos(ma) * 86); g.stroke(); g.fillStyle = '#d8272f'; g.beginPath(); g.arc(128, 128, 10, 0, 7); g.fill(); return c; }
export function worldMap() { const [c, g] = cv(1024, 576), r = rng(9); g.fillStyle = '#8fc9ef'; g.fillRect(0, 0, 1024, 576); g.fillStyle = '#8fd17a'; g.strokeStyle = '#4f8a3e'; g.lineWidth = 5; const land = [[180, 170, 150, 110], [250, 390, 70, 120], [500, 160, 90, 70], [540, 330, 90, 130], [740, 190, 190, 110], [850, 420, 80, 50]]; for (const [x, y, a, b] of land) { g.beginPath(); for (let i = 0; i < 24; i++) { const t = i / 24 * Math.PI * 2, k = 0.8 + 0.3 * r(); g.lineTo(x + Math.cos(t) * a * k, y + Math.sin(t) * b * k); } g.closePath(); g.fill(); g.stroke(); } g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 2; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 576); g.stroke(); } g.strokeStyle = '#6b4a2a'; g.lineWidth = 22; g.strokeRect(0, 0, 1024, 576); return c; }
export function lockers(seed = 5, col = '#3d7fc4') { const [c, g] = cv(512, 1024), r = rng(seed); for (let i = 0; i < 4; i++) { const x = i * 128; g.fillStyle = col; g.fillRect(x, 0, 128, 1024); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, 0, 6, 1024); for (let k = 0; k < 5; k++) { g.fillStyle = 'rgba(10,20,40,.55)'; g.fillRect(x + 30, 60 + k * 18, 68, 7); } g.fillStyle = '#c9ced6'; g.fillRect(x + 92, 480, 14, 70); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x + 14, 0, 10, 1024); text(g, String(100 + i + seed * 4), x + 64, 200, 26, 'rgba(255,255,255,.85)'); } grime(g, 512, 1024, r, 200, 0.05); return c; }
export function cork() { const [c, g] = cv(512, 384), r = rng(7); g.fillStyle = '#c99a62'; g.fillRect(0, 0, 512, 384); for (let i = 0; i < 900; i++) { g.fillStyle = 'rgba(90,60,30,.25)'; g.fillRect(r() * 512, r() * 384, 2, 2); } const notes = [['#fff7a8', 40, 40, 'LUNCH MENU'], ['#ffd1dc', 200, 60, 'PICTURE DAY'], ['#cfe8ff', 350, 30, 'BUS 7 LATE'], ['#d7f5c6', 80, 210, 'SCIENCE FAIR'], ['#ffffff', 290, 200, 'FIRE DRILL']]; notes.forEach(([col, x, y, t], i) => { g.save(); g.translate(x + 60, y + 55); g.rotate((i % 3 - 1) * 0.06); g.fillStyle = col; g.fillRect(-60, -55, 130, 110); text(g, t, 5, 0, 15, '#333'); g.fillStyle = '#d8272f'; g.beginPath(); g.arc(5, -45, 8, 0, 7); g.fill(); g.restore(); }); g.strokeStyle = '#7a5432'; g.lineWidth = 18; g.strokeRect(0, 0, 512, 384); return c; }
export function sign(t, bg = '#24425c', fg = '#ffffff', w = 1024, h = 256, size = 120) { const [c, g] = cv(w, h); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28); text(g, t, w / 2, h / 2 + 4, size, fg); return c; }
export function sky() { const [c, g] = cv(256, 512), gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#4f8fd8'); gr.addColorStop(1, '#cfe4f7'); g.fillStyle = gr; g.fillRect(0, 0, 256, 512); g.fillStyle = 'rgba(255,255,255,.9)'; for (const [x, y, s] of [[60, 140, 40], [110, 130, 52], [160, 150, 38], [200, 330, 30], [230, 320, 22]]) { g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); } g.fillStyle = '#6aa04a'; g.fillRect(0, 430, 256, 82); for (let i = 0; i < 6; i++) { g.fillStyle = '#4f7f36'; g.beginPath(); g.arc(20 + i * 46, 430, 30, Math.PI, 0); g.fill(); } return c; }
export function poster(t1, t2, bg = '#ffcf4a', fg = '#2b2b33') { const [c, g] = cv(384, 512); g.fillStyle = bg; g.fillRect(0, 0, 384, 512); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(192, 300, 120, 0, 7); g.fill(); text(g, t1, 192, 80, 54, fg); text(g, t2, 192, 150, 34, fg); g.strokeStyle = fg; g.lineWidth = 10; g.strokeRect(5, 5, 374, 502); return c; }
export function door(win = true, col = '#b9814f') { const [c, g] = cv(256, 512), r = rng(3); g.fillStyle = col; g.fillRect(0, 0, 256, 512); for (let k = 0; k < 20; k++) { g.strokeStyle = 'rgba(80,50,20,.25)'; g.lineWidth = 2; g.beginPath(); const x = r() * 256; g.moveTo(x, 0); g.lineTo(x + r() * 10 - 5, 512); g.stroke(); } if (win) { g.fillStyle = '#d8ecff'; g.fillRect(70, 60, 116, 150); g.strokeStyle = '#5c3e22'; g.lineWidth = 10; g.strokeRect(70, 60, 116, 150); } g.fillStyle = '#d7d9de'; g.beginPath(); g.arc(210, 270, 14, 0, 7); g.fill(); g.strokeStyle = 'rgba(40,20,10,.8)'; g.lineWidth = 8; g.strokeRect(0, 0, 256, 512); return c; }
export function slip() { const [c, g] = cv(256, 192); g.fillStyle = '#ffd1dc'; g.fillRect(0, 0, 256, 192); return c; }

/** the classroom phone face, modelled on the user's photo. state: { lcd: [line1, line2], lit: 0..1, press: 0..1, ring: 0..1 } */
export function phoneFace(c, st = {}) {
  const g = c.getContext('2d'), W = c.width, H = c.height, k = W / 480;
  g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, 480, 720);
  const gr = g.createLinearGradient(0, 0, 480, 720); gr.addColorStop(0, '#4a4a52'); gr.addColorStop(0.5, '#2e2e34'); gr.addColorStop(1, '#1c1c21');
  g.fillStyle = gr; g.fillRect(0, 0, 480, 720);
  // handset cradle (the 3D handset sits on it)
  g.fillStyle = '#1a1a1e'; g.fillRect(8, 8, 150, 704);
  // brand
  text(g, 'CLASSROOM VOIP', 315, 26, 18, '#8d8d96');
  // LCD
  const lg = g.createLinearGradient(0, 44, 0, 180); lg.addColorStop(0, st.lit ? '#e3f0c4' : '#cdd6b6'); lg.addColorStop(1, st.lit ? '#c8dc9c' : '#b7c0a2');
  g.fillStyle = '#101012'; g.fillRect(176, 42, 284, 142); g.fillStyle = lg; g.fillRect(186, 52, 264, 122);
  const [l1 = '', l2 = ''] = st.lcd || ['', ''];
  text(g, l1, 318, 92, l1.length > 11 ? 30 : 36, '#26301a'); text(g, l2, 318, 140, l2.length > 11 ? 28 : 34, '#26301a');
  // function keys: label on the left, small key on the right; the top one is MAIN OFFICE
  const labs = ['MAIN OFFICE', 'NURSE', 'CAFETERIA'];
  labs.forEach((lab, i) => {
    const y = 236 + i * 62, main = i === 0;
    if (main && st.lit) { const rg = g.createRadialGradient(424, y, 4, 424, y, 70); rg.addColorStop(0, `rgba(255,70,60,${0.85 * st.lit})`); rg.addColorStop(1, 'rgba(255,70,60,0)'); g.fillStyle = rg; g.fillRect(340, y - 70, 140, 140); }
    const dy = main ? 5 * (st.press || 0) : 0;
    g.fillStyle = '#0e0e10'; g.fillRect(392, y - 21, 66, 42);
    g.fillStyle = main && st.lit ? '#ff3b34' : '#44444c'; g.fillRect(398, y - 16 + dy, 54, 30);
    g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(400, y - 15 + dy, 50, 6);
    text(g, lab, 378, y + 2, main ? 32 : 24, main ? '#ffffff' : '#a9a9b2', 'right');
  });
  // keypad
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
  keys.forEach((kk, i) => { const r_ = Math.floor(i / 3), c_ = i % 3, x = 222 + c_ * 84, y = 448 + r_ * 66;
    g.fillStyle = '#0d0d10'; g.fillRect(x - 33, y - 24, 66, 48); const kg = g.createLinearGradient(0, y - 22, 0, y + 22); kg.addColorStop(0, '#5a5a62'); kg.addColorStop(1, '#26262b');
    g.fillStyle = kg; g.fillRect(x - 30, y - 21, 60, 42); text(g, kk, x, y + 2, 28, '#e8e8ec'); });
  g.fillStyle = '#36b24a'; g.beginPath(); g.arc(452, 470, 14, 0, 7); g.fill(); g.fillStyle = '#c23434'; g.beginPath(); g.arc(452, 530, 14, 0, 7); g.fill();
  g.strokeStyle = '#0c0c0e'; g.lineWidth = 10; g.strokeRect(0, 0, 480, 720);
  g.setTransform(1, 0, 0, 1, 0, 0);
}
