/* =========================================================
   🔥 Títulos de alto impacto: composiciones completas (frase chica +
   palabra gigante + remate) con metal, relieve, listones, rayos y brochazos.
   Quedan como un solo grupo: se arrastra y se estira de una pieza.
   Doble clic (o abrir la galería con el título elegido) para cambiarlo.
   ========================================================= */
(function () {
'use strict';
if (typeof canvas === 'undefined' || !fabric.FancyText) return;
if (!EXTRA.includes('impacto')) EXTRA.push('impacto');
/* el relieve y el brillo se salen de la caja: con caché se cortaban */
const sc = fabric.Group.prototype.shouldCache;
fabric.Group.prototype.shouldCache = function () { if (this.impacto) { this.ownCaching = false; return false; } return sc.call(this); };

/* el degradado solo cubría la caja del texto: la tilde de la Ñ y los acentos altos quedaban sin color */
fabric.Text.prototype._applyPatternGradientTransformText = function (filler) {
  const w = this.width + this.strokeWidth, h = this.height + this.strokeWidth, m = Math.ceil(this.fontSize * .45), c = fabric.util.createCanvasElement();
  c.width = Math.ceil(w + m * 2); c.height = Math.ceil(h + m * 2); const x = c.getContext('2d');
  x.beginPath(); x.rect(0, 0, c.width, c.height); x.translate(m + w / 2, m + h / 2); x.fillStyle = filler.toLive(x); this._applyPatternGradientTransform(x, filler); x.fill();
  const p = x.createPattern(c, 'no-repeat'); p.setTransform(new DOMMatrix([1, 0, 0, 1, -m, -m])); return p;
};

const F = { anton: ['Anton', 400], archivo: ['Archivo Black', 400], bangers: ['Bangers', 400], bebas: ['Bebas Neue', 400], lobster: ['Lobster', 400], pacifico: ['Pacifico', 400], russo: ['Russo One', 400], mont: ['Montserrat', 900], popp: ['Poppins', 900], play: ['Playfair Display', 900], osw: ['Oswald', 700] };
const ORO = [[0, '#fffbe0'], [.3, '#ffe27a'], [.48, '#f5b51e'], [.53, '#a86200'], [.62, '#e8a51a'], [.8, '#ffeb9c'], [1, '#c98a10']];
const PLATA = [[0, '#ffffff'], [.35, '#dfe6ee'], [.5, '#ffffff'], [.54, '#7c8894'], [.7, '#c3ccd6'], [1, '#f6f9fc']];
const FUEGO = [[0, '#fffbd0'], [.35, '#ffe135'], [.62, '#ff8a00'], [1, '#e01b00']];
const ROJO = [[0, '#ff8a7a'], [.4, '#f0201a'], [1, '#a00008']];
const HIELO = [[0, '#ffffff'], [.45, '#d8f5ff'], [.55, '#7ccff5'], [1, '#eafaff']];
/* b: palabra grande · t: frase de arriba · p: remate de abajo
   cada una: f letra, g relleno, s contorno, o borde, k segundo borde, x relieve, d sombra, gl brillo, w ancho relativo */
const D = [
  { n: 'Oro imperial', deco: ['glow:#ffb300', 'chispas'], b: { f: 'anton', g: ORO, s: ['#5a2c00', .012], o: ['#2a1200', .035], k: ['#ffdf80', .05], x: ['#6b3500', .15], d: 1 }, t: { f: 'play', g: '#ffffff', d: 1, w: .5 }, p: { f: 'mont', g: '#ffe27a', d: 1, w: .6 }, lineas: '#ffdf80' },
  { n: 'Navidad de lujo', deco: ['glow:#d40018', 'chispas'], cruza: 1, b: { f: 'anton', g: ROJO, s: ['#ffe9a8', .018], o: ['#7a0006', .03], k: ['#ffd76a', .045], x: ['#4d0004', .15], d: 1 }, t: { f: 'lobster', g: ORO, o: ['#3d0500', .05], x: ['#3d0500', .06], d: 1, w: .55 }, p: { f: 'mont', g: '#ffffff', d: 1, w: .62 }, lineas: '#ffd76a' },
  { n: 'Explosión', rot: -5, deco: ['estallido:#ffd400:#e10600'], b: { f: 'bangers', g: '#ffffff', s: ['#111111', .02], o: ['#111111', .07], x: ['#111111', .13] }, t: { f: 'bangers', g: '#111111', w: .42 }, p: { f: 'bangers', g: '#ffffff', o: ['#111111', .08], w: .45 } },
  { n: 'Fuego', rot: -4, deco: ['glow:#ff4a00'], b: { f: 'bangers', g: FUEGO, s: ['#4a0a00', .015], o: ['#2b0500', .05], k: ['#ff7a00', .07], x: ['#7a1500', .15] }, t: { f: 'bangers', g: '#ffffff', o: ['#2b0500', .08], d: 1, w: .5 }, p: { f: 'bangers', g: '#ffe135', o: ['#2b0500', .08], w: .55 } },
  { n: 'Brochazo rojo', rot: -3, deco: ['brocha:#d40012'], b: { f: 'anton', g: '#ffffff', x: ['#5c0006', .06], d: 1 }, t: { f: 'pacifico', g: '#ffd84a', o: ['#1a0000', .05], d: 1, w: .5 }, p: { f: 'osw', g: '#ffffff', d: 1, w: .6 }, cruza: 1 },
  { n: 'Brochazo amarillo', rot: -3, deco: ['brocha:#ffcf00'], b: { f: 'anton', g: '#141414' }, t: { f: 'pacifico', g: '#ffffff', o: ['#141414', .07], d: 1, w: .5 }, p: { f: 'osw', g: '#ffffff', d: 1, w: .6 }, cruza: 1 },
  { n: 'Listón dorado', deco: ['glow:#ffb300'], b: { f: 'archivo', g: '#ffffff', o: ['#3b0d00', .04], x: ['#3b0d00', .12], d: 1 }, t: { f: 'lobster', g: ORO, o: ['#3b0d00', .05], d: 1, w: .5 }, p: { f: 'mont', g: '#3b0d00', w: .56, liston: ['#ffcf3a', '#b87900'] }, cruza: 1 },
  { n: 'Listón rojo', deco: [], b: { f: 'anton', g: ORO, o: ['#2a0a00', .045], x: ['#7a3500', .13], d: 1 }, t: { f: 'mont', g: '#ffffff', d: 1, w: .55 }, p: { f: 'mont', g: '#ffffff', w: .6, liston: ['#e01020', '#7a0009'] } },
  { n: 'Rayos', deco: ['rayos:#ffd84a'], b: { f: 'archivo', g: ROJO, s: ['#ffffff', .03], o: ['#ffffff', .05], k: ['#5c0006', .035], x: ['#5c0006', .12], d: 1 }, t: { f: 'mont', g: '#ffffff', o: ['#5c0006', .1], w: .5 }, p: { f: 'mont', g: '#ffe27a', o: ['#5c0006', .1], w: .55 } },
  { n: 'Cromo', deco: ['glow:#7fb8ff', 'chispas'], b: { f: 'russo', g: PLATA, s: ['#1a222b', .012], o: ['#0f151c', .035], k: ['#dbe6f2', .02], x: ['#27323e', .14], d: 1 }, t: { f: 'russo', g: '#ffffff', d: 1, w: .45 }, p: { f: 'russo', g: '#bfe0ff', d: 1, w: .55 }, lineas: '#dbe6f2' },
  { n: 'Neón bar', deco: ['glow:#ff1f9a'], cruza: 1, b: { f: 'bebas', g: '#fff0fa', s: ['#ff4db5', .012], gl: ['#ff1f9a', 95] }, t: { f: 'pacifico', g: '#eaffff', gl: ['#00d0ff', 95], w: .5 }, p: { f: 'bebas', g: '#fffbe0', gl: ['#ffc400', 90], w: .5 }, marco: '#ff1f9a' },
  { n: 'Neón ámbar', deco: ['glow:#ff9a00'], b: { f: 'bebas', g: '#fff6d8', s: ['#ffb52e', .012], gl: ['#ff9a00', 95] }, t: { f: 'pacifico', g: '#ffffff', gl: ['#ff3b1f', 95], w: .5 }, p: { f: 'bebas', g: '#ffffff', gl: ['#ff9a00', 80], w: .5 }, marco: '#ffb52e' },
  { n: 'Bloque negro', rot: -4, deco: [], b: { f: 'anton', g: '#111111', caja: '#ffd400' }, t: { f: 'anton', g: '#ffffff', caja: '#e10600', w: .5 }, p: { f: 'anton', g: '#ffd400', caja: '#111111', w: .6 }, izq: 1 },
  { n: 'Bloque rojo', deco: [], b: { f: 'anton', g: '#ffffff', caja: '#d40012' }, t: { f: 'mont', g: '#111111', caja: '#ffffff', w: .5 }, p: { f: 'mont', g: '#ffffff', caja: '#111111', w: .6 }, izq: 1 },
  { n: 'Taquería mexicana', rot: -4, deco: ['rayos:#ff9a2e'], b: { f: 'lobster', g: FUEGO, s: ['#5c0b00', .012], o: ['#ffffff', .035], k: ['#6e0c00', .045], x: ['#3d0500', .13], d: 1 }, t: { f: 'bangers', g: '#ffffff', o: ['#0d6b2e', .11], d: 1, w: .5 }, p: { f: 'bangers', g: '#ffffff', w: .5, liston: ['#0f8a3a', '#07491e'] } },
  { n: 'Hielo', deco: ['glow:#5fd0ff', 'chispas'], b: { f: 'archivo', g: HIELO, s: ['#0b4f7a', .014], o: ['#ffffff', .03], k: ['#0b4f7a', .035], x: ['#0a3d63', .13], d: 1 }, t: { f: 'pacifico', g: '#ffffff', o: ['#0b4f7a', .06], d: 1, w: .5 }, p: { f: 'mont', g: '#dff6ff', d: 1, w: .6 } },
  { n: 'Cine épico', deco: ['glow:#ff9d2e'], b: { f: 'bebas', g: [[0, '#ffffff'], [.5, '#ffe3b0'], [.55, '#c9782a'], [1, '#ffd08a']], s: ['#3a1a00', .01], x: ['#2a1200', .1], d: 1, gl: 0 }, t: { f: 'osw', g: '#ffe3b0', d: 1, w: .62, sp: 260 }, p: { f: 'osw', g: '#ffffff', d: 1, w: .7, sp: 200 }, lineas: '#ffbf6b' },
  { n: 'Verde fiesta', rot: -4, deco: ['estallido:#0f8a3a:#063d18'], b: { f: 'bangers', g: [[0, '#fffbd0'], [.5, '#ffe135'], [1, '#ffab00']], o: ['#0a2b12', .06], x: ['#0a2b12', .13] }, t: { f: 'bangers', g: '#ffffff', o: ['#0a2b12', .09], w: .42 }, p: { f: 'bangers', g: '#ffffff', o: ['#c40000', .12], w: .45 } }
];

const grad = g => typeof g === 'string' ? g : new fabric.Gradient({ type: 'linear', gradientUnits: 'percentage', coords: { x1: 0, y1: 0, x2: 0, y2: 1 }, colorStops: g.map(c => ({ offset: c[0], color: c[1] })) });
const rgba = (c, a) => { const k = new fabric.Color(c); k.setAlpha(a); return k.toRgba(); };
const mx = document.createElement('canvas').getContext('2d');
let seed = 1; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const path = (pts, o) => new fabric.Path('M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z', o);

function measure(text, d, w, maxFs) {
  const [ff, wt] = F[d.f], at = fs => { mx.font = `${wt} ${fs}px "${ff}"`; const m = mx.measureText(text), sp = (d.sp || 0) / 1000 * fs * text.length; return { w: m.width + sp, a: m.actualBoundingBoxAscent, b: m.actualBoundingBoxDescent }; };
  const fs = Math.max(8, Math.min(maxFs, 100 * w / Math.max(1, at(100).w))), m = at(fs); return { fs, w: m.w, a: m.a, b: m.b, h: m.a + m.b };
}
/* cy = centro visible de la letra */
function letters(text, d, m, cx, cy, out) {
  const [ff, wt] = F[d.f], fs = m.fs, base = cy + (m.a - m.b) / 2;
  const mk = o => { const t = new fabric.FancyText(text, Object.assign({ originX: 'center', originY: 'center', left: cx, width: m.w + fs * .3, fontSize: fs, fontFamily: ff, fontWeight: wt, textAlign: 'center', charSpacing: d.sp || 0, lineHeight: 1, name: text }, o)); t.set({ top: base - (.879 * fs - t.height / 2) }); return t; };
  const sw = d.s ? d.s[1] * fs : 0, ow = d.o ? d.o[1] * fs : 0;
  if (d.k) out.push(mk({ fill: d.k[0], outerColor: d.k[0], outerWidth: ow + sw / 2 + d.k[1] * fs, extrude: d.x ? d.x[1] * fs : 0, extrudeColor: d.x ? d.x[0] : '#000', dropShadow: !!d.d, name: 'Borde' }));
  out.push(mk({ fill: grad(d.g), stroke: d.s ? d.s[0] : null, strokeWidth: sw, outerColor: d.o ? d.o[0] : '#ffffff', outerWidth: ow, extrude: d.x && !d.k ? d.x[1] * fs : 0, extrudeColor: d.x ? d.x[0] : '#000000', dropShadow: !!d.d && !d.k, glow: d.gl ? d.gl[1] : 0, glowColor: d.gl ? d.gl[0] : '#00e5ff' }));
}
function deco(kind, box, out) {
  const [k, c1, c2] = kind.split(':'), cx = box.x + box.w / 2, cy = box.y + box.h / 2;
  if (k === 'glow') { const r = box.w * .56, sy = Math.max(.42, box.h / box.w * 1.15); out.push(new fabric.Circle({ originX: 'center', originY: 'center', left: cx, top: cy, radius: r, scaleY: sy, name: 'Resplandor', fill: new fabric.Gradient({ type: 'radial', coords: { x1: r, y1: r, r1: 0, x2: r, y2: r, r2: r }, colorStops: [{ offset: 0, color: rgba(c1, .55) }, { offset: .5, color: rgba(c1, .22) }, { offset: 1, color: rgba(c1, 0) }] }) })); }
  if (k === 'rayos') { const n = 18, R = box.w * .6; let d = ''; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = a + Math.PI / n; d += `M0 0L${(Math.cos(a) * R).toFixed(1)} ${(Math.sin(a) * R).toFixed(1)}L${(Math.cos(b) * R).toFixed(1)} ${(Math.sin(b) * R).toFixed(1)}Z`; } const p = new fabric.Path(d, { originX: 'center', originY: 'center', left: cx, top: cy, scaleY: .72, name: 'Rayos' }); const q = p.width / 2, v = p.height / 2; p.set('fill', new fabric.Gradient({ type: 'radial', coords: { x1: q, y1: v, r1: 0, x2: q, y2: v, r2: R }, colorStops: [{ offset: 0, color: rgba(c1, .9) }, { offset: .55, color: rgba(c1, .4) }, { offset: 1, color: rgba(c1, 0) }] })); out.push(p); }
  if (k === 'estallido') { for (const [c, z] of [[c2, 1.09], [c1, 1]]) { seed = 77; const n = 22, pts = []; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, e = (i % 2 ? .82 : 1.04 + rnd() * .16) * z; pts.push([cx + Math.cos(a) * box.w * .6 * e, cy + Math.sin(a) * box.h * .76 * e]); } out.push(path(pts, { fill: c, name: 'Estallido' })); } }
  if (k === 'brocha') { seed = 31; const x0 = box.x - box.w * .07, x1 = box.x + box.w * 1.07, y0 = box.y + box.h * .02, y1 = box.y + box.h * 1.04, n = 46, up = [], dn = [], L = [], R = []; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, bow = Math.sin(i / n * Math.PI) * box.h * .05; up.push([x, y0 - bow + (rnd() - .5) * box.h * .05]); dn.unshift([x, y1 - bow * .4 + (rnd() - .5) * box.h * .06]); } for (let i = 1; i < 11; i++) { R.push([x1 + (i % 2 ? rnd() * box.w * .07 : -rnd() * box.w * .035), y0 + (y1 - y0) * i / 11]); L.push([x0 - (i % 2 ? rnd() * box.w * .06 : -rnd() * box.w * .035), y1 - (y1 - y0) * i / 11]); } out.push(path(up.concat(R, dn, L), { fill: c1, name: 'Brochazo' })); for (let i = 0; i < 7; i++) { const w = box.w * (.1 + rnd() * .2), y = y0 + (y1 - y0) * (i < 4 ? -.06 - rnd() * .03 : 1.04 + rnd() * .04); out.push(new fabric.Rect({ left: x0 + (x1 - x0 - w) * rnd(), top: y, width: w, height: 3 + rnd() * 6, rx: 4, ry: 4, fill: c1, name: 'Trazo' })); } }
}
function sparkles(box, out) { [[.03, .12, 34], [.965, .2, 46], [.9, .97, 26], [.09, .9, 22], [.5, -.05, 20]].forEach(([fx, fy, r]) => { const x = box.x + box.w * fx, y = box.y + box.h * fy, pts = []; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, q = i % 2 ? r * .16 : r; pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } out.push(path(pts, { fill: '#fffbe6', name: 'Destello', shadow: new fabric.Shadow({ color: '#ffe9a0', blur: 18 }) })); }); }
function ribbon(c, w, h, cx, cy, out) {
  const e = h * .85, x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2, dy = h * .24;
  for (const s of [-1, 1]) { const a = s < 0 ? x0 : x1; out.push(path([[a - s * e * .55, y0 + dy], [a + s * e, y0 + dy], [a + s * e * .55, cy + dy], [a + s * e, y1 + dy], [a - s * e * .55, y1 + dy]], { fill: c[0], name: 'Listón' })); out.push(path([[a, y1], [a - s * e * .55, y1], [a - s * e * .55, y1 + dy]], { fill: c[1], name: 'Doblez' })); }
  out.push(new fabric.Rect({ left: x0, top: y0, width: w, height: h, fill: c[0], name: 'Listón', shadow: new fabric.Shadow({ color: 'rgba(0,0,0,.45)', blur: 14, offsetY: 5 }) }));
}
const script = f => f === 'lobster' || f === 'pacifico';
const cased = (s, f) => script(f) ? s.toLowerCase().replace(/(^|[\s¡¿])([a-záéíóúñü])/g, (m, a, b) => a + b.toUpperCase()) : s.toUpperCase();

