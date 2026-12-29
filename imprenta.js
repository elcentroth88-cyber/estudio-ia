/* =========================================================
   🖨 PDF para imprenta: textos, formas y botones salen como trazos (curvas), no como foto,
   así que no se pixelean a ningún tamaño ni piden tener la letra instalada.
   Las fotos van con toda su resolución. Lo que no se puede trazar (emojis, sombras
   difuminadas) va como imagen fina, solo en ese pedacito.

   Cómo funciona: Fabric dibuja sobre un «lienzo» falso (Plumilla) que anota cada trazo;
   con esas notas se escribe el PDF.
   ========================================================= */
(() => {
'use strict';
if (typeof canvas === 'undefined' || !window.fabric) return;
const PathReal = window.Path2D, aqui = document.currentScript.src;

/* ================= matrices y trazos ================= */
const por = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
const inversa = m => { const d = m[0] * m[3] - m[1] * m[2]; return Math.abs(d) < 1e-12 ? null : [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d, (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d]; };
const escalaDe = m => Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])) || 1e-6;
/* un trazo es una lista [letra, x, y, …] con M L C Q Z */
const mueve = (l, m) => l.map(c => { const r = [c[0]]; for (let i = 1; i < c.length; i += 2) r.push(m[0] * c[i] + m[2] * c[i + 1] + m[4], m[1] * c[i] + m[3] * c[i + 1] + m[5]); return r; });
function caja(l) { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const x of l) for (let i = 1; i < x.length; i += 2) { a = Math.min(a, x[i]); c = Math.max(c, x[i]); b = Math.min(b, x[i + 1]); d = Math.max(d, x[i + 1]); } return a <= c ? [a, b, c, d] : null; }
const une = (a, b) => !a ? b : !b ? a : [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
function arco(cx, cy, rx, ry, giro, a0, a1, contra, vacio) {
  const dos = Math.PI * 2; let s = a1 - a0;
  if (!contra) { if (s >= dos) s = dos; else { s %= dos; if (s < 0) s += dos; } } else if (s <= -dos) s = -dos; else { s %= dos; if (s > 0) s -= dos; }
  const n = Math.max(1, Math.ceil(Math.abs(s) / (Math.PI / 2) - 1e-9)), d = s / n, k = 4 / 3 * Math.tan(d / 4), co = Math.cos(giro), si = Math.sin(giro), m = [co * rx, si * rx, -si * ry, co * ry, cx, cy], l = [[vacio ? 'M' : 'L', Math.cos(a0), Math.sin(a0)]];
  if (s) for (let i = 0; i < n; i++) { const p = a0 + d * i, q = p + d; l.push(['C', Math.cos(p) - k * Math.sin(p), Math.sin(p) + k * Math.cos(p), Math.cos(q) + k * Math.sin(q), Math.sin(q) - k * Math.cos(q), Math.cos(q), Math.sin(q)]); }
  return mueve(l, m);
}
function rectR(x, y, w, h, r) {
  let q = (Array.isArray(r) ? r : [r == null ? 0 : r]).map(v => typeof v === 'object' ? v.x : +v || 0); q = q.length === 1 ? [q[0], q[0], q[0], q[0]] : q.length === 2 ? [q[0], q[1], q[0], q[1]] : q.length === 3 ? [q[0], q[1], q[2], q[1]] : q;
  if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; }
  const f = Math.min(1, w / (q[0] + q[1] || 1e-9), h / (q[1] + q[2] || 1e-9), w / (q[2] + q[3] || 1e-9), h / (q[3] + q[0] || 1e-9)), [a, b, c, d] = q.map(v => v * f), k = .5522847498;
  return [['M', x + a, y], ['L', x + w - b, y], ['C', x + w - b + b * k, y, x + w, y + b - b * k, x + w, y + b], ['L', x + w, y + h - c], ['C', x + w, y + h - c + c * k, x + w - c + c * k, y + h, x + w - c, y + h], ['L', x + d, y + h], ['C', x + d - d * k, y + h, x, y + h - d + d * k, x, y + h - d], ['L', x, y + a], ['C', x, y + a - a * k, x + a - a * k, y, x + a, y], ['Z']];
}
/* mismas órdenes para el lienzo y para Path2D: «pon» recibe trazos en coordenadas locales */
const ORDENES = {
  moveTo(p, x, y) { p.pon([['M', x, y]]); }, lineTo(p, x, y) { p.pon([[p.vacio() ? 'M' : 'L', x, y]]); }, closePath(p) { if (!p.vacio()) p.pon([['Z']]); },
  bezierCurveTo(p, a, b, c, d, x, y) { if (p.vacio()) p.pon([['M', a, b]]); p.pon([['C', a, b, c, d, x, y]]); }, quadraticCurveTo(p, a, b, x, y) { if (p.vacio()) p.pon([['M', a, b]]); p.pon([['Q', a, b, x, y]]); },
  arc(p, x, y, r, a, b, c) { p.pon(arco(x, y, r, r, 0, a, b, c, p.vacio())); }, ellipse(p, x, y, rx, ry, g, a, b, c) { p.pon(arco(x, y, rx, ry, g, a, b, c, p.vacio())); },
  rect(p, x, y, w, h) { p.pon([['M', x, y], ['L', x + w, y], ['L', x + w, y + h], ['L', x, y + h], ['Z']]); }, roundRect(p, x, y, w, h, r) { p.pon(rectR(x, y, w, h, r)); }
};
class PathNota extends PathReal {
  constructor(d) {
    super(d); this.l = [];
    if (typeof d === 'string') this.l = fabric.util.makePathSimpler(fabric.util.parsePath(d)).map(c => c[0] === 'z' ? ['Z'] : c.slice());
    else if (d) { if (!d.l) throw Error('trazo desconocido'); this.l = d.l.slice(); }
  }
  addPath(o, m) { super.addPath(o, m); if (!o.l) throw Error('trazo desconocido'); this.l.push(...(m ? mueve(o.l, [m.a, m.b, m.c, m.d, m.e, m.f]) : o.l)); }
}
for (const [k, f] of Object.entries(ORDENES)) PathNota.prototype[k] = function (...a) { if (PathReal.prototype[k]) PathReal.prototype[k].apply(this, a); f({ vacio: () => !this.l.length, pon: x => this.l.push(...x) }, ...a); };

