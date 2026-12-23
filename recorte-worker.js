/* Trabajador del recorte ligero. Vive aparte para que, al cerrarlo, el teléfono recupere TODA la memoria que usó. */
import * as ortNS from './vendor/ort/ort.webgpu.bundle.min.mjs';
const ort = ortNS.default || ortNS;
const BASE = new URL('./', import.meta.url).href;
ort.env.wasm.wasmPaths = BASE + 'vendor/ort/';
ort.env.wasm.numThreads = 1;
const MODELS = {
  yolo: { url: 'models/yolo/yolo11s-seg.onnx', mb: 41, label: 'detector de personas' },
  fino: { url: 'models/modnet/modnet.onnx', mb: 26, label: 'recortador fino de personas' },
  sal: { url: 'models/u2netp/u2netp.onnx', mb: 4.6, label: 'recortador ligero' }
};
const say = m => postMessage({ say: m });
async function bytes(key) {
  const m = MODELS[key], url = BASE + m.url;
  let cache = null; try { cache = await caches.open('dc-models-v1'); } catch (e) {}
  const saved = cache && await cache.match(url); if (saved) return new Uint8Array(await saved.arrayBuffer());
  for (let n = 1; ; n++) {
    try {
      const r = await fetch(url); if (!r.ok) throw new Error('error ' + r.status);
      const rd = r.body.getReader(), parts = []; let got = 0;
      for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; say(`Descargando ${m.label}… ${Math.min(100, Math.round(got / (m.mb * 1e6) * 100))}% (solo la primera vez)`); }
      const total = +r.headers.get('content-length') || 0; if (total && !r.headers.get('content-encoding') && got < total) throw new Error('descarga incompleta');
      const blob = new Blob(parts); if (cache) try { await cache.put(url, new Response(blob)); } catch (e) {}
      return new Uint8Array(await blob.arrayBuffer());
    } catch (e) {
      if (n >= 3) throw new Error('No se pudo descargar el ' + m.label + '. Revisa tu internet e intenta otra vez.');
      say('La conexión falló. Reintentando…'); await new Promise(r => setTimeout(r, 1500 * n));
    }
  }
}
const S = {};
async function session(key) { return S[key] || (S[key] = await ort.InferenceSession.create(await bytes(key), { executionProviders: ['wasm'], graphOptimizationLevel: 'all', enableCpuMemArena: false })); }

/* quita pedazos sueltos que no son parte de la silueta */
function whole(m, w, h) {
  const lab = new Int32Array(m.length), size = [0], st = [];
  for (let i = 0; i < m.length; i++) {
    if (m[i] < 128 || lab[i]) continue; const id = size.length; let n = 0; lab[i] = id; st.push(i);
    while (st.length) { const p = st.pop(), x = p % w; n++; for (const q of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) if (q >= 0 && q < m.length && m[q] >= 128 && !lab[q]) { lab[q] = id; st.push(q); } }
    size.push(n);
  }
  const min = Math.max(...size) * .12, ok = new Uint8Array(m.length);
  for (let i = 0; i < m.length; i++) if (lab[i] && size[lab[i]] >= min) { const x = i % w; for (let dy = -w; dy <= w; dy += w) for (let dx = -1; dx <= 1; dx++) if (x + dx >= 0 && x + dx < w && i + dy + dx >= 0 && i + dy + dx < m.length) ok[i + dy + dx] = 1; }
  for (let i = 0; i < m.length; i++) if (!ok[i]) m[i] = 0;
  return m;
}
/* cada cosa encontrada: clase, seguridad, caja y silueta de 256×256 (sobre el cuadro de 1024) */
async function yolo(f) {
  const s = await session('yolo'), N = 1024;
  const out = await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', f, [1, 3, N, N]) });
  const o0 = out[s.outputNames[0]], o1 = out[s.outputNames[1]], A = o0.dims[2], C = o0.dims[1], P = o0.data, PR = o1.data, h = o1.dims[2], w = o1.dims[3];
  const cand = [];
  for (let i = 0; i < A; i++) {
    let c = 0, sc = 0; for (let k = 0; k < C - 36; k++) { const v = P[(4 + k) * A + i]; if (v > sc) { sc = v; c = k; } }
    if (sc < 0.3) continue;
    const cx = P[i], cy = P[A + i], bw = P[2 * A + i], bh = P[3 * A + i]; cand.push({ i, c, sc, b: [cx - bw / 2, cy - bh / 2, cx + bw / 2, cy + bh / 2] });
  }
  cand.sort((a, b) => b.sc - a.sc);
  const iou = (a, b) => { const x = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])), y = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])), I = x * y; return I / ((a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - I); };
  const keep = []; for (const c of cand) { if (keep.every(k => k.c !== c.c || iou(k.b, c.b) < 0.7)) keep.push(c); if (keep.length >= 24) break; }
  return keep.map(k => {
    const m = new Uint8Array(w * h), sx = w / N, sy = h / N, gx = (k.b[2] - k.b[0]) * .08, gy = (k.b[3] - k.b[1]) * .16; /* margen: la caja a veces corta el pelo o los pies */
    const x0 = Math.max(0, Math.floor((k.b[0] - gx) * sx)), y0 = Math.max(0, Math.floor((k.b[1] - gy) * sy)), x1 = Math.min(w, Math.ceil((k.b[2] + gx) * sx)), y1 = Math.min(h, Math.ceil((k.b[3] + gy) * sy));
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const p = y * w + x; let v = 0; for (let j = 0; j < 32; j++) v += P[(C - 32 + j) * A + k.i] * PR[j * w * h + p]; m[p] = Math.round(255 / (1 + Math.exp(-v))); }
    return { cls: k.c, sc: k.sc, box: k.b, mask: whole(m, w, h), w, h };
  });
}
async function sal(f) {
  const s = await session('sal'), N = 320;
  const o = (await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', f, [1, 3, N, N]) }))[s.outputNames[0]].data;
  let lo = Infinity, hi = -Infinity; for (let i = 0; i < N * N; i++) { if (o[i] < lo) lo = o[i]; if (o[i] > hi) hi = o[i]; }
  const m = new Uint8Array(N * N), k = 255 / Math.max(1e-6, hi - lo); for (let i = 0; i < m.length; i++) m[i] = (o[i] - lo) * k; return m;
}
/* orilla fina de personas (pelo, lentes, dedos). Antes suelta el detector para no juntar los dos en memoria. */
async function fino({ f, w, h }) {
  if (S.yolo) { await S.yolo.release(); delete S.yolo; }
  const s = await session('fino'), o = (await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', f, [1, 3, h, w]) }))[s.outputNames[0]].data;
  const m = new Uint8Array(w * h); for (let i = 0; i < m.length; i++) m[i] = Math.max(0, Math.min(1, o[i])) * 255; return m;
}
onmessage = async e => {
  const { id, job, data } = e.data;
  try { postMessage({ id, ok: job === 'yolo' ? await yolo(data) : job === 'fino' ? await fino(data) : await sal(data) }); }
  catch (err) { postMessage({ id, error: String(err && err.message || err) }); }
};
postMessage({ ready: true });
