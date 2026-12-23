/* Recorte de personas PRECISO y GRATIS, todo en tu PC:
   1) YOLO11s-seg encuentra a CADA persona (también las de atrás).
   2) BiRefNet lite saca la orilla fina de cada persona por separado y de la foto completa.
   3) Se combinan: lo que YOLO dice que es persona se queda; muebles, mesas y pared se van. */
import * as ortNS from './vendor/ort/ort.webgpu.bundle.min.mjs';
const ort = ortNS.default || ortNS;
const BASE = new URL('./', import.meta.url).href;
ort.env.wasm.wasmPaths = BASE + 'vendor/ort/';
ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 2) : 1;

const MODELS = {
  yolo: { parts: ['models/yolo/yolo11s-seg.onnx'], label: 'detector de personas', mb: 41 },
  bir: { parts: ['models/birefnet/part0', 'models/birefnet/part1', 'models/birefnet/part2', 'models/birefnet/part3'], label: 'recortador preciso', mb: 224 },
};
const CACHE = 'dc-models-v1';

async function getBytes(key, onp) {
  const m = MODELS[key]; const bufs = []; let done = 0;
  let cache = null; if (location.hostname !== '127.0.0.1') { try { cache = await caches.open(CACHE); } catch (e) {} } /* en el programa de escritorio los modelos ya están en tu PC */
  for (const p of m.parts) {
    const url = BASE + p; let r = cache ? await cache.match(url) : null;
    if (!r) {
      /* si se corta la conexión, vuelve a intentar solo la parte que faltó */
      let chunks, got;
      for (let n = 1; ; n++) { try {
      const net = await fetch(url, { cache: 'no-store' });
      if (!net.ok) throw new Error('No pude descargar el ' + m.label + ' (' + net.status + ')');
      const rd = net.body.getReader(); chunks = []; got = 0;
      for (;;) { const { done: d, value } = await rd.read(); if (d) break; chunks.push(value); got += value.length; if (onp) onp(`Descargando ${m.label}… ${Math.round((done + got) / (m.mb * 1e6) * 100)}% (solo la primera vez)`); }
      break; } catch (e) { if (n >= 3) throw e; if (cancelFn && cancelFn()) throw new Error('Cancelado'); if (onp) onp('La conexión falló. Reintentando…'); await new Promise(r => setTimeout(r, 1500 * n)); } }
      const blob = new Blob(chunks); if (cache) { try { await cache.put(url, new Response(blob)); } catch (e) {} }
      bufs.push(new Uint8Array(await blob.arrayBuffer())); done += got; continue;
    }
    const b = new Uint8Array(await r.arrayBuffer()); bufs.push(b); done += b.length;
  }
  if (bufs.length === 1) return bufs[0];
  const all = new Uint8Array(bufs.reduce((a, b) => a + b.length, 0)); let o = 0; for (const b of bufs) { all.set(b, o); o += b.length; } return all;
}

export function _testModel(key, parts, mb) { MODELS[key].parts = parts; if (mb) MODELS[key].mb = mb; delete S[key]; }
let hasGPU = null, hasF16 = false, forceEP = null;
export function _testEP(ep) { forceEP = ep; }
async function gpuOK() { if (hasGPU !== null) return hasGPU; try { const a = navigator.gpu && await navigator.gpu.requestAdapter(); hasGPU = !!a; hasF16 = !!(a && a.features && a.features.has('shader-f16')); } catch (e) { hasGPU = false; } return hasGPU; }
const S = {};
async function session(key, onp) {
  if (S[key]) return S[key];
  const bytes = await getBytes(key, onp); if (onp) onp('Preparando el ' + MODELS[key].label + '…');
  const gpu = await gpuOK();
  /* en el programa de escritorio la tarjeta de video ya la usa el recortador grande: aquí solo procesador, para no saturarla (WebGPU + DirectML juntos trababan la PC) */
  const eps = forceEP ? [forceEP] : (gpu && !NATIVE) ? ['webgpu', 'wasm'] : ['wasm'];
  let last;
  for (const ep of eps) { try { const s = await ort.InferenceSession.create(bytes, { executionProviders: [ep], graphOptimizationLevel: 'all' }); s.__ep = ep; S[key] = s; return s; } catch (e) { last = e; console.warn('No cargó con', ep, e); } }
  throw last;
}
export async function engineInfo() { const g = await gpuOK(); return { gpu: g, f16: hasF16 }; }
export async function preciseAvailable() { return (NATIVE && !nativeOff) ? true : await gpuOK(); }