/* ================= colores ================= */
const lapiz = (() => { const c = document.createElement('canvas'); c.width = c.height = 1; return c.getContext('2d'); })(), vistos = new Map();
/* [r, g, b, a] o null si el color no vale (el lienzo real lo ignora) */
function color(s) {
  s = String(s); if (vistos.has(s)) return vistos.get(s);
  const lee = base => { lapiz.fillStyle = base; lapiz.fillStyle = s; return lapiz.fillStyle; }, a = lee('#010203'), b = lee('#030201'); let r = null;
  if (a === b) { const m = /^#(..)(..)(..)$/.exec(a); r = m ? [parseInt(m[1], 16) / 255, parseInt(m[2], 16) / 255, parseInt(m[3], 16) / 255, 1] : (m2 => m2 ? [m2[1] / 255, m2[2] / 255, m2[3] / 255, +m2[4]] : null)(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.e-]+))?\)/.exec(a)); if (r && Number.isNaN(r[3])) r[3] = 1; }
  vistos.set(s, r); return r;
}
class Degradado { constructor(tipo, c) { this.tipo = tipo; this.c = c; this.p = []; this.m = [1, 0, 0, 1, 0, 0]; } addColorStop(o, c) { const q = color(c); if (q) this.p.push([Math.max(0, Math.min(1, o)), q]); } }
const MEZCLA = { 'source-over': 'Normal', multiply: 'Multiply', screen: 'Screen', overlay: 'Overlay', darken: 'Darken', lighten: 'Lighten', 'color-dodge': 'ColorDodge', 'color-burn': 'ColorBurn', 'hard-light': 'HardLight', 'soft-light': 'SoftLight', difference: 'Difference', exclusion: 'Exclusion', hue: 'Hue', saturation: 'Saturation', color: 'Color', luminosity: 'Luminosity' };

/* ================= letras ================= */
let hb = null, abre = null; const archivos = new Map();
async function motorLetras() {
  if (!hb) { const [h, w] = await Promise.all([import(new URL('vendor/harfbuzz/index.mjs', aqui).href), import(new URL('vendor/woff2/descomprimir.mjs', aqui).href)]); abre = await w.default(); hb = h; }
}
let caras = null;
function listaCaras() {
  if (caras) return caras; caras = [];
  const mira = (reglas, base) => { for (const r of reglas) { if (r.styleSheet) { try { mira(r.styleSheet.cssRules, r.styleSheet.href || base); } catch (e) {} } if (!(r instanceof CSSFontFaceRule)) continue; const s = r.style, u = /url\((["']?)(.+?)\1\)/.exec(s.getPropertyValue('src')); if (!u) continue;
    const n = (s.getPropertyValue('font-weight') || '400').replace('normal', '400').replace('bold', '700').trim().split(/\s+/).map(Number), rango = s.getPropertyValue('unicode-range');
    caras.push({ f: s.getPropertyValue('font-family').replace(/["']/g, '').trim().toLowerCase(), a: n[0], b: n[1] || n[0], cursiva: /italic|oblique/.test(s.getPropertyValue('font-style')), url: new URL(u[2], base).href, rango: rango ? rango.split(',').map(x => { const [i, j] = x.trim().replace(/^u\+/i, '').split('-'); return [parseInt(i.replace(/\?/g, '0'), 16), parseInt((j || i).replace(/\?/g, 'f'), 16)]; }) : null }); } };
  for (const h of document.styleSheets) try { mira(h.cssRules, h.href || document.baseURI); } catch (e) {}
  return caras;
}
/* la misma regla del navegador para escoger el grosor más parecido */
function elige(f, peso, cursiva) {
  let l = listaCaras().filter(c => c.f === f); if (!l.length) return []; if (l.some(c => c.cursiva === cursiva)) l = l.filter(c => c.cursiva === cursiva);
  const lejos = c => { if (peso >= c.a && peso <= c.b) return 0; const d = c.a > peso ? c.a - peso : c.b - peso; if (peso > 500) return d > 0 ? d : 1000 - d; if (peso < 400) return d < 0 ? -d : 1000 + d; return d > 0 && c.a <= 500 ? d : d < 0 ? 1000 - d : 2000 + d; };
  const m = Math.min(...l.map(lejos)); return l.filter(c => lejos(c) === m);
}
function leeFont(s) { const m = /^(.*?)(\d*\.?\d+)px(?:\/\S+)?\s+(.+)$/.exec(s); if (!m) return null; const p = /\b([1-9]\d{0,2}|1000)\b/.exec(m[1]); return { cursiva: /italic|oblique/.test(m[1]), peso: p ? +p[1] : /bold/.test(m[1]) ? 700 : 400, t: +m[2], fam: (m[3].match(/"[^"]*"|'[^']*'|[^,]+/g) || []).map(x => x.replace(/["']/g, '').trim().toLowerCase()).filter(Boolean) }; }
async function cargaCara(c) {
  if (archivos.has(c.url)) return;
  try {
    let b = new Uint8Array(await (await fetch(c.url)).arrayBuffer()); if (b[0] === 0x77 && b[3] === 0x32) { b = abre.decompress(b); if (!b) throw Error('letra dañada'); b = new Uint8Array(b); }
    const cara = new hb.Face(new hb.Blob(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))), font = new hb.Font(cara); font.setScale(cara.upem, cara.upem); archivos.set(c.url, { font, upem: cara.upem, g: new Map() });
  } catch (e) { console.warn('PDF: letra sin trazar', c.f, e); archivos.set(c.url, null); }
}
const pegado = c => c === 0x200d || (c >= 0xfe00 && c <= 0xfe0f) || (c >= 0x300 && c <= 0x36f) || (c >= 0x1f3fb && c <= 0x1f3ff) || c === 0x20e3;
/* parte el texto según qué letra tiene cada signo; cara null = no la tenemos (emoji): irá como imagen */
function tramos(texto, d) {
  const out = [], cand = d.fam.flatMap(f => elige(f, d.peso, d.cursiva)); let u = null; const ch = Array.from(texto);
  ch.forEach((c, i) => {
    const n = c.codePointAt(0); if (u && pegado(n)) { u.s += c; return; }
    let cara = null; if (ch[i + 1] !== '\ufe0f') for (const k of cand) { const a = archivos.get(k.url); if (a && (!k.rango || k.rango.some(([x, y]) => n >= x && n <= y)) && a.font.glyph(n)) { cara = k; break; } }
    if (!cara && u && /\s/.test(c)) cara = u.cara; if (u && u.cara === cara) u.s += c; else out.push(u = { s: c, cara });
  });
  return out;
}
function trazo(a, id) { let g = a.g.get(id); if (!g) { g = a.font.glyphToJson(id).map(c => { const t = c.type; return t === 'Z' ? ['Z'] : [t, ...c.values]; }); a.g.set(id, g); } return g; }
/* contorno del texto en coordenadas de la letra, ajustado al ancho que midió el navegador */
function contorno(s, cara, d, ancho) {
  const a = archivos.get(cara.url), b = new hb.Buffer(); b.addText(s); b.guessSegmentProperties(); hb.shape(a.font, b);
  const gi = b.getGlyphInfos(), gp = b.getGlyphPositions(), k = d.t / a.upem, suma = gp.reduce((t, p) => t + p.xAdvance, 0) * k, falta = ancho - suma;
  if (Math.abs(falta) > Math.max(d.t * .06, ancho * .06)) return null;
  const extra = gi.length ? falta / gi.length : 0, inc = d.cursiva && !cara.cursiva ? .25 : 0, l = []; let x = 0;
  gi.forEach((g, i) => { const p = gp[i]; l.push(...mueve(trazo(a, g.codepoint), [k, 0, inc * k, -k, x + p.xOffset * k, -p.yOffset * k])); x += p.xAdvance * k + extra; });
  return l;
}

/* ================= la plumilla: un lienzo que anota ================= */
const NUEVO = () => ({ m: [1, 0, 0, 1, 0, 0], fill: [0, 0, 0, 1], stroke: [0, 0, 0, 1], alpha: 1, gco: 'source-over', sc: [0, 0, 0, 0], sb: 0, sx: 0, sy: 0, lw: 1, cap: 'butt', join: 'miter', miter: 10, dash: [], off: 0, font: '10px sans-serif', align: 'start', base: 'alphabetic', clips: [] });
const NADA = { sc: [0, 0, 0, 0], sb: 0, sx: 0, sy: 0 };
class Plumilla {
  constructor(o) { this.mrPdf = true; this.o = o; this.s = NUEVO(); this.pila = []; this.path = []; this.raiz = this.marco = { items: [] }; this.canvas = lapiz.canvas; this.fuentes = new Set(); }
  save() { this.pila.push({ ...this.s, m: this.s.m.slice() }); }
  restore() { if (this.pila.length) this.s = this.pila.pop(); }
  transform(a, b, c, d, e, f) { this.s.m = por(this.s.m, [a, b, c, d, e, f]); } translate(x, y) { this.transform(1, 0, 0, 1, x, y); } scale(x, y) { this.transform(x, 0, 0, y, 0, 0); } rotate(a) { this.transform(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0); }
  setTransform(a, b, c, d, e, f) { this.s.m = typeof a === 'object' ? [a.a, a.b, a.c, a.d, a.e, a.f] : [a, b, c, d, e, f]; } resetTransform() { this.s.m = [1, 0, 0, 1, 0, 0]; } getTransform() { return new DOMMatrix(this.s.m); }
  tinta(k, v) { if (v instanceof Degradado) this.s[k] = v; else if (typeof v === 'string') { const c = color(v); if (c) this.s[k] = c; } else if (v && typeof v === 'object') throw Error('tinta con dibujo'); }
  set fillStyle(v) { this.tinta('fill', v); this._f = v; } get fillStyle() { return this._f || '#000000'; } set strokeStyle(v) { this.tinta('stroke', v); this._s = v; } get strokeStyle() { return this._s || '#000000'; }
  set globalAlpha(v) { if (v >= 0 && v <= 1) this.s.alpha = +v; } get globalAlpha() { return this.s.alpha; } set globalCompositeOperation(v) { this.s.gco = v; } get globalCompositeOperation() { return this.s.gco; }
  set shadowColor(v) { const c = color(v); if (c) this.s.sc = c; } get shadowColor() { return 'rgba(' + this.s.sc.map((v, i) => i < 3 ? Math.round(v * 255) : v).join(',') + ')'; } set shadowBlur(v) { if (v >= 0) this.s.sb = +v; } get shadowBlur() { return this.s.sb; } set shadowOffsetX(v) { this.s.sx = +v || 0; } get shadowOffsetX() { return this.s.sx; } set shadowOffsetY(v) { this.s.sy = +v || 0; } get shadowOffsetY() { return this.s.sy; }
  set lineWidth(v) { if (v > 0) this.s.lw = +v; } get lineWidth() { return this.s.lw; } set lineCap(v) { if (v) this.s.cap = v; } get lineCap() { return this.s.cap; } set lineJoin(v) { if (v) this.s.join = v; } get lineJoin() { return this.s.join; } set miterLimit(v) { if (v > 0) this.s.miter = +v; } get miterLimit() { return this.s.miter; } set lineDashOffset(v) { this.s.off = +v || 0; } get lineDashOffset() { return this.s.off; }
  setLineDash(l) { this.s.dash = l.length % 2 ? [...l, ...l] : [...l]; } getLineDash() { return this.s.dash.slice(); }
  set font(v) { lapiz.font = v; this.s.font = lapiz.font; } get font() { return this.s.font; } set textAlign(v) { if (/^(start|end|left|right|center)$/.test(v)) this.s.align = v; } get textAlign() { return this.s.align; } set textBaseline(v) { if (/^(top|hanging|middle|alphabetic|ideographic|bottom)$/.test(v)) this.s.base = v; } get textBaseline() { return this.s.base; }
  set filter(v) { if (v && v !== 'none') throw Error('filtro'); } get filter() { return 'none'; }
  measureText(t) { lapiz.font = this.s.font; lapiz.textAlign = 'left'; lapiz.textBaseline = 'alphabetic'; return lapiz.measureText(t); }
  createLinearGradient(...c) { return new Degradado('l', c); } createRadialGradient(x, y, r, a, b, q) { return new Degradado('r', [x, y, r, a, b, q]); } createPattern() { throw Error('tinta con dibujo'); }
  beginPath() { this.path = []; } vacio() { return !this.path.length; } pon(l) { this.path.push(...mueve(l, this.s.m)); }
  /* trazo en coordenadas locales */
  local(p, rule) { if (typeof p === 'string' || !p) { rule = p; const i = inversa(this.s.m); return [i ? mueve(this.path, i) : null, rule]; } if (!p.l) throw Error('trazo desconocido'); return [p.l, rule]; }
  fill(p, r) { const [l, rule] = this.local(p, r); if (l) this.anota({ k: 'fill', l, rule, tinta: this.s.fill }); }
  stroke(p) { const [l] = this.local(p); if (l) this.anota(this.pluma({ k: 'stroke', l, tinta: this.s.stroke })); }
  pluma(n) { const s = this.s; return Object.assign(n, { lw: s.lw, cap: s.cap, join: s.join, miter: s.miter, dash: s.dash, off: s.off }); }
  clip(p, r) { const [l, rule] = this.local(p, r); this.s.clips = [...this.s.clips, { l: mueve(l || [], this.s.m), rule }]; }
  fillRect(x, y, w, h) { this.anota({ k: 'fill', l: rectR(x, y, w, h, 0).filter(c => c[0] !== 'C'), tinta: this.s.fill }); }
  strokeRect(x, y, w, h) { this.anota(this.pluma({ k: 'stroke', l: rectR(x, y, w, h, 0).filter(c => c[0] !== 'C'), tinta: this.s.stroke })); }
  clearRect() { throw Error('borrar'); }
  fillText(t, x, y) { this.texto(String(t), x, y, false); } strokeText(t, x, y) { this.texto(String(t), x, y, true); }
  texto(t, x, y, linea) {
    const d = leeFont(this.s.font); if (!t.trim()) return; if (!d) throw Error('letra'); if (this.s.base !== 'alphabetic') throw Error('línea base');
    for (const f of d.fam) for (const c of elige(f, d.peso, d.cursiva)) this.fuentes.add(c); if (this.o.soloLetras) return;
    const total = this.measureText(t).width, al = this.s.align; if (al === 'center') x -= total / 2; else if (al === 'right' || al === 'end') x -= total;
    let antes = ''; const l = [], tinta = linea ? this.s.stroke : this.s.fill, partes = tramos(t, d); let grueso = 0;
    for (const p of partes) {
      const x0 = antes ? this.measureText(antes).width : 0; antes += p.s; const w = this.measureText(antes).width - x0, c = p.cara && contorno(p.s, p.cara, d, w);
      if (c) { l.push(...mueve(c, [1, 0, 0, 1, x + x0, y])); if (d.peso >= 600 && p.cara.b < 600) grueso = d.t * (d.t <= 9 ? 1 / 24 : d.t >= 36 ? 1 / 32 : 1 / 24 + (d.t - 9) / 27 * (1 / 32 - 1 / 24)); }
      else if (p.s.trim()) this.textoFoto(p.s, x + x0, y, linea, w, d.t);
    }
    if (!l.length) return; const n = linea ? this.pluma({ k: 'stroke', l, tinta }) : { k: 'fill', l, tinta, grueso }; if (linea) n.lw += grueso; this.anota(n, true);
  }
  /* emojis y letras que no son de la app: imagen muy fina solo de esos signos */
  textoFoto(t, x, y, linea, w, fs) {
    const s = this.s, r = Math.min(this.o.fino, 2400 / Math.max(1, (w + fs) * escalaDe(s.m)), 2400 / (fs * 2 * escalaDe(s.m))) * escalaDe(s.m), pad = fs * .35 + (linea ? s.lw : 0), c = document.createElement('canvas'); c.width = Math.ceil((w + pad * 2) * r); c.height = Math.ceil((fs * 1.6 + pad * 2) * r);
    const g = c.getContext('2d'), tinta = linea ? s.stroke : s.fill, col = tinta instanceof Degradado ? (tinta.p[0] || [0, [0, 0, 0, 1]])[1] : tinta, css = `rgba(${col.slice(0, 3).map(v => Math.round(v * 255)).join(',')},${col[3]})`; g.setTransform(r, 0, 0, r, pad * r, (fs * 1.2 + pad) * r); g.font = s.font; g.fillStyle = g.strokeStyle = css;
    if (linea) { g.lineWidth = s.lw; g.lineJoin = s.join; g.miterLimit = s.miter; g.strokeText(t, 0, 0); } else g.fillText(t, 0, 0);
    this.anota({ k: 'foto', el: c, src: [0, 0, c.width, c.height], dst: [x - pad, y - fs * 1.2 - pad, c.width / r, c.height / r], signo: true });
  }
  drawImage(el, ...a) {
    const iw = el.naturalWidth || el.videoWidth || el.width, ih = el.naturalHeight || el.videoHeight || el.height; if (!iw || !ih) return;
    let [sx, sy, sw, sh, x, y, w, h] = a.length === 8 ? a : a.length === 4 ? [0, 0, iw, ih, ...a] : [0, 0, iw, ih, a[0], a[1], iw, ih];
    /* lo que cae fuera de la foto no se dibuja */
    const kx = w / sw, ky = h / sh, x1 = Math.max(0, sx), y1 = Math.max(0, sy), x2 = Math.min(iw, sx + sw), y2 = Math.min(ih, sy + sh); if (!(x2 > x1 && y2 > y1)) return;
    this.anota({ k: 'foto', el, src: [x1, y1, x2 - x1, y2 - y1], dst: [x + (x1 - sx) * kx, y + (y1 - sy) * ky, (x2 - x1) * kx, (y2 - y1) * ky] });
  }
  /* muchas copias encimadas de una foto (contorno de recorte): una sola imagen fina */
  junta(x, y, w, h, fn) {
    if (this.o.soloLetras) return; const k = Math.min(this.o.fino * Math.max(Math.hypot(this.s.m[0], this.s.m[1]), Math.hypot(this.s.m[2], this.s.m[3])), 4000 / Math.max(w, h), Math.sqrt(9e6 / (w * h))), c = document.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k);
    const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, -x * k, -y * k); fn(g); this.anota({ k: 'foto', el: c, src: [0, 0, c.width, c.height], dst: [x, y, c.width / k, c.height / k], signo: true });
  }
  anota(n, letra) {
    const s = this.s; if (!MEZCLA[s.gco]) throw Error('mezcla ' + s.gco);
    n.m = s.m.slice(); n.alpha = s.alpha; n.gco = s.gco; n.clips = s.clips; if (n.tinta && !(n.tinta instanceof Degradado) && !n.tinta[3]) return; if (!n.alpha) return;
    const hay = s.sc[3] > 0 && (s.sb > 0 || s.sx || s.sy); n.sombra = hay ? { c: s.sc, b: s.sb, x: s.sx, y: s.sy } : null; n.letra = !!letra;
    const p = this.marco.items.at(-1); /* letras sueltas del mismo renglón: un solo trazo y una sola sombra */
    if (letra && p && p.letra && p.k === n.k && p.tinta === n.tinta && p.clips === n.clips && p.alpha === n.alpha && p.gco === n.gco && p.lw === n.lw && p.grueso === n.grueso && JSON.stringify([p.m, p.sombra]) === JSON.stringify([n.m, n.sombra])) { p.l = p.l.concat(n.l); return; }
    this.marco.items.push(n);
  }
  /* lo que Fabric dibujaría aparte (en su caché) y luego pondría de una pieza */
  grupo(fn) {
    const padre = this.marco, s = this.s, g = { k: 'grupo', items: [], mascara: null }; this.save(); Object.assign(this.s, { alpha: 1, gco: 'source-over', clips: [], ...NADA }); this.marco = g;
    try { fn(); } finally { this.marco = padre; this.restore(); } if (!g.items.length) return;
    const uno = g.items.length === 1 && !g.mascara && g.items[0]; if (uno && uno.gco === 'source-over' && !uno.sombra) { this.marco.items.push({ ...uno, alpha: uno.alpha * this.s.alpha, gco: this.s.gco, clips: [...this.s.clips, ...uno.clips], sombra: this.sombraYa(), letra: false }); return; }
    this.anota(g);
  }
  sombraYa() { const s = this.s; return s.sc[3] > 0 && (s.sb > 0 || s.sx || s.sy) ? { c: s.sc, b: s.sb, x: s.sx, y: s.sy } : null; }
  mascara(fn, alReves) {
    const g = this.marco; if (g.k !== 'grupo') return; const f = { items: [] }; this.save(); Object.assign(this.s, { alpha: 1, gco: 'source-over', clips: [], ...NADA }); this.marco = f;
    try { fn(); } finally { this.marco = g; this.restore(); }
    const u = f.items.length === 1 && f.items[0]; if (!alReves && u && u.k === 'fill' && !u.clips.length && !(u.tinta instanceof Degradado) && u.tinta[3] === 1 && u.alpha === 1) { const c = { l: mueve(u.l, u.m), rule: u.rule }; g.items.forEach(i => { i.clips = [c, ...i.clips]; }); if (!g.items.length) return; }
    else g.mascara = { items: f.items, alReves };
  }
}
for (const [k, f] of Object.entries(ORDENES)) Plumilla.prototype[k] = function (...a) { f(this, ...a); };

/* ================= enganche con Fabric ================= */
let P = null; const FO = fabric.Object.prototype, FG = fabric.Group.prototype, FT = fabric.Text.prototype;
const orig = { rc: FO.renderCache, dc: FO.drawCacheOnCanvas, cp: FO._drawClipPath, st: FO._applyPatternForTransformedGradient, tx: FT._applyPatternGradientTransformText, gd: FG.drawObject };
/* matriz que Fabric le pone al degradado */
function matrizTinta(o, f) { const p = new Plumilla({}); o._applyPatternGradientTransform(p, f); return p.s.m; }
function degradado(f) { const p = new Plumilla({}), g = f.toLive(p); if (!(g instanceof Degradado)) throw Error('tinta con dibujo'); return g; }
FO.renderCache = function (o) { if (P) return; return orig.rc.call(this, o); };
FO.drawCacheOnCanvas = function (c) { if (!c.mrPdf) return orig.dc.call(this, c); c.grupo(() => this.drawObject(c)); };
FO._drawClipPath = function (c, q) {
  if (!c.mrPdf) return orig.cp.call(this, c, q); if (!q) return;
  c.mascara(() => { if (q.absolutePositioned) c.transform(...fabric.util.invertTransform(this.calcTransformMatrix())); q.canvas = this.canvas; q._transformDone = true; q.transform(c); q.drawObject(c, true); }, q.inverted);
};
FO._applyPatternForTransformedGradient = function (c, f) { if (!c.mrPdf) return orig.st.call(this, c, f); const g = degradado(f); g.m = matrizTinta(this, f); c.strokeStyle = g; };
FT._applyPatternGradientTransformText = function (f) { if (!P) return orig.tx.call(this, f); const g = degradado(f); g.m = por([1, 0, 0, 1, (this.width + this.strokeWidth) / 2, (this.height + this.strokeWidth) / 2], matrizTinta(this, f)); return g; };
FG.drawObject = function (c) { if (!c.mrPdf) return orig.gd.apply(this, arguments); for (const o of this._objects) pinta(c, o); this._drawClipPath(c, this.clipPath); };

/* dibuja un elemento; si trae algo que no se puede trazar, solo ese elemento va como imagen fina */
function pinta(c, o) {
  const n = c.marco.items.length, h = c.pila.length, s = { ...c.s, m: c.s.m.slice() }, marco = c.marco;
  try { o.render(c); }
  catch (e) { if (e.pagina) throw e; console.warn('PDF: «' + (o.name || o.type) + '» va como imagen:', e.message); c.marco = marco; c.pila.length = h; c.s = s; marco.items.length = n; if (!c.o.soloLetras) comoFoto(c, o); }
}
function comoFoto(c, o) {
  if (o.globalCompositeOperation && !MEZCLA[o.globalCompositeOperation]) throw Object.assign(Error('mezcla de página'), { pagina: true });
  const M = c.s.m, q = o.calcOwnMatrix(), d = o._getTransformedDimensions && o._getNonTransformedDimensions() || { x: o.width, y: o.height }, so = o.shadow ? (o.shadow.blur || 0) * 1.5 + Math.abs(o.shadow.offsetX || 0) + Math.abs(o.shadow.offsetY || 0) : 0, x = d.x / 2 + (o.fontSize || 0) * .6 + (+o.extrude || 0) + (+o.outerWidth || 0) + so, y = d.y / 2 + (o.fontSize || 0) * .6 + (+o.extrude || 0) + (+o.outerWidth || 0) + so;
  const b = recorta(caja(mueve([['M', -x, -y], ['L', x, -y], ['L', x, y], ['L', -x, y]], por(M, q)))); if (!b) return;
  const w = b[2] - b[0], a = b[3] - b[1], r = Math.min(c.o.fino, Math.sqrt(9e6 / (w * a)), 4000 / Math.max(w, a)), l = document.createElement('canvas'); l.width = Math.ceil(w * r); l.height = Math.ceil(a * r);
  const g = l.getContext('2d'), vt = canvas.viewportTransform, p = P, path = window.Path2D; P = null; window.Path2D = PathReal; canvas.viewportTransform = [r, 0, 0, r, 0, 0]; const gco = o.globalCompositeOperation; o.globalCompositeOperation = 'source-over'; o.dirty = true;
  try { g.setTransform(...por([r, 0, 0, r, -b[0] * r, -b[1] * r], M)); o.render(g); } finally { canvas.viewportTransform = vt; P = p; window.Path2D = path; o.globalCompositeOperation = gco; o.dirty = true; }
  c.save(); c.resetTransform(); if (gco) c.s.gco = gco; c.anota({ k: 'foto', el: l, src: [0, 0, l.width, l.height], dst: [b[0], b[1], l.width / r, l.height / r], signo: true }); c.restore();
}
const recorta = b => { if (!b) return null; const r = [Math.max(0, b[0]), Math.max(0, b[1]), Math.min(W, b[2]), Math.min(H, b[3])]; return r[2] - r[0] > .01 && r[3] - r[1] > .01 ? r : null; };

function anotaTodo(o) {
  return withHidden(() => {
    const c = new Plumilla(o), vt = canvas.viewportTransform, w = canvas.width, h = canvas.height, ret = canvas.enableRetinaScaling, off = canvas.skipOffscreen;
    P = c; window.Path2D = PathNota; canvas.viewportTransform = [1, 0, 0, 1, 0, 0]; canvas.width = W; canvas.height = H; canvas.enableRetinaScaling = false; canvas.skipOffscreen = false;
    try {
      canvas._renderBackground(c); for (const x of canvas.getObjects()) pinta(c, x); canvas._renderOverlay(c);
      if (o.marca) { const { img, size, margin, pos, op } = o.marca, a = W * size / 100, b = a * img.naturalHeight / img.naturalWidth, m = margin * W / 1080, x = pos === 'c' ? (W - a) / 2 : pos.includes('l') ? m : W - a - m, y = pos === 'c' ? (H - b) / 2 : pos.includes('t') ? m : H - b - m; c.save(); c.globalAlpha = op / 100; c.drawImage(img, x, y, a, b); c.restore(); }
    } finally { P = null; window.Path2D = PathReal; canvas.viewportTransform = vt; canvas.width = w; canvas.height = h; canvas.enableRetinaScaling = ret; canvas.skipOffscreen = off; }
    return c;
  });
}

/* ================= dibujar las notas en un lienzo real (para las sombras) ================= */
const ruta = (l) => { const p = new PathReal(); for (const c of l) c[0] === 'M' ? p.moveTo(c[1], c[2]) : c[0] === 'L' ? p.lineTo(c[1], c[2]) : c[0] === 'C' ? p.bezierCurveTo(...c.slice(1)) : c[0] === 'Q' ? p.quadraticCurveTo(...c.slice(1)) : p.closePath(); return p; };
function silueta(g, n, S) {
  g.save(); g.setTransform(...S); for (const c of n.clips || []) g.clip(ruta(c.l), c.rule || 'nonzero'); g.globalAlpha *= n.alpha == null ? 1 : n.alpha;
  if (n.k === 'grupo') {
    if (n.mascara) { const t = document.createElement('canvas'); t.width = g.canvas.width; t.height = g.canvas.height; const x = t.getContext('2d'), y = t.cloneNode().getContext('2d'); n.items.forEach(i => silueta(x, i, S)); n.mascara.items.forEach(i => silueta(y, i, S)); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = n.mascara.alReves ? 'destination-out' : 'destination-in'; x.drawImage(y.canvas, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(t, 0, 0); }
    else n.items.forEach(i => silueta(g, i, S));
  } else {
    g.transform(...n.m); const t = n.tinta;
    if (n.k === 'foto') g.drawImage(n.el, ...n.src, ...n.dst);
    else {
      let e = '#000'; if (t instanceof Degradado) { if (t.p.some(p => p[1][3] < 1)) { const c = t.c; e = t.tipo === 'l' ? g.createLinearGradient(...c) : g.createRadialGradient(...c); t.p.forEach(p => e.addColorStop(p[0], `rgba(0,0,0,${p[1][3]})`)); } } else e = `rgba(0,0,0,${t[3]})`;
      const p = ruta(t instanceof Degradado && typeof e !== 'string' ? mueve(n.l, inversa(t.m) || [1, 0, 0, 1, 0, 0]) : n.l); if (typeof e !== 'string') g.transform(...t.m);
      if (n.k === 'fill') { g.fillStyle = e; g.fill(p, n.rule || 'nonzero'); } else { g.strokeStyle = e; g.lineWidth = n.lw; g.lineCap = n.cap; g.lineJoin = n.join; g.miterLimit = n.miter; g.setLineDash(n.dash); g.lineDashOffset = n.off; g.stroke(p); }
    }
  }
  g.restore();
}
function cajaDe(n) {
  let b; if (n.k === 'grupo') b = n.items.reduce((a, i) => une(a, cajaDe(i)), null);
  else if (n.k === 'foto') { const [x, y, w, h] = n.dst; b = caja(mueve([['M', x, y], ['L', x + w, y], ['L', x + w, y + h], ['L', x, y + h]], n.m)); }
  else { b = caja(mueve(n.l, n.m)); if (b) { const e = (n.k === 'stroke' ? n.lw / 2 * (n.join === 'miter' ? Math.min(3, n.miter) : 1) * 1.5 : 1) * Math.max(Math.hypot(n.m[0], n.m[1]), Math.hypot(n.m[2], n.m[3])); b = [b[0] - e, b[1] - e, b[2] + e, b[3] + e]; } }
  for (const c of n.clips || []) { const q = caja(c.l); if (!b || !q) return null; b = [Math.max(b[0], q[0]), Math.max(b[1], q[1]), Math.min(b[2], q[2]), Math.min(b[3], q[3])]; if (b[0] >= b[2] || b[1] >= b[3]) return null; }
  return b;
}
/* mancha de sombra: solo su transparencia; el color se pone en el PDF */
function mancha(n, o) {
  const s = n.sombra, b = cajaDe({ ...n, clips: [] }); if (!b) return null; const e = s.b * 1.6 + 1, v = recorta([b[0] + s.x - e, b[1] + s.y - e, b[2] + s.x + e, b[3] + s.y + e]); if (!v) return null;
  const w = v[2] - v[0], h = v[3] - v[1], r = Math.min(Math.max(1.5, Math.min(6, 20 / Math.max(.1, s.b))), Math.sqrt(4e6 / (w * h)), 3500 / Math.max(w, h)), c = document.createElement('canvas'), a = document.createElement('canvas');
  /* la silueta que hace falta: lo que cae en la hoja y lo que alcanza a manchar */
  const X = v[0] - s.x - e, Y = v[1] - s.y - e; c.width = Math.ceil((w + e * 2) * r); c.height = Math.ceil((h + e * 2) * r); silueta(c.getContext('2d'), { ...n, clips: [], alpha: 1 }, [r, 0, 0, r, -X * r, -Y * r]);
  a.width = Math.ceil(w * r); a.height = Math.ceil(h * r); const g = a.getContext('2d'), lejos = c.width + a.width + 50; g.shadowColor = '#000'; g.shadowBlur = s.b * r; g.shadowOffsetX = lejos; g.drawImage(c, -e * r - lejos, -e * r);
  const d = g.getImageData(0, 0, a.width, a.height).data, m = new Uint8Array(a.width * a.height); let algo = 0; for (let i = 0; i < m.length; i++) algo |= m[i] = d[i * 4 + 3]; c.width = a.width = 0;
  return algo ? { m, w: Math.ceil(w * r), h: Math.ceil(h * r), dst: [v[0], v[1], Math.ceil(w * r) / r, Math.ceil(h * r) / r] } : null;
}

/* ================= escribir el PDF ================= */
const txt = new TextEncoder(), num = (v, d = 4) => { const s = (Math.abs(v) < 1e-9 ? 0 : v).toFixed(d); return s.includes('.') ? s.replace(/\.?0+$/, '') || '0' : s; }, mat = m => m.map(v => num(v, 6)).join(' ');
async function aprieta(b) { if (typeof CompressionStream === 'undefined') return null; return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()); }
class Pdf {
  constructor() { this.objs = []; }
  aparta() { this.objs.push(null); return this.objs.length; }
  pon(d, n = this.aparta()) { this.objs[n - 1] = [d]; return n; }
  async flujo(d, b, listo, n = this.aparta()) { if (typeof b === 'string') b = txt.encode(b); const z = listo ? null : await aprieta(b); if (z) b = z; this.objs[n - 1] = [`<< ${d}${z ? ' /Filter /FlateDecode' : ''} /Length ${b.length} >>\nstream\n`, b, '\nendstream']; return n; }
  cierra(raiz, info) {
    const p = [], en = []; let len = 0; const e = x => { const b = typeof x === 'string' ? txt.encode(x) : x; p.push(b); len += b.length; }; e('%PDF-1.4\n'); e(new Uint8Array([37, 226, 227, 207, 211, 10]));
    this.objs.forEach((o, i) => { en.push(len); e(`${i + 1} 0 obj\n`); (o || ['null']).forEach(e); e('\nendobj\n'); });
    const x = len; e(`xref\n0 ${en.length + 1}\n0000000000 65535 f \n` + en.map(v => String(v).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<< /Size ${en.length + 1} /Root ${raiz} 0 R /Info ${info} 0 R >>\nstartxref\n${x}\n%%EOF`); return new Blob(p, { type: 'application/pdf' });
  }
}
/* ¿el JPG original se puede meter tal cual? (sin girar, en RGB normal) */
function jpgTalCual(el) {
  const s = el.src || ''; if (!/^data:image\/jpe?g;base64,/i.test(s)) return null; const raw = atob(s.slice(s.indexOf(',') + 1)), b = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) b[i] = raw.charCodeAt(i);
  let i = 2; while (i < b.length - 9) {
    if (b[i] !== 0xff) return null; const t = b[i + 1]; if (t === 0xff) { i++; continue; } const n = b[i + 2] << 8 | b[i + 3], ini = String.fromCharCode(...b.subarray(i + 4, i + 16));
    if (t === 0xe1 && ini.startsWith('Exif')) { const o = i + 10, le = b[o] === 0x49, u = (p, k) => { let v = 0; for (let j = 0; j < k; j++) v += b[p + j] * 2 ** (8 * (le ? j : k - 1 - j)); return v; }, d = o + u(o + 4, 4), c = u(d, 2); for (let j = 0; j < c && d + 14 + j * 12 < b.length; j++) if (u(d + 2 + j * 12, 2) === 0x112 && u(d + 10 + j * 12, 2) > 1) return null; }
    if (t === 0xe2 && ini.startsWith('ICC_PROFILE') && !/s\0?R\0?G\0?B/.test(raw.slice(i, i + 2 + n))) return null; if (t === 0xee && ini.startsWith('Adobe') && b[i + 15] !== 1) return null;
    if (t >= 0xc0 && t <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(t)) { const h = b[i + 5] << 8 | b[i + 6], w = b[i + 7] << 8 | b[i + 8]; return t <= 0xc2 && b[i + 4] === 8 && b[i + 9] === 3 && w === el.naturalWidth && h === el.naturalHeight ? { b, w, h } : null; }
    if (t === 0xda) return null; i += 2 + n;
  }
  return null;
}
async function escribe(c, o) {
  const pdf = new Pdf(), k = 72 / DPI, pw = W * k, ph = H * k, B = [k, 0, 0, -k, 0, ph], fotos = new Map(), gs = new Map(), res = { XObject: [], ExtGState: [], Shading: [], Pattern: [] }, resN = pdf.aparta(); let cuenta = 0;
  const nombre = (t, id) => { const n = t[0] + ++cuenta; res[t].push(`/${n} ${id} 0 R`); return n; };
  const estado = (d) => { if (!gs.has(d)) gs.set(d, nombre('ExtGState', pdf.pon(`<< /Type /ExtGState ${d} >>`))); return `/${gs.get(d)} gs\n`; };
  const trazar = (l, d) => { let x = 0, y = 0; return l.map(q => { const v = q.slice(1); if (q[0] === 'Q') { const r = [x + 2 / 3 * (v[0] - x), y + 2 / 3 * (v[1] - y), v[2] + 2 / 3 * (v[0] - v[2]), v[3] + 2 / 3 * (v[1] - v[3]), v[2], v[3]]; [x, y] = [v[2], v[3]]; return r.map(n => num(n, d)).join(' ') + ' c'; } if (v.length) [x, y] = v.slice(-2); return q[0] === 'Z' ? 'h' : v.map(n => num(n, d)).join(' ') + (q[0] === 'M' ? ' m' : q[0] === 'L' ? ' l' : ' c'); }).join('\n') + '\n'; };
  const cifras = m => Math.max(2, Math.min(7, Math.ceil(Math.log10(Math.max(Math.hypot(m[0], m[1]), Math.hypot(m[2], m[3]), 1e-4) * k)) + 3));
  const recortes = l => l.map(q => (q.l.length ? trazar(q.l, 3) : '0 0 m\n') + (q.rule === 'evenodd' ? 'W* n\n' : 'W n\n')).join('');
  /* degradados */
  const funcion = (p, f) => { p = p.slice().sort((a, b) => a[0] - b[0]); if (!p.length) p = [[0, [0, 0, 0, 0]]]; if (p[0][0] > 0) p.unshift([0, p[0][1]]); if (p.at(-1)[0] < 1) p.push([1, p.at(-1)[1]]); if (p.length === 1) p.push([1, p[0][1]]);
    const t = p.slice(1).map((q, i) => `<< /FunctionType 2 /Domain [0 1] /N 1 /C0 [${f(p[i][1])}] /C1 [${f(q[1])}] >>`); if (t.length === 1) return t[0]; let u = 0; const lim = p.slice(1, -1).map(q => { u = Math.min(1, Math.max(u + 1e-5, q[0])); return num(u, 6); });
    return `<< /FunctionType 3 /Domain [0 1] /Functions [${t.join(' ')}] /Bounds [${lim.join(' ')}] /Encode [${t.map(() => '0 1').join(' ')}] >>`; };
  const sombreado = (g, gris) => pdf.pon(`<< /ShadingType ${g.tipo === 'l' ? 2 : 3} /ColorSpace /Device${gris ? 'Gray' : 'RGB'} /Coords [${g.c.map(v => num(v)).join(' ')}] /Function ${funcion(g.p, q => gris ? num(q[3]) : q.slice(0, 3).map(v => num(v)).join(' '))} /Extend [true true] >>`);
  const formaDe = (cuerpo, extra = '', cs = '/DeviceRGB') => pdf.flujo(`/Type /XObject /Subtype /Form /BBox [0 0 ${num(W)} ${num(H)}] /Resources ${resN} 0 R /Group << /S /Transparency /CS ${cs} /I true >>${extra}`, cuerpo);
  /* fotos */
  async function foto(n) {
    const [sx, sy, sw, sh] = n.src, iw = n.el.naturalWidth || n.el.width, ih = n.el.naturalHeight || n.el.height, ancho = Math.hypot(n.m[0], n.m[1]) * n.dst[2], alto = Math.hypot(n.m[2], n.m[3]) * n.dst[3], ppp = Math.min(sw / Math.abs(ancho), sh / Math.abs(alto)) * DPI, tope = n.signo ? Math.max(300, o.ppp) : o.ppp, baja = Math.min(1, tope / ppp, Math.sqrt(16e6 / (sw * sh)), 4096 / Math.max(sw, sh));
    let h = fotos.get(n.el); if (!h) fotos.set(n.el, h = new Map());
    if (baja === 1 || (o.ppp === Infinity && !n.signo)) { if (!h.has('jpg')) { const j = o.calidad >= .9 && jpgTalCual(n.el); h.set('jpg', j ? { f: nombre('XObject', await pdf.flujo(`/Type /XObject /Subtype /Image /Width ${j.w} /Height ${j.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Interpolate true /Filter /DCTDecode`, j.b, true)) } : null); } const j = h.get('jpg'); if (j) return { f: j.f, dst: [n.dst[0] - sx * n.dst[2] / sw, n.dst[1] - sy * n.dst[3] / sh, iw * n.dst[2] / sw, ih * n.dst[3] / sh], corta: sw < iw || sh < ih }; }
    const llave = [...n.src, baja].join(); if (h.has(llave)) return { f: h.get(llave), dst: n.dst };
    const w = Math.max(1, Math.round(sw * baja)), a = Math.max(1, Math.round(sh * baja)), l = document.createElement('canvas'); l.width = w; l.height = a; const g = l.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(n.el, sx, sy, sw, sh, 0, 0, w, a);
    const d = g.getImageData(0, 0, w, a).data, al = new Uint8Array(w * a); let claro = false; for (let i = 0; i < al.length; i++) if ((al[i] = d[i * 4 + 3]) < 255) claro = true;
    const cab = `/Type /XObject /Subtype /Image /Width ${w} /Height ${a} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Interpolate true`; let id;
    if (!claro) id = await jpg(l, cab);
    else {
      /* sin orillas oscuras: lo transparente toma el color de al lado */
      const v = document.createElement('canvas'); v.width = w; v.height = a; const t = v.getContext('2d', { willReadFrequently: true }); t.drawImage(l, 0, 0); t.globalCompositeOperation = 'destination-over'; for (const e of [1, 2, 4]) for (const [i, j] of [[e, 0], [-e, 0], [0, e], [0, -e], [e, e], [-e, -e], [e, -e], [-e, e]]) t.drawImage(l, i, j);
      const z = t.getImageData(0, 0, w, a).data; for (let i = 0; i < al.length; i++) if (!al[i] && z[i * 4 + 3]) for (let q = 0; q < 3; q++) d[i * 4 + q] = z[i * 4 + q];
      const sm = await pdf.flujo(`/Type /XObject /Subtype /Image /Width ${w} /Height ${a} /ColorSpace /DeviceGray /BitsPerComponent 8 /Interpolate true`, al);
      if (typeof CompressionStream !== 'undefined' && o.calidad >= .9) { const f = new Uint8Array((w * 3 + 1) * a); let p = 0; for (let y = 0; y < a; y++) { f[p++] = 1; for (let x = 0; x < w; x++) for (let q = 0; q < 3; q++) { const i = (y * w + x) * 4 + q; f[p++] = d[i] - (x ? d[i - 4] : 0); } } id = await pdf.flujo(cab + ` /SMask ${sm} 0 R /DecodeParms << /Predictor 15 /Colors 3 /Columns ${w} >>`, f); }
      else { t.fillStyle = '#888'; t.fillRect(0, 0, w, a); id = await jpg(v, cab + ` /SMask ${sm} 0 R`); }
      v.width = 0;
    }
    l.width = 0; const f = nombre('XObject', id); h.set(llave, f); return { f, dst: n.dst };
  }
  async function jpg(l, cab) { const b = await new Promise(r => l.toBlob(r, 'image/jpeg', o.calidad >= .9 && l.width * l.height > 6e6 ? .95 : o.calidad)); return pdf.flujo(cab + ' /Filter /DCTDecode', new Uint8Array(await b.arrayBuffer()), true); }
  const ponFoto = (f, [x, y, w, h]) => `${mat([w, 0, 0, -h, x, y + h])} cm\n/${f} Do\n`;
  /* cada nota → instrucciones. dentro: la matriz de afuera ya está en coordenadas del diseño */
  async function lista(items, base) {
    let s = '';
    for (const n of items) {
      const a = n.alpha == null ? 1 : n.alpha, bm = n.gco && n.gco !== 'source-over' ? `/BM /${MEZCLA[n.gco]} ` : '', st = v => v < 1 || bm ? estado(`${bm}/ca ${num(v)} /CA ${num(v)}`) : '';
      let t = 'q\n' + recortes(n.clips || []);
      if (n.sombra) {
        const q = n.sombra;
        if (q.b < .05 && n.k !== 'foto' && n.k !== 'grupo') t += (await lista([{ ...n, clips: [], sombra: null, m: por([1, 0, 0, 1, q.x, q.y], n.m), tinta: [...q.c.slice(0, 3), q.c[3] * (n.tinta instanceof Degradado ? 1 : n.tinta[3])] }], base));
        else { const z = mancha(n, o); if (z) { const sm = await pdf.flujo(`/Type /XObject /Subtype /Image /Width ${z.w} /Height ${z.h} /ColorSpace /DeviceGray /BitsPerComponent 8 /Interpolate true`, z.m), f = nombre('XObject', await pdf.flujo(`/Type /XObject /Subtype /Image /Width 1 /Height 1 /ColorSpace /DeviceRGB /BitsPerComponent 8 /SMask ${sm} 0 R`, new Uint8Array(q.c.slice(0, 3).map(v => Math.round(v * 255))), true)); t += 'q\n' + st(a * q.c[3]) + ponFoto(f, z.dst) + 'Q\n'; } }
      }
      if (n.k === 'grupo') {
        const cuerpo = await lista(n.items, null); if (n.mascara) { const r = n.mascara.alReves, f = await formaDe((r ? `1 1 1 rg\n0 0 ${num(W)} ${num(H)} re f\n` : '') + await lista(n.mascara.items, null)); t += estado(`/SMask << /Type /Mask /S /${r ? 'Luminosity' : 'Alpha'} /G ${f} 0 R >>`); }
        t += st(a) + `/${nombre('XObject', await formaDe(cuerpo))} Do\n`;
      } else if (n.k === 'foto') { const f = await foto(n); t += st(a) + mat(n.m) + ' cm\n' + (f.corta ? `${n.dst.map(v => num(v, 5)).join(' ')} re W n\n` : '') + ponFoto(f.f, f.dst); }
      else {
        const g = n.tinta instanceof Degradado && n.tinta, dec = cifras(n.m), r = trazar(n.l, dec), nz = n.rule === 'evenodd' ? '*' : '', linea = n.k === 'stroke' || n.grueso, lw = n.k === 'stroke' ? n.lw : n.grueso;
        const M = g && por(n.m, g.m); if (g && g.p.some(p => p[1][3] < 1)) { const f = await formaDe(`${mat(M)} cm\n/${nombre('Shading', sombreado(g, true))} sh\n`, '', '/DeviceGray'); t += estado(`/SMask << /Type /Mask /S /Luminosity /G ${f} 0 R >>`); }
        t += st(g ? a : a * n.tinta[3]);
        const rgb = g ? '' : n.tinta.slice(0, 3).map(v => num(v)).join(' '), tapiz = g && linea ? nombre('Pattern', pdf.pon(`<< /Type /Pattern /PatternType 2 /Matrix [${mat(base ? por(base, M) : M)}] /Shading ${sombreado(g)} 0 R >>`)) : '';
        if (n.k === 'fill' && g && !linea) t += `${mat(n.m)} cm\n${r}W${nz} n\n${mat(g.m)} cm\n/${nombre('Shading', sombreado(g))} sh\n`;
        else {
          if (linea) t += (g ? `/Pattern CS /${tapiz} SCN\n` : rgb + ' RG\n') + `${num(lw, dec + 1)} w ${n.k === 'fill' ? '0 J 0 j 10 M' : `${{ butt: 0, round: 1, square: 2 }[n.cap] || 0} J ${{ miter: 0, round: 1, bevel: 2 }[n.join] || 0} j ${num(Math.max(1, n.miter))} M${n.dash.some(v => v > 0) ? ` [${n.dash.map(v => num(v, dec)).join(' ')}] ${num(n.off, dec)} d` : ''}`}\n`;
          if (n.k === 'fill') t += g ? `/Pattern cs /${tapiz} scn\n` : rgb + ' rg\n';
          t += `${mat(n.m)} cm\n${r}${n.k === 'stroke' ? 'S' : linea ? 'B' + nz : 'f' + nz}\n`;
        }
      }
      s += t + 'Q\n';
    }
    return s;
  }
  const cuerpo = await pdf.flujo('', `q\n${num(0)} 0 ${num(pw)} ${num(ph)} re W n\n${mat(B)} cm\n${await lista(c.raiz.items, B)}Q\n`), pt = v => num(v * k, 2);
  const lk = window.mrWhats ? mrWhats.enlaces() : [], an = lk.length ? ' /Annots [' + lk.map(e => `<< /Type /Annot /Subtype /Link /Rect [${pt(e.l)} ${pt(H - e.t - e.h)} ${pt(e.l + e.w)} ${pt(H - e.t)}] /Border [0 0 0] /A << /Type /Action /S /URI /URI (${e.url.replace(/[\\()]/g, '\\$&')}) >> >>`).join(' ') + ']' : '';
  pdf.pon('<< ' + Object.entries(res).filter(([, l]) => l.length).map(([t, l]) => `/${t} << ${l.join(' ')} >>`).join(' ') + ' >>', resN);
  const hojas = pdf.aparta(), hoja = pdf.pon(`<< /Type /Page /Parent ${hojas} 0 R /MediaBox [0 0 ${num(pw, 3)} ${num(ph, 3)}] /TrimBox [0 0 ${num(pw, 3)} ${num(ph, 3)}] /Resources ${resN} 0 R /Contents ${cuerpo} 0 R /Group << /S /Transparency /CS /DeviceRGB /I true >>${an} >>`); pdf.pon(`<< /Type /Pages /Kids [${hoja} 0 R] /Count 1 >>`, hojas);
  const hex = s => '<FEFF' + [...s].flatMap(x => x.length > 1 ? [x.charCodeAt(0), x.charCodeAt(1)] : [x.charCodeAt(0)]).map(v => v.toString(16).padStart(4, '0')).join('').toUpperCase() + '>';
  return pdf.cierra(pdf.pon(`<< /Type /Catalog /Pages ${hojas} 0 R >>`), pdf.pon(`<< /Title ${hex(o.titulo || 'Diseño')} /Producer (DISENO MR) >>`));
}

/* ================= lo que usa la app ================= */
async function prepara(marca) {
  await ensureFonts(); await motorLetras(); if (document.fonts.status === 'loading') await document.fonts.ready;
  const o = { fino: Math.max(2, Math.min(8, 600 / DPI)), soloLetras: true, marca }, c = anotaTodo(o); await Promise.all([...c.fuentes].map(cargaCara)); o.soloLetras = false; return anotaTodo(o);
}
/* q: high | comp | limit (kb) · marca: poner la marca de agua */
async function crea({ q = 'high', kb = 0, marca = false, titulo = '' } = {}) {
  const c = await prepara(marca && wm.img ? { ...wm, img: await loadImg(wm.img) } : null);
  if (q === 'comp') return escribe(c, { ppp: 200, calidad: .8, titulo }); if (q !== 'limit') return escribe(c, { ppp: Infinity, calidad: 1, titulo });
  let b; for (const [ppp, calidad] of [[Infinity, 1], [300, .88], [220, .8], [160, .72], [120, .6], [90, .5], [60, .4]]) { b = await escribe(c, { ppp, calidad, titulo }); if (b.size <= kb * 1024) break; } return b;
}
/* puntos por pulgada de las fotos que se ven, al tamaño de la hoja */
function fotosPpp() {
  const out = []; (function ve(l, m) { for (const o of l) { if (o.visible === false || o.temp || o.placeholder) continue; const t = por(m, o.calcOwnMatrix()); if (isImg(o) && o.getElement()) { const b = recorta(caja(mueve([['M', -o.width / 2, -o.height / 2], ['L', o.width / 2, -o.height / 2], ['L', o.width / 2, o.height / 2], ['L', -o.width / 2, o.height / 2]], t))); if (b) out.push({ o, ppp: DPI / Math.max(Math.hypot(t[0], t[1]), Math.hypot(t[2], t[3])), parte: (b[2] - b[0]) * (b[3] - b[1]) / (W * H) }); } else if (o._objects) ve(o._objects, t); } })(canvas.getObjects(), [1, 0, 0, 1, 0, 0]);
  return out;
}

/* ================= ventana Descargar: hasta qué tamaño se ven nítidas las fotos ================= */
const caja2 = document.createElement('div'); caja2.id = 'dlImp'; caja2.hidden = true; document.getElementById('dlInfo').after(caja2);
const NITIDO = 150; /* puntos por pulgada para verse bien en la mano */
function floja() { const l = fotosPpp().filter(f => f.parte > .12).sort((a, b) => a.ppp - b.ppp); return l[0] || null; }
function aviso(fmt) {
  caja2.hidden = fmt !== 'pdf'; if (caja2.hidden) return; const f = floja(), p = document.createElement('p'), cm = v => Math.round(v / DPI * 2.54); p.textContent = `Hoja de ${cm(W)} × ${cm(H)} cm. `; caja2.replaceChildren(p); if (!f) return;
  const k = f.ppp / NITIDO; if (k >= .98) { p.textContent += 'Las fotos también alcanzan para este tamaño.'; return; }
  p.textContent += `La foto y las letras que dibujó la IA se ven nítidas hasta unos ${Math.max(1, cm(W * k))} × ${Math.max(1, cm(H * k))} cm.`;
  const [iw, ih] = imgDims(f.o); if (Math.max(iw, ih) > 2000 || !canvas.getObjects().includes(f.o)) return;
  const b = document.createElement('button'); b.type = 'button'; b.textContent = '🔍 Mejorar la foto · gratis'; b.onclick = async () => { document.getElementById('dlgDl').close(); canvas.setActiveObject(f.o); await freeUpscale(); canvas.discardActiveObject(); canvas.requestRenderAll(); openDialog('dlgDl'); aviso('pdf'); }; caja2.append(b);
}
window.mrImprenta = { crea, fotosPpp, prepara, aviso };
})();
