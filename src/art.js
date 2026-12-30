'use strict';
/* ---------- Графика: всё рисуется кодом один раз в картинки-спрайты ---------- */
const PX = 2.5, SUB = 4, INK = '#181425';
const PAL = ('be4a2f d77643 ead4aa e4a672 b86f50 733e39 3e2731 a22633 e43b44 f77622 feae34 fee761 63c74d 3e8948 265c42 193c3e 124e89 0099db 2ce8f5 ffffff c0cbdc 8b9bb4 5a6988 3a4466 262b44 181425 68386c b55088 f6757a e8b796 c28569 8fd15a 52b045 d9c08a c9a86c 8a5a34 5b3a22 9c7bc0 a8d8f0').split(' ').map(h => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4), 16)]);
const palMemo = new Map();
function snap(r, g, b) { // ближайший цвет палитры
  const k = (r >> 2) << 12 | (g >> 2) << 6 | (b >> 2); let v = palMemo.get(k); if (v) return v; let m = 1e9;
  for (const p of PAL) { const rm = (r + p[0]) / 2, dr = r - p[0], dg = g - p[1], db = b - p[2], q = (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db; if (q < m) { m = q; v = p; } }
  palMemo.set(k, v); return v;
}
const cache = {};
/* рисуем крупно, затем сводим к пикселям: цвет большинства, палитра, тёмный контур */
function spr(key, w, h, ax, ay, fn) {
  if (cache[key]) return cache[key];
  const W = Math.ceil(w / PX) + 4, H = Math.ceil(h / PX) + 4, AX = Math.round(ax / PX) + 2, AY = Math.round(ay / PX) + 2;
  const c = document.createElement('canvas'); c.width = W * SUB; c.height = H * SUB;
  const g = c.getContext('2d', { willReadFrequently: true }); g.scale(SUB / PX, SUB / PX); g.translate(AX * PX, AY * PX); g.lineJoin = g.lineCap = 'round'; fn(g);
  const src = g.getImageData(0, 0, c.width, c.height).data, o = document.createElement('canvas'); o.width = W; o.height = H; const q = o.getContext('2d'), im = q.createImageData(W, H), d = im.data, solid = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const cnt = new Map(); let n = 0, sh = 0;
    for (let j = 0; j < SUB; j++) for (let i = 0; i < SUB; i++) { const t = ((y * SUB + j) * W * SUB + x * SUB + i) * 4, A = src[t + 3]; if (A > 150) { const p = snap(src[t], src[t + 1], src[t + 2]); cnt.set(p, (cnt.get(p) || 0) + 1); n++; } else if (A > 24) sh++; }
    const t = (y * W + x) * 4;
    if (n >= SUB * SUB / 2) { let b = null, m = 0; for (const [p, v] of cnt) if (v > m) { m = v; b = p; } d[t] = b[0]; d[t + 1] = b[1]; d[t + 2] = b[2]; d[t + 3] = 255; solid[y * W + x] = 1; }
    else if (sh > 7) { d[t] = 24; d[t + 1] = 20; d[t + 2] = 37; d[t + 3] = 80; }
  }
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (!solid[i] && (solid[i - 1] || solid[i + 1] || solid[i - W] || solid[i + W])) { d[i * 4] = 24; d[i * 4 + 1] = 20; d[i * 4 + 2] = 37; d[i * 4 + 3] = 255; } }
  q.putImageData(im, 0, 0);
  return cache[key] = { c: o, W, H, AX, AY };
}
function variant(s, k) { // отражение и белая вспышка
  if (s[k]) return s[k]; const c = document.createElement('canvas'); c.width = s.W; c.height = s.H; const g = c.getContext('2d');
  if (k[0] === 'f') { g.translate(s.W, 0); g.scale(-1, 1); } g.drawImage(s.c, 0, 0);
  if (k.includes('h')) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(0, 0, s.W, s.H); }
  return s[k] = c;
}
let SG = PX; // шаг привязки: всё, что движется, рисуется мельче, чтобы не дрожало
const sn = v => Math.round(v / SG) * SG;
function put(g, s, x, y, flip, hurt) {
  const im = flip ? variant(s, hurt ? 'fh' : 'f') : hurt ? variant(s, 'h') : s.c;
  g.drawImage(im, sn(x) - (flip ? s.W - s.AX : s.AX) * PX, sn(y) - s.AY * PX, s.W * PX, s.H * PX);
}
function P(g, pts, fill, lw) { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (lw >= 2.5) { g.strokeStyle = INK; g.lineWidth = lw; g.stroke(); } }
function R(g, x, y, w, h, r, fill) { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } }
function E(g, x, y, rx, ry, fill) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); if (fill) { g.fillStyle = fill; g.fill(); } }
function L(g, x1, y1, x2, y2, col, w) {
  g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
}
function limb(g, x1, y1, x2, y2, col, w) { L(g, x1, y1, x2, y2, col, w + .8); }
function shadow(g, x, y, rx) { const r = Math.round(rx / PX), X = sn(x), Y = sn(y); g.fillStyle = 'rgba(24,20,37,.32)'; const h = Math.max(1, Math.round(r * .45)); for (let j = -h; j <= h; j++) { const w = Math.round(r * Math.sqrt(1 - (j / (h + .5)) ** 2)); g.fillRect(X - w * PX, Y + j * PX, (2 * w + 1) * PX, PX); } }

