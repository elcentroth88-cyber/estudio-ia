/* =========================================================
   Fondo "transparente" de mentira: a veces la IA DIBUJA los cuadritos
   (o deja un fondo liso) en vez de entregar transparencia real.
   Aquí se detecta mirando las orillas y se quita de verdad, también
   dentro de las letras (A, D, O…). Si no es un fondo falso, no toca nada.
   ========================================================= */
(function () {
'use strict';
const lumOf = (d, i) => (d[i] * 3 + d[i + 1] * 6 + d[i + 2]) / 10;
const satOf = (d, i) => Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]);

/* qué hay en la orilla: 'vacio' (ya es transparente), cuadritos, liso o null (foto normal) */
function detect(d, w, h) {
  const m = Math.max(2, Math.round(Math.min(w, h) * .015)), px = []; let clear = 0, n = 0;
  const step = Math.max(1, Math.round(Math.min(w, h) / 500));
  for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) { if (x >= m && x < w - m && y >= m && y < h - m) { x = Math.max(x, w - m - 1); continue; } const i = (y * w + x) * 4; n++; if (d[i + 3] < 40) clear++; else px.push(i); }
  if (clear > n * .6) return { k: 'vacio' };
  /* cuadritos: casi toda la orilla es gris/blanca y se junta en dos tonos */
  const neu = px.filter(i => satOf(d, i) <= 16);
  if (neu.length > px.length * .5) {/* las letras pueden tocar la orilla */
    const H = new Float64Array(256); neu.forEach(i => H[Math.round(lumOf(d, i))]++);
    const S = Array.from(H, (_, k) => { let s = 0; for (let j = -2; j <= 2; j++) s += H[k + j] || 0; return s; });
    let a = 0; S.forEach((v, k) => { if (v > S[a]) a = k; }); let b = -1; S.forEach((v, k) => { if (Math.abs(k - a) >= 6 && (b < 0 || v > S[b])) b = k; });
    if (b >= 0 && S[b] > neu.length * .15 && S[a] + S[b] > neu.length * .6) return { k: 'cuadros', lo: Math.min(a, b), hi: Math.max(a, b) };
  }
  /* liso: la gran mayoría del mismo color */
  const c = [0, 1, 2].map(q => { const v = px.map(i => d[i + q]).sort((x, y) => x - y); return v[v.length >> 1] || 0; });
  if (px.filter(i => Math.max(Math.abs(d[i] - c[0]), Math.abs(d[i + 1] - c[1]), Math.abs(d[i + 2] - c[2])) <= 10).length > px.length * .93) return { k: 'liso', c };
  return null;
}