let cancelFn = null;
const tick = () => new Promise((r, j) => setTimeout(() => (cancelFn && cancelFn()) ? j(new Error('Cancelado')) : r(), 0)); /* deja respirar a la página para que no diga "no responde" */
/* ---------- utilidades de imagen ---------- */
function cnv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function alphaToCanvas(a, w, h) { const c = cnv(w, h); const x = c.getContext('2d'); const id = x.createImageData(w, h); for (let i = 0; i < w * h; i++) id.data[i * 4 + 3] = a[i]; x.putImageData(id, 0, 0); return c; }
function canvasAlpha(c) { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; const a = new Uint8Array(c.width * c.height); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3]; return a; }
function resizeAlpha(a, w, h, W, H, blurPx) { const c = cnv(W, H); const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; if (blurPx) x.filter = `blur(${blurPx}px)`; x.drawImage(alphaToCanvas(a, w, h), 0, 0, W, H); return canvasAlpha(c); }
/* máximo móvil (van Herk / Gil-Werman), O(n) */
function maxLine(src, dst, n, r, get, set) {
  const k = 2 * r + 1, g = new Uint8Array(n + k), hh = new Uint8Array(n + k);
  for (let i = 0; i < n + k; i++) { const v = i < n ? get(i) : 0; g[i] = (i % k === 0) ? v : Math.max(g[i - 1], v); }
  for (let i = n + k - 1; i >= 0; i--) { const v = i < n ? get(i) : 0; hh[i] = (i % k === k - 1 || i === n + k - 1) ? v : Math.max(hh[i + 1], v); }
  for (let i = 0; i < n; i++) { const a = i - r >= 0 ? hh[i - r] : 0; const b = g[Math.min(n + k - 1, i + r)]; set(i, Math.max(a, b)); }
}
function dilate(a, w, h, r) { if (r < 1) return a; const t = new Uint8Array(w * h), o = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) { const off = y * w; maxLine(a, t, w, r, i => a[off + i], (i, v) => { t[off + i] = v; }); }
  for (let x = 0; x < w; x++) maxLine(t, o, h, r, i => t[i * w + x], (i, v) => { o[i * w + x] = v; }); return o; }
function erode(a, w, h, r) { const inv = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) inv[i] = 255 - a[i]; const d = dilate(inv, w, h, r); for (let i = 0; i < d.length; i++) d[i] = 255 - d[i]; return d; }
function blurA(a, w, h, px) { if (px < 0.5) return a; const c = cnv(w, h); const x = c.getContext('2d'); x.filter = `blur(${px}px)`; x.drawImage(alphaToCanvas(a, w, h), 0, 0); return canvasAlpha(c); }

/* ---------- programa de escritorio: recortador GRANDE en la tarjeta de video ---------- */
const NATIVE = (typeof window !== 'undefined' && window.dcNative && window.dcNative.fineMatte) ? window.dcNative : null;
let nativeOff = false, nativeYoloOff = false, nativeFails = 0;
async function nativeFine(canvas, onp) {
  const N = 1024, w = canvas.width, h = canvas.height;
  const t = cnv(N, N); const tx = t.getContext('2d'); tx.imageSmoothingQuality = 'high'; tx.drawImage(canvas, 0, 0, N, N);
  const d = tx.getImageData(0, 0, N, N).data;
  if (onp) NATIVE.onProgress(onp);
  const a = await NATIVE.fineMatte(new Uint8Array(d.buffer, d.byteOffset, d.byteLength));
  return resizeAlpha(a instanceof Uint8Array ? a : new Uint8Array(a), N, N, w, h);
}
/* ---------- BiRefNet: orilla fina de una zona ---------- */
export async function fineMatte(canvas, onp) {
  if (NATIVE) {
    /* programa de escritorio: SOLO el recortador grande. Si falla, el error sube y la app usa el recortador rápido (ligero, sin tarjeta de video) */
    if (nativeOff) throw new Error('Recortador grande desactivado por errores');
    try { const a = await nativeFine(canvas, onp); nativeFails = 0; await new Promise(r => setTimeout(r, 15)); return a; }
    catch (e) { const m = String(e && e.message || e); try { NATIVE.log && NATIVE.log('Recortador grande falló: ' + m); } catch (_) {}
      if (/vac[ií]o/.test(m)) throw e; if (++nativeFails >= 2) nativeOff = true; throw e; }
  }
  const s = await session('bir', onp); const N = 1024; const w = canvas.width, h = canvas.height;
  const t = cnv(N, N); const tx = t.getContext('2d'); tx.imageSmoothingQuality = 'high'; tx.drawImage(canvas, 0, 0, N, N);
  const d = tx.getImageData(0, 0, N, N).data; const f = new Float32Array(3 * N * N); const M = [0.485, 0.456, 0.406], SD = [0.229, 0.224, 0.225];
  for (let i = 0; i < N * N; i++) for (let c = 0; c < 3; c++) f[c * N * N + i] = (d[i * 4 + c] / 255 - M[c]) / SD[c];
  const inName = s.inputNames[0]; const out = await s.run({ [inName]: new ort.Tensor('float32', f, [1, 3, N, N]) });
  const o = out[s.outputNames[0]]; const od = o.data; const a = new Uint8Array(N * N); let nan = 0, mn = Infinity, mx = -Infinity;
  for (let i = 0; i < N * N; i++) { let v = od[i]; if (v !== v) { nan++; v = -10; } if (v < mn) mn = v; if (v > mx) mx = v; a[i] = Math.round(255 / (1 + Math.exp(-v))); }
  if (o.dispose) o.dispose();
  if (nan > N * N * 0.01 || !(mx - mn > 2)) throw new Error('El recortador preciso dio un resultado vacío en esta tarjeta de video');
  return resizeAlpha(a, N, N, w, h);
}