/* ---- люди ---- */
const MEN = {
  sword: { coat: '#a8322d', coat2: '#7d211f', skin: '#e2b48c', hat: 'helm', wp: 'sword' },
  arch:  { coat: '#4d7a3a', coat2: '#365a29', skin: '#e2b48c', hat: 'hood', wp: 'bow' },
  mage:  { coat: '#4a4a9c', coat2: '#33336f', skin: '#dcae86', hat: 'wiz', wp: 'staff' },
  fking: { coat: '#2f6b45', coat2: '#1f4a30', skin: '#d9a67c', hat: 'antler', wp: 'sword', big: 1.35 },
  peas:  { coat: '#b08a55', coat2: '#8a6a3d', skin: '#e2b48c', hat: 'straw', wp: null },
  peas2: { coat: '#7f95a8', coat2: '#5f7486', skin: '#d9a67c', hat: 'hair', wp: null },
  guard: { coat: '#0099db', coat2: '#124e89', skin: '#e2b48c', hat: 'helm', wp: 'sword' },
  elf: { coat: '#63c74d', coat2: '#3e8948', skin: '#e8b796', hat: 'elf', wp: 'bow' },
  dwarf: { coat: '#5a6988', coat2: '#3a4466', skin: '#e4a672', hat: 'dwarf', wp: 'axe', big: .98 },
  liz: { coat: '#b86f50', coat2: '#733e39', skin: '#63c74d', hat: 'liz', wp: 'spear' },
  lord1: { coat: '#3e8948', coat2: '#265c42', skin: '#e8b796', hat: 'elf', wp: 'bow', big: 1.4, crown: 1 },
  lord2: { coat: '#a22633', coat2: '#733e39', skin: '#e4a672', hat: 'dwarf', wp: 'axe', big: 1.35, crown: 1 },
  lord3: { coat: '#b55088', coat2: '#68386c', skin: '#e8b796', hat: 'wiz', wp: 'staff', big: 1.35, crown: 1 },
  lord4: { coat: '#f77622', coat2: '#be4a2f', skin: '#3e8948', hat: 'liz', wp: 'spear', big: 1.4, crown: 1 },
  nord: { coat: '#a8d8f0', coat2: '#8b9bb4', skin: '#e8b796', hat: 'fur', wp: 'axe', big: 1.08 },
  sand: { coat: '#ead4aa', coat2: '#c9a86c', skin: '#c28569', hat: 'turban', wp: 'sword' },
  sork: { coat: '#733e39', coat2: '#3e2731', skin: '#3e8948', hat: 'orkh', wp: 'axe', big: 1.12 },
  vamp: { coat: '#262b44', coat2: '#181425', skin: '#c0cbdc', hat: 'vamp', wp: 'sword' },
  lord5: { coat: '#0099db', coat2: '#124e89', skin: '#e8b796', hat: 'fur', wp: 'axe', big: 1.4, crown: 1 },
  lord6: { coat: '#feae34', coat2: '#d77643', skin: '#c28569', hat: 'turban', wp: 'sword', big: 1.4, crown: 1 },
  lord7: { coat: '#a22633', coat2: '#3e2731', skin: '#3e8948', hat: 'orkh', wp: 'axe', big: 1.45, crown: 1 },
  lord8: { coat: '#68386c', coat2: '#262b44', skin: '#c0cbdc', hat: 'vamp', wp: 'staff', big: 1.4, crown: 1 },
  scout: { coat: '#8a5a34', coat2: '#5b3a22', skin: '#e2b48c', hat: 'hood', wp: 'knife' },
  serv: { coat: '#68386c', coat2: '#3e2731', skin: '#e2b48c', hat: 'hair', wp: null },
  thief: { coat: '#3b3444', coat2: '#28232f', skin: '#c99c78', hat: 'mask', wp: 'knife' },
};
function man(type, f) {
  const o = MEN[type], k = o.big || 1;
  return spr('m' + type + f, 48 * k, 56 * k, 22 * k, 48 * k, g => {
    g.scale(k, k);
    const s = Math.sin(f / 8 * Math.PI * 2), b = Math.abs(s) * -1.6;
    limb(g, -3, -11, -3 + s * 5, -1, '#3a2d24', 4); limb(g, 3, -11, 3 - s * 5, -1, '#4a3a2e', 4);
    g.translate(0, b);
    limb(g, -6, -21, -8 - s * 3, -13, o.coat2, 4);
    if (o.wp === 'bow') { g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.arc(9, -17, 10, -1.3, 1.3); g.stroke(); g.strokeStyle = '#a8713a'; g.lineWidth = 2; g.stroke(); L(g, 11.6, -26.6, 11.6, -7.4, '#eee6d2', .7); }
    if (o.wp === 'staff') { limb(g, 11, -32, 11, -4, '#8a5f35', 2); E(g, 11, -34, 4, 4, '#7fe0ff'); }
    if (type === 'mage') P(g, [[-7, -23], [7, -23], [10, -5], [-10, -5]], o.coat);
    else P(g, [[-7, -23], [7, -23], [8, -9], [-8, -9]], o.coat);
    g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(-7, -22, 5, 12);
    R(g, -8, -12.5, 16, 3, 1, '#4b3523', 1);
    if (o.wp === 'sword') { limb(g, 11, -17, 16, -33, '#dfe6ea', 2.2); L(g, 7.5, -18, 14, -15.6, '#c79a3a', 2.6); E(g, -9, -15, 6, 7, o.coat2); E(g, -9, -15, 2, 2.4, '#d9b24a', 1); }
    if (o.wp === 'axe') { limb(g, 11, -8, 12, -30, '#8a5a34', 2.4); P(g, [[12, -33], [21, -36], [22, -22], [12, -25]], '#c0cbdc'); }
    if (o.wp === 'spear') { limb(g, 11, -2, 13, -40, '#8a5a34', 1.8); P(g, [[9, -38], [13, -50], [17, -38]], '#c0cbdc'); }
    if (o.wp === 'knife') limb(g, 11, -17, 17, -21, '#cfd6da', 1.6);
    limb(g, 6, -21, 10.5, -16, o.coat, 3.6);
    E(g, 0, -29, 7, 7.2, o.skin);
    g.fillStyle = INK; g.fillRect(2.4, -31, 2.6, 4.4);
    if (o.hat === 'helm') { P(g, [[-8, -29], [-7.4, -35], [-2, -39.4], [3, -39], [7.6, -34], [8, -31], [-2, -31.4], [-3, -26], [-7, -25]], '#aeb8c0'); L(g, -1, -39, 0, -44, '#c23a32', 3); }
    if (o.hat === 'elf') { P(g, [[-9, -18], [-9, -32], [-3, -38.5], [5, -37], [8, -32], [0, -32], [-3, -26], [-4, -16]], '#fee761'); P(g, [[-3, -30], [-10, -35], [-3, -26]], o.skin); }
    if (o.hat === 'dwarf') { P(g, [[-9, -30], [-8, -37], [0, -41], [8, -37], [9, -30]], '#8b9bb4'); P(g, [[-9, -33], [-15, -42], [-5, -37]], '#ffffff'); P(g, [[8, -33], [14, -42], [5, -37]], '#ffffff'); P(g, [[-6, -27], [8, -27], [7, -14], [1, -9], [-5, -15]], '#d77643'); }
    if (o.hat === 'liz') { P(g, [[2, -32], [14, -29], [14, -24], [2, -23]], o.skin); P(g, [[-7, -34], [-3, -42], [1, -36], [-9, -26], [-12, -34]], '#f77622'); limb(g, -7, -11, -15, -4, o.skin, 4); }
    if (o.hat === 'fur') { P(g, [[-9, -28], [-9, -36], [-2, -41], [6, -39], [9, -31], [0, -32], [-3, -24]], '#ffffff'); P(g, [[-5, -26], [8, -26], [6, -18], [0, -15], [-4, -19]], '#fee761'); }
    if (o.hat === 'turban') { E(g, 0, -35, 9, 6, '#ffffff'); P(g, [[-8, -34], [-13, -20], [-5, -22], [-4, -31]], '#c0cbdc'); E(g, 2, -36, 2.4, 2.4, '#e43b44'); }
    if (o.hat === 'orkh') { P(g, [[-7, -34], [-4, -46], [0, -36], [2, -45], [5, -35]], '#181425'); P(g, [[1, -24], [3, -30], [5, -24]], '#ffffff'); P(g, [[6, -24], [8, -29], [9, -24]], '#ffffff'); }
    if (o.hat === 'vamp') { P(g, [[-8, -26], [-8, -35], [-1, -39], [7, -36], [8, -32], [3, -34], [0, -31], [-3, -26]], '#181425'); P(g, [[-8, -22], [-13, -31], [-4, -24]], '#a22633'); P(g, [[4, -20], [11, -28], [8, -18]], '#a22633'); }
    if (o.crown) P(g, [[-7, -36], [-8, -46], [-3, -41], [1, -48], [4, -41], [9, -46], [8, -36]], '#feae34');
    if (o.hat === 'hood') P(g, [[-8, -23], [-9, -32], [-3, -39], [4, -38], [8, -32], [1, -33], [-2, -27], [-3, -22]], '#5d8f46');
    if (o.hat === 'wiz') { P(g, [[-7, -33], [-5, -43], [-9, -50], [2, -44], [7, -33]], o.coat); E(g, 0, -33, 11, 3, o.coat2); E(g, 1, -39, 1.6, 1.6, '#ffe27a', 0); }
    if (o.hat === 'antler') { P(g, [[-7, -33], [-7, -38], [-3, -35], [0, -40], [3, -35], [7, -38], [7, -33]], '#e3b94a'); limb(g, -5, -38, -9, -45, '#8d6a42', 1.6); limb(g, 5, -38, 9, -45, '#8d6a42', 1.6); P(g, [[1, -26], [8, -26], [5, -18]], '#8a5a30', 1); }
    if (o.hat === 'straw') { E(g, 0, -33, 11, 3, '#d9bb63'); P(g, [[-6, -34], [-4, -39], [4, -39], [6, -34]], '#d9bb63'); }
    if (o.hat === 'hair') P(g, [[-8, -25], [-8, -33], [-2, -37.5], [5, -36], [7, -32], [-1, -32], [-3, -24]], '#6b4326');
    if (o.hat === 'mask') { P(g, [[-8, -24], [-8, -33], [-2, -38], [5, -36.6], [7.4, -31], [-2, -32], [-3, -23]], '#28232f'); P(g, [[-3, -27.5], [7, -27.5], [5, -22], [-2, -22]], '#8c2b35', 1); }
  });
}
/* ---- король на коне ---- */
function kingSpr(f) {
  return spr('king' + f, 100, 100, 48, 84, g => {
    const s = Math.sin(f / 8 * Math.PI * 2), c = Math.cos(f / 8 * Math.PI * 2);
    limb(g, -14, -20, -14 - s * 9, -2 - Math.max(0, c) * 4, '#5b3a22', 4.6); limb(g, 13, -20, 13 + s * 9, -2 - Math.max(0, -c) * 4, '#5b3a22', 4.6);
    g.translate(0, -Math.abs(c) * 2);
    g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.moveTo(-21, -27); g.quadraticCurveTo(-33, -24 + s * 3, -31, -10 + s * 4); g.stroke();
    g.strokeStyle = '#33211a'; g.lineWidth = 5.6; g.stroke();
    P(g, [[14, -30], [24, -48], [33, -52], [36, -46], [42, -40], [40, -36], [32, -38], [25, -22]], '#8a5a34', 1.6);
    P(g, [[14, -32], [23, -51], [30, -55], [27, -46], [20, -32]], '#33211a', 1);
    E(g, 0, -25, 23, 11, '#8a5a34', 1.6);
    g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(-2, -20, 19, 5.5, 0, 0, 7); g.fill();
    limb(g, -9, -17, -9 + s * 9, -1 - Math.max(0, -c) * 4, '#8a5a34', 4.8); limb(g, 17, -18, 17 - s * 9, -1 - Math.max(0, c) * 4, '#8a5a34', 4.8);
    E(g, 34, -46, 1.4, 1.6, INK, 0); L(g, 30, -42, 12, -33, '#d9b24a', 1.8);
    P(g, [[-12, -36], [11, -36], [13, -22], [-14, -22]], '#a62a33'); L(g, -13, -23.5, 12, -23.5, '#e3b94a', 2);
    // плащ
    P(g, [[-3, -58], [-9, -56], [-24 - s * 2, -32 + s * 3], [-17, -27], [-5, -33]], '#c8323c', 1.6);
    P(g, [[-9, -56], [-24 - s * 2, -32 + s * 3], [-20, -30], [-7, -50]], '#93202b', 0);
    limb(g, 2, -36, 6, -22, '#3c3550', 5);
    P(g, [[-7, -57], [7, -57], [8, -35], [-7, -35]], '#d8dee4', 1.6);
    P(g, [[-1, -57], [7, -57], [8, -35], [1, -35]], '#b2bcc6', 0); R(g, -7, -39, 15, 3.4, 1, '#c79a3a', 1);
    E(g, 0, -57, 9, 3.6, '#f2ead8', 1.2);
    limb(g, 6, -54, 13, -46, '#d8dee4', 4.4);
    limb(g, 13, -46, 24, -69, '#eef4f8', 3); L(g, 9.5, -48, 18, -44, '#e3b94a', 3.4);
    E(g, 1, -65, 7.6, 7.8, '#e6b98f', 1.6);
    P(g, [[-5, -63], [1, -61], [9, -63], [6, -54], [1, -52], [-4, -56]], '#7a4b2a', 1.2);
    g.fillStyle = INK; g.fillRect(3.6, -68, 2.6, 4.4);
    P(g, [[-7.5, -69], [-9, -79], [-4, -74], [1, -82], [5, -74], [10.5, -79], [9, -69]], '#f0c64e', 1.6);
    E(g, 1, -72, 1.8, 1.8, '#d5333f', .8);
  });
}
/* ---- враги ---- */
function mob(type, f) {
  const s = Math.sin(f / 8 * Math.PI * 2), b = -Math.abs(s) * 1.8;
  if (type === 'gob') return spr('gob' + f, 44, 44, 21, 38, g => {
    limb(g, -3, -8, -3 + s * 5, -1, '#4f6b2c', 3.6); limb(g, 3, -8, 3 - s * 5, -1, '#4f6b2c', 3.6); g.translate(0, b);
    P(g, [[-7, -18], [7, -18], [8, -7], [-8, -7]], '#6a4a30'); limb(g, 6, -16, 11, -13, '#7d9e3e', 3.4); limb(g, 11, -11, 15, -25, '#8a6a42', 3); P(g, [[13, -27], [19, -26], [15, -21]], '#9aa3a8', 1);
    P(g, [[-6, -24], [-18, -30], [-7, -18]], '#7d9e3e'); P(g, [[6, -25], [16, -31], [8, -19]], '#7d9e3e');
    E(g, 0, -23, 8.6, 7.6, '#8fb347'); E(g, 2.4, -24, 2, 2.4, '#ffe14d', .8); E(g, 6.4, -24, 1.7, 2.2, '#ffe14d', .8);
    g.fillStyle = INK; g.fillRect(2.4, -24.6, 1.2, 2); g.fillRect(6.4, -24.6, 1, 2); P(g, [[1, -18.6], [3, -16], [4.6, -18.6]], '#fff', .8);
  });
  if (type === 'wolf') return spr('wolf' + f, 62, 46, 30, 38, g => {
    limb(g, -11, -12, -11 - s * 8, -1, '#3e4150', 3.6); limb(g, 11, -12, 11 + s * 8, -1, '#3e4150', 3.6); g.translate(0, b);
    P(g, [[-14, -19], [-27, -26 + s * 2], [-22, -15], [-13, -12]], '#4f5364');
    P(g, [[-16, -20], [-4, -23], [2, -29], [12, -24], [15, -12], [-14, -9]], '#5d6275', 1.5);
    limb(g, -7, -11, -7 + s * 8, -1, '#5d6275', 3.6); limb(g, 8, -11, 8 - s * 8, -1, '#5d6275', 3.6);
    P(g, [[7, -26], [9, -36], [13, -30], [17, -35], [19, -27], [29, -20], [27, -16], [17, -15], [9, -17]], '#6d7389', 1.5);
    E(g, 18.6, -24, 1.7, 1.7, '#ff5b3a', 0); P(g, [[20, -16.5], [22, -13], [24, -17]], '#fff', .8);
  });
  if (type === 'orc') return spr('orc' + f, 70, 72, 32, 64, g => {
    limb(g, -6, -16, -6 + s * 6, -2, '#3e3430', 7); limb(g, 6, -16, 6 - s * 6, -2, '#4b3f39', 7); g.translate(0, b);
    limb(g, -12, -36, -17, -22 + s * 3, '#4c6e4d', 7); P(g, [[-14, -41], [14, -41], [11, -14], [-11, -14]], '#5b4a42', 1.6);
    P(g, [[-14, -41], [2, -41], [-10, -20]], '#7a6a5e', 1); E(g, -13, -39, 7, 5.6, '#8d949a', 1.5); E(g, 13, -39, 7, 5.6, '#8d949a', 1.5);
    limb(g, 14, -35, 20, -25, '#5f8a5f', 7); limb(g, 20, -16, 20, -54, '#6e4c2e', 3); P(g, [[20, -55], [32, -58], [35, -46], [30, -38], [20, -43]], '#aab3b8', 1.6);
    E(g, 2, -46, 9.6, 9, '#6c9a6a', 1.6); E(g, 5, -48, 1.9, 1.7, '#ffcc33', .8); E(g, 9.4, -48, 1.6, 1.6, '#ffcc33', .8); L(g, 2, -51, 11, -50, INK, 2);
    P(g, [[3, -41], [4.6, -46], [6, -41]], '#fff', .9); P(g, [[8.5, -41], [10, -45.6], [11, -41]], '#fff', .9); P(g, [[-7, -50], [-2, -60], [5, -55]], '#2a2320', 1);
  });
  if (type === 'troll' || type === 'boss') return spr(type + f, type === 'boss' ? 176 : 130, type === 'boss' ? 176 : 130, type === 'boss' ? 81 : 60, type === 'boss' ? 160 : 118, g => {
    if (type === 'boss') g.scale(1.35, 1.35);
    const B = type === 'boss', sk = B ? '#7b6a94' : '#7d8d92', sk2 = B ? '#5a4c70' : '#5d6b70';
    limb(g, -12, -30, -13 + s * 8, -5, sk2, 14); limb(g, 12, -30, 13 - s * 8, -5, sk2, 14); E(g, -13 + s * 8, -3, 10, 5, sk2); E(g, 15 - s * 8, -3, 10, 5, sk2); g.translate(0, b * 1.4);
    limb(g, -26, -66, -36, -32 + s * 5, sk2, 13);
    P(g, [[-26, -76], [-8, -88], [16, -84], [30, -68], [26, -36], [14, -22], [-14, -22], [-25, -38]], sk, 2);
    P(g, [[-26, -76], [-14, -84], [-14, -24], [-25, -38]], sk2, 0); E(g, 5, -42, 15, 15, B ? '#9686ae' : '#95a5a8', 0);
    P(g, [[-22, -34], [22, -34], [16, -14], [6, -20], [-3, -12], [-14, -18]], '#6b4a30', 1.6);
    for (const [x, y] of [[-18, -78], [-8, -86], [-22, -62]]) P(g, [[x - 5, y + 3], [x - 5, y - 9], [x + 5, y - 1]], '#4b7a45', 1);
    E(g, 14, -82, 15, 13, sk, 2); E(g, 24, -79, 6, 5, B ? '#9686ae' : '#95a5a8', 1.4); E(g, 14, -86, 2.6, 2.4, '#ff8a2a', 1); E(g, 22, -87, 2.2, 2.2, '#ff8a2a', 1); L(g, 9, -90, 26, -90, INK, 2.6);
    P(g, [[11, -73], [13, -80], [16, -73]], '#fff3d6', 1); P(g, [[21, -72], [24, -79], [26, -72]], '#fff3d6', 1); P(g, [[0, -84], [-9, -90], [-1, -92]], sk, 1.4);
    limb(g, 28, -64, 40, -40 - s * 3, sk, 13); P(g, [[34, -36], [42, -34], [54, -84], [46, -94], [35, -84]], '#7a5533', 2); for (const y of [-80, -68, -56]) P(g, [[50, y], [60, y - 4], [50, y + 6]], '#cfd4d4', 1);
    if (B) P(g, [[2, -93], [-2, -110], [7, -101], [14, -113], [20, -101], [29, -108], [26, -93]], '#d9a93a', 2);
  });
}
/* ---- постройки: вид 3/4 сверху, как ромб ---- */
const LV = [ // стены, светлая и тёмная сторона, крыша светлая и тёмная
  null, ['#e4a672', '#b86f50', '#d77643', '#be4a2f'], ['#c0cbdc', '#8b9bb4', '#e43b44', '#a22633'], ['#a8d8f0', '#5a6988', '#0099db', '#124e89']];