/* quita el fondo en los datos (d); devuelve qué fondo era, o null si no lo tocó */
function strip(d, w, h, o) {
  o = o || {}; const f = detect(d, w, h); if (!f || f.k === 'vacio') return f; if (o.soloCuadros && f.k !== 'cuadros') return null;
  const N = w * h, ck = f.k === 'cuadros', cand = new Uint8Array(N), bg = new Uint8Array(N);
  for (let p = 0, i = 0; p < N; p++, i += 4) cand[p] = d[i + 3] < 40 || (ck ? satOf(d, i) <= 18 && lumOf(d, i) >= f.lo - 9 && lumOf(d, i) <= f.hi + 9 : Math.max(Math.abs(d[i] - f.c[0]), Math.abs(d[i + 1] - f.c[1]), Math.abs(d[i + 2] - f.c[2])) <= 16) ? 1 : 0;
  const q = new Int32Array(N); let t = 0, hd = 0; const push = p => { if (cand[p] && !bg[p]) { bg[p] = 1; q[t++] = p; } };
  for (let x = 0; x < w; x++) { push(x); push(N - w + x); } for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  const grow = () => { while (hd < t) { const p = q[hd++], x = p % w; if (x) push(p - 1); if (x < w - 1) push(p + 1); if (p >= w) push(p - w); if (p < N - w) push(p + w); } }; grow();
  if (t < N * .12) return null;
  /* huecos de las letras: solo si de verdad traen el mismo fondo, no un brillo blanco */
  const seen = new Uint8Array(N), min = Math.max(30, N * .00004);
  for (let s = 0; s < N; s++) { if (!cand[s] || bg[s] || seen[s]) continue; const st = t; q[t++] = s; seen[s] = 1; let e = st, a = 0, b = 0;
    while (e < t) { const p = q[e++], x = p % w, l = lumOf(d, p * 4); if (ck) { if (Math.abs(l - f.lo) <= 5) a++; else if (Math.abs(l - f.hi) <= 5) b++; } else a++; for (const n of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) if (n >= 0 && n < N && cand[n] && !bg[n] && !seen[n]) { seen[n] = 1; q[t++] = n; } }
    const z = t - st, ok = ck ? z >= min && a > z * .12 && b > z * .12 && a + b > z * .7 : z >= N * .0006; if (ok) for (let j = st; j < t; j++) bg[q[j]] = 1; t = st; }
  /* orilla suave y sombra: lo gris pegado al fondo pasa a negro semitransparente */
  const gris = ck || (Math.max(...f.c) - Math.min(...f.c) <= 12 && Math.min(...f.c) > 150), base = ck ? (f.lo + f.hi) / 2 : gris ? Math.min(...f.c) : 0, top = ck ? f.hi : base, R = o.sombra && gris ? Math.max(4, Math.round(w * .13)) : 2, dist = new Uint16Array(N), som = []; let cur = [];
  for (let p = 0; p < N; p++) if (bg[p]) { const x = p % w; if ((x && !bg[p - 1]) || (x < w - 1 && !bg[p + 1]) || (p >= w && !bg[p - w]) || (p < N - w && !bg[p + w])) cur.push(p); }
  for (let r = 1; r <= R && cur.length; r++) { const nx = []; for (const p of cur) { const x = p % w; for (const n of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) { if (n < 0 || n >= N || bg[n] || dist[n]) continue; const i = n * 4;
      if (gris) { if (satOf(d, i) > 26 || lumOf(d, i) > top + 9) { if (r === 1) { dist[n] = 1; d[i + 3] = Math.min(d[i + 3], 150); } continue; } dist[n] = r; som.push(n); nx.push(n); }
      else if (r === 1) { dist[n] = 1; const k = Math.max(Math.abs(d[i] - f.c[0]), Math.abs(d[i + 1] - f.c[1]), Math.abs(d[i + 2] - f.c[2])) / 255, al = Math.max(.15, Math.min(1, k * 1.6)); for (let z = 0; z < 3; z++) d[i + z] = Math.max(0, Math.min(255, (d[i + z] - f.c[z] * (1 - al)) / al)); d[i + 3] = Math.round(255 * al); } } } cur = nx; }
  if (gris) {
    /* huecos entre letras que quedaron completos en sombra */
    if (o.sombra) for (let s = 0; s < N; s++) { if (seen[s] === 2 || bg[s] || dist[s] || satOf(d, s * 4) > 26 || lumOf(d, s * 4) < base * .3) continue; q[0] = s; seen[s] = 2; let e = 0, z = 1, sum = 0;
      while (e < z) { const p = q[e++], x = p % w; sum += lumOf(d, p * 4); for (const n of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) if (n >= 0 && n < N && seen[n] !== 2 && !bg[n] && !dist[n] && satOf(d, n * 4) <= 26 && lumOf(d, n * 4) >= base * .3) { seen[n] = 2; q[z++] = n; } }
      if (z >= N * .00004 && sum / z < base * .985) for (let j = 0; j < z; j++) { dist[q[j]] = 1; som.push(q[j]); } }
    /* la sombra se empareja para que no se le vean los cuadritos */
    const W1 = w + 1, A = new Float64Array(W1 * (h + 1)), B = new Float64Array(W1 * (h + 1)), rr = ck ? Math.max(3, Math.round(w * .02)) : 1;
    for (let y = 0; y < h; y++) { let a = 0, b = 0; for (let x = 0; x < w; x++) { const p = y * w + x; if (bg[p] || dist[p]) { const l = bg[p] ? base : lumOf(d, p * 4); if (l > base * .4 && satOf(d, p * 4) <= 26) { a += l; b++; } } A[(y + 1) * W1 + x + 1] = A[y * W1 + x + 1] + a; B[(y + 1) * W1 + x + 1] = B[y * W1 + x + 1] + b; } }
    const out = new Uint8Array(som.length); som.forEach((p, j) => { let l = lumOf(d, p * 4); if (l > base * .5) { const x = p % w, y = (p / w) | 0, x0 = Math.max(0, x - rr), x1 = Math.min(w, x + rr + 1), y0 = Math.max(0, y - rr) * W1, y1 = Math.min(h, y + rr + 1) * W1, n = B[y1 + x1] - B[y0 + x1] - B[y1 + x0] + B[y0 + x0]; if (n > 0) l = (A[y1 + x1] - A[y0 + x1] - A[y1 + x0] + A[y0 + x0]) / n; } const al = Math.max(0, Math.min(1, 1 - l / base)); out[j] = al < .04 ? 0 : Math.round(255 * al); });
    som.forEach((p, j) => { const i = p * 4; d[i] = d[i + 1] = d[i + 2] = 0; d[i + 3] = out[j]; });
  }
  for (let p = 0; p < N; p++) if (bg[p]) d[p * 4 + 3] = 0;
  return f;
}
function stripCanvas(c, o) { const x = c.getContext('2d'), id = x.getImageData(0, 0, c.width, c.height), r = strip(id.data, c.width, c.height, o); if (r && r.k !== 'vacio') x.putImageData(id, 0, 0); return r; }
/* url → { url, fondo } ; fondo null = no se pudo reconocer y sigue teniendo fondo */
async function limpiaFondo(url, o) { const im = await loadImg(url), c = document.createElement('canvas'); c.width = im.naturalWidth || im.width; c.height = im.naturalHeight || im.height; c.getContext('2d').drawImage(im, 0, 0); const f = stripCanvas(c, o); return { url: f && f.k !== 'vacio' ? c.toDataURL('image/png') : url, fondo: f }; }
/* "transparente" escrito en los detalles hace que la IA pinte los cuadritos: se quita del pedido */
const sinTransp = s => String(s || '').replace(/\b(?:con\s+)?(?:el\s+)?fondo\s+transparente\b|\bsin\s+fondos?\b|\btransparentes?\b|\btransparencia\b|\b(?:en\s+)?png\b/gi, ' ').replace(/\s*,\s*(?=,|$)/g, '').replace(/\s{2,}/g, ' ').replace(/^[\s,.;]+|[\s,;]+$/g, '');
window.fondoFalso = { detect, strip, stripCanvas, limpiaFondo, sinTransp };
})();
