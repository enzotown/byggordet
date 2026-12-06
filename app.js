/* Bygg ordet — dela ordet i två bitar och hör det växa fram.
   Kotten visar en bild och säger hela ordet ("Solen. Bygg ordet!"). Under bilden finns
   två tomma rutor och i bricklådan tre stavelsebrickor (två som hör till ordet, en från ett
   annat ord). Barnet drar brickorna på plats: "sol" ... "en" ... och till slut sägs hela
   ordet högt. Sex ord → fest där varje byggt ord kan tryckas och höras igen.
   Tränar: fonologisk medvetenhet — stavelsesyntes (att sätta ihop ord av stavelser), steget
   före fonemen. Lgr22: språk och kommunikation, bokstäver och ljud.
   Ingen förlust, ingen tidspress, ingen text att läsa (bilden och rösten bär). Allt i canvas. */
'use strict';

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

/* Skolappar's snippet (class mode): one game of six words is a round; its result is the share
   of the words built without a wrong tile. */
const report = (name, value) => window.skolappar?.event(name, value);
let utanFel = 0, felIOrdet = false;

const COL = {
  ink: '#3f3a34', dim: '#7d766c', cream: '#fffaf3', paper: '#fffdf7',
  sky1: '#bfe3ef', sky2: '#e6f3e4', grass: '#a8cf8e', grassD: '#8bbb74', moss: '#c8e2b0',
  pine: '#5f8f5b', pineD: '#47713f', trunk: '#9a7038',
  wood: '#d8a866', woodD: '#a87b3f', woodL: '#f0d5aa',
  mint: '#7bcbb6', mintD: '#4fae94', coral: '#ef8064', coralD: '#c9553f',
  star: '#f7c948', starD: '#dfa616', sun: '#ffd75e', sunD: '#f0b62e',
  slot: 'rgba(120,110,95,.16)', slotEdge: 'rgba(95,85,70,.38)', glow: '#ffe9a3'
};

/* ---------------- ord ---------------- */
/* ord = hela ordet som sägs, stav = stavelserna i ordning, bild = ritad sak */
const ORD = [
  { ord: 'solen', stav: ['sol', 'en'], bild: 'sol' },
  { ord: 'katten', stav: ['katt', 'en'], bild: 'katt' },
  { ord: 'bilen', stav: ['bil', 'en'], bild: 'bil' },
  { ord: 'huset', stav: ['hus', 'et'], bild: 'hus' },
  { ord: 'fisken', stav: ['fisk', 'en'], bild: 'fisk' },
  { ord: 'bollen', stav: ['boll', 'en'], bild: 'boll' },
  { ord: 'hästen', stav: ['häst', 'en'], bild: 'häst' },
  { ord: 'musen', stav: ['mus', 'en'], bild: 'mus' },
  { ord: 'blomman', stav: ['blomm', 'an'], bild: 'blomma' },
  { ord: 'stjärnan', stav: ['stjärn', 'an'], bild: 'stjärna' }
];
const RUNDOR = 6;
const ALLA_STAV = [];
ORD.forEach(o => o.stav.forEach(s => { if (ALLA_STAV.indexOf(s) < 0) ALLA_STAV.push(s); }));

/* ---------------- tillstånd ---------------- */
let W = 0, H = 0, DPR = 1, T0 = performance.now();
const L = {};
const G = {
  screen: 'intro', runda: 0, stjarnor: 0, rundor: [], byggda: [],
  tiles: [], slots: [null, null], next: 0, drag: null, fel: 0,
  hint: -9, until: 0, t: 0, pop: -9, hits: [], conf: [], dans: 0, free: -9
};
window.__errs = [];

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function rundaNu() { return G.rundor[Math.min(G.runda, G.rundor.length - 1)]; }
function kap(s) { return s ? s[0].toUpperCase() + s.slice(1) : s; }

/* ---------------- canvas och layout ---------------- */
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2.5);
  W = Math.max(300, window.innerWidth || 300);
  H = Math.max(300, window.innerHeight || 300);
  cv.width = Math.round(W * DPR);
  cv.height = Math.round(H * DPR);
  cv.style.width = W + 'px';
  cv.style.height = H + 'px';
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  layout();
}