const LF = [null, ['#c9a86c', '#8a5a34', '#63c74d', '#3e8948'], ['#ead4aa', '#c28569', '#3e8948', '#265c42'], ['#c0cbdc', '#8b9bb4', '#3e8948', '#265c42']];
const ip = (x, y) => (u, v, z) => [x + u - v, y + (u + v) / 2 - (z || 0)];
function box(g, x, y, a, b, z0, z1, l, r, top) { const p = ip(x, y); P(g, [p(-a, b, z0), p(a, b, z0), p(a, b, z1), p(-a, b, z1)], l); P(g, [p(a, b, z0), p(a, -b, z0), p(a, -b, z1), p(a, b, z1)], r); if (top) P(g, [p(-a, -b, z1), p(a, -b, z1), p(a, b, z1), p(-a, b, z1)], top); }
function pyr(g, x, y, a, b, z, h, l, r) { const p = ip(x, y); P(g, [p(-a, b, z), p(a, b, z), [x, y - z - h]], l); P(g, [p(a, b, z), p(a, -b, z), [x, y - z - h]], r); P(g, [p(-a, b, z), p(-a, -b, z), [x, y - z - h]], l); }
function gable(g, x, y, a, b, z, h, l, wall, eave) { const p = ip(x, y), e = eave || 4; P(g, [p(a, b, z), p(a, -b, z), p(a, 0, z + h)], wall); P(g, [p(-a - e, b + e, z - e * .6), p(a + e, b + e, z - e * .6), p(a + e, 0, z + h + 2), p(-a - e, 0, z + h + 2)], l[0]); P(g, [p(a + e, 0, z + h + 2), p(a + e, -b - e, z - e * .6), p(a + e, -b - e, z - e * .6 - 5), p(a + e, 0, z + h - 4)], l[1]); P(g, [p(a + e, b + e, z - e * .6), p(a + e, 0, z + h + 2), p(a + e, 0, z + h - 4), p(a + e, b + e, z - e * .6 - 5)], l[1]); const n = Math.max(2, a / 9 | 0); for (let i = 1; i < 3; i++) { const q = i / 3; const A = p(-a - e, (b + e) * q, z + h + 2 - (h + 2 + e * .6) * q), B = p(a + e, (b + e) * q, z + h + 2 - (h + 2 + e * .6) * q); L(g, A[0], A[1], B[0], B[1], l[1], 2.6); } }
function wface(g, x, y, a, b, u, z, w, h, col, right) { const p = ip(x, y); if (right) P(g, [p(a, u + w, z), p(a, u - w, z), p(a, u - w, z + h), p(a, u + w, z + h)], col); else P(g, [p(u - w, b, z), p(u + w, b, z), p(u + w, b, z + h), p(u - w, b, z + h)], col); }
function pad(g, a, b, col) { const p = ip(0, 0); P(g, [p(-a, -b), p(a, -b), p(a, b), p(-a, b)], col || 'rgba(24,20,37,.3)'); }
function merl(g, x, y, a, b, z, l, r, t) { for (const q of [-1, 0, 1]) { const f = ip(x, y); let c = f(q * (a - 4), b - 3, z); box(g, c[0], c[1], 4, 4, 0, 9, l, r, t); c = f(a - 3, q * (b - 4), z); box(g, c[0], c[1], 4, 4, 0, 9, l, r, t); } }
function flag(g, x, y, col) { L(g, x, y, x, y - 24, INK, 2.6); P(g, [[x, y - 25], [x + 19, y - 19], [x, y - 12]], col); }
function castle(k, lv) {
  if (k) return raceCastle(k, lv);
  return spr('cas' + k + lv, 240, 270, 120, 220, g => {
    const [l, r, rl, rr] = (k ? LF : LV)[lv], top = lv > 1 ? '#c0cbdc' : '#ead4aa', gold = '#feae34', H = 34 + lv * 10; pad(g, 58, 58);
    const tw = (u, v, w, h) => { const c = ip(0, 0)(u, v); box(g, c[0], c[1], w, w, 0, h, l, r, top); wface(g, c[0], c[1], w, w, 0, h - 20, 2.6, 10, '#fee761'); pyr(g, c[0], c[1], w + 4, w + 4, h, 24 + lv * 5, rl, rr); };
    box(g, 0, 0, 52, 52, 0, 8, lv > 1 ? '#8b9bb4' : '#c9a86c', lv > 1 ? '#5a6988' : '#8a5a34', '#d9c08a'); g.translate(0, -8);
    tw(-40, -40, 11, H + 8); if (lv > 1) { tw(40, -40, 11, H); tw(-40, 40, 11, H); }
    box(g, 0, 0, 38, 38, 0, H, l, r, top); merl(g, 0, 0, 38, 38, H, l, r, top);
    wface(g, 0, 0, 38, 38, 0, 0, 10, 25, '#3e2731'); wface(g, 0, 0, 38, 38, 0, 0, 7, 21, '#733e39'); for (const u of [-24, 24]) { wface(g, 0, 0, 38, 38, u, 12, 5, 20, rl); wface(g, 0, 0, 38, 38, u, 20, 2.4, 6, gold); } for (const u of [-18, 14]) wface(g, 0, 0, 38, 38, u, 20, 3.4, 11, '#fee761', 1);
    const b = lv > 2 ? 25 : 21, T = H + 24 + lv * 9; box(g, 0, -2, b, b, H, T, l, r, top); wface(g, 0, -2, b, b, 0, T - 20, 3.4, 11, '#fee761'); wface(g, 0, -2, b, b, 0, T - 20, 3.4, 11, '#fee761', 1);
    if (lv > 2) box(g, 0, -2, b + 3, b + 3, T - 4, T, gold, '#d77643', gold); pyr(g, 0, -2, b + 6, b + 6, T, 34 + lv * 6, rl, rr); flag(g, 0, -T - 30 - lv * 6, k ? '#fee761' : '#feae34');
    if (lv > 1) tw(40, 40, 11, H - 4);
  });
}
function house(v, race) {
  if (race) return raceHouse(race, v);
  return spr('house' + v, 90, 90, 45, 64, g => { const rf = [['#d77643', '#be4a2f'], ['#0099db', '#124e89'], ['#b55088', '#68386c']][v % 3]; pad(g, 21, 18); box(g, 0, 0, 18, 15, 0, 22, '#ead4aa', '#e4a672'); wface(g, 0, 0, 18, 15, -8, 0, 4, 15, '#733e39'); wface(g, 0, 0, 18, 15, 8, 8, 3.6, 8, '#fee761'); wface(g, 0, 0, 18, 15, 0, 7, 3.6, 9, '#5a6988', 1); gable(g, 0, 0, 18, 15, 22, 20, rf, '#e4a672'); box(g, -13, -28, 4, 4, 0, 16, '#8b9bb4', '#5a6988', '#c0cbdc'); });
}
function building(kind, lv) {
  return spr('b' + kind + lv, 160, 150, 80, 106, g => {
    const [l, r, rl, rr] = LV[clamp(lv, 1, 3)];
    if (kind === 'barr') { pad(g, 38, 28); box(g, 0, 0, 34, 24, 0, 26 + lv * 3, l, r); wface(g, 0, 0, 34, 24, 0, 0, 8, 20, '#3e2731'); wface(g, 0, 0, 34, 24, -20, 9, 5, 9, '#feae34'); wface(g, 0, 0, 34, 24, 20, 9, 5, 9, '#feae34'); gable(g, 0, 0, 34, 24, 26 + lv * 3, 26, ['#e43b44', '#a22633'], l, 5); flag(g, 34, -34 - lv * 3, '#feae34'); if (lv > 2) flag(g, -30, -66, '#feae34'); }
    if (kind === 'smith') { if (!lv) { pad(g, 32, 28, '#c9a86c'); box(g, 0, 0, 12, 7, 0, 9, '#e4a672', '#8a5a34', '#ead4aa'); return; } pad(g, 34, 28); box(g, -12, -8, 22, 22, 0, 26, '#8b9bb4', '#5a6988'); wface(g, -12, -8, 22, 22, 0, 0, 9, 17, '#3e2731'); wface(g, -12, -8, 22, 22, 0, 0, 6, 11, '#f77622'); wface(g, -12, -8, 22, 22, 0, 0, 3, 6, '#fee761'); gable(g, -12, -8, 22, 22, 26, 20, ['#5a6988', '#3a4466'], '#8b9bb4'); box(g, -24, -34, 6, 6, 0, 30 + lv * 6, '#be4a2f', '#733e39', '#3e2731'); box(g, 30, 14, 5, 5, 0, 8, '#8a5a34', '#5b3a22', '#c28569'); box(g, 30, 6, 9, 5, 0, 6, '#c0cbdc', '#5a6988', '#ffffff'); if (lv > 1) flag(g, -14, -54, '#f77622'); }
    if (kind === 'mark') { for (let i = 0; i < Math.min(3, lv); i++) { const c = ip(-24, -8)(i * 26, 4), col = ['#e43b44', '#0099db', '#63c74d'][i], x = c[0], y = c[1]; const p = ip(x, y); P(g, [p(-11, -13), p(11, -13), p(11, 13), p(-11, 13)], 'rgba(24,20,37,.3)'); box(g, x, y, 10, 12, 0, 12, '#b86f50', '#733e39', '#8a5a34'); for (const [u, q] of [[-6, '#e43b44'], [0, '#fee761'], [6, '#63c74d']]) { const e = p(u, 8, 14); E(g, e[0], e[1], 3.4, 3, q); } for (const [u, v] of [[-10, 12], [10, 12], [10, -12]]) { const e = p(u, v), f = p(u, v, 32); L(g, e[0], e[1], f[0], f[1], '#5b3a22', 2.6); } for (let s = 0; s < 4; s++) { const u = -13 + s * 6.5; P(g, [p(u, 16, 26), p(u + 6.5, 16, 26), p(u + 6.5, -14, 40), p(u, -14, 40)], s % 2 ? '#ffffff' : col); } } }
    if (kind === 'camp') { pad(g, 34, 28, '#c9a86c'); P(g, [[-46, 6], [-22, -40], [14, -30], [24, 10], [-10, 20]], '#ead4aa'); P(g, [[-22, -40], [14, -30], [24, 10], [0, -2]], '#c28569'); P(g, [[-24, 14], [-20, -18], [-6, 18]], '#3e2731'); flag(g, -22, -38, '#0099db'); box(g, 34, 6, 8, 7, 0, 11, '#b86f50', '#733e39', '#e4a672'); box(g, 26, 18, 7, 6, 0, 8, '#0099db', '#124e89', '#2ce8f5'); box(g, 44, -6, 6, 6, 0, 16, '#8a5a34', '#5b3a22', '#c0cbdc'); }
    if (kind === 'sad') { const p = ip(0, 0); P(g, [p(-30, -26), p(30, -26), p(30, 26), p(-30, 26)], '#3e8948'); const T = [[-17, -13], [15, -13], [-17, 14], [15, 14]].slice(0, lv + 1); for (const [u, v] of T) { const c = p(u, v); L(g, c[0], c[1], c[0], c[1] - 12, '#5b3a22', 4); E(g, c[0], c[1] - 22, 15, 13, '#3e8948'); E(g, c[0] - 3, c[1] - 26, 9, 7, '#63c74d'); for (const [i, j] of [[-8, -18], [4, -28], [7, -17]]) E(g, c[0] + i, c[1] + j, 2.8, 2.8, '#e43b44'); } }
  });
}
function tower(lv) {
  return spr('tw' + lv, 90, 150, 45, 122, g => {
    pad(g, 18, 18, lv ? null : '#c9a86c'); if (!lv) { for (const [u, v] of [[-14, -14], [14, -14], [-14, 14], [14, 14]]) { const c = ip(0, 0)(u, v); box(g, c[0], c[1], 3, 3, 0, 14, '#e4a672', '#8a5a34', '#ead4aa'); } return; }
    if (lv === 1) { for (const [u, v] of [[-11, -11], [11, -11], [-11, 11], [11, 11]]) { const c = ip(0, 0)(u, v); L(g, c[0], c[1], c[0] * .85, c[1] - 44, '#8a5a34', 4.6); } L(g, -20, -6, -1, -34, '#c28569', 3); L(g, 20, -6, 1, -34, '#c28569', 3); box(g, 0, -42, 14, 14, 0, 13, '#b86f50', '#733e39', '#5b3a22'); L(g, -23, -54, -23, -72, '#5b3a22', 3); L(g, 23, -54, 23, -72, '#5b3a22', 3); pyr(g, 0, -70, 16, 16, 0, 20, '#e4a672', '#b86f50'); }
    if (lv === 2) { box(g, 0, 0, 15, 15, 0, 58, '#c0cbdc', '#8b9bb4'); for (const z of [14, 28, 42]) { wface(g, 0, 0, 15, 15, z % 28 ? -7 : 5, z, 4, 3, '#8b9bb4'); wface(g, 0, 0, 15, 15, z % 28 ? 6 : -5, z, 4, 3, '#5a6988', 1); } wface(g, 0, 0, 15, 15, 0, 30, 2.6, 12, '#262b44'); box(g, 0, 0, 18, 18, 58, 66, '#c0cbdc', '#8b9bb4', '#5a6988'); merl(g, 0, 0, 18, 18, 66, '#c0cbdc', '#8b9bb4', '#ffffff'); }
    if (lv === 3) { box(g, 0, 0, 14, 14, 0, 60, '#9c7bc0', '#68386c'); wface(g, 0, 0, 14, 14, 0, 28, 3, 13, '#fee761'); box(g, 0, 0, 17, 17, 58, 65, '#feae34', '#d77643', '#733e39'); P(g, [[0, -112], [13, -92], [0, -68], [-13, -92]], '#0099db'); P(g, [[0, -112], [0, -68], [-13, -92]], '#2ce8f5'); P(g, [[-2, -104], [-3, -88], [-8, -92]], '#ffffff'); }
  });
}
function post(lv, broken, gate, race) {
  if (race && !broken && !gate) return racePost(race, lv);
  return spr('post' + lv + (broken ? 'b' : '') + (gate ? 'g' : ''), 34, 62, 17, 46, g => {
    if (broken) { box(g, -3, 0, 6, 4, 0, 4, '#8b9bb4', '#5a6988', '#c0cbdc'); box(g, 6, 3, 3, 3, 0, 3, '#8a5a34', '#5b3a22', '#c28569'); return; }
    if (gate) { box(g, 0, 0, 9.5, 5, 0, 20, '#8a5a34', '#5b3a22', '#c28569'); return; }
    if (lv === 1) { box(g, 0, 0, 9, 9, 0, 17, '#b86f50', '#733e39', '#e4a672'); P(g, [[-9, -17], [-5, -28], [-1, -14]], '#e4a672'); P(g, [[1, -14], [5, -26], [9, -17]], '#b86f50'); }
    if (lv === 2) { box(g, 0, 0, 9.5, 9.5, 0, 25, '#c0cbdc', '#8b9bb4', '#ffffff'); wface(g, 0, 0, 9.5, 9.5, 0, 11, 9.5, 2.6, '#8b9bb4'); wface(g, 0, 0, 9.5, 9.5, 0, 11, 9.5, 2.6, '#5a6988', 1); }
    if (lv === 3) { box(g, 0, 0, 9.5, 9.5, 0, 27, '#5a6988', '#3a4466', '#feae34'); box(g, 0, -27, 5, 5, 0, 7, '#feae34', '#d77643', '#fee761'); }
  });
}
function gatePillar(lv, race) {
  return spr('gate' + lv + '_' + (race || 0), 50, 90, 25, 74, g => { const c = race ? RW[race] : [0, ['#b86f50', '#733e39', '#e4a672'], ['#c0cbdc', '#8b9bb4', '#ffffff'], ['#5a6988', '#3a4466', '#8b9bb4']][lv]; box(g, 0, 0, 11, 11, 0, 38, ...c); box(g, 0, 0, 13, 13, 36, 41, c[2], c[0], c[2]); E(g, 0, -46, 6, 5, '#f77622'); P(g, [[-5, -47], [0, -60], [5, -47]], '#f77622'); P(g, [[-2.6, -46], [0, -54], [2.6, -46]], '#fee761'); });
}
function barricade(lv) {
  return spr('bar' + lv, 130, 80, 65, 50, g => { if (!lv) { for (const x of [-36, 0, 36]) box(g, x, 0, 4, 4, 0, 3, '#c9a86c', '#8a5a34', '#ead4aa'); return; }
    E(g, 0, 2, 50, 11, 'rgba(24,20,37,.3)'); for (let i = -2; i < 3; i++) { const x = i * 20, c = lv > 1 ? ['#c0cbdc', '#5a6988'] : ['#e4a672', '#8a5a34']; L(g, x - 9, 4, x + 7, -24, c[1], 5); L(g, x + 9, 4, x - 7, -24, c[0], 5); if (lv > 1) { P(g, [[x + 4, -24], [x + 11, -34], [x + 11, -22]], '#ffffff'); P(g, [[x - 4, -24], [x - 11, -34], [x - 11, -22]], '#ffffff'); } } L(g, -50, -9, 50, -9, lv > 1 ? '#8b9bb4' : '#b86f50', 5); });
}
/* ---- у каждой расы свой облик ---- */
const RW = [0, ['#63c74d', '#3e8948', '#8fd15a'], ['#8b9bb4', '#5a6988', '#c0cbdc'], ['#9c7bc0', '#68386c', '#c0cbdc'], ['#c9a86c', '#8a5a34', '#ead4aa'], ['#a8d8f0', '#8b9bb4', '#ffffff'], ['#ead4aa', '#c28569', '#fee761'], ['#8a5a34', '#5b3a22', '#c28569'], ['#3a4466', '#262b44', '#5a6988']];
function racePost(k, lv) {
  return spr('rp' + k + lv, 34, 66, 17, 50, g => { const c = RW[k], h = 14 + lv * 5;
    if (k === 1) { box(g, 0, 0, 9.5, 9.5, 0, h, c[0], c[1], c[2]); E(g, -5, -h - 2, 6, 5, c[2]); E(g, 5, -h - 3, 6, 5, c[0]); if (lv > 1) E(g, 0, -h * .5, 2.6, 2.6, lv > 2 ? '#fee761' : '#f6757a'); }
    if (k === 2) { box(g, 0, 0, 9.5, 9.5, 0, h + 4, c[0], c[1], c[2]); wface(g, 0, 0, 9.5, 9.5, 0, 7, 4, 7, lv > 1 ? '#feae34' : '#5a6988'); if (lv > 2) box(g, 0, -h - 4, 5, 5, 0, 6, '#feae34', '#d77643', '#fee761'); }
    if (k === 3) { box(g, 0, 0, 9.5, 9.5, 0, 9 + lv * 2, c[0], c[1], '#b55088'); P(g, [[-6, -10], [0, -h - 14], [6, -10]], '#2ce8f5'); P(g, [[0, -8], [0, -h - 14], [6, -10]], '#0099db'); }
    if (k === 5) { box(g, 0, 0, 9.5, 9.5, 0, h, c[0], c[1], c[2]); P(g, [[-8, -h - 3], [-4, -h - 15 - lv * 2], [1, -h - 2]], '#ffffff'); P(g, [[0, -h], [5, -h - 11], [9, -h - 3]], '#a8d8f0'); }
    if (k === 6) { box(g, 0, 0, 9.5, 9.5, 0, h + 2, c[0], c[1], '#d9c08a'); P(g, [[-6, -h - 4], [0, -h - 14], [6, -h - 4]], lv > 1 ? '#feae34' : '#c9a86c'); }
    if (k === 7) for (const [x, q] of [[-7, 0], [0, 6], [7, 2]]) { L(g, x, 2, x, -h - q, c[0], 5.4); P(g, [[x - 3.4, -h - q], [x, -h - q - 11], [x + 3.4, -h - q]], lv > 1 ? '#c0cbdc' : '#ead4aa'); }
    if (k === 8) { box(g, 0, 0, 9.5, 9.5, 0, 8 + lv * 3, c[0], c[1], c[2]); for (const x of [-6, 0, 6]) { L(g, x, -8, x, -h - 12, '#181425', 2.8); P(g, [[x - 3, -h - 11], [x, -h - 19], [x + 3, -h - 11]], lv > 1 ? '#a22633' : '#5a6988'); } }
    if (k === 4) for (const x of [-6, 0, 6]) { L(g, x, 3 - Math.abs(x) * .4, x, -h - (x ? 0 : 7), x ? c[0] : c[2], 5); L(g, x, -h - (x ? 2 : 9), x, -h - (x ? 5 : 12), lv > 1 ? '#c0cbdc' : '#ead4aa', 3); }
  });
}
function raceHouse(k, v) {
  return spr('rh' + k + v % 2, 90, 90, 45, 66, g => { pad(g, 20, 18); const c = RW[k];
    if (k === 1) { box(g, 0, 0, 10, 10, 0, 22, '#ead4aa', '#e4a672'); wface(g, 0, 0, 10, 10, 0, 0, 4, 13, '#733e39'); E(g, 0, -28, 27, 14, v % 2 ? '#e43b44' : '#feae34'); E(g, 0, -34, 18, 11, v % 2 ? '#f6757a' : '#fee761'); for (const [x, y] of [[-14, -29], [6, -38], [15, -28]]) E(g, x, y, 3.4, 2.8, '#ffffff'); }
    if (k === 2) { E(g, 0, -8, 27, 17, '#5a6988'); E(g, -2, -14, 24, 17, '#8b9bb4'); E(g, -6, -20, 13, 8, '#c0cbdc'); R(g, -9, -12, 15, 16, 7, '#3e2731'); R(g, -6, -8, 9, 12, 4, '#f77622'); box(g, 15, -20, 4, 4, 0, 15, '#8b9bb4', '#3a4466', '#3e2731'); }
    if (k === 3) { box(g, 0, 0, 12, 12, 0, 34, '#c0cbdc', '#8b9bb4'); wface(g, 0, 0, 12, 12, 0, 0, 4, 13, '#68386c'); wface(g, 0, 0, 12, 12, 0, 19, 3, 8, '#fee761', 1); pyr(g, 0, 0, 16, 16, 34, 30, v % 2 ? '#b55088' : '#9c7bc0', '#68386c'); E(g, 0, -64, 3.4, 3.4, '#2ce8f5'); }
    if (k === 5) { E(g, 0, -4, 25, 15, '#8b9bb4'); E(g, 0, -12, 24, 20, '#ffffff'); E(g, 6, -9, 17, 16, '#a8d8f0'); E(g, -4, -17, 16, 12, '#ffffff'); R(g, -13, -11, 15, 17, 7, '#5a6988'); R(g, -10, -8, 9, 14, 5, v % 2 ? '#f77622' : '#fee761'); }
    if (k === 6) { box(g, 0, 0, 17, 15, 0, 25, c[0], c[1], '#d9c08a'); wface(g, 0, 0, 17, 15, -6, 0, 4, 15, '#733e39'); wface(g, 0, 0, 17, 15, 0, 9, 3, 8, '#3e2731', 1); if (v % 2) { E(g, 0, -31, 13, 11, '#0099db'); E(g, -4, -34, 6, 5, '#2ce8f5'); L(g, 0, -41, 0, -47, '#feae34', 3); } else { const p = ip(0, 0); P(g, [p(-17, 24, 12), p(17, 24, 12), p(17, 13, 24), p(-17, 13, 24)], '#e43b44'); } }
    if (k === 7) { P(g, [[-25, 6], [-4, -42], [4, -42], [26, 6], [0, 14]], v % 2 ? '#a22633' : '#c28569'); P(g, [[4, -42], [26, 6], [0, 14], [2, -10]], v % 2 ? '#733e39' : '#8a5a34'); P(g, [[-8, 11], [-3, -12], [3, 13]], '#181425'); L(g, -5, -40, 7, -54, '#ead4aa', 3); L(g, 5, -40, -7, -54, '#ead4aa', 3); }
    if (k === 8) { box(g, 0, 0, 14, 13, 0, 28, '#5a6988', '#3a4466'); wface(g, 0, 0, 14, 13, -5, 0, 4, 14, '#181425'); wface(g, 0, 0, 14, 13, 5, 12, 2.6, 9, '#e43b44'); wface(g, 0, 0, 14, 13, 0, 12, 2.6, 9, '#feae34', 1); pyr(g, 0, 0, 17, 16, 28, 36, v % 2 ? '#68386c' : '#262b44', '#181425'); }
    if (k === 4) { for (const x of [-15, 0, 15]) L(g, x, 4 - Math.abs(x) * .4, x, -14, '#5b3a22', 4); box(g, 0, -13, 17, 15, 0, 13, c[0], c[1]); wface(g, 0, -13, 17, 15, 0, 0, 4, 11, '#3e2731'); pyr(g, 0, -13, 22, 20, 13, 24, '#d9c08a', '#8a5a34'); }
  });
}
function raceCastle(k, lv) {
  return spr('rc' + k + lv, 260, 300, 130, 244, g => { const c = RW[k]; pad(g, 60, 58);
    if (k === 1) { // дерево-дворец
      box(g, 0, 0, 52, 50, 0, 6, '#3e8948', '#265c42', '#63c74d'); for (const [x, y] of [[-46, 6], [46, 6], [0, 22]]) L(g, 0, -18, x, y, '#5b3a22', 13); P(g, [[-30, 12], [-20, -110], [20, -110], [30, 12], [0, 22]], '#8a5a34'); P(g, [[4, 20], [6, -110], [20, -110], [30, 12]], '#5b3a22');
      R(g, -12, -24, 22, 34, 11, '#3e2731'); R(g, -8, -19, 14, 28, 7, '#fee761');
      const can = (x, y, q) => { E(g, x, y, 48 * q, 34 * q, '#265c42'); E(g, x - 4 * q, y - 6 * q, 42 * q, 28 * q, '#3e8948'); E(g, x - 12 * q, y - 14 * q, 25 * q, 15 * q, '#63c74d'); };
      can(-44, -106, .9); can(46, -104, .9); can(0, -136 - lv * 5, 1.15); if (lv > 1) { can(-58, -70, .55); can(62, -66, .55); }
      const hut = (x, y) => { box(g, x, y, 15, 13, -4, 0, '#8a5a34', '#5b3a22', '#c28569'); box(g, x, y, 10, 9, 0, 17, '#ead4aa', '#e4a672'); wface(g, x, y, 10, 9, 0, 4, 3, 8, '#fee761'); pyr(g, x, y, 14, 12, 17, 18, '#fee761', '#feae34'); };
      hut(-32, -58); if (lv > 1) hut(34, -72); if (lv > 2) { hut(0, -138); E(g, 0, -190, 9, 9, '#ffffff'); E(g, 0, -190, 6, 6, '#fee761'); }
    }
    if (k === 2) { // крепость в скале
      P(g, [[-108, 6], [-88, -56], [-56, -92], [-26, -130 - lv * 8], [10, -152 - lv * 10], [44, -108], [76, -72], [108, 4], [0, 54]], '#5a6988'); P(g, [[-88, -56], [-56, -92], [-26, -130 - lv * 8], [10, -152 - lv * 10], [0, -60], [-40, 10], [-108, 6]], '#8b9bb4'); P(g, [[-26, -130 - lv * 8], [10, -152 - lv * 10], [30, -126], [8, -116], [-8, -124]], '#ffffff');
      box(g, 0, 8, 42, 34, 0, 58, '#8b9bb4', '#5a6988', '#c0cbdc'); merl(g, 0, 8, 42, 34, 58, '#c0cbdc', '#8b9bb4', '#ffffff'); wface(g, 0, 8, 42, 34, 0, 0, 17, 42, '#feae34'); wface(g, 0, 8, 42, 34, 0, 0, 13, 37, '#3e2731'); wface(g, 0, 8, 42, 34, 0, 0, 8, 24, '#f77622'); for (const u of [-30, 30]) wface(g, 0, 8, 42, 34, u, 6, 5, 42, '#feae34');
      for (const u of [-14, 14]) wface(g, 0, 8, 42, 34, u, 22, 4, 13, '#f77622', 1);
      if (lv > 1) { box(g, -66, -8, 14, 14, 0, 74, '#8b9bb4', '#5a6988', '#c0cbdc'); merl(g, -66, -8, 14, 14, 74, '#c0cbdc', '#8b9bb4', '#ffffff'); wface(g, -66, -8, 14, 14, 0, 40, 4, 13, '#f77622'); } if (lv > 2) { box(g, 66, -8, 14, 14, 0, 86, '#8b9bb4', '#5a6988', '#feae34'); merl(g, 66, -8, 14, 14, 86, '#feae34', '#d77643', '#fee761'); }
    }
    if (k === 3) { // шпили магов
      box(g, 0, 0, 50, 48, 0, 10, '#9c7bc0', '#68386c', '#c0cbdc'); const sp = (x, y, w, h) => { box(g, x, y, w, w, 0, h, '#c0cbdc', '#8b9bb4'); for (let z = 14; z < h - 14; z += 26) { wface(g, x, y, w, w, 0, z, 3, 11, '#fee761'); wface(g, x, y, w, w, 0, z + 8, 3, 11, '#b55088', 1); } box(g, x, y, w + 4, w + 4, h - 5, h, '#feae34', '#d77643', '#feae34'); pyr(g, x, y, w + 4, w + 4, h, w * 2.6, '#b55088', '#68386c'); E(g, x, y - h - w * 2.7, 4, 4, '#2ce8f5'); };
      sp(-54, -14, 12, 70 + lv * 6); if (lv > 1) sp(54, -14, 12, 80 + lv * 6); sp(0, -8, 21, 100 + lv * 12); if (lv > 2) sp(0, 28, 11, 52); wface(g, 0, -8, 21, 21, 0, 0, 8, 22, '#68386c');
      const cr = (x, y) => { P(g, [[x, y - 18], [x + 8, y], [x, y + 13], [x - 8, y]], '#2ce8f5'); P(g, [[x, y - 18], [x + 8, y], [x, y + 13]], '#0099db'); }; cr(-88, -86); cr(88, -96); if (lv > 1) cr(-44, -150); if (lv > 2) cr(48, -172);
    }
    if (k === 5) { // ледяной замок
      box(g, 0, 0, 54, 52, 0, 9, '#c0cbdc', '#8b9bb4', '#ffffff'); const ic = (x, y, w, h) => { box(g, x, y, w, w, 0, h, '#a8d8f0', '#8b9bb4'); wface(g, x, y, w, w, 0, h - 24, 3, 11, '#124e89'); wface(g, x, y, w, w, 0, h - 24, 3, 11, '#0099db', 1); pyr(g, x, y, w + 2, w + 2, h, w * 3, '#ffffff', '#2ce8f5'); };
      ic(-50, -14, 13, 58 + lv * 6); if (lv > 1) ic(50, -14, 13, 62 + lv * 6); box(g, 0, 2, 36, 34, 0, 48, '#a8d8f0', '#8b9bb4', '#ffffff'); merl(g, 0, 2, 36, 34, 48, '#ffffff', '#a8d8f0', '#ffffff'); wface(g, 0, 2, 36, 34, 0, 0, 11, 28, '#124e89'); wface(g, 0, 2, 36, 34, 0, 0, 7, 21, '#2ce8f5'); ic(0, -44, 17, 66 + lv * 12); if (lv > 2) { ic(-28, 26, 8, 44); ic(28, 26, 8, 44); }
      for (const [x, y] of [[-78, 6], [82, 2], [-66, 22]]) P(g, [[x - 8, y], [x, y - 32], [x + 8, y], [x, y + 6]], '#2ce8f5'); }
    if (k === 6) { // дворец с куполами
      box(g, 0, 0, 56, 54, 0, 8, '#d9c08a', '#c28569', '#ead4aa'); const mn = (x, y, h) => { box(g, x, y, 7, 7, 0, h, '#ead4aa', '#c28569'); box(g, x, y - h + 12, 10, 10, 0, 4, '#feae34', '#d77643', '#fee761'); E(g, x, y - h - 5, 9, 10, '#0099db'); L(g, x, y - h - 14, x, y - h - 22, '#feae34', 3); };
      mn(-66, -6, 88 + lv * 6); mn(66, -6, 88 + lv * 6); box(g, 0, 0, 42, 38, 0, 46 + lv * 3, '#ead4aa', '#c28569', '#d9c08a'); const T = 46 + lv * 3; for (const u of [-28, 28]) { wface(g, 0, 0, 42, 38, u, 8, 6, 22, '#0099db'); wface(g, 0, 0, 42, 38, u * .9, 12, 4, 18, '#733e39', 1); } wface(g, 0, 0, 42, 38, 0, 0, 13, 34, '#feae34'); wface(g, 0, 0, 42, 38, 0, 0, 9, 28, '#3e2731');
      box(g, 0, -T + 4, 25, 23, 0, 16, '#ead4aa', '#c28569'); E(g, 0, -T - 30, 31, 27, '#124e89'); E(g, -3, -T - 32, 27, 23, '#0099db'); E(g, -11, -T - 39, 11, 9, '#2ce8f5'); P(g, [[-6, -T - 52], [0, -T - 74], [6, -T - 52]], '#feae34'); if (lv > 1) for (const x of [-36, 36]) { E(g, x, -T - 6, 12, 11, '#feae34'); E(g, x - 3, -T - 9, 5, 4, '#fee761'); } if (lv > 2) { mn(-36, 24, 60); mn(36, 24, 60); } }
    if (k === 7) { // орочий чертог из брёвен и костей
      pad(g, 58, 54, '#8a5a34'); box(g, 0, 0, 44, 34, 0, 34 + lv * 4, '#8a5a34', '#5b3a22'); const H = 34 + lv * 4; for (let u = -38; u < 40; u += 11) wface(g, 0, 0, 44, 34, u, 0, 1.6, H, '#5b3a22'); wface(g, 0, 0, 44, 34, 0, 0, 13, 28, '#181425'); wface(g, 0, 0, 44, 34, 0, 0, 7, 14, '#f77622'); gable(g, 0, 0, 44, 34, H, 46, ['#a22633', '#733e39'], '#8a5a34', 7);
      for (const x of [-22, 4]) P(g, [[x - 5, -H - 44], [x + 1, -H - 72], [x + 7, -H - 40]], '#ead4aa'); E(g, 34, -H - 2, 13, 11, '#ffffff'); E(g, 29, -H - 2, 3.4, 4, '#181425'); E(g, 39, -H - 1, 3.4, 4, '#181425'); for (const q of [-1, 1]) P(g, [[34 + q * 10, -H - 8], [34 + q * 27, -H - 22], [34 + q * 12, -H - 1]], '#ead4aa');
      const tk = (x, y, h) => { L(g, x, y, x, y - h, '#5b3a22', 9); E(g, x, y - h * .55, 9, 8, '#c28569'); P(g, [[x - 9, y - h], [x, y - h - 26], [x + 9, y - h]], '#f77622'); P(g, [[x - 4, y - h], [x, y - h - 14], [x + 4, y - h]], '#fee761'); }; tk(-82, 10, 50); tk(84, 8, 50); if (lv > 1) { box(g, -70, -18, 14, 14, 0, 70, '#8a5a34', '#5b3a22', '#c28569'); pyr(g, -70, -18, 18, 18, 70, 24, '#a22633', '#733e39'); } if (lv > 2) { box(g, 66, -22, 14, 14, 0, 84, '#8a5a34', '#5b3a22', '#c28569'); pyr(g, 66, -22, 18, 18, 84, 24, '#a22633', '#733e39'); } }
    if (k === 8) { // замок теней
      box(g, 0, 0, 52, 50, 0, 10, '#3a4466', '#262b44', '#5a6988'); const sp = (x, y, w, h) => { box(g, x, y, w, w, 0, h, '#5a6988', '#3a4466'); for (let z = 14; z < h - 12; z += 24) { wface(g, x, y, w, w, 0, z, 2.8, 12, '#e43b44'); wface(g, x, y, w, w, 0, z, 2.8, 12, '#a22633', 1); } pyr(g, x, y, w + 3, w + 3, h, w * 3.4, '#68386c', '#262b44'); };
      sp(-50, -16, 12, 74 + lv * 6); if (lv > 1) sp(50, -16, 12, 84 + lv * 6); sp(0, -20, 20, 96 + lv * 10); box(g, 0, 14, 28, 22, 0, 40, '#5a6988', '#3a4466', '#8b9bb4'); merl(g, 0, 14, 28, 22, 40, '#8b9bb4', '#5a6988', '#c0cbdc'); wface(g, 0, 14, 28, 22, 0, 0, 10, 27, '#a22633'); wface(g, 0, 14, 28, 22, 0, 0, 7, 22, '#181425'); if (lv > 2) { sp(-30, 26, 7, 46); sp(32, 26, 7, 46); }
      for (const [x, y] of [[-84, -110], [80, -128], [60, -168]]) P(g, [[x - 13, y - 5], [x - 5, y - 1], [x, y - 6], [x + 5, y - 1], [x + 13, y - 5], [x + 4, y + 6], [x, y + 3], [x - 4, y + 6]], '#181425'); }
    if (k === 4) { // ступенчатая пирамида
      const n = 3 + lv; let z = 0; for (let i = 0; i < n; i++) { const w = 58 - i * (46 / n), h = 21; box(g, 0, 0, w, w * .96, z, z + h, i % 2 ? '#d9c08a' : '#c9a86c', '#8a5a34', '#63c74d'); wface(g, 0, 0, w, w * .96, -w * .68, z + 5, 5, 9, '#be4a2f'); wface(g, 0, 0, w, w * .96, w * .68, z + 5, 5, 9, '#be4a2f'); wface(g, 0, 0, w, w * .96, 0, z, 9, h, '#ead4aa'); z += h; }
      box(g, 0, 0, 11, 10, z, z + 20, '#c9a86c', '#8a5a34'); wface(g, 0, 0, 11, 10, 0, z, 5, 14, '#3e2731'); pyr(g, 0, 0, 16, 15, z + 20, 16, '#f77622', '#be4a2f'); for (const x of [-72, 72]) { L(g, x, 10, x, -26, '#5b3a22', 5); P(g, [[x - 7, -26], [x, -46], [x + 7, -26]], '#f77622'); P(g, [[x - 3, -26], [x, -37], [x + 3, -26]], '#fee761'); }
    }
  });
}
/* поля за стеной: земля, ряды посевов, мельница и амбар. sort: 0 пшеница, 1 капуста, 2 тыквы, 3 рис, 4 пастбище */
function soil(sort) {
  return spr('soil' + sort, 164, 90, 82, 43, g => { const c = sort === 3 ? ['#8a5a34', '#5b3a22', '#0099db'] : sort === 4 ? ['#3e8948', '#265c42', '#8fd15a'] : ['#733e39', '#5b3a22', '#8a5a34'], p = ip(0, 0); box(g, 0, 0, 37, 37, 0, 3, ...c); for (let v = -30; v < 34; v += 12) { const a = p(-33, v, 3), b = p(33, v, 3); L(g, a[0], a[1], b[0], b[1], sort === 3 ? '#2ce8f5' : sort === 4 ? '#63c74d' : '#733e39', 2.6); } });
}
function crop(sort) { // полряда посевов вдоль грядки
  return spr('crop' + sort, 100, 80, 50, 48, g => { const p = ip(0, 0); if (sort === 4) { box(g, 0, 0, 8, 6, 0, 11, '#feae34', '#d77643', '#fee761'); return; }
    for (const u of [-31, -22, -13, -4, 5, 14, 23, 32]) { const [x, y] = p(u, 0); if (sort === 0) for (const d of [-3, 3]) { L(g, x + d, y, x + d, y - 13, '#d77643', 2.4); E(g, x + d, y - 15, 2.8, 5, '#fee761'); }
      if (sort === 1) { E(g, x, y - 4, 5.6, 5, '#3e8948'); E(g, x, y - 5.5, 3.4, 3, '#8fd15a'); } if (sort === 2 && (u + 31) / 9 % 2 < 1) { E(g, x, y - 5, 7.5, 6, '#f77622'); L(g, x, y - 10, x + 2, y - 14, '#3e8948', 3); } if (sort === 3) for (const d of [-3.5, 0, 3.5]) L(g, x, y, x + d, y - 11, d ? '#63c74d' : '#8fd15a', 2.6); } });
}
function mill(f) { // мельница, четыре положения крыльев
  return spr('mill' + f, 130, 170, 65, 132, g => { pad(g, 27, 27); box(g, 0, 0, 20, 20, 0, 12, '#8b9bb4', '#5a6988', '#c0cbdc'); box(g, 0, 0, 16, 16, 12, 60, '#ead4aa', '#e4a672'); wface(g, 0, 0, 20, 20, 0, 0, 6, 20, '#733e39'); wface(g, 0, 0, 16, 16, 0, 28, 3.6, 9, '#fee761', 1); pyr(g, 0, 0, 20, 20, 60, 26, '#d77643', '#be4a2f'); const X = -9, Y = -56; for (let i = 0; i < 4; i++) { const a = (i + f / 4) * Math.PI / 2 + .3, c = Math.cos(a), s = Math.sin(a); L(g, X, Y, X + c * 40, Y + s * 40, '#5b3a22', 3); P(g, [[X + c * 11, Y + s * 11], [X + c * 40, Y + s * 40], [X + c * 40 - s * 11, Y + s * 40 + c * 11], [X + c * 11 - s * 11, Y + s * 11 + c * 11]], '#ffffff'); } E(g, X, Y, 4, 4, '#733e39'); });
}
function barn() { return spr('barn', 130, 120, 65, 84, g => { pad(g, 33, 30); box(g, 0, 0, 27, 23, 0, 24, '#e43b44', '#a22633'); wface(g, 0, 0, 27, 23, 0, 0, 9, 18, '#ead4aa'); wface(g, 0, 0, 27, 23, 0, 0, 6.5, 15, '#733e39'); wface(g, 0, 0, 27, 23, 0, 8, 4, 9, '#fee761', 1); gable(g, 0, 0, 27, 23, 24, 24, ['#8b9bb4', '#5a6988'], '#e43b44', 4); }); }
function works(kind, lv) { // добыча и учёба
  return spr('w' + kind + lv, 170, 150, 85, 106, g => {
    if (kind === 'lumb') { pad(g, 36, 26, '#c9a86c'); box(g, 12, -10, 20, 16, 0, 20, '#b86f50', '#733e39'); gable(g, 12, -10, 20, 16, 20, 17, ['#8a5a34', '#5b3a22'], '#b86f50'); for (let i = 0; i < lv + 1; i++) { const x = -44 + i * 13, y = 0 + i * 6.5; for (const [a, b] of [[0, 0], [8, 4], [4, -8]]) { E(g, x + a, y + b, 6, 6, '#8a5a34'); E(g, x + a, y + b, 3.4, 3.4, '#e4a672'); } } E(g, 38, 6, 13, 13, '#c0cbdc'); E(g, 38, 6, 4, 4, '#5a6988'); box(g, 38, 16, 14, 7, 0, 7, '#c28569', '#8a5a34', '#ead4aa'); }
    if (kind === 'mine') { E(g, 0, 2, 54, 18, 'rgba(24,20,37,.3)'); P(g, [[-52, 4], [-40, -38], [-12, -62 - lv * 6], [18, -54 - lv * 6], [42, -28], [52, 6], [0, 22]], '#5a6988'); P(g, [[-52, 4], [-40, -38], [-12, -62 - lv * 6], [-4, -30], [-22, 14]], '#8b9bb4'); P(g, [[-20, 13], [-18, -18], [-4, -28], [12, -18], [14, 17], [0, 21]], '#181425'); L(g, -20, 13, -18, -20, '#b86f50', 5); L(g, 14, 17, 12, -20, '#733e39', 5); L(g, -22, -20, 16, -20, '#c28569', 5); box(g, 26, 16, 11, 8, 0, 11, '#8a5a34', '#5b3a22', '#3e2731'); for (let i = 0; i < lv; i++) { E(g, 20 + i * 7, 3 - (i % 2) * 3, 4.6, 4, '#f77622'); E(g, -36 + i * 9, -30 - i * 8, 3.4, 3.4, '#feae34'); } }
    if (kind === 'crys') { pad(g, 32, 28, '#68386c'); for (let i = 0; i < 2 + lv; i++) { const x = [-26, 20, -4, 34, 6][i], y = [2, 4, -12, -8, 14][i], h = [38, 46, 58, 30, 26][i]; P(g, [[x - 8, y], [x - 6, y - h * .7], [x, y - h], [x, y + 4]], '#2ce8f5'); P(g, [[x + 8, y], [x + 6, y - h * .7], [x, y - h], [x, y + 4]], '#0099db'); } }
    if (kind === 'train') { pad(g, 42, 34, '#d9c08a'); for (const u of [-38, -13, 13, 38]) { const c = ip(0, 0)(u, -30); box(g, c[0], c[1], 3, 3, 0, 14, '#c28569', '#5b3a22', '#ead4aa'); } box(g, 10, -26, 16, 13, 0, 22, '#c0cbdc', '#8b9bb4'); gable(g, 10, -26, 16, 13, 22, 17, ['#0099db', '#124e89'], '#c0cbdc'); for (const x of [-34, -8].slice(0, lv)) { L(g, x, 10, x, -18, '#8a5a34', 4); L(g, x - 10, -10, x + 10, -10, '#8a5a34', 4); E(g, x, -22, 6, 6, '#ead4aa'); R(g, x - 6, -15, 12, 14, 2, '#d9c08a'); } E(g, 34, -2, 11, 12, '#e43b44'); E(g, 34, -2, 7, 8, '#ffffff'); E(g, 34, -2, 3.4, 4, '#e43b44'); if (lv > 2) flag(g, 10, -58, '#feae34'); }
  });
}
function dummy() { return spr('dummy', 44, 60, 22, 50, g => { L(g, 0, 0, 0, -26, '#8a5a34', 4); L(g, -13, -21, 13, -21, '#8a5a34', 4); R(g, -7, -27, 14, 17, 2, '#d9c08a'); E(g, 0, -34, 7, 7, '#ead4aa'); g.fillStyle = INK; g.fillRect(1, -36, 2.6, 4); }); }
function oddTree(k, v) { // деревья чужих земель
  return spr('ot' + k + v, 100, 130, 50, 114, g => { E(g, 0, 0, 24, 9, 'rgba(24,20,37,.3)');
    if (k === 2) { if (v) { P(g, [[-26, 2], [-16, -36], [2, -56], [18, -30], [27, 4]], '#5a6988'); P(g, [[-26, 2], [-16, -36], [2, -56], [-2, -10]], '#8b9bb4'); P(g, [[-10, -42], [2, -56], [11, -42], [2, -36]], '#ffffff'); } else { limb(g, 0, 2, 0, -26, '#5b3a22', 7); for (let i = 0; i < 3; i++) { const y = -18 - i * 22, w = 29 - i * 7; P(g, [[-w, y], [0, y - 38], [w, y], [0, y + 5]], '#265c42'); P(g, [[-w * .55, y - 16], [0, y - 38], [w * .55, y - 16], [0, y - 11]], '#ffffff'); } } }
    if (k === 5) { if (v) { P(g, [[-14, 3], [-10, -26], [-2, -46], [2, 6]], '#a8d8f0'); P(g, [[14, 3], [8, -22], [-2, -46], [2, 6]], '#0099db'); E(g, -14, 1, 15, 6, '#ffffff'); } else { limb(g, 0, 2, 0, -26, '#5b3a22', 7); for (let i = 0; i < 3; i++) { const y = -18 - i * 22, w = 30 - i * 7; P(g, [[-w, y], [0, y - 38], [w, y], [0, y + 6]], '#5a6988'); P(g, [[-w * .85, y - 4], [0, y - 38], [w * .7, y - 8], [0, y - 5]], '#ffffff'); } } }
    if (k === 6) { if (v) { limb(g, 0, 2, 0, -46, '#3e8948', 11); limb(g, -2, -16, -17, -18, '#3e8948', 8); limb(g, -17, -18, -17, -34, '#3e8948', 8); limb(g, 2, -24, 16, -26, '#3e8948', 8); limb(g, 16, -26, 16, -42, '#3e8948', 8); L(g, -3, -2, -3, -46, '#63c74d', 3); E(g, 1, -52, 5, 4, '#f6757a'); } else { P(g, [[-28, 3], [-20, -18], [-4, -30], [14, -22], [27, 4]], '#d77643'); P(g, [[-28, 3], [-20, -18], [-4, -30], [-2, 4]], '#e4a672'); } }
    if (k === 7) { if (v) for (const [x, h] of [[-15, 18], [-8, 28], [0, 22], [8, 30], [15, 17]]) L(g, x * .6, 2, x, -h, x % 2 ? '#d9c08a' : '#c9a86c', 4); else { limb(g, 0, 2, 3, -40, '#8a5a34', 7); E(g, -12, -50, 22, 9, '#8f9a4a'); E(g, 16, -56, 22, 9, '#8f9a4a'); E(g, 2, -62, 24, 9, '#c9a86c'); } }
    if (k === 8) { if (v) { box(g, 0, 0, 10, 5, 0, 26, '#8b9bb4', '#5a6988', '#c0cbdc'); L(g, -5, -14, -5, -26, '#3a4466', 3); L(g, -10, -22, 0, -18, '#3a4466', 3); } else { limb(g, 0, 2, -2, -48, '#262b44', 8); for (const [a, b, c, d] of [[-1, -28, -24, -50], [-2, -40, 20, -66], [-24, -50, -28, -68], [20, -66, 32, -70], [-2, -48, -8, -80]]) limb(g, a, b, c, d, '#262b44', 4.4); } }
    if (k === 3) { if (v) { P(g, [[-12, 2], [-9, -30], [0, -48], [0, 6]], '#2ce8f5'); P(g, [[12, 2], [9, -30], [0, -48], [0, 6]], '#0099db'); P(g, [[-26, 3], [-20, -18], [-13, 4]], '#2ce8f5'); } else { limb(g, 0, 2, 0, -36, '#68386c', 8); E(g, -13, -46, 18, 15, '#b55088'); E(g, 14, -48, 18, 15, '#b55088'); E(g, 0, -62, 21, 18, '#b55088'); E(g, -4, -68, 12, 8, '#f6757a'); } }
    if (k === 4) { if (v) for (const [x, h] of [[-12, 28], [-5, 40], [2, 32], [9, 44], [15, 26]]) { L(g, x, 2, x + 1, -h, '#3e8948', 3); L(g, x + 1, -h, x + 1, -h - 8, '#8a5a34', 4.6); } else { limb(g, 0, 2, 8, -52, '#8a5a34', 7); for (const a of [-2.9, -2.3, -1.6, -.9, -.2, .4]) { const x = 8 + Math.cos(a) * 32, y = -54 + Math.sin(a) * 20; L(g, 8, -54, x, y, '#3e8948', 7); L(g, x, y, x + Math.cos(a) * 5, y + 9, '#63c74d', 5); } } }
  });
}
function tree(v) {
  return spr('tree' + v, 90, 120, 45, 106, g => {
    E(g, 0, 0, 25, 9, 'rgba(24,20,37,.26)', 0);
    if (v < 3) { limb(g, 0, 2, 0, -26, '#6b4a30', 7); const c = [['#2f5f45', '#417a56'], ['#386a43', '#4d8854'], ['#28543f', '#38704f']][v]; for (let i = 0; i < 3; i++) { const y = -18 - i * 22, w = 31 - i * 7; P(g, [[-w, y], [0, y - 38], [w, y], [w * .4, y + 6], [0, y + 1], [-w * .5, y + 6]], c[0], 1.8); P(g, [[2, y - 32], [w - 4, y - 1], [w * .3, y + 1]], c[1], 0); } }
    else { limb(g, 0, 2, 0, -34, '#7a5738', 8); const c = v === 3 ? ['#5f8f3e', '#7cad4c'] : ['#c0762e', '#df9a3f']; E(g, -13, -44, 19, 17, c[0], 1.8); E(g, 14, -46, 19, 17, c[0], 1.8); E(g, 0, -62, 22, 19, c[0], 1.8); E(g, 0, -47, 21, 14, c[0], 0); E(g, 6, -66, 12, 9, c[1], 0); E(g, 17, -51, 9, 7, c[1], 0); E(g, -9, -49, 9, 6, c[1], 0); }
  });
}
function rock(v) { return spr('rock' + v, 60, 44, 30, 34, g => { E(g, 0, 0, 23, 7, 'rgba(24,20,37,.26)', 0); P(g, [[-20, 0], [-16, -15], [-3, -23 - v * 3], [13, -17], [20, 0]], '#8f8b8a', 1.8); P(g, [[-3, -23 - v * 3], [13, -17], [20, 0], [3, -5]], '#aca7a3', 0); }); }
function cave() {
  return spr('cave', 260, 200, 130, 170, g => {
    E(g, 0, 0, 118, 26, 'rgba(24,20,37,.28)', 0);
    P(g, [[-112, 2], [-98, -52], [-66, -88], [-34, -130], [8, -146], [46, -118], [74, -84], [102, -50], [114, 2]], '#746f74', 2.4);
    P(g, [[8, -146], [46, -118], [74, -84], [102, -50], [114, 2], [56, 2], [50, -60]], '#8f898c', 0); P(g, [[-98, -52], [-66, -88], [-34, -130], [-30, -70], [-70, -20]], '#5f5a62', 0);
    P(g, [[-44, 4], [-40, -42], [-18, -68], [12, -70], [36, -44], [42, 4]], '#17131c', 2.4);
    for (const x of [-26, -6, 16]) P(g, [[x - 6, -62 + Math.abs(x) * .5], [x + 6, -62 + Math.abs(x) * .5], [x, -44]], '#5f5a62', 1.2);
    E(g, -60, -2, 8, 7, '#e8dfca'); g.fillStyle = INK; g.fillRect(-64, -4, 3, 3); g.fillRect(-59, -4, 3, 3); limb(g, 52, 2, 68, -5, '#e8dfca', 2.4);
  });
}
function wagon(load, f) {
  return spr('wag' + load + f, 116, 74, 60, 60, g => {
    const s = Math.sin(f / 8 * Math.PI * 2);
    E(g, 0, 0, 48, 10, 'rgba(24,20,37,.25)', 0);
    limb(g, 26, -16, 26 + s * 5, -1, '#77706b', 4); limb(g, 42, -16, 42 - s * 5, -1, '#77706b', 4);
    P(g, [[22, -30], [40, -30], [46, -42], [54, -42], [58, -33], [50, -30], [46, -14], [22, -14]], '#a09890', 1.6); P(g, [[46, -42], [45, -50], [50, -43]], '#a09890', 1.4); E(g, 52, -38, 1.2, 1.4, INK, 0); L(g, 26, -23, 4, -18, '#6b4a30', 2.4);
    if (load === 'wood') for (const [x, y] of [[-30, -28], [-18, -28], [-6, -28], [-24, -38], [-12, -38]]) { E(g, x, y, 6.6, 6.6, '#a8713a'); E(g, x, y, 3.4, 3.4, '#dcb27a', .8); }
    if (load === 'o') for (const [x, y] of [[-30, -28], [-16, -29], [-3, -28], [-22, -38], [-9, -38]]) { E(g, x, y, 8, 7, '#5a6988'); E(g, x - 2, y - 2, 3, 3, '#f77622'); }
    if (load === 'c') for (const [x, h] of [[-32, 16], [-22, 26], [-11, 20], [0, 14]]) { P(g, [[x - 5, -25], [x, -28 - h], [x, -22]], '#2ce8f5'); P(g, [[x + 5, -25], [x, -28 - h], [x, -22]], '#0099db'); }
    if (load === 'grain') for (const [x, y] of [[-30, -28], [-15, -28], [-1, -27], [-22, -38], [-8, -38]]) { E(g, x, y, 9, 8, '#dcc48a'); L(g, x - 3, y - 6, x + 3, y - 6, '#8a6a3d', 2); }
    R(g, -40, -25, 48, 13, 2, '#8a5f3a', 1.8); L(g, -38, -18, 6, -18, '#6b4628', 1.6);
    for (const x of [-29, -2]) { E(g, x, -7, 9, 9, '#5d3d25', 2); E(g, x, -7, 5.6, 5.6, '#a8713a', 0); g.save(); g.translate(x, -7); g.rotate(f / 8 * Math.PI / 2); L(g, -7, 0, 7, 0, INK, 1.6); L(g, 0, -7, 0, 7, INK, 1.6); g.restore(); }
  });
}
function chest() { return spr('chest', 40, 40, 20, 32, g => { E(g, 0, 0, 17, 5, 'rgba(24,20,37,.25)', 0); R(g, -14, -13, 28, 14, 2, '#8a5f3a', 1.8); R(g, -14, -22, 28, 11, [8, 8, 0, 0], '#a8713a', 1.8); L(g, 0, -21, 0, 0, '#e3b94a', 3); E(g, 0, -11, 3, 3, '#f0c64e', 1.2); }); }
function rubble() { return spr('rub', 130, 70, 65, 54, g => { E(g, 0, 0, 56, 14, 'rgba(24,20,37,.28)', 0); for (const [x, y, r] of [[-34, -8, 17], [30, -9, 19], [-4, -14, 22], [12, 2, 12], [-16, 3, 11]]) { P(g, [[x - r, y + 6], [x - r * .7, y - r * .7], [x + r * .1, y - r], [x + r * .9, y - r * .4], [x + r, y + 6]], '#8b8588', 1.8); P(g, [[x + r * .1, y - r], [x + r * .9, y - r * .4], [x + r, y + 6], [x + r * .2, y]], '#a7a1a2', 0); } limb(g, -50, 4, 44, -20, '#6b4a30', 6); }); }