/* ---------- YOLO11s-seg: cada persona con su silueta ---------- */
async function detectPeople(canvas, onp) {
  await tick(); const useNative = !!(NATIVE && NATIVE.yolo && !nativeYoloOff); const s = useNative ? null : await session('yolo', onp); await tick(); const N = 1024; const W = canvas.width, H = canvas.height;
  const r = Math.min(N / W, N / H); const nw = Math.round(W * r), nh = Math.round(H * r); const px = Math.floor((N - nw) / 2), py = Math.floor((N - nh) / 2);
  const t = cnv(N, N); const tx = t.getContext('2d'); tx.fillStyle = 'rgb(114,114,114)'; tx.fillRect(0, 0, N, N); tx.imageSmoothingQuality = 'high'; tx.drawImage(canvas, px, py, nw, nh);
  const d = tx.getImageData(0, 0, N, N).data; const f = new Float32Array(3 * N * N);
  for (let i = 0; i < N * N; i++) { f[i] = d[i * 4] / 255; f[N * N + i] = d[i * 4 + 1] / 255; f[2 * N * N + i] = d[i * 4 + 2] / 255; }
  let o0, o1;
  if (useNative) { try { if (onp) onp('Buscando a cada persona (tarjeta de video)…'); const r = await NATIVE.yolo(f); o0 = { dims: r.o0.dims, data: new Float32Array(r.o0.data.buffer || r.o0.data) }; o1 = { dims: r.o1.dims, data: new Float32Array(r.o1.data.buffer || r.o1.data) }; }
    catch (e) { console.warn('Detector en tarjeta de video no disponible, uso el del navegador:', e); try { NATIVE.log && NATIVE.log('Detector falló: ' + (e && e.message || e)); } catch (_) {} nativeYoloOff = true; return detectPeople(canvas, onp); } }
  else { const s2 = s; const out = await s2.run({ [s2.inputNames[0]]: new ort.Tensor('float32', f, [1, 3, N, N]) }); o0 = out[s2.outputNames[0]]; o1 = out[s2.outputNames[1]]; } const A = o0.dims[2], C = o0.dims[1]; const P = o0.data, PR = o1.data; const ph = o1.dims[2], pw = o1.dims[3];
  const mkCands = (cls, thr, max) => { const cand = [];
    for (const c of cls) for (let i = 0; i < A; i++) { const sc = P[(4 + c) * A + i]; if (sc < thr) continue; const cx = P[i], cy = P[A + i], bw = P[2 * A + i], bh = P[3 * A + i]; cand.push({ sc, x0: cx - bw / 2, y0: cy - bh / 2, x1: cx + bw / 2, y1: cy + bh / 2, i }); }
    cand.sort((a, b) => b.sc - a.sc); const keep = [];
    const iou = (a, b) => { const ix = Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)), iy = Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0)); const I = ix * iy; return I / ((a.x1 - a.x0) * (a.y1 - a.y0) + (b.x1 - b.x0) * (b.y1 - b.y0) - I); };
    for (const c of cand) { if (keep.every(k => iou(k, c) < 0.7)) keep.push(c); if (keep.length >= max) break; }
    return keep; };
  /* silueta de un objeto detectado, ya en coordenadas de la foto */
  const maskOf = k => {
    const coef = new Float32Array(32); for (let j = 0; j < 32; j++) coef[j] = P[(C - 32 + j) * A + k.i];
    const m = new Uint8Array(pw * ph); const sx = pw / N, sy = ph / N; const bx0 = Math.max(0, Math.floor(k.x0 * sx)), by0 = Math.max(0, Math.floor(k.y0 * sy)), bx1 = Math.min(pw, Math.ceil(k.x1 * sx)), by1 = Math.min(ph, Math.ceil(k.y1 * sy));
    for (let y = by0; y < by1; y++) for (let x = bx0; x < bx1; x++) { let v = 0; const p = y * pw + x; for (let j = 0; j < 32; j++) v += coef[j] * PR[j * pw * ph + p]; m[p] = Math.round(255 / (1 + Math.exp(-v))); }
    const mc = alphaToCanvas(m, pw, ph); const full = cnv(W, H); const fx = full.getContext('2d'); fx.imageSmoothingQuality = 'high';
    fx.drawImage(mc, px * sx, py * sy, nw * sx, nh * sy, 0, 0, W, H);
    const fa = canvasAlpha(full); for (let i = 0; i < fa.length; i++) fa[i] = fa[i] > 127 ? 255 : 0; return fa; };
  const people = mkCands([0], 0.25, 60).map(k => ({ sc: k.sc, box: [(k.x0 - px) / r, (k.y0 - py) / r, (k.x1 - px) / r, (k.y1 - py) / r], mask: maskOf(k) }));
  /* mesas, sillas, vasos y botellas: se usan para BORRAR lo que no es persona (clases COCO 39,40,41,56,57,58,59,60,62,63) */
  const neg = new Uint8Array(W * H);
  try { for (const k of [...mkCands([39, 40, 41, 57, 58, 59, 60, 62, 63], 0.3, 25), ...mkCands([56], 0.12, 25)]) { const fa = maskOf(k); for (let i = 0; i < fa.length; i++) if (fa[i]) neg[i] = 255; } } catch (e) { console.warn('muebles', e); }
  people.neg = neg;
  if (o0.dispose) o0.dispose(); if (o1.dispose) o1.dispose();
  return people;
}