function layout() {
  L.portrait = H >= W;
  L.starR = clamp(Math.min(W, H) * 0.017, 5, 12);
  L.floorY = H * 0.80;
  L.cx = L.portrait ? W / 2 : W * 0.56;

  // bildkortet
  L.cardW = L.portrait ? Math.min(W * 0.70, H * 0.38, 420) : Math.min(W * 0.32, H * 0.40, 330);
  L.cardH = L.cardW * 0.92;
  L.cardY = L.portrait ? Math.max(58, H * 0.072) : Math.max(14, H * 0.026);
  if (L.cx - L.cardW / 2 < 84) L.cardY = Math.max(L.cardY, 84);   // nedanför Kottens hörn (80 × 80)
  L.cardBot = L.cardY + L.cardH;

  // brickor och rutor
  L.tileW = L.portrait ? Math.min(W * 0.34, L.cardW * 0.47, (W - 16) / 3.75) : Math.min(W * 0.20, L.cardW * 0.50);
  L.tileH = L.tileW * 0.60;
  L.gap = Math.max(12, L.tileW * 0.14);
  L.slotY = L.cardBot + (L.portrait ? H * 0.032 : H * 0.026);
  L.slotX = (i) => L.cx + (i - 0.5) * (L.tileW + L.gap);
  L.trayY = L.slotY + L.tileH + (L.portrait ? H * 0.030 : H * 0.024);
  L.trayH = L.tileH + Math.max(18, L.tileH * 0.30);
  L.trayW = 3 * L.tileW + 2 * L.gap * 1.25 + Math.max(22, L.tileW * 0.36);
  L.trayX = L.cx - L.trayW / 2;
  L.tileX = (i) => L.cx + (i - 1) * (L.tileW + L.gap * 1.25);
  L.tileY = L.trayY + L.trayH * 0.52;

  // Kotten
  L.kW = clamp(Math.min(W * (L.portrait ? 0.22 : 0.16), H * 0.22), 80, 200);
  L.kX = L.portrait ? Math.max(L.kW * 0.30, W * 0.17) : Math.max(L.kW * 0.55, W * 0.115);
  L.kFeet = H * 0.985;

  L.stavFs = clamp(L.tileW * 0.34, 18, 46);
  L.slotFs = clamp(L.tileW * 0.12, 10, 15);

  // brickorna hänger med i layouten (rotation mitt i en runda ska inte lämna dem utanför)
  if (G && G.tiles && G.tiles.length) {
    G.tiles.forEach((t, i) => {
      if (t.placed) {
        const slot = G.slots.indexOf(t);
        if (slot >= 0) { t.x = L.slotX(slot); t.y = L.slotY + L.tileH / 2; }
      } else {
        t.hx = L.tileX(i); t.hy = L.tileY;
        if (!G.drag || G.drag.tile !== t) { t.x = t.hx; t.y = t.hy; }
      }
    });
  }
}

/* ---------------- små hjälpare ---------------- */
function rr(x, y, w, h, r) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function el(x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.4, rx), Math.max(0.4, ry), 0, 0, Math.PI * 2);
  ctx.fillStyle = fill; ctx.fill();
}
function tri(a, b, c, fill) {
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function setFont(fs) { ctx.font = 'bold ' + fs.toFixed(1) + 'px ui-rounded, "Trebuchet MS", system-ui, sans-serif'; }
function mw(str, fs) { setFont(fs); return ctx.measureText(str).width; }
function text(str, x, y, fs, col, align) {
  setFont(fs);
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = col || COL.ink;
  ctx.fillText(str, x, y);
}
function fitFont(str, fs, maxW, min) {
  let f = fs;
  while (mw(str, f) > maxW && f > min) f -= 0.5;
  return f;
}
function starPath(x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const rad = i % 2 ? r * 0.45 : r;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}
function star(x, y, r, fill, stroke) {
  starPath(x, y, r);
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1, r * 0.16); ctx.stroke(); }
}

/* ---------------- ljud ---------------- */
let actx = null;
function audio() {
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; } }
  if (actx && actx.state === 'suspended') actx.resume().catch(() => {});
  return actx;
}
function tone(freq, dur, type, vol, delay, slideTo) {
  const a = actx; if (!a) return;
  const t0 = a.currentTime + (delay || 0);
  const o = a.createOscillator(), g = a.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol || 0.05, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(a.destination);
  o.start(t0); o.stop(t0 + dur + 0.03);
}
const SND = {
  tryck: () => tone(520, 0.06, 'sine', 0.026),
  lyft: () => tone(660, 0.07, 'triangle', 0.03),
  plats: () => { tone(784, 0.11, 'triangle', 0.045); tone(1046, 0.12, 'triangle', 0.035, 0.06); },
  fel: () => { tone(400, 0.12, 'sine', 0.03, 0, 300); tone(300, 0.13, 'sine', 0.022, 0.11, 230); },
  hint: () => { tone(880, 0.1, 'sine', 0.03); tone(1174, 0.12, 'sine', 0.03, 0.12); },
  win: () => { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.3, 'triangle', 0.05, i * 0.1)); }
};

/* ---------------- röst ---------------- */

function speak(str, now) {
  /* rösten är en inspelad mp3-fil (Shipholm TTS) – saknas den är appen tyst */
  if (!str) return;
  if (window.__rost && window.__rost(str)) return;
}

