/* Recorte gratis para teléfonos y tabletas.
   El recortador de la PC (224 MB) y el rápido (≈850 MB de memoria) hacen que Safari cierre la página.
   Aquí: un detector de personas + un modelo pequeño, en un trabajador que se cierra al terminar. */
window.recorteLigero = (() => {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const on = ios || /Android/.test(navigator.userAgent);
  const SIDE = 1024, FINE = 590000; /* píxeles: con esto el recorte fino pide menos memoria que el detector */
  const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const free = c => { c.width = c.height = 1; };

  function open(say) {
    const w = new Worker(new URL('recorte-worker.js', document.baseURI), { type: 'module' });
    let n = 0, dead = null; const wait = new Map(); const seq = cancelSeq;
    const kill = err => { if (dead) return; dead = err; clearInterval(t); w.terminate(); for (const p of wait.values()) p.no(err); wait.clear(); };
    const t = setInterval(() => { if (seq !== cancelSeq) kill(Object.assign(new Error('Cancelado'), { aborted: true })); }, 200);
    w.onmessage = e => { const d = e.data; if (d.say) return say(d.say); const p = wait.get(d.id); if (!p) return; wait.delete(d.id); d.error ? p.no(new Error(d.error)) : p.ok(d.ok); };
    w.onerror = e => { e.preventDefault(); kill(new Error('El recortador no pudo abrir. Revisa tu internet e intenta otra vez.')); };
    return { run: (job, data) => dead ? Promise.reject(dead) : new Promise((ok, no) => { const id = ++n; wait.set(id, { ok, no }); w.postMessage({ id, job, data }, [(data.f || data).buffer]); }), close: () => kill(new Error('cerrado')) };
  }
  function tensor(c, N, M, D) {
    const d = c.getContext('2d').getImageData(0, 0, N, N).data, f = new Float32Array(3 * N * N);
    for (let i = 0; i < N * N; i++) for (let k = 0; k < 3; k++) f[k * N * N + i] = (d[i * 4 + k] / 255 - M[k]) / D[k];
    return f;
  }
  const scaled = (src, w, h) => { const c = cnv(w, h), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height); return c; };
  function maskCanvas(m, w, h) { const c = cnv(w, h), x = c.getContext('2d'), d = x.createImageData(w, h); for (let i = 0; i < m.length; i++) d.data[i * 4 + 3] = m[i]; x.putImageData(d, 0, 0); return c; }
  function alphaOf(c) { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, a = new Uint8Array(c.width * c.height); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3]; return a; }

  /* busca cosas en un pedazo de la foto y regresa siluetas del tamaño de toda la foto */
  async function find(eng, img, r) {
    const N = 1024, k = Math.min(N / r.w, N / r.h), nw = r.w * k, nh = r.h * k, px = (N - nw) / 2, py = (N - nh) / 2;
    const t = cnv(N, N), x = t.getContext('2d'); x.fillStyle = 'rgb(114,114,114)'; x.fillRect(0, 0, N, N); x.imageSmoothingQuality = 'high'; x.drawImage(img, r.x, r.y, r.w, r.h, px, py, nw, nh);
    const f = tensor(t, N, [0, 0, 0], [1, 1, 1]); free(t);
    return (await eng.run('yolo', f)).map(o => ({
      cls: o.cls, sc: o.sc, box: [(o.box[0] - px) / k + r.x, (o.box[1] - py) / k + r.y, (o.box[2] - px) / k + r.x, (o.box[3] - py) / k + r.y],
      alpha() { const m = maskCanvas(o.mask, o.w, o.h), s = o.w / N, c = cnv(img.width, img.height), q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(m, px * s, py * s, nw * s, nh * s, r.x, r.y, r.w, r.h); const a = alphaOf(c); free(c); free(m); return a; }
    }));
  }
  const overlap = (a, b) => { const x = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])), y = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])), I = x * y; return I / ((a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - I); };
  const area = a => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] > 127) n++; return n / a.length; };
  async function salient(eng, img) {
    const t = scaled(img, 320, 320), f = tensor(t, 320, [.485, .456, .406], [.229, .224, .225]); free(t);
    const m = maskCanvas(await eng.run('sal', f), 320, 320), c = scaled(m, img.width, img.height), a = alphaOf(c); free(m); free(c); return a;
  }

  /* promedio en ventana cuadrada, O(n) */
  function box(s, w, h, r) {
    const t = new Float32Array(s.length), o = new Float32Array(s.length);
    for (let y = 0; y < h; y++) { let v = 0; const q = y * w; for (let x = -r; x < w; x++) { if (x + r < w) v += s[q + x + r]; if (x - r - 1 >= 0) v -= s[q + x - r - 1]; if (x >= 0) t[q + x] = v / (Math.min(w - 1, x + r) - Math.max(0, x - r) + 1); } }
    for (let x = 0; x < w; x++) { let v = 0; for (let y = -r; y < h; y++) { if (y + r < h) v += t[(y + r) * w + x]; if (y - r - 1 >= 0) v -= t[(y - r - 1) * w + x]; if (y >= 0) o[y * w + x] = v / (Math.min(h - 1, y + r) - Math.max(0, y - r) + 1); } }
    return o;
  }
  /* pega la orilla de la silueta a la orilla real de la foto (filtro guiado); adentro y afuera quedan sólidos */
  function snap(img, a, heads) {
    const w = img.width, h = img.height, n = w * h, d = img.getContext('2d').getImageData(0, 0, w, h).data;
    const p = new Float32Array(n), hard = new Float32Array(n), r = Math.max(2, Math.round(Math.max(w, h) / 200)), band = r;
    for (let i = 0; i < n; i++) { p[i] = a[i] / 255; hard[i] = a[i] > 127 ? 1 : 0; }
    const near = box(hard, w, h, band), mp = box(p, w, h, r), num = new Float32Array(n), out = new Uint8Array(n);
    const sumA = [], mean = [];
    let den = null;
    for (let k = 0; k < 3; k++) {
      const I = new Float32Array(n); for (let i = 0; i < n; i++) I[i] = d[i * 4 + k] / 255;
      const m = box(I, w, h, r), t = new Float32Array(n); for (let i = 0; i < n; i++) t[i] = I[i] * p[i]; const c = box(t, w, h, r);
      for (let i = 0; i < n; i++) t[i] = I[i] * I[i]; const v = box(t, w, h, r);
      if (!den) den = new Float32Array(n).fill(2e-3);
      for (let i = 0; i < n; i++) { c[i] -= m[i] * mp[i]; den[i] += v[i] - m[i] * m[i]; }
      sumA.push(c); mean.push(m);
    }
    const b = new Float32Array(mp);
    for (let k = 0; k < 3; k++) { const c = sumA[k], m = mean[k]; for (let i = 0; i < n; i++) { c[i] /= den[i]; b[i] -= c[i] * m[i]; } const s = box(c, w, h, r); for (let i = 0; i < n; i++) num[i] += s[i] * d[i * 4 + k] / 255; }
    const mb = box(b, w, h, r);
    for (let i = 0; i < n; i++) {
      if (near[i] >= .999) { out[i] = 255; continue; } if (near[i] <= .001) continue;
      const q = num[i] + mb[i], x = i % w, y = (i - x) / w, hair = heads.some(b => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]);
      /* en la cabeza manda la foto (pelo); en ropa y zapatos manda la silueta, para no llevarse hilitos del piso */
      let v = hair ? (q - .2) / .6 : (q * .3 + p[i] * .7 - .36) / .36; v = v < 0 ? 0 : v > 1 ? 1 : v; out[i] = Math.round(v * v * (3 - 2 * v) * 255);
    }
    return out;
  }

  /* silueta fina de personas en una zona; la silueta del detector dice a quién quitar y a quién dejar */
  async function fine(eng, img, a, r, rough) {
    const w = img.width, h = img.height, k = Math.min(1.6, Math.sqrt(FINE / (r.w * r.h))), nw = Math.max(64, Math.round(r.w * k / 32) * 32), nh = Math.max(64, Math.round(r.h * k / 32) * 32);
    const t = cnv(nw, nh), x = t.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, r.x, r.y, r.w, r.h, 0, 0, nw, nh);
    const d = x.getImageData(0, 0, nw, nh).data, n = nw * nh, f = new Float32Array(3 * n); free(t);
    for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) f[c * n + i] = d[i * 4 + c] / 127.5 - 1;
    const m = maskCanvas(await eng.run('fino', { f, w: nw, h: nh }), nw, nh), c = cnv(w, h), q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(m, r.x, r.y, r.w, r.h); const v = alphaOf(c); free(m); free(c);
    /* cerca = la silueta crecida: fuera de ahí no hay nadie. Donde al modelo fino le falta un pedazo de la persona, entra el detector. */
    const R = Math.max(4, Math.round(Math.max(r.w, r.h) / 28)), E = 3, n1 = a.length, s = new Float32Array(n1), lost = new Float32Array(n1);
    for (let i = 0; i < n1; i++) s[i] = a[i] > 127 ? 1 : 0;
    const near = box(s, w, h, R), core = box(s, w, h, E); let both = 0, on = 0;
    for (let i = 0; i < n1; i++) { if (s[i]) { on++; if (v[i] > 127) both++; } lost[i] = core[i] > .999 && v[i] < 150 ? 1 : 0; }
    if (!on || both / on < .6) return null; /* no se parece a lo que vio el detector */
    const hole = box(box(lost, w, h, 2).map(x => x > .9 ? 1 : 0), w, h, 7), old = rough(), out = new Uint8Array(n1); /* solo huecos gruesos, no orillas */
    const blend = box(hole.map(x => x > 0 ? 1 : 0), w, h, 3);
    for (let i = 0; i < n1; i++) { const g = Math.min(1, near[i] / .04), t = blend[i]; out[i] = v[i] * g * (1 - t) + Math.max(v[i] * g, old[i]) * t; }
    /* huecos encerrados dentro de la persona (camisa blanca, etc.): si el detector dice que ahí hay cuerpo, se rellenan */
    const seen = new Uint8Array(n1), st = [];
    for (let i0 = 0; i0 < n1; i0++) {
      if (seen[i0] || out[i0] > 200) continue;
      let edge = false, body = 0; const zone = []; seen[i0] = 1; st.push(i0);
      while (st.length) { const i = st.pop(), x = i % w; zone.push(i); if (a[i] > 127) body++; if (x === 0 || x === w - 1 || i < w || i >= n1 - w) edge = true; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n1 && !seen[j] && out[j] <= 200) { seen[j] = 1; st.push(j); } }
      if (!edge && body > zone.length * .6) for (const i of zone) out[i] = 255;
    }
    return out;
  }

  /* modo: 'personas' foto completa · 'caja' zona encerrada · 'objeto' lo principal de la foto (platillos, productos) */
  async function alpha(src, modo = 'personas') {
    const W = src.width, H = src.height, k = Math.min(1, SIDE / Math.max(W, H)), img = scaled(src, W * k, H * k), w = img.width, h = img.height;
    const say = m => { const b = document.getElementById('busyMsg'); if (b) b.textContent = m; };
    say('Abriendo el recortador ligero…');
    let eng = open(say); let a = null, heads = [], ready = false;
    try {
      const sal = modo === 'personas' ? null : await salient(eng, img);
      say('Buscando qué recortar…');
      const all = await find(eng, img, { x: 0, y: 0, w, h });
      let ppl = all.filter(o => o.cls === 0).map(o => { const m = o.alpha(); return { o, m, s: area(m) }; }).sort((x, y) => y.s - x.s);
      ppl = ppl.filter(q => q.s > ppl[0].s * .02);
      if (ppl.length) {
        const u = new Uint8Array(w * h); for (const q of ppl) for (let i = 0; i < u.length; i++) if (q.m[i] > u[i]) u[i] = q.m[i];
        const s = area(u); let use = modo === 'personas' ? s > .015 : s > .12;
        if (sal) { let both = 0, on = 0; for (let i = 0; i < u.length; i++) if (sal[i] > 127) { on++; if (u[i] > 127) both++; } use = use && (!on || both > on * .5); }
        if (use) {
          a = u;
          /* segunda mirada, más de cerca, a las personas que salen chicas */
          for (const q of ppl.slice(0, 3)) {
            const [x0, y0, x1, y1] = q.o.box, m = Math.max(x1 - x0, y1 - y0) * .18, r = { x: Math.max(0, x0 - m), y: Math.max(0, y0 - m) }; r.w = Math.min(w, x1 + m) - r.x; r.h = Math.min(h, y1 + m) - r.y;
            if (Math.max(r.w, r.h) > Math.max(w, h) * .8 || r.w < 24 || r.h < 24) continue;
            say('Afinando a cada persona…');
            const same = (await find(eng, img, r)).filter(o => o.cls === 0).map(o => ({ o, v: overlap(o.box, q.o.box) })).sort((x, y) => y.v - x.v)[0];
            if (same && same.v > .7) q.m = same.o.alpha();
          }
          heads = ppl.map(({ o: { box: [x0, y0, x1, y1] } }) => [x0 - 12, y0 - (y1 - y0) * .16, x1 + 12, y0 + Math.min((y1 - y0) * .3, (x1 - x0) * .6)]);
          a.fill(0); for (const q of ppl) for (let i = 0; i < a.length; i++) if (q.m[i] > a[i]) a[i] = q.m[i];
          let x0 = w, y0 = h, x1 = 0, y1 = 0; for (const q of ppl) { const b = q.o.box; x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]); }
          const g = Math.max(x1 - x0, y1 - y0) * .3, r = { x: Math.max(0, Math.floor(x0 - g)), y: Math.max(0, Math.floor(y0 - g)) }; r.w = Math.min(w, Math.ceil(x1 + g)) - r.x; r.h = Math.min(h, Math.ceil(y1 + g)) - r.y;
          eng.close(); eng = open(say); /* trabajador nuevo: el detector devuelve toda su memoria */
          say('Recortando pelo y orillas…');
          if (Math.max(r.w, r.h) > Math.max(w, h) * .6) Object.assign(r, { x: 0, y: 0, w, h }); /* con aire alrededor acierta más */
          const best = await fine(eng, img, a, r, () => snap(img, a, heads)); if (best) { a = best; ready = true; }
        }
      }
      if (!a) {
        a = sal || await salient(eng, img);
        if (area(a) < .005) { const o = all.map(o => { const m = o.alpha(); return { m, s: area(m) }; }).sort((x, y) => y.s - x.s)[0]; if (o) a = o.m; }
      }
    } finally { eng.close(); }
    say('Afinando bordes…'); await new Promise(r => setTimeout(r, 20));
    const m = maskCanvas(ready ? a : snap(img, a, heads), w, h), big = scaled(m, W, H); free(m); free(img);
    return big;
  }
  /* píxeles con la transparencia, como los demás recortadores */
  async function matte(src, modo) { const c = await alpha(src, modo), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; free(c); return d; }
  async function blob(b) {
    const u = URL.createObjectURL(b); let im; try { im = await loadImg(u); } finally { URL.revokeObjectURL(u); }
    const k = Math.min(1, 2400 / Math.max(im.naturalWidth, im.naturalHeight)), c = scaled(im, im.naturalWidth * k, im.naturalHeight * k), m = await alpha(c, 'objeto');
    const x = c.getContext('2d'); x.globalCompositeOperation = 'destination-in'; x.drawImage(m, 0, 0); free(m); const out = await canvasToBlob(c); free(c); return out;
  }
  if (on) {
    /* ya no se usa en el teléfono: libera hasta 224 MB que se habían descargado */
    if (self.caches) caches.open('dc-models-v1').then(async c => { for (const r of await c.keys()) if (r.url.includes('/models/birefnet/')) await c.delete(r); }).catch(() => {});
    document.getElementById('cutEng').style.display = 'none';
  }
  return { on, matte, blob };
})();