/* quita manchitas sueltas (pedazos de mesa, papeles, patas de silla) */
function dropSpecks(a, w, h) {
  const k = Math.min(1, 512 / Math.max(w, h)); const sw = Math.max(1, Math.round(w * k)), sh = Math.max(1, Math.round(h * k)); const sm = resizeAlpha(a, w, h, sw, sh);
  const lab = new Int32Array(sw * sh).fill(-1); const sizes = []; const st = [];
  for (let i = 0; i < sw * sh; i++) { if (sm[i] < 128 || lab[i] >= 0) continue; const id = sizes.length; let n = 0; st.push(i); lab[i] = id;
    while (st.length) { const p = st.pop(); n++; const x = p % sw, y = (p / sw) | 0; for (const q of [x > 0 ? p - 1 : -1, x < sw - 1 ? p + 1 : -1, y > 0 ? p - sw : -1, y < sh - 1 ? p + sw : -1]) if (q >= 0 && lab[q] < 0 && sm[q] >= 128) { lab[q] = id; st.push(q); } }
    sizes.push(n); }
  const big = Math.max(...sizes, 0); const minA = Math.max(sw * sh * 0.0015, big * 0.004);
  const keep = new Uint8Array(sw * sh); for (let i = 0; i < sw * sh; i++) keep[i] = (lab[i] >= 0 && sizes[lab[i]] >= minA) ? 255 : 0;
  const kd = dilate(keep, sw, sh, 4); const K = resizeAlpha(kd, sw, sh, w, h);
  const o = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) o[i] = K[i] > 127 ? a[i] : 0; return o;
}