/* ---------------- tecknade saker (ruta -50..50) ---------------- */
const RITA = {
  sol() {
    ctx.strokeStyle = COL.sunD; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 30, Math.sin(a) * 30);
      ctx.lineTo(Math.cos(a) * 44, Math.sin(a) * 44);
      ctx.stroke();
    }
    el(0, 0, 24, 24, COL.star);
    el(-7, -7, 8, 7, '#ffe38a');
  },
  katt() {
    el(0, 16, 25, 18, '#c9a17e');
    ctx.strokeStyle = '#b48c69'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(20, 20); ctx.quadraticCurveTo(44, 14, 34, -6); ctx.stroke();
    el(0, -14, 21, 19, '#d6ad88');
    tri([-20, -22], [-14, -46], [-2, -26], '#d6ad88');
    tri([20, -22], [14, -46], [2, -26], '#d6ad88');
    tri([-17, -24], [-14, -38], [-6, -26], '#e8b3a8');
    tri([17, -24], [14, -38], [6, -26], '#e8b3a8');
    el(-8, -16, 3.4, 4, COL.ink); el(8, -16, 3.4, 4, COL.ink);
    el(0, -8, 3, 2.4, '#c9756e');
    ctx.strokeStyle = '#8d6a4c'; ctx.lineWidth = 2;
    [-1, 1].forEach(s => {
      ctx.beginPath(); ctx.moveTo(s * 6, -8); ctx.lineTo(s * 24, -12); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * 6, -6); ctx.lineTo(s * 24, -4); ctx.stroke();
    });
  },
  bil() {
    // kaross
    rr(-40, -2, 80, 26, 8); ctx.fillStyle = COL.coral; ctx.fill();
    // hytt
    ctx.beginPath();
    ctx.moveTo(-22, -2); ctx.quadraticCurveTo(-14, -30, 0, -30);
    ctx.quadraticCurveTo(16, -30, 24, -2);
    ctx.closePath(); ctx.fillStyle = COL.coralD; ctx.fill();
    // fönster
    ctx.beginPath();
    ctx.moveTo(-16, -4); ctx.quadraticCurveTo(-10, -24, 0, -24);
    ctx.quadraticCurveTo(10, -24, 16, -4);
    ctx.closePath(); ctx.fillStyle = '#cfe8f2'; ctx.fill();
    // lykta och stötfångare
    el(-34, 6, 5, 4, '#ffe9a3');
    el(34, 6, 4, 4, '#ffb3a7');
    rr(-42, 16, 12, 7, 3); ctx.fillStyle = '#a9a29a'; ctx.fill();
    rr(30, 16, 12, 7, 3); ctx.fillStyle = '#a9a29a'; ctx.fill();
    // hjul
    [-20, 20].forEach(x => {
      el(x, 24, 12, 12, '#4a423c');
      el(x, 24, 5, 5, '#cfc7bd');
    });
  },
  hus() {
    rr(-30, -6, 60, 44, 3); ctx.fillStyle = '#f7ece0'; ctx.fill();
    tri([-38, -4], [0, -42], [38, -4], COL.coralD);
    rr(-9, 14, 18, 24, 3); ctx.fillStyle = '#a9793f'; ctx.fill();
    el(4, 26, 1.8, 1.8, COL.star);
    rr(11, 2, 14, 12, 2); ctx.fillStyle = '#bfe0e8'; ctx.fill();
    ctx.strokeStyle = '#f7ece0'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(18, 2); ctx.lineTo(18, 14); ctx.moveTo(11, 8); ctx.lineTo(25, 8); ctx.stroke();
    // skorsten
    rr(16, -38, 10, 16, 2); ctx.fillStyle = '#c9a17e'; ctx.fill();
  },
  fisk() {
    // stjärt
    tri([22, 0], [46, -20], [46, 20], '#4f9ec4');
    // kropp
    ctx.beginPath();
    ctx.ellipse(-4, 0, 30, 20, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#6cc0dd'; ctx.fill();
    // buk
    ctx.beginPath();
    ctx.ellipse(-6, 8, 22, 10, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#bfe6f2'; ctx.fill();
    // fena
    tri([-6, -16], [8, -34], [14, -14], '#4f9ec4');
    // öga
    el(-20, -4, 4.6, 4.6, '#fffaf3');
    el(-21, -4, 2.2, 2.2, COL.ink);
    // mun
    ctx.strokeStyle = '#3b7f9e'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(-31, 2, 4, 3.5, 5.4); ctx.stroke();
    // fjäll
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.arc(0 + i * 9, 0, 7, -1.1, 1.1); ctx.stroke();
    }
  },
  boll() {
    el(0, 2, 34, 34, '#d9553f');
    ctx.save();
    ctx.beginPath(); ctx.arc(0, 2, 34, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = '#fffaf3';
    ctx.beginPath(); ctx.moveTo(-34, 2); ctx.quadraticCurveTo(0, -30, 34, 2);
    ctx.quadraticCurveTo(0, 34, -34, 2); ctx.fill();
    ctx.restore();
    el(-11, -10, 11, 8, 'rgba(255,255,255,.45)');
  },
  häst() {
    // a horse from the side: four long legs with hooves, a long neck, a long head with an ear, a mane and a tail
    ctx.strokeStyle = '#7d5730'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-30, 2); ctx.quadraticCurveTo(-44, 10, -40, 30); ctx.stroke();
    ctx.fillStyle = '#a2764a';
    [-26, -16, 12, 22].forEach(x => { rr(x, 14, 7, 28, 3); ctx.fill(); });
    ctx.fillStyle = '#5b4030';
    [-26, -16, 12, 22].forEach(x => { rr(x - 1, 38, 9, 6, 2); ctx.fill(); });
    el(-2, 10, 30, 14, '#b98a58');
    ctx.beginPath();
    ctx.moveTo(14, 2); ctx.lineTo(22, -26); ctx.lineTo(34, -26); ctx.lineTo(30, 10); ctx.closePath();
    ctx.fillStyle = '#b98a58'; ctx.fill();
    ctx.save(); ctx.translate(32, -26); ctx.rotate(0.55);
    rr(-7, -8, 28, 15, 7); ctx.fillStyle = '#c29259'; ctx.fill();
    ctx.restore();
    tri([22, -30], [24, -44], [30, -32], '#a2764a');
    ctx.strokeStyle = '#7d5730'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(22, -32); ctx.quadraticCurveTo(14, -16, 12, 2); ctx.stroke();
    el(32, -26, 2.6, 2.8, COL.ink);
    el(46, -12, 1.8, 2.2, '#6b4a2a');
  },
  mus() {
    ctx.strokeStyle = '#b9aeb2'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(20, 18); ctx.quadraticCurveTo(40, 22, 30, -8); ctx.stroke();
    el(2, 14, 24, 15, '#b9b3b8');
    el(-16, 2, 13, 13, '#c7c1c6');
    el(-24, -8, 9, 9, '#c7c1c6');
    el(-27, -10, 5, 5, '#e0b3b8');
    el(8, 15, 16, 10, '#d3cdd2');
    el(-20, 0, 2.6, 3, COL.ink);
    el(-29, 6, 3, 2.6, '#e895a0');
  },
  blomma() {
    // stjälk
    ctx.strokeStyle = '#5f9a52'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 44); ctx.lineTo(0, 0); ctx.stroke();
    // blad
    ctx.fillStyle = '#6fb35d';
    ctx.beginPath(); ctx.ellipse(-13, 26, 12, 6, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(13, 16, 12, 6, 0.5, 0, Math.PI * 2); ctx.fill();
    // kronblad
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      el(Math.cos(a) * 15, -12 + Math.sin(a) * 15, 11, 11, i % 2 ? '#f2a0b5' : '#f7bccb');
    }
    el(0, -12, 9, 9, COL.star);
  },
  stjärna() {
    ctx.save();
    starPath(0, 0, 42);
    ctx.fillStyle = COL.star; ctx.fill();
    ctx.strokeStyle = COL.starD; ctx.lineWidth = 4; ctx.stroke();
    ctx.restore();
    el(-8, -8, 5, 4, 'rgba(255,255,255,.6)');
  }
};
function drawPic(bild, x, y, s) {
  const f = RITA[bild];
  if (!f) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 100, s / 100);
  try { f(); } catch (e) { window.__errs.push('bild ' + bild + ': ' + e.message); }
  ctx.restore();
}

