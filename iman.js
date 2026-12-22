/* =========================================================
   🧲 Imán: pega un trazo a las orillas reales de la foto.
   · mapa(c)            fuerza de las orillas de una imagen
   · camino(m,a,b)      ruta de a → b siguiendo la orilla (lazo magnético)
   · iman(m,p,r)        punto de orilla más cercano al cursor
   · ajustar(m,pts,r)   corrige un contorno cerrado hecho a mano
   · contornos(c)       contornos cerrados de una máscara
   Todo en medidas de la imagen original.
   ========================================================= */
window.imanLib = (function () {
'use strict';
const MAX = 1600;
function mapa(src) {
  const iw = src.width, ih = src.height, s = Math.min(1, MAX / Math.max(iw, ih)), w = Math.max(3, Math.round(iw * s)), h = Math.max(3, Math.round(ih * s));
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true });
  x.filter = 'blur(0.8px)'; x.drawImage(src, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data, g = new Float32Array(w * h), L = new Float32Array(w * h), hist = new Uint32Array(1500);
  for (let k = 0; k < L.length; k++) L[k] = (d[k * 4] * .3 + d[k * 4 + 1] * .59 + d[k * 4 + 2] * .11) * d[k * 4 + 3] / 255;
  for (let y = 1; y < h - 1; y++) for (let X = 1; X < w - 1; X++) {
    const i = (y * w + X) * 4, u = i - w * 4, v = i + w * 4; let m = 0;
    for (let k = 0; k < 4; k++) { const gx = d[u + 4 + k] + 2 * d[i + 4 + k] + d[v + 4 + k] - d[u - 4 + k] - 2 * d[i - 4 + k] - d[v - 4 + k], gy = d[v - 4 + k] + 2 * d[v + k] + d[v + 4 + k] - d[u - 4 + k] - 2 * d[u + k] - d[u + 4 + k], q = gx * gx + gy * gy; if (q > m) m = q; }
    m = Math.sqrt(m); g[y * w + X] = m; hist[Math.min(1499, m | 0)]++;
  }
  let n = 0, p = 1499; const lim = w * h * .04; while (p > 60 && (n += hist[p]) < lim) p--;
  for (let i = 0; i < g.length; i++) g[i] = Math.min(1, g[i] / p);
  /* la orilla de la propia foto también cuenta como borde */
  for (let X = 0; X < w; X++) { g[X] = .85; g[(h - 1) * w + X] = .85; } for (let y = 0; y < h; y++) { g[y * w] = .85; g[y * w + w - 1] = .85; }
  return { w, h, iw, ih, s, g, L };
}
const aMapa = (m, p) => ({ x: Math.max(0, Math.min(m.w - 1, Math.floor(p.x * m.s))), y: Math.max(0, Math.min(m.h - 1, Math.floor(p.y * m.s))) });
const aFoto = (m, x, y) => ({ x: x <= 0 ? 0 : x >= m.w - 1 ? m.iw : (x + .5) / m.s, y: y <= 0 ? 0 : y >= m.h - 1 ? m.ih : (y + .5) / m.s });

function iman(m, p, r) {
  const c = aMapa(m, p), R = Math.max(1, Math.round(r * m.s)); let b = -1, bx = c.x, by = c.y;
  for (let y = Math.max(0, c.y - R); y <= Math.min(m.h - 1, c.y + R); y++) for (let x = Math.max(0, c.x - R); x <= Math.min(m.w - 1, c.x + R); x++) { const d = Math.hypot(x - c.x, y - c.y); if (d > R) continue; const v = m.g[y * m.w + x] - .35 * d / R; if (v > b) { b = v; bx = x; by = y; } }
  return b < .12 ? { x: p.x, y: p.y } : aFoto(m, bx, by);
}
/* Dijkstra con cubetas dentro de una ventana alrededor de los dos puntos */
function camino(m, A, B) {
  const a = aMapa(m, A), b = aMapa(m, B), mg = 14 + Math.round(Math.hypot(a.x - b.x, a.y - b.y) * .3);
  const x0 = Math.max(0, Math.min(a.x, b.x) - mg), y0 = Math.max(0, Math.min(a.y, b.y) - mg), x1 = Math.min(m.w - 1, Math.max(a.x, b.x) + mg), y1 = Math.min(m.h - 1, Math.max(a.y, b.y) + mg), w = x1 - x0 + 1, h = y1 - y0 + 1;
  if (w * h > 1.5e6) return [A, B];
  const D = new Int32Array(w * h).fill(1e9), P = new Int32Array(w * h).fill(-1), done = new Uint8Array(w * h), Q = 256, bk = Array.from({ length: Q }, () => []), st = (a.y - y0) * w + a.x - x0, en = (b.y - y0) * w + b.x - x0;
  D[st] = 0; bk[0].push(st); let left = 1, k = 0;
  while (left > 0) {
    const l = bk[k % Q]; if (!l.length) { k++; continue; }
    const i = l.pop(); left--; if (done[i] || D[i] !== k) continue; done[i] = 1; if (i === en) break;
    const X = i % w, Y = (i / w) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue; const nx = X + dx, ny = Y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue; const j = ny * w + nx; if (done[j]) continue;
      const e = 1 - m.g[(ny + y0) * m.w + nx + x0], c = Math.max(1, Math.round((3 + 90 * e * e) * (dx && dy ? 1.414 : 1))), v = k + c; if (v < D[j]) { D[j] = v; P[j] = i; bk[v % Q].push(j); left++; }
    }
  }
  const out = []; let i = en; while (i >= 0) { out.push(aFoto(m, i % w + x0, ((i / w) | 0) + y0)); if (i === st) break; i = P[i]; }
  return out.reverse();
}