function build(i, v) {
  const d = D[i], out = [], front = [], WW = 1000, big = v.b.split('\n').map(s => s.trim()).filter(Boolean);
  const rows = []; const add = (txt, st, role, w, mf) => { const t = cased(txt, st.f); rows.push({ t, st, role, m: measure(t, st, w, mf) }); };
  if (v.t) add(v.t, d.t, 't', WW * d.t.w, 170);
  big.forEach(x => add(x, d.b, 'b', WW * (d.b.caja ? .92 : 1), 430));
  if (v.p) add(v.p, d.p, 'p', WW * d.p.w, d.p.liston ? 62 : 84);
  let y = 0; const depth = d.b.x ? d.b.x[1] : 0;
  rows.forEach((r, k) => {
    const pad = r.st.caja ? r.m.fs * .16 : r.st.liston ? r.m.fs * .5 : 0; r.pad = pad;
    if (k) { const pr = rows[k - 1]; let g = 26 + pr.m.fs * ((pr.st.x ? pr.st.x[1] : 0) + (pr.st.o ? pr.st.o[1] : 0) + (pr.st.k ? pr.st.k[1] : 0)) + r.m.fs * ((r.st.o ? r.st.o[1] : 0) + (r.st.k ? r.st.k[1] : 0)); if (r.role === 'p' && d.deco.some(z => z.startsWith('brocha'))) g += pr.m.h * .2; if (r.st.caja) g = -4; if (d.cruza && pr.role === 't') g = -pr.m.h * (script(pr.st.f) ? .1 : .2); y += g; }
    r.y0 = y; r.cy = y + pad + r.m.h / 2; y += r.m.h + pad * 2; r.y1 = y;
  });
  const bw = Math.max(...rows.map(r => r.m.w + r.pad * 2)), bs = rows.filter(r => r.role === 'b'), bb = { x: -bw / 2, y: bs[0].y0, w: bw, h: bs[bs.length - 1].y1 - bs[0].y0 + depth * bs[0].m.fs };
  const all = { x: -bw / 2, y: 0, w: bw, h: y };
  d.deco.filter(k => k !== 'chispas').forEach(k => deco(k, k.startsWith('brocha') ? { x: bb.x, y: bb.y - bb.h * .1, w: bb.w, h: bb.h * 1.2 } : all, out));
  if (d.marco) { const q = 46; out.push(new fabric.Rect({ left: all.x - q, top: -q, width: all.w + q * 2, height: all.h + q * 2, rx: 40, ry: 40, fill: 'rgba(10,4,14,.35)', stroke: '#ffffff', strokeWidth: 6, name: 'Marco neón', shadow: new fabric.Shadow({ color: d.marco, blur: 38 }) })); }
  const paintRow = (r, k) => {
    const cx = d.izq ? -bw / 2 + r.m.w / 2 + r.pad : 0, o = r.role === 't' && d.cruza ? front : out;
    if (r.st.caja) o.push(new fabric.Rect({ left: cx - r.m.w / 2 - r.pad * 1.3, top: r.y0, width: r.m.w + r.pad * 2.6, height: r.y1 - r.y0, fill: r.st.caja, name: 'Caja' }));
    if (r.st.liston) ribbon(r.st.liston, r.m.w + r.m.fs * 1.5, r.y1 - r.y0, cx, r.cy, o);
    letters(r.t, r.st, r.m, cx, r.cy, o);
    if (d.lineas && r.role !== 'b' && r.m.w < bw * .8) for (const s of [-1, 1]) { const a = r.m.w / 2 + 28, len = bw / 2 - a; if (len > 30) o.push(new fabric.Rect({ left: s < 0 ? -bw / 2 : a, top: r.cy - 2, width: len, height: 4, name: 'Línea', fill: new fabric.Gradient({ type: 'linear', coords: { x1: 0, y1: 0, x2: len, y2: 0 }, colorStops: s < 0 ? [{ offset: 0, color: rgba(d.lineas, 0) }, { offset: 1, color: d.lineas }] : [{ offset: 0, color: d.lineas }, { offset: 1, color: rgba(d.lineas, 0) }] }) })); }
  };
  rows.forEach(paintRow); if (d.deco.includes('chispas')) sparkles(bb, front);
  const g = new fabric.Group(out.concat(front), { name: 'Título impacto: ' + d.n }); g.impacto = { i: d.n, t: v.t, b: v.b, p: v.p }; g.baseBox = all; if (d.rot) g.rotate(d.rot); return g;
}
const loadFonts = () => Promise.all(Object.values(F).map(([f, w]) => document.fonts.load(`${w} 60px "${f}"`).catch(() => {})));