/* ---------------- bakgrund ---------------- */
function drawBg() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, COL.sky1);
  g.addColorStop(0.62, COL.sky2);
  g.addColorStop(1, COL.moss);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  // sol uppe till vänster
  // (till höger om Kottens hörn, 80 × 80 uppe till vänster)
  const sunR = Math.min(W, H) * 0.055;
  el(Math.max(W * 0.10, 84 + sunR), H * 0.09, sunR, sunR, 'rgba(255,231,150,.75)');

  // kullar
  ctx.fillStyle = '#c2e0ae';
  ctx.beginPath();
  ctx.moveTo(-20, H * 0.62);
  ctx.quadraticCurveTo(W * 0.22, H * 0.48, W * 0.5, H * 0.60);
  ctx.quadraticCurveTo(W * 0.78, H * 0.72, W + 20, H * 0.56);
  ctx.lineTo(W + 20, H); ctx.lineTo(-20, H); ctx.closePath(); ctx.fill();

  // granar
  const py = H * 0.635;
  const tr = Math.min(W, H) * 0.055;
  [[W * 0.05, 0.9], [W * 0.14, 0.7], [W * 0.86, 0.85], [W * 0.95, 0.65]].forEach(([x, k], i) => {
    const r = tr * k;
    ctx.fillStyle = COL.trunk;
    ctx.fillRect(x - r * 0.10, py - r * 0.1, r * 0.2, r * 0.55);
    ctx.fillStyle = i % 2 ? COL.pine : COL.pineD;
    for (let j = 0; j < 3; j++) {
      tri([x - r * (1 - j * 0.22), py - r * (0.15 + j * 0.42)],
        [x + r * (1 - j * 0.22), py - r * (0.15 + j * 0.42)],
        [x, py - r * (1.25 - j * 0.05)], i % 2 ? COL.pine : COL.pineD);
    }
  });

  // mark
  ctx.fillStyle = COL.grass;
  ctx.beginPath();
  ctx.moveTo(-10, H * 0.80);
  ctx.quadraticCurveTo(W * 0.5, H * 0.775, W + 10, H * 0.80);
  ctx.lineTo(W + 10, H + 10); ctx.lineTo(-10, H + 10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = COL.grassD;
  ctx.fillRect(-10, H * 0.945, W + 20, H * 0.06);
  // grästuvor
  ctx.strokeStyle = 'rgba(70,120,55,.35)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const x = W * (0.04 + i * 0.115), y = H * 0.88 + (i % 3) * 6;
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x - 4, y - 10);
    ctx.moveTo(x, y); ctx.lineTo(x + 5, y - 8);
    ctx.stroke();
  }
}

/* ---------------- brickor ---------------- */
function drawTile(t, x, y, lift) {
  const w = L.tileW, h = L.tileH;
  let dx = 0;
  if (t.shake && G.t - t.shake < 0.45) dx = Math.sin((G.t - t.shake) * 46) * 7 * (1 - (G.t - t.shake) / 0.45);
  const y2 = y + (lift ? -6 : 0);
  ctx.save();
  ctx.shadowColor = 'rgba(60,50,40,.22)';
  ctx.shadowBlur = lift ? 22 : 10;
  ctx.shadowOffsetY = lift ? 12 : 5;
  rr(x - w / 2 + dx, y2 - h / 2, w, h, h * 0.24);
  ctx.fillStyle = '#fff8ea'; ctx.fill();
  ctx.restore();

  // glöd om det är rätt bricka och barnet behöver hjälp
  const glow = (G.hint === G.next && t.i === G.next && G.next < 2);
  rr(x - w / 2 + dx, y2 - h / 2, w, h, h * 0.24);
  ctx.lineWidth = glow ? 5 + 2 * Math.sin(G.t * 6) : 3;
  ctx.strokeStyle = glow ? COL.star : COL.woodD;
  ctx.stroke();

  // litet hörn
  rr(x - w / 2 + dx + 5, y2 - h / 2 + 5, w - 10, h * 0.20, h * 0.10);
  ctx.fillStyle = 'rgba(216,168,102,.28)'; ctx.fill();

  const fs = fitFont(t.text, L.stavFs, w - 22, 12);
  text(t.text, x + dx, y2 + 2, fs, COL.ink, 'center');
}