/* contornos cerrados (también huecos) de una máscara, en medidas de la máscara */
function contornos(c, tope) {
  const s = Math.min(1, (tope || MAX) / Math.max(c.width, c.height)), w = Math.round(c.width * s), h = Math.round(c.height * s), t = document.createElement('canvas'); t.width = w; t.height = h; const x = t.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data, on = (X, Y) => X >= 0 && Y >= 0 && X < w && Y < h && d[(Y * w + X) * 4 + 3] > 127, V = w + 1, nx = new Map(), add = (p, q) => { const l = nx.get(p); if (l) l.push(q); else nx.set(p, [q]); };
  for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) if (on(X, Y)) { const a = Y * V + X; if (!on(X, Y - 1)) add(a, a + 1); if (!on(X + 1, Y)) add(a + 1, a + 1 + V); if (!on(X, Y + 1)) add(a + 1 + V, a + V); if (!on(X - 1, Y)) add(a + V, a); }
  const res = []; for (const [st, l] of nx) while (l.length) { const lp = []; let p = st; for (;;) { const q = nx.get(p); if (!q || !q.length) break; lp.push({ x: (p % V) / s, y: ((p / V) | 0) / s }); p = q.pop(); if (p === st) break; } if (lp.length > 3) res.push(lp); }
  return res;
}
function remuestrear(p, paso) {
  const n = p.length, L = [0]; for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; L.push(L[i] + Math.hypot(b.x - a.x, b.y - a.y)); }
  const N = Math.max(12, Math.round(L[n] / paso)), out = []; let i = 0; for (let k = 0; k < N; k++) { const t = L[n] * k / N; while (L[i + 1] < t) i++; const a = p[i], b = p[(i + 1) % n], u = (t - L[i]) / (L[i + 1] - L[i] || 1); out.push({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u }); } return out;
}
function suavizar(p, r) { const n = p.length; r = Math.min(r, (n / 6) | 0); if (r < 1) return p; let q = p; for (let v = 0; v < 2; v++) { const o = []; let sx = 0, sy = 0; for (let k = -r; k <= r; k++) { const a = q[(k + n) % n]; sx += a.x; sy += a.y; } for (let i = 0; i < n; i++) { o.push({ x: sx / (2 * r + 1), y: sy / (2 * r + 1) }); const a = q[(i - r + n) % n], b = q[(i + r + 1) % n]; sx += b.x - a.x; sy += b.y - a.y; } q = o; } return q; }