/* ---------- todo junto ---------- */
export async function peopleMatte(src, opts = {}) {
  const onp = opts.progress || (() => {}); const fine = opts.fine || (c => fineMatte(c, onp)); cancelFn = opts.cancelled || null;
  try { return await peopleMatteRun(src, opts, onp, fine); } finally { cancelFn = null; }
}
async function peopleMatteRun(src, opts, onp, fine) {
  const W0 = src.width, H0 = src.height; const k = Math.min(1, 2048 / Math.max(W0, H0)); const W = Math.round(W0 * k), H = Math.round(H0 * k);
  const img = cnv(W, H); img.getContext('2d').drawImage(src, 0, 0, W, H); const U = Math.max(W, H) / 1000;
  await tick(); onp('Buscando a cada persona…'); const people = await detectPeople(img, onp); await tick();
  onp('Recortando la foto completa…'); const g = await fine(img);
  if (!people.length) { return { alpha: W === W0 ? g : resizeAlpha(g, W, H, W0, H0), people: 0 }; }
  const out = new Uint8Array(W * H);
  /* trabajo de siluetas a media resolución (rápido) */
  const hk = 0.5, hw = Math.max(1, Math.round(W * hk)), hh = Math.max(1, Math.round(H * hk)); const hU = U * hk;
  const union = new Uint8Array(hw * hh);
  const lim = Math.min(people.length, opts.maxPeople || 99);
  for (let n = 0; n < lim; n++) {
    const p = people[n]; onp(`Recortando persona ${n + 1} de ${people.length}…`); await tick();
    const mh = resizeAlpha(p.mask, W, H, hw, hh); for (let i = 0; i < union.length; i++) if (mh[i] > union[i]) union[i] = mh[i];
    const gate = resizeAlpha(blurA(dilate(mh, hw, hh, Math.round(14 * hU)), hw, hh, 4 * hU), hw, hh, W, H);
    const core = resizeAlpha(erode(mh, hw, hh, Math.max(1, Math.round(10 * hU))), hw, hh, W, H);
    const inside = resizeAlpha(erode(mh, hw, hh, Math.max(1, Math.round(2 * hU))), hw, hh, W, H);
    let [x0, y0, x1, y1] = p.box; const pw = (x1 - x0) * 0.15, ph = (y1 - y0) * 0.08;
    const X0 = Math.max(0, Math.floor(x0 - pw)), Y0 = Math.max(0, Math.floor(y0 - ph)), X1 = Math.min(W, Math.ceil(x1 + pw)), Y1 = Math.min(H, Math.ceil(y1 + ph));
    const cw = X1 - X0, ch = Y1 - Y0; let f = null;
    if (cw > 16 && ch > 16) { const c = cnv(cw, ch); c.getContext('2d').drawImage(img, X0, Y0, cw, ch, 0, 0, cw, ch); try { f = await fine(c); } catch (e) { console.warn('persona', n, e); } }
    for (let y = Y0; y < Y1 && f; y++) for (let x = X0; x < X1; x++) { const i = y * W + x; const fv = f[(y - Y0) * cw + (x - X0)]; let v; if (inside[i] > 127) { const b = (fv - 25) * 255 / 90; v = b < 0 ? 0 : b > 255 ? 255 : Math.round(b); } else v = Math.round(fv * gate[i] / 255); v = Math.max(v, core[i]); if (v > out[i]) out[i] = v; }
    for (let i = 0; i < out.length && !f; i++) if (core[i] > out[i]) out[i] = core[i];
  }
  /* la foto completa ayuda donde el detector dejó huecos, solo cerca de las personas */
  const ug = resizeAlpha(blurA(dilate(union, hw, hh, Math.round(28 * hU)), hw, hh, 6 * hU), hw, hh, W, H);
  for (let i = 0; i < out.length; i++) { const v = Math.round(g[i] * ug[i] / 255); const m = Math.max(out[i], v); const c = (m - 51) * 255 / 153; out[i] = c < 0 ? 0 : c > 255 ? 255 : c; }
  /* borra mesas, sillas y vasos detectados que NO son parte de una persona */
  if (people.neg) { const uf = resizeAlpha(dilate(union, hw, hh, Math.max(1, Math.round(1 * hU))), hw, hh, W, H); const ng = people.neg; for (let i = 0; i < out.length; i++) if (ng[i] && uf[i] < 128) out[i] = 0; }
  let fin = dropSpecks(out, W, H);
  if (W !== W0) fin = resizeAlpha(fin, W, H, W0, H0);
  return { alpha: fin, people: people.length };
}