function drawSlot(i) {
  const x = L.slotX(i), y = L.slotY + L.tileH / 2;
  const t = G.slots[i];
  if (t) { drawTile(t, x, y, false); return; }
  const w = L.tileW, h = L.tileH;
  const nasta = (i === G.next);
  ctx.save();
  rr(x - w / 2, y - h / 2, w, h, h * 0.24);
  ctx.fillStyle = COL.slot; ctx.fill();
  ctx.setLineDash([9, 7]);
  ctx.lineWidth = nasta ? 4 : 3;
  ctx.strokeStyle = nasta ? 'rgba(95,85,70,.55)' : COL.slotEdge;
  ctx.stroke();
  ctx.restore();
  if (nasta) {
    // en liten prick som visar var första brickan ska ligga
    ctx.setLineDash([]);
    el(x, y, Math.min(w, h) * 0.10 + Math.sin(G.t * 4) * 1.6, Math.min(w, h) * 0.10 + Math.sin(G.t * 4) * 1.6, 'rgba(95,85,70,.30)');
  }
}

/* ---------------- skärmar ---------------- */
function drawStars() {
  const n = RUNDOR, r = L.starR * 1.55, gap = r * 2.5;
  const x0 = W - 14 - r - (n - 1) * gap;
  const y = Math.max(16, H * 0.045);
  for (let i = 0; i < n; i++) {
    star(x0 + i * gap, y, r, i < G.stjarnor ? COL.star : 'rgba(255,255,255,.55)', i < G.stjarnor ? COL.starD : 'rgba(120,110,95,.30)');
  }
}

function drawKotten(x, feet, size, wave) {
  if (!window.KOTTEN) return;
  ctx.save();
  el(x, feet - size * 0.02, size * 0.26, size * 0.055, 'rgba(60,80,50,.20)');
  KOTTEN.drawAtFeet(ctx, x, feet, size, { wave: !!wave });
  ctx.restore();
}

function drawSpeaker(x, y, r, on) {
  el(x, y, r, r, on ? 'rgba(255,255,255,.95)' : 'rgba(255,255,255,.82)');
  ctx.strokeStyle = COL.woodD; ctx.lineWidth = Math.max(2, r * 0.09);
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  // högtalare
  const s = r * 0.5;
  ctx.fillStyle = COL.mintD;
  rr(x - s * 0.75, y - s * 0.42, s * 0.55, s * 0.84, s * 0.14); ctx.fill();
  tri([x - s * 0.25, y], [x + s * 0.12, y - s * 0.62], [x + s * 0.12, y + s * 0.62], COL.mintD);
  ctx.strokeStyle = COL.mintD; ctx.lineWidth = Math.max(2, r * 0.08); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(x + s * 0.06, y, s * 0.78, -0.9, 0.9); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + s * 0.06, y, s * 1.12, -0.95, 0.95); ctx.stroke();
}

function drawVidare(cx, cy, r, typ, tint) {
  const p = 1 + 0.035 * Math.sin(G.t * 6.2);
  el(cx, cy + r * 0.10, r * 1.02, r * 0.98, 'rgba(60,80,50,.16)');
  el(cx, cy, r * p, r * p, tint || COL.mint);
  el(cx, cy, r * p * 0.88, r * p * 0.88, 'rgba(255,255,255,.22)');
  ctx.fillStyle = '#fffaf3';
  if (typ === 'play') {
    tri([cx - r * 0.24, cy - r * 0.36], [cx - r * 0.24, cy + r * 0.36], [cx + r * 0.40, cy], '#fffaf3');
  } else {
    // cirkelpil
    ctx.strokeStyle = '#fffaf3'; ctx.lineWidth = r * 0.16; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.42, 0.6, Math.PI * 2 - 0.35); ctx.stroke();
    const a = Math.PI * 2 - 0.5;
    tri([cx + Math.cos(a) * r * 0.42, cy + Math.sin(a) * r * 0.42 - r * 0.02],
      [cx + Math.cos(a) * r * 0.10, cy + Math.sin(a) * r * 0.20 - r * 0.30],
      [cx + Math.cos(a) * r * 0.16, cy + Math.sin(a) * r * 0.52], '#fffaf3');
  }
  return { id: typ === 'play' ? 'start' : 'igen', x: cx, y: cy, r: r * p + 10 };
}