/* busca, a los dos lados del trazo, la línea continua que mejor sigue la orilla */
/* primera vuelta: encuentra la orilla; segunda: la recorre pareja, sin brincar entre líneas vecinas */
function ajustar(m, pts, r) { return pasada(m, pasada(m, pts, r, 4, .3, .1), Math.max(4 / m.s, r * .5), 9, .75, .04, true); }
function pasada(m, pts, r, sv, salto, lejos, lado) {
  const R = Math.max(3, Math.round(r * m.s)), base = suavizar(remuestrear(pts.map(p => ({ x: p.x * m.s, y: p.y * m.s })), 1.5), sv), n = base.length, M = 2 * R + 1; if (n < 16) return pts;
  const E = new Float32Array(n * M), nor = [], { w, h, g } = m;
  for (let i = 0; i < n; i++) {
    const a = base[(i - 4 + n) % n], b = base[(i + 4) % n], l = Math.hypot(b.x - a.x, b.y - a.y) || 1, N = { x: -(b.y - a.y) / l, y: (b.x - a.x) / l }; nor.push(N); let mx = 0; const o = i * M;
    for (let j = 0; j < M; j++) { let X = base[i].x + N.x * (j - R) - .5, Y = base[i].y + N.y * (j - R) - .5; if (X < -1.5 || Y < -1.5 || X > w + .5 || Y > h + .5) { E[o + j] = -1; continue; } X = Math.max(0, Math.min(w - 1.001, X)); Y = Math.max(0, Math.min(h - 1.001, Y)); const x = X | 0, y = Y | 0, u = X - x, v = Y - y, q = y * w + x, z = (g[q] * (1 - u) + g[q + 1] * u) * (1 - v) + (g[q + w] * (1 - u) + g[q + w + 1] * u) * v; E[o + j] = z; if (z > mx) mx = z; }
    const f = 1 / (.45 + .55 * mx); for (let j = 0; j < M; j++) E[o + j] = E[o + j] < 0 ? 3 : 1 - Math.min(1, E[o + j] * f) + lejos * Math.abs(j - R) / R;
  }
  if (lado) { /* de qué lado está lo claro: la mayoría de la zona manda, así no brinca al otro borde de una línea delgada */
    const luz = (i, o) => { const v = q => { const X = Math.max(0, Math.min(w - 1, Math.round(base[i].x + nor[i].x * q - .5))), Y = Math.max(0, Math.min(h - 1, Math.round(base[i].y + nor[i].y * q - .5))); return m.L[Y * w + X]; }; return v(o + 2) - v(o - 2); };
    const vt = new Float32Array(n), K = Math.min(120, (n / 7) | 0); for (let i = 0; i < n; i++) { let b = 0, B = 9; for (let j = Math.max(0, R - 5); j <= Math.min(M - 1, R + 5); j++) if (E[i * M + j] < B) { B = E[i * M + j]; b = j - R; } const s = luz(i, b); vt[i] = Math.abs(s) < 12 ? 0 : Math.sign(s); }
    let S = 0; for (let k = -K; k <= K; k++) S += vt[(k + n) % n];
    for (let i = 0; i < n; i++) { const c = S / (2 * K + 1); if (Math.abs(c) > .12) for (let j = 0; j < M; j++) { const s = luz(i, j - R); if (s * c < 0 && Math.abs(s) > 12) E[i * M + j] += .7; } S += vt[(i + K + 1) % n] - vt[(i - K + n) % n]; }
  }
  /* dos vueltas para que el final cierre con el principio */
  const T = 2 * n, from = new Int8Array(T * M); let C = E.slice(0, M), D = new Float32Array(M);
  for (let t = 1; t < T; t++) { const o = (t % n) * M; for (let j = 0; j < M; j++) { let b = 1e9, bk = 0; for (let k = -2; k <= 2; k++) { const q = j + k; if (q < 0 || q >= M) continue; const v = C[q] + Math.abs(k) * salto; if (v < b) { b = v; bk = k; } } D[j] = b + E[o + j]; from[t * M + j] = bk; } const z = C; C = D; D = z; }
  let j = 0; for (let q = 1; q < M; q++) if (C[q] < C[j]) j = q; const off = new Float32Array(n); for (let t = T - 1; t > 0; t--) { const i = t % n; if (t < n + (n >> 1) && t >= (n >> 1)) off[i] = j - R; j += from[t * M + j]; }
  return base.map((p, i) => { const v = (off[(i - 1 + n) % n] + 2 * off[i] + off[(i + 1) % n]) / 4, X = p.x + nor[i].x * v, Y = p.y + nor[i].y * v; return { x: X < 1.2 ? 0 : X > w - 1.2 ? m.iw : X / m.s, y: Y < 1.2 ? 0 : Y > h - 1.2 ? m.ih : Y / m.s }; });
}
return { mapa, iman, camino, contornos, ajustar };
})();