/* ---- места на карте ---- */
function site(t, done) {
  return spr('site' + t + (done ? 1 : 0), 210, 170, 105, 126, g => {
    if (t === 'shr') { pad(g, 34, 30, '#8b9bb4'); box(g, 0, 0, 26, 23, 0, 7, '#c0cbdc', '#8b9bb4', '#ffffff'); for (const [x, y] of [[-34, -8], [34, -8]]) { box(g, x, y, 5, 5, 0, 52, '#ffffff', '#8b9bb4'); box(g, x, y - 52, 7, 7, 0, 5, '#feae34', '#d77643', '#fee761'); } box(g, 0, -6, 9, 8, 0, 20, '#c0cbdc', '#8b9bb4', '#ffffff'); P(g, [[0, -74], [12, -50], [0, -30], [-12, -50]], done ? '#5a6988' : '#feae34'); P(g, [[0, -74], [0, -30], [-12, -50]], done ? '#8b9bb4' : '#fee761'); }
    if (t === 'camp') { for (const [x, y, c, d] of [[-46, -14, '#a22633', '#733e39'], [40, -20, '#5a6988', '#3a4466']]) { if (done) { P(g, [[x - 26, y + 14], [x - 8, y], [x + 24, y + 10], [x, y + 20]], d); continue; } P(g, [[x - 28, y + 14], [x, y - 36], [x + 28, y + 12], [x, y + 24]], c); P(g, [[x, y - 36], [x + 28, y + 12], [x, y + 24]], d); P(g, [[x - 10, y + 20], [x - 3, y - 6], [x + 4, y + 22]], '#181425'); } for (const q of [-1, 1]) L(g, -9 * q, 14, 9 * q, 6, '#5b3a22', 5); if (!done) { P(g, [[-9, 6], [0, -20], [9, 6]], '#f77622'); P(g, [[-4, 6], [0, -8], [4, 6]], '#fee761'); L(g, 78, 6, 78, -44, '#5b3a22', 4); E(g, 78, -48, 8, 7, '#ffffff'); } }
    if (t === 'ruin') { pad(g, 46, 34, '#8b9bb4'); for (const [x, y, h] of [[-50, -2, 46], [-16, -22, 64], [28, -22, 30], [54, 2, 20]]) { box(g, x, y, 7, 7, 0, h, '#c0cbdc', '#8b9bb4', '#ead4aa'); } const c = ip(0, 0)(-14, -34, 58); L(g, -22, -84, 26, -60, '#c0cbdc', 9); box(g, 10, 12, 16, 5, 0, 9, '#c0cbdc', '#8b9bb4', '#ffffff'); if (!done) P(g, [[-8, -6], [0, -24], [8, -6], [0, 2]], '#2ce8f5'); }
  });
}
/* ---- внутренняя жизнь королевств: необычная добыча, казарма, место для народа, украшения ---- */
function uniq(k, lv) { // постройка, где добывают редкое сырьё
  return spr('uq' + k + lv, 170, 160, 85, 116, g => { const c = RW[k], n = lv + 1;
    if (k === 1) { pad(g, 36, 30, '#3e8948'); for (let i = 0; i < n; i++) { const [x, y] = [[-32, 0], [4, 12], [34, -4], [-4, -16]][i]; box(g, x, y, 5, 5, 0, 8, '#8a5a34', '#5b3a22', '#c28569'); for (let j = 0; j < 4; j++) E(g, x, y - 11 - j * 6, 14 - j * 3, 6, j % 2 ? '#fee761' : '#feae34'); E(g, x + 1, y - 12, 3.4, 3.4, '#3e2731'); } for (const [x, y] of [[-14, -40], [20, -36], [40, -30], [-44, -30]]) { E(g, x, y, 3, 2.4, '#fee761'); E(g, x - 2, y - 3, 2.6, 2, '#ffffff'); } for (const [x, y] of [[-48, 8], [22, 22], [50, 8], [-20, 20]]) E(g, x, y, 4, 3.4, '#f6757a'); }
    if (k === 2) { pad(g, 38, 32); box(g, -10, -6, 25, 22, 0, 30, c[0], c[1], c[2]); wface(g, -10, -6, 25, 22, 0, 0, 11, 20, '#3e2731'); wface(g, -10, -6, 25, 22, 0, 0, 8, 13, '#2ce8f5'); wface(g, -10, -6, 25, 22, 0, 0, 4, 7, '#ffffff'); for (let i = 0; i < lv; i++) { box(g, -30 + i * 20, -24 + i * 4, 6, 6, 24, 58 + i * 5, '#8b9bb4', '#3a4466', '#2ce8f5'); } for (let i = 0; i < n; i++) box(g, 34 - i * 10, 12 + i * 7, 8, 4, 0, 7, '#a8d8f0', '#8b9bb4', '#ffffff'); }
    if (k === 3) { pad(g, 34, 30); box(g, 0, 0, 24, 24, 0, 28 + lv * 6, c[0], c[1], c[2]); wface(g, 0, 0, 24, 24, 0, 0, 7, 19, '#68386c'); wface(g, 0, 0, 24, 24, 0, 16, 4, 10, '#fee761', 1); const y = -30 - lv * 6; E(g, 0, y, 28, 23, '#68386c'); E(g, -5, y - 5, 19, 15, '#9c7bc0'); L(g, 2, y - 6, 34, y - 34, '#feae34', 10); L(g, 26, y - 27, 36, y - 36, '#fee761', 13); for (let i = 0; i < n; i++) E(g, -40 + i * 12, y - 28 + (i % 2) * 14, 3.4, 3.4, '#2ce8f5'); }
    if (k === 4) { E(g, 0, 2, 62, 30, '#8a5a34'); E(g, 0, 0, 55, 25, '#0099db'); E(g, -8, -4, 34, 13, '#2ce8f5'); for (let i = 0; i < n; i++) { const [x, y] = [[-26, 4], [18, 8], [2, -10], [36, -4]][i]; E(g, x, y, 11, 7, '#b55088'); E(g, x, y - 3, 10, 6, '#f6757a'); E(g, x, y - 5, 4.6, 4.6, '#ffffff'); } for (const x of [-56, 52]) { L(g, x, 4, x, -30, '#3e8948', 4); L(g, x + 6, 6, x + 6, -22, '#3e8948', 4); L(g, x, -30, x, -40, '#8a5a34', 5); } }
    if (k === 5) { pad(g, 36, 30, '#c0cbdc'); for (let i = 0; i < n + 1; i++) { const [x, y, h] = [[-28, 4, 40], [22, 6, 48], [-4, -10, 66], [38, -6, 30], [4, 14, 26]][i]; P(g, [[x - 12, y], [x - 8, y - h * .8], [x, y - h], [x + 2, y + 5]], '#ffffff'); P(g, [[x + 12, y], [x + 8, y - h * .75], [x, y - h], [x + 2, y + 5]], '#a8d8f0'); L(g, x + 4, y - 4, x + 4, y - h * .6, '#0099db', 3); } box(g, -44, 14, 9, 7, 0, 9, '#a8d8f0', '#0099db', '#ffffff'); }
    if (k === 6) { pad(g, 40, 32, '#d9c08a'); for (let i = 0; i < Math.min(3, lv + 1); i++) { const x = -30 + i * 30, y = -12 + i * 7, q = ['#e43b44', '#0099db', '#feae34'][i]; for (const [a, b] of [[-14, 4], [14, 10]]) L(g, x + a, y + b, x + a, y + b - 32, '#733e39', 3); P(g, [[x - 20, y - 22], [x, y - 44], [x + 20, y - 18], [x + 2, y - 10]], q); P(g, [[x, y - 44], [x + 20, y - 18], [x + 2, y - 10]], '#ead4aa'); } ['#f77622', '#a22633', '#fee761', '#63c74d', '#b55088'].slice(0, n + 1).forEach((q, i) => { const x = -34 + i * 16, y = 12 + (i % 2) * 7; E(g, x, y, 9, 6, '#8a5a34'); P(g, [[x - 7, y - 2], [x, y - 13], [x + 7, y - 2]], q); }); }
    if (k === 7) { E(g, 0, 2, 50, 22, '#8a5a34'); box(g, 0, 0, 13, 13, 0, 22, '#8a5a34', '#5b3a22', '#c28569'); for (let i = 0; i < lv; i++) { const z = 22 + i * 18; box(g, 0, 0, 11, 11, z, z + 17, ['#a22633', '#c28569', '#8a5a34'][i], '#5b3a22', '#c28569'); wface(g, 0, 0, 11, 11, -4, z + 7, 2.4, 4, '#fee761'); wface(g, 0, 0, 11, 11, 4, z + 7, 2.4, 4, '#fee761'); } const t = -24 - lv * 18; P(g, [[-26, t - 10], [0, t], [26, t - 10], [8, t - 14], [0, t - 26], [-8, t - 14]], '#ead4aa'); for (let i = 0; i < n + 1; i++) { const a = i * 1.35 + .4, x = Math.cos(a) * 38, y = Math.sin(a) * 17; P(g, [[x - 6, y], [x - 3, y - 13], [x + 4, y - 11], [x + 7, y + 1]], '#feae34'); L(g, x - 1, y - 10, x - 1, y - 4, '#fee761', 3); } }
    if (k === 8) { pad(g, 38, 32, '#262b44'); box(g, -14, -10, 22, 20, 0, 28, c[2], c[0]); wface(g, -14, -10, 22, 20, 0, 0, 7, 18, '#181425'); wface(g, -14, -10, 22, 20, 0, 8, 4, 9, '#e43b44', 1); gable(g, -14, -10, 22, 20, 28, 26, ['#68386c', '#262b44'], c[2]); for (let i = 0; i < n; i++) { const x = 8 + i * 13, y = 18 - i * 7; L(g, x, y, x, y - 32, '#8b9bb4', 3); P(g, [[x, y - 32], [x + 13, y - 38], [x + 13, y - 14], [x, y - 8]], ['#c0cbdc', '#b55088', '#a8d8f0', '#9c7bc0'][i]); } }
  });
}
function hall(k, lv) { // казарма народа
  return spr('hl' + k + lv, 170, 150, 85, 106, g => { const c = RW[k], rf = [0, ['#3e8948', '#265c42'], ['#5a6988', '#3a4466'], ['#b55088', '#68386c'], ['#d9c08a', '#8a5a34'], ['#0099db', '#124e89'], ['#e43b44', '#a22633'], ['#a22633', '#733e39'], ['#68386c', '#262b44']][k]; pad(g, 40, 32); box(g, -6, -6, 30, 20, 0, 22 + lv * 3, c[0], c[1], c[2]); wface(g, -6, -6, 30, 20, 0, 0, 8, 18, '#3e2731'); wface(g, -6, -6, 30, 20, 19, 9, 4, 8, '#fee761'); wface(g, -6, -6, 30, 20, -19, 9, 4, 8, '#fee761');
    if (k === 6 || k === 3) { E(g, -6, -36 - lv * 3, 25, 17, rf[1]); E(g, -10, -40 - lv * 3, 17, 11, rf[0]); } else gable(g, -6, -6, 30, 20, 22 + lv * 3, k === 5 || k === 8 ? 34 : 24, rf, c[0], 5);
    for (let i = 0; i < lv; i++) flag(g, -34 + i * 28, -38 - lv * 3 - (i % 2) * 14, rf[0]); L(g, 34, 14, 34, -14, '#8a5a34', 4); L(g, 54, 6, 54, -20, '#8a5a34', 4); L(g, 34, -12, 54, -18, '#8a5a34', 4); for (let i = 0; i < lv + 1; i++) { L(g, 38 + i * 5, 12 - i * 2, 38 + i * 5, -22 - i, '#c0cbdc', 3); } E(g, -48, 12, 9, 9, rf[0]); E(g, -48, 12, 4, 4, '#fee761'); });
}
function folkPlace(k, lv) { // место, где собирается народ
  return spr('fp' + k + lv, 170, 150, 85, 106, g => { const c = RW[k], fire = (x, y, s) => { L(g, x - 12, y + 3, x + 12, y - 3, '#5b3a22', 6); L(g, x - 12, y - 3, x + 12, y + 3, '#8a5a34', 6); P(g, [[x - 10, y - 2], [x - 6, y - 20 * s], [x, y - 34 * s], [x + 7, y - 18 * s], [x + 10, y - 2]], '#f77622'); P(g, [[x - 5, y - 2], [x, y - 20 * s], [x + 5, y - 2]], '#fee761'); };
    if (k === 1) { E(g, 0, 2, 48, 23, '#8b9bb4'); E(g, 0, 0, 40, 18, '#0099db'); E(g, -4, -3, 26, 10, '#2ce8f5'); for (let i = 0; i < lv + 1; i++) { const x = [-8, 10, 0, 20][i], h = [40, 32, 54, 24][i]; P(g, [[x - 6, -2], [x - 4, -h * .7], [x, -h], [x, 2]], '#8fd15a'); P(g, [[x + 6, -2], [x + 4, -h * .7], [x, -h], [x, 2]], '#3e8948'); } }
    if (k === 2) { pad(g, 38, 30); box(g, 0, -4, 28, 22, 0, 22, '#b86f50', '#733e39'); gable(g, 0, -4, 28, 22, 22, 20, ['#8b9bb4', '#5a6988'], '#b86f50'); wface(g, 0, -4, 28, 22, 0, 0, 8, 17, '#feae34'); for (let i = 0; i < lv + 1; i++) { const x = -46 + i * 15, y = 10 + i * 6; E(g, x, y - 6, 9, 10, '#8a5a34'); E(g, x, y - 13, 7, 4, '#fee761'); L(g, x - 8, y - 4, x + 8, y - 4, '#c0cbdc', 2.6); } }
    if (k === 3) { pad(g, 36, 30); box(g, 0, -4, 28, 22, 0, 30, c[2], c[1]); for (let i = 0; i < 4; i++) wface(g, 0, -4, 28, 22, -20 + i * 13, 4, 3.4, 20, ['#0099db', '#b55088', '#fee761', '#63c74d'][i]); pyr(g, 0, -4, 32, 26, 30, 22 + lv * 5, '#9c7bc0', '#68386c'); for (let i = 0; i < lv; i++) box(g, -40 + i * 12, 16 + i * 5, 6, 5, 0, 5 + i * 3, ['#a22633', '#124e89', '#3e8948'][i], '#262b44', '#ead4aa'); }
    if (k === 4 || k === 6) { const t = k === 6; pad(g, 38, 32, t ? '#d9c08a' : '#8a5a34'); for (let i = 0; i < 2 + (lv > 1 ? 1 : 0); i++) box(g, 0, 0, 32 - i * 9, 28 - i * 8, i * 11, i * 11 + 11, c[0], c[1], c[2]); if (t) { E(g, 0, -40 - lv * 5, 17, 14, '#0099db'); E(g, -4, -44 - lv * 5, 9, 7, '#2ce8f5'); L(g, 0, -54 - lv * 5, 0, -62 - lv * 5, '#feae34', 3); } else { E(g, 0, -48 - lv * 5, 14, 14, '#feae34'); E(g, 0, -48 - lv * 5, 8, 8, '#fee761'); L(g, 0, -34, 0, -24, '#8a5a34', 5); } wface(g, 0, 0, 32, 28, 0, 0, 7, 10, '#3e2731'); }
    if (k === 5 || k === 7) { E(g, 0, 2, 50, 23, k === 5 ? '#c0cbdc' : '#733e39'); for (let i = 0; i < 6; i++) { const a = i * TAU2 / 6 + .3; box(g, Math.cos(a) * 38, Math.sin(a) * 17, 8, 4, 0, 6, '#8a5a34', '#5b3a22', '#c28569'); } fire(0, 0, .8 + lv * .25); if (k === 7) for (const x of [-22, 24]) { L(g, x, 2, x, -30, '#5b3a22', 4); E(g, x, -34, 8, 7, '#ead4aa'); } else for (const x of [-26, 28]) { L(g, x, -4, x, -36, '#5a6988', 5); P(g, [[x - 5, -34], [x, -48], [x + 5, -34]], '#a8d8f0'); } }
    if (k === 8) { pad(g, 34, 34); box(g, 0, 0, 22, 26, 0, 34, c[2], c[0]); wface(g, 0, 0, 22, 26, 0, 0, 7, 20, '#181425'); E(g, -14, -24, 7, 7, '#e43b44'); pyr(g, 0, 0, 25, 29, 34, 28 + lv * 6, '#3a4466', '#181425'); for (let i = 0; i < lv; i++) { const x = -34 + i * 34, y = i === 1 ? 22 : 6; box(g, x, y, 6, 6, 0, 34, c[2], c[0]); pyr(g, x, y, 8, 8, 34, 20, '#68386c', '#262b44'); } }
  });
}
const TAU2 = Math.PI * 2;
function trinket(t) { // украшения, которые король ставит сам
  if (t === 'tree') return tree(3); if (t === 'fir') return tree(0);
  return spr('tk' + t, 90, 120, 45, 96, g => {
    if (t === 'bed') { pad(g, 15, 15, '#733e39'); [['#e43b44', -14, 0], ['#fee761', 0, -7], ['#f6757a', 14, 0], ['#ffffff', 0, 7], ['#fee761', -7, 4], ['#e43b44', 7, -4], ['#b55088', 0, 0]].forEach(([q, x, y]) => { L(g, x, y, x, y - 7, '#3e8948', 3); E(g, x, y - 10, 5, 4.4, q); }); }
    if (t === 'fount') { E(g, 0, 2, 33, 16, '#5a6988'); E(g, 0, -4, 33, 16, '#c0cbdc'); E(g, 0, -4, 26, 11, '#0099db'); box(g, 0, -4, 5, 5, 0, 24, '#c0cbdc', '#8b9bb4'); E(g, 0, -29, 15, 7, '#c0cbdc'); E(g, 0, -31, 11, 4.4, '#2ce8f5'); L(g, 0, -32, 0, -46, '#a8d8f0', 4); L(g, -3, -44, -12, -30, '#a8d8f0', 3); L(g, 3, -44, 12, -30, '#a8d8f0', 3); }
    if (t === 'stat') { box(g, 0, 0, 14, 14, 0, 16, '#8b9bb4', '#5a6988', '#c0cbdc'); box(g, 0, -16, 7, 6, 0, 24, '#feae34', '#d77643'); E(g, 0, -47, 7, 7, '#fee761'); P(g, [[-8, -50], [-8, -61], [-3, -55], [0, -63], [3, -55], [8, -61], [8, -50]], '#feae34'); L(g, 9, -36, 20, -62, '#fee761', 4); }
    if (t === 'lamp') { box(g, 0, 0, 5, 5, 0, 5, '#5a6988', '#3a4466', '#8b9bb4'); L(g, 0, -4, 0, -44, '#3a4466', 5); box(g, 0, -44, 6, 6, 0, 13, '#fee761', '#feae34'); pyr(g, 0, -44, 8, 8, 13, 9, '#5a6988', '#3a4466'); }
    if (t === 'well') { box(g, 0, 0, 14, 14, 0, 14, '#c0cbdc', '#8b9bb4', '#0099db'); L(g, -20, -2, -20, -40, '#8a5a34', 4); L(g, 20, -2, 20, -40, '#8a5a34', 4); P(g, [[-28, -36], [0, -58], [28, -36], [0, -28]], '#d77643'); P(g, [[0, -58], [28, -36], [0, -28]], '#be4a2f'); }
  });
}