function drawIntro() {
  drawBg();
  const titleFs = clamp(Math.min(W * 0.075, H * 0.085), 24, 48);
  text('Bygg ordet', L.cx, L.portrait ? H * 0.085 : H * 0.095, titleFs, COL.ink, 'center');
  text('Dela ordet i två bitar', L.cx, (L.portrait ? H * 0.085 : H * 0.095) + titleFs * 0.95,
    clamp(titleFs * 0.34, 12, 18), COL.dim, 'center');

  // demo: solkort + två brickor
  const cw = L.portrait ? Math.min(W * 0.46, H * 0.20) : Math.min(W * 0.22, H * 0.30);
  const ch = cw * 1.02;
  const cyy = L.portrait ? H * 0.33 : H * 0.40;
  rr(L.cx - cw / 2, cyy - ch / 2, cw, ch, cw * 0.10);
  ctx.fillStyle = COL.paper; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(150,113,70,.35)'; ctx.stroke();
  drawPic('sol', L.cx, cyy, cw * 0.62);

  const tw = cw * 0.40, th = tw * 0.60, tg = cw * 0.10;
  ['sol', 'en'].forEach((s, i) => {
    const x = L.cx + (i - 0.5) * (tw + tg), y = cyy + ch / 2 + th * 0.85;
    rr(x - tw / 2, y - th / 2, tw, th, th * 0.24);
    ctx.fillStyle = '#fff8ea'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = COL.woodD; ctx.stroke();
    text(s, x, y + 1, fitFont(s, th * 0.52, tw - 18, 12), COL.ink, 'center');
  });

  const r = clamp(Math.min(W, H) * (L.portrait ? 0.075 : 0.085), 34, 62);
  const by = L.portrait ? H * 0.755 : H * 0.80;
  G.hits.push(drawVidare(L.cx, by, r, 'play', COL.mint));
  text('Tryck för att börja', L.cx, by + r + clamp(H * 0.028, 12, 22), clamp(Math.min(W, H) * 0.026, 11, 17), COL.dim, 'center');

  drawKotten(L.kX, L.kFeet, L.kW, true);
}

function drawSpel() {
  drawBg();
  const r = rundaNu();

  // bildkort
  const cw = L.cardW, ch = L.cardH;
  rr(L.cx - cw / 2, L.cardY, cw, ch, cw * 0.09);
  ctx.fillStyle = COL.paper; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(150,113,70,.35)'; ctx.stroke();
  const pop = G.pop > -8 ? Math.max(0, 1 - G.pop * 3) : 0;
  drawPic(r.bild, L.cx, L.cardY + ch * 0.48, cw * 0.62 * (1 + pop * 0.10));
  G.hits.push({ id: 'spk', x: L.cx, y: L.cardY + ch / 2, w: cw, h: ch });

  // högtalare nere till höger på kortet
  const sr = clamp(cw * 0.10, 18, 34);
  drawSpeaker(L.cx + cw / 2 - sr * 1.5, L.cardY + ch - sr * 1.55, sr, false);
  G.hits.push({ id: 'spk', x: L.cx + cw / 2 - sr * 1.5, y: L.cardY + ch - sr * 1.55, r: sr * 1.55 });

  // rutor och brickor
  for (let i = 0; i < 2; i++) drawSlot(i);

  // bricklåda
  rr(L.trayX, L.trayY, L.trayW, L.trayH, Math.min(L.trayH * 0.22, 26));
  ctx.fillStyle = 'rgba(216,168,102,.30)'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(168,123,63,.45)'; ctx.stroke();

  G.tiles.forEach((t, i) => {
    if (t.placed) return;
    if (G.drag && G.drag.tile === t) return;
    drawTile(t, L.tileX(i), L.tileY, false);
    G.hits.push({ id: 'tile:' + i, x: L.tileX(i), y: L.tileY, w: L.tileW * 1.06, h: L.tileH * 1.10 });
  });
  // den dragna brickan överst
  if (G.drag) drawTile(G.drag.tile, G.drag.tile.x, G.drag.tile.y, true);

  drawKotten(L.kX, L.kFeet, L.kW, true);
  drawStars();
}

function drawFest() {
  drawBg();
  const n = G.byggda.length;
  const cols = L.portrait ? 2 : 3;
  const rows = Math.ceil(n / cols);
  const availW = W * (L.portrait ? 0.84 : 0.74);
  const cw = Math.min(availW / cols - 16, H * 0.24);
  const ch = cw * 1.04;
  const gapX = 16, gapY = L.portrait ? 18 : 16;
  const totalW = cols * cw + (cols - 1) * gapX;
  const totalH = rows * ch + (rows - 1) * gapY;
  const x0 = (L.portrait ? W * 0.5 : W * 0.56) - totalW / 2 + cw / 2;
  const y0 = Math.max(70, H * 0.5 - totalH / 2 + ch / 2);

  G.byggda.forEach((o, i) => {
    const c = i % cols, rr2 = Math.floor(i / cols);
    const x = x0 + c * (cw + gapX), y = y0 + rr2 * (ch + gapY);
    const bob = Math.sin(G.t * 2.4 + i) * 2.5;
    rr(x - cw / 2, y - ch / 2 + bob, cw, ch, cw * 0.10);
    ctx.fillStyle = COL.paper; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(150,113,70,.35)'; ctx.stroke();
    drawPic(o.bild, x, y - ch * 0.10 + bob, cw * 0.52);
    const fs = fitFont(o.ord, cw * 0.20, cw - 20, 11);
    text(o.ord, x, y + ch * 0.33 + bob, fs, COL.ink, 'center');
    G.hits.push({ id: 'ord:' + i, x: x, y: y, w: cw, h: ch });
  });

  const r = clamp(Math.min(W, H) * (L.portrait ? 0.070 : 0.080), 30, 56);
  const by = H - r - 26;
  G.hits.push(drawVidare(W * (L.portrait ? 0.5 : 0.86), by, r, 'igen', COL.coral));
  drawKotten(L.kX, L.kFeet, L.kW * (L.portrait ? 0.9 : 1), true);
}