/* ---- galería ---- */
const css = document.createElement('style');
css.textContent = `#dlgImp{width:min(980px,95vw);max-height:92vh}
#dlgImp .f{display:grid;grid-template-columns:1fr 1.3fr 1fr;gap:8px;margin:8px 0 10px}#dlgImp .f label{font-size:12px;margin:0}#dlgImp .f input{width:100%;box-sizing:border-box}
#imGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:9px}
#imGrid button{padding:4px;border:1px solid #ffffff22;border-radius:12px;background:radial-gradient(circle at 50% 60%,#4a2f1f,#160d09);display:flex;flex-direction:column;align-items:center}
#imGrid button:hover{border-color:var(--acc)}#imGrid img{width:100%;display:block}#imGrid small{font-size:11.5px;color:#fff}
@media(max-width:640px){#dlgImp .f{grid-template-columns:1fr}}`;
document.head.appendChild(css);
const dlg = document.createElement('dialog'); dlg.id = 'dlgImp';
dlg.innerHTML = `<div class="dh"><h2>🔥 Títulos de alto impacto</h2><button type="button" data-close>✕</button></div><div class="db">
<div class="f"><label>Frase de arriba (chica)<input type="text" id="imT" maxlength="40" placeholder="Feliz"></label><label>Palabra GIGANTE<input type="text" id="imB" maxlength="40" placeholder="NAVIDAD"></label><label>Remate de abajo (opcional)<input type="text" id="imP" maxlength="50" placeholder="Celebra con nosotros"></label></div>
<div class="muted" id="imNote" style="font-size:12px;margin-bottom:8px"></div><div id="imGrid"></div></div>`;
document.body.appendChild(dlg);
const q = s => dlg.querySelector(s); let run = 0, from = null;
q('[data-close]').onclick = () => dlg.close();
const vals = () => { const t = q('#imT').value.trim(), b = q('#imB').value.trim(), p = q('#imP').value.trim(); return b ? { t, b, p } : t || p ? { t: '', b: t || p, p: t ? p : '' } : { t: 'Feliz', b: 'NAVIDAD', p: 'Celebra con nosotros' }; };
/* reparte un texto normal: la palabra final (o la más larga) se vuelve la gigante */
function splitText(s) { const w = String(s || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean); if (w.length < 2) return { t: '', b: w[0] || '', p: '' }; if (w.length === 2) return { t: w[0], b: w[1], p: '' }; let k = 0; w.forEach((x, i) => { if (x.length > w[k].length) k = i; }); return { t: w.slice(0, k).join(' '), b: w[k], p: w.slice(k + 1).join(' ') }; }
async function draw() {
  const me = ++run, v = vals(); await loadFonts(); if (me !== run) return; q('#imGrid').innerHTML = '';
  for (let i = 0; i < D.length; i++) {
    const b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<img alt=""><small></small>'; b.querySelector('small').textContent = D[i].n;
    try { const c = new fabric.StaticCanvas(null, { width: 420, height: 270, enableRetinaScaling: false }), g = build(i, v), r = g.getBoundingRect(true, true), s = Math.min(392 / r.width, 246 / r.height); g.set({ originX: 'center', originY: 'center', left: 210, top: 133, scaleX: s, scaleY: s }); c.add(g); c.renderAll(); b.querySelector('img').src = c.toDataURL({ format: 'png' }); c.dispose(); } catch (e) { console.error('impacto', D[i].n, e); continue; }
    b.onclick = () => { dlg.close(); add(i, v).catch(alertErr); }; q('#imGrid').appendChild(b);
    if (i % 4 === 3) { await new Promise(z => setTimeout(z, 0)); if (me !== run) return; }
  }
}
async function add(i, v) {
  await loadFonts(); const g = build(i, v), old = from && canvas.getObjects().includes(from) ? from : null; from = null;
  let r = g.getBoundingRect(true, true); const s = Math.min(W * .92 / r.width, H * .36 / r.height); let cx = W / 2, cy = H * .04 + r.height * s / 2, at = null;
  if (old) { const c = old.getCenterPoint(); at = canvas.getObjects().indexOf(old); cx = Math.max(r.width * s / 2 + W * .02, Math.min(W - r.width * s / 2 - W * .02, c.x)); cy = Math.max(r.height * s / 2 + H * .015, Math.min(H - r.height * s / 2 - H * .015, c.y)); }
  g.set({ originX: 'center', originY: 'center', left: cx, top: cy, scaleX: s, scaleY: s }); const p = g.getPointByOrigin('left', 'top'); g.set({ originX: 'left', originY: 'top' }); g.setPositionByOrigin(p, 'left', 'top'); g.setCoords();
  canvas.discardActiveObject(); if (old) { canvas.remove(old); canvas.insertAt(g, at); } else canvas.add(g);
  canvas.setActiveObject(g); canvas.requestRenderAll(); histLabel = 'Título ' + D[i].n; pushHistory(); renderLayers(); renderProps();
  toast('🔥 Título listo. Arrástralo o jala una esquina. Doble clic para cambiar el texto.', 5000); return g;
}
let tm = 0; ['#imT', '#imB', '#imP'].forEach(s => q(s).oninput = () => { clearTimeout(tm); tm = setTimeout(draw, 350); });
function open() {
  const o = canvas.getActiveObject(); from = null; let v = null;
  if (o && o.impacto) { v = o.impacto; from = o; } else if (o && isText(o)) { v = splitText(o.text); from = o; }
  if (v) { q('#imT').value = v.t || ''; q('#imB').value = v.b || ''; q('#imP').value = v.p || ''; }
  q('#imNote').textContent = from ? 'Al elegir un estilo se reemplaza el título que tienes seleccionado. Con Ctrl+Z regresa.' : 'Escribe tu título y elige un estilo.';
  if (!dlg.open) dlg.showModal(); draw();
}
const btn = document.getElementById('tImpact'); if (btn) btn.onclick = open;
window.impacto = { open, add, build, count: D.length, names: D.map(d => d.n) };

/* ---- un clic mueve, doble clic escribe (antes, el segundo clic entraba a escribir y al arrastrar se marcaban letras) ---- */
const up = fabric.IText.prototype.mouseUpHandler;
fabric.IText.prototype.mouseUpHandler = function (e) { if (!this.isEditing) this.__lastSelected = false; return up.call(this, e); };
/* solo esquinas: los lados lo deformarían */
const corners = e => (e.selected || []).forEach(o => { if (o.impacto) o.setControlsVisibility({ ml: false, mr: false, mt: false, mb: false }); });
canvas.on('selection:created', corners); canvas.on('selection:updated', corners);
canvas.on('mouse:dblclick', e => {
  const o = e.target; if (!o || document.body.classList.contains('mob')) return;
  if (o.impacto) { canvas.setActiveObject(o); return open(); }
  if (isText(o) && !o.isEditing && !o.lockedLayer && o.editable !== false) { canvas.setActiveObject(o); o.enterEditing(); o.selectAll(); canvas.requestRenderAll(); }
});
})();