/* ---------------- spel ---------------- */
function start() {
  G.rundor = shuffle(ORD).slice(0, RUNDOR);
  G.runda = 0; G.stjarnor = 0; G.byggda = []; G.screen = 'spel'; G.pop = -9;
  G.conf = []; G.dans = 0;
  utanFel = 0;
  report('round_start');
  nyRunda();
}

function nyRunda() {
  const r = rundaNu();
  G.slots = [null, null];
  G.next = 0; G.drag = null; G.fel = 0; G.hint = -9; G.until = 0;
  felIOrdet = false;
  const ratt = r.stav.map((s, i) => ({ text: s, i: i }));
  const andra = ALLA_STAV.filter(s => r.stav.indexOf(s) < 0);
  const lock = andra[Math.floor(Math.random() * andra.length)];
  const alla = shuffle(ratt.concat([{ text: lock, i: -1 }]));
  G.tiles = alla.map((t, i) => {
    const o = { text: t.text, i: t.i, placed: false, x: 0, y: 0, hx: 0, hy: 0, shake: -9 };
    o.hx = L.tileX(i); o.hy = L.tileY; o.x = o.hx; o.y = o.hy;
    return o;
  });
  // säg hela ordet först
  setTimeout(() => { if (G.screen === 'spel' && !G.drag) speak(kap(r.ord) + '. Bygg ordet!', true); }, 420);
}

function place(t) {
  const slot = G.next;
  t.placed = true;
  g_slots(slot, t);
  G.next++;
  G.hint = -9; G.fel = 0;
  SND.plats();
  G.pop = 0;
  if (G.next === 1) {
    setTimeout(() => { if (G.screen === 'spel' && G.next === 1) speak('Rätt!', true); }, 320);
  }
  if (G.next >= 2) {
    const r = rundaNu();
    G.stjarnor = Math.min(RUNDOR, G.stjarnor + 1);
    G.byggda.push(r);
    if (!felIOrdet) utanFel++;
    G.until = G.t + 2.5;
    SND.win();
    for (let i = 0; i < 18; i++) {
      G.conf.push({
        x: W * 0.5 + (Math.random() - 0.5) * W * 0.55, y: L.cardY + L.cardH * 0.6,
        vy: -70 - Math.random() * 130, vx: (Math.random() - 0.5) * 100,
        a: Math.random() * 6, va: (Math.random() - 0.5) * 8, s: 7 + Math.random() * 9,
        col: [COL.star, COL.mint, COL.coral, '#a97fb5'][Math.floor(Math.random() * 4)], liv: 1.8
      });
    }
    setTimeout(() => { if (G.screen === 'spel') speak(kap(r.ord), true); }, 430);
  }
}
function g_slots(i, t) { G.slots[i] = t; t.x = L.slotX(i); t.y = L.slotY + L.tileH / 2; }
function slots_left() { return 2 - G.next; }

function wrong(t) {
  G.fel++;
  felIOrdet = true;
  report('hint');
  t.shake = G.t;
  t.x = t.hx; t.y = t.hy;
  SND.fel();
  if (G.fel === 1) speak('Nästan. Prova igen.', true);
  if (G.fel >= 2) { G.hint = G.next; SND.hint(); }
}

function nasta() {
  if (G.runda < G.rundor.length - 1) {
    G.runda++;
    G.screen = 'spel';
    nyRunda();
  } else {
    G.screen = 'fest';
    G.dans = G.t;
    report('round_done', Math.round(100 * utanFel / G.rundor.length));
    SND.win();
    speak('Bra jobbat! Alla ord är byggda.', true);
    for (let i = 0; i < 30; i++) {
      G.conf.push({
        x: Math.random() * W, y: -20 - Math.random() * H * 0.4,
        vy: 60 + Math.random() * 90, vx: (Math.random() - 0.5) * 40,
        a: Math.random() * 6, va: (Math.random() - 0.5) * 6, s: 7 + Math.random() * 10,
        col: [COL.star, COL.mint, COL.coral, '#a97fb5'][Math.floor(Math.random() * 4)], liv: 7
      });
    }
  }
}

function update(dt) {
  G.t = (performance.now() - T0) / 1000;
  if (G.pop > -8) G.pop += dt;
  if (G.screen === 'spel' && G.until && G.t > G.until) { G.until = 0; nasta(); }
  for (const c of G.conf) {
    c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 260 * dt; c.a += c.va * dt; c.liv -= dt;
  }
  G.conf = G.conf.filter(c => c.liv > 0 && c.y < H + 40);
}

/* ---------------- pek ---------------- */
function hitAt(x, y) {
  for (let i = G.hits.length - 1; i >= 0; i--) {
    const h = G.hits[i];
    if (h.r != null) {
      if ((x - h.x) ** 2 + (y - h.y) ** 2 <= h.r * h.r) return h;
    } else if (Math.abs(x - h.x) <= h.w / 2 && Math.abs(y - h.y) <= h.h / 2) return h;
  }
  return null;
}

function slotAt(x, y) {
  for (let i = 0; i < 2; i++) {
    const cx = L.slotX(i), cy = L.slotY + L.tileH / 2;
    if (Math.abs(x - cx) <= L.tileW * 0.72 && Math.abs(y - cy) <= L.tileH * 0.95) return i;
  }
  return -1;
}

function onDown(x, y) {
  audio();
  const h = hitAt(x, y);
  if (!h) return;
  const id = String(h.id);
  if (id === 'start' || id === 'igen') { SND.tryck(); start(); return; }
  if (id === 'spk') { SND.tryck(); const r = rundaNu(); speak(kap(r.ord) + '. Bygg ordet!', true); return; }
  if (id.indexOf('ord:') === 0) {
    const o = G.byggda[+id.split(':')[1]];
    if (o) { SND.tryck(); G.free = +id.split(':')[1]; speak(kap(o.ord), true); }
    return;
  }
  if (id.indexOf('tile:') === 0) {
    const t = G.tiles[+id.split(':')[1]];
    if (!t || t.placed || G.until) return;
    G.drag = { tile: t, dx: x - t.x, dy: y - t.y, sx: x, sy: y, moved: false };
    t.hx = t.x; t.hy = t.y;
    if (G.hint === G.next && t.i === G.next) G.hint = -9;
    speak(t.text, true);
    SND.lyft();
  }
}

function onMove(x, y) {
  const d = G.drag;
  if (!d) return;
  d.tile.x = x - d.dx;
  d.tile.y = y - d.dy;
  if (Math.abs(x - d.sx) + Math.abs(y - d.sy) > 8) d.moved = true;
}

function onUp(x, y) {
  const d = G.drag;
  if (!d) return;
  G.drag = null;
  const t = d.tile;
  if (t.placed) return;
  const s = d.moved ? slotAt(x, y) : G.next;
  if (!d.moved) {
    // tryck utan drag: läggs på nästa lediga plats om det är rätt bricka
    if (t.i === G.next) place(t); else wrong(t);
    return;
  }
  if (s >= 0) {
    if (t.i === G.next) place(t); else wrong(t);
  } else {
    t.x = t.hx; t.y = t.hy; // släppt utanför rutorna: bara tillbaka, inget straff
  }
}

cv.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  try { cv.setPointerCapture(e.pointerId); } catch (err) {}
  const r = cv.getBoundingClientRect();
  onDown(e.clientX - r.left, e.clientY - r.top);
});
cv.addEventListener('pointermove', (e) => {
  if (!G.drag) return;
  e.preventDefault();
  const r = cv.getBoundingClientRect();
  onMove(e.clientX - r.left, e.clientY - r.top);
});
cv.addEventListener('pointerup', (e) => {
  const r = cv.getBoundingClientRect();
  onUp(e.clientX - r.left, e.clientY - r.top);
});
cv.addEventListener('pointercancel', (e) => {
  const r = cv.getBoundingClientRect();
  onUp(e.clientX - r.left, e.clientY - r.top);
});
cv.addEventListener('contextmenu', (e) => e.preventDefault());

/* ---------------- loop ---------------- */
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  try {
    update(dt);
    if (W !== window.innerWidth || H !== window.innerHeight) resize();
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    G.hits = [];
    if (G.screen === 'intro') drawIntro();
    else if (G.screen === 'spel') drawSpel();
    else drawFest();
    // konfetti över allt
    for (const c of G.conf) {
      ctx.save();
      ctx.translate(c.x, c.y); ctx.rotate(c.a);
      ctx.fillStyle = c.col;
      ctx.globalAlpha = Math.min(1, c.liv);
      ctx.fillRect(-c.s / 2, -c.s / 2, c.s, c.s * 0.6);
      ctx.restore();
    }
  } catch (e) {
    window.__errs.push(e.message);
  }
  requestAnimationFrame(frame);
}

/* ---------------- start ---------------- */
resize();
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 120));
T0 = performance.now();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
requestAnimationFrame(frame);

/* ---------------- testkrok ---------------- */
window.__bo = {
  state() {
    const r = G.screen === 'spel' ? rundaNu() : null;
    return {
      screen: G.screen, runda: G.runda, stjarnor: G.stjarnor, byggda: G.byggda.length,
      ord: r ? r.ord : null, stav: r ? r.stav : null, next: G.next, fel: G.fel, hint: G.hint,
      slots: G.slots.map(t => (t ? t.text : null)),
      tiles: G.tiles.map(t => ({ text: t.text, i: t.i, placed: t.placed })),
      hits: G.hits.length, errs: window.__errs.slice(), size: [W, H]
    };
  },
  start() { start(); return this.state(); },
  ruta() {
    // returnerar mittersta rätt bricka och dess plats, för riktiga pektester
    const r = rundaNu();
    const t = G.tiles.filter(x => x.i === G.next)[0];
    return { text: r.stav[G.next], x: t ? t.x : 0, y: t ? t.y : 0, slotX: L.slotX(G.next), slotY: L.slotY + L.tileH / 2 };
  },
  tileAt(text) { const i = G.tiles.findIndex(t => t.text === text && !t.placed); return i < 0 ? null : { x: G.tiles[i].x, y: G.tiles[i].y }; },
  layout() { return JSON.parse(JSON.stringify(L)); },
  skip() { G.until = G.t - 1; },
  tap(x, y) { onDown(x, y); onUp(x, y); return this.state(); }
};