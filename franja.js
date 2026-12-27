/* =========================================================
   🎨 Color del degradado: el degradado que va detrás de la dirección, los teléfonos y el horario.
   La IA entrega ese degradado pintado dentro de la foto; aquí se pone encima una capa aparte, justo
   en su lugar y debajo de los datos, con colores que se cambian a mano o se igualan con el gotero.
   ========================================================= */
(function () {
'use strict';
if (typeof canvas === 'undefined' || !window.mrHoja || !window.mrExtras) return;
for (const k of ['mrFranja', 'mrTinta']) if (!EXTRA.includes(k)) EXTRA.push(k);
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; if (t === 'button') e.type = 'button'; return e; };
const FONDOS = ['Franja de datos', 'Fondo de datos'], TRASLAPE = .02; /* el color ya es pleno un poco antes de la orilla, para tapar el tono anterior */
const datos = () => canvas.getObjects().filter(o => o.mrPart === 'dato'), capa = () => canvas.getObjects().find(o => o.mrFranja) || null;
const rgb = h => { const s = new fabric.Color(h).getSource(); return [s[0], s[1], s[2]]; }, aHex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mezcla = (a, b, t) => { a = rgb(a); b = rgb(b); return aHex(a.map((v, i) => v + (b[i] - v) * t)); };
const luz = h => { const [r, g, b] = rgb(h).map(v => (v /= 255) <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); return .2126 * r + .7152 * g + .0722 * b; };
const contraste = (a, b) => { a = luz(a); b = luz(b); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); };
const lado = p => p === 'izquierda' || p === 'derecha';

/* la foto que lleva el degradado: la marcada al crear el diseño o, si no, la que cubre el lienzo */
function base() {
  const l = canvas.getObjects().filter(o => isImg(o) && !o.placeholder && !o.temp && o.visible !== false), m = l.filter(o => o.mrZona).pop(); if (m) return m;
  return l.find(o => { const r = o.getBoundingRect(true, true); return r.width * r.height >= W * H * .6; }) || null;
}
/* dónde está la franja y qué parte del diseño ocupa */
function zona() {
  const b = base(); if (b && b.mrZona) return { pos: b.mrZona.pos, room: b.mrZona.room };
  const t = datos().filter(o => !FONDOS.includes(o.name)).map(o => o.getBoundingRect(true, true)); if (!t.length) return { pos: 'abajo', room: .26 };
  const top = Math.min(...t.map(r => r.top)) / H, fin = Math.max(...t.map(r => r.top + r.height)) / H;
  return (top + fin) / 2 > .5 ? { pos: 'abajo', room: Math.max(.08, Math.min(.6, 1 - top + .03)) } : { pos: 'arriba', room: Math.max(.08, Math.min(.6, fin + .03)) };
}
/* la foto en chiquito, para leer sus colores */
function muestra() {
  const b = base(); if (!b) return null;
  try { const n = 72, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true }), r = b.getBoundingRect(true, true), f = b.toCanvasElement({ multiplier: Math.min(1, 300 / Math.max(r.width, r.height)), withoutShadow: true });
    x.drawImage(f, r.left / W * n, r.top / H * n, r.width / W * n, r.height / H * n); return { n, d: x.getImageData(0, 0, n, n).data }; } catch (e) { return null; }
}
function promedio(m, t) { /* un renglón de la zona: t=0 junto a la foto, t=1 en la orilla */
  const z = zona(), v = z.pos === 'abajo' || z.pos === 'derecha' ? 1 - z.room * (1 - t) : z.room * (1 - t), k = Math.min(m.n - 1, Math.max(0, Math.floor(v * m.n))), s = [0, 0, 0];
  for (let i = 0; i < m.n; i++) { const p = (lado(z.pos) ? i * m.n + k : k * m.n + i) * 4; for (let q = 0; q < 3; q++) s[q] += m.d[p + q] / m.n; } return aHex(s);
}
/* los colores que más se ven en la foto, fuera de la franja, y distintos entre sí */
function deLaFoto() {
  const m = muestra(); if (!m) return []; const z = zona(), g = new Map();
  for (let y = 0; y < m.n; y++) for (let x = 0; x < m.n; x++) {
    const u = (lado(z.pos) ? x : y) / m.n; if (z.pos === 'abajo' || z.pos === 'derecha' ? u > .94 - z.room : u < .06 + z.room) continue;
    const p = (y * m.n + x) * 4, c = [m.d[p], m.d[p + 1], m.d[p + 2]]; if (m.d[p + 3] < 200) continue;
    const k = c.map(v => v >> 5).join(), e = g.get(k) || { n: 0, s: [0, 0, 0] }; e.n++; c.forEach((v, i) => { e.s[i] += v; }); g.set(k, e);
  }
  const l = [...g.values()].map(e => { const c = e.s.map(v => v / e.n), hi = Math.max(...c), sat = hi ? (hi - Math.min(...c)) / hi : 0; return { c, w: Math.sqrt(e.n) * (.25 + sat * (hi / 255)) }; }).sort((a, b) => b.w - a.w), out = [];
  for (const e of l) { if (out.every(o => Math.hypot(...o.map((v, i) => v - e.c[i])) > 62)) out.push(e.c); if (out.length === 7) break; }
  return out.map(aHex);
}

/* ---- la capa ---- */
const opaco = f => f.op == null ? 1 : f.op;
function pintura(f) {
  const total = f.room + TRASLAPE + f.dif, a = f.dif / total, op = opaco(f), en = (c, v) => new fabric.Color(c).setAlpha(+(v * op).toFixed(3)).toRgba();
  const st = [0, .25, .5, .75, 1].map(t => ({ offset: a * t, color: en(f.c1, t * t * (3 - 2 * t)) })); st.push({ offset: 1, color: en(f.c2, 1) });
  const [x1, y1, x2, y2] = { abajo: [0, 0, 0, 1], arriba: [0, 1, 0, 0], derecha: [0, 0, 1, 0], izquierda: [1, 0, 0, 0] }[f.pos];
  return new fabric.Gradient({ type: 'linear', gradientUnits: 'percentage', coords: { x1, y1, x2, y2 }, colorStops: st });
}
function mide(o) {
  const f = o.mrFranja, L = (lado(f.pos) ? W : H) * Math.min(1, f.room + TRASLAPE + f.dif);
  o.set({ width: lado(f.pos) ? L : W, height: lado(f.pos) ? H : L, left: f.pos === 'derecha' ? W - L : 0, top: f.pos === 'abajo' ? H - L : 0, originX: 'left', originY: 'top', scaleX: 1, scaleY: 1, angle: 0, flipX: false, flipY: false }); o.setCoords();
}
const refresca = o => { o.set('fill', pintura(o.mrFranja)); o.dirty = true; };
/* se queda en su lugar: moverla con el dedo dejaría ver el tono pintado abajo; su medida va en «Tamaño» */
const fija = o => o.set({ lockMovementX: true, lockMovementY: true, hasControls: false });
function pone(p) {
  const z = zona(), b = base(), o = new fabric.Rect({ strokeWidth: 0, name: 'Degradado de los datos', objectCaching: false }); o.mrFranja = { ...actual(), ...z, ...p }; mide(o); fija(o); refresca(o);
  canvas.insertAt(o, b ? canvas.getObjects().indexOf(b) + 1 : 0); return o;
}
/* el degradado pintado en la foto pasa a ser una capa con sus mismos colores */
function crea() {
  const b = base(); if (capa() || !b || !b.mrZona || datos().some(o => FONDOS.includes(o.name) && o.visible !== false)) return null;
  previo = null; const o = pone(); canvas.requestRenderAll(); return o;
}
/* para la franja degradada de los estilos de datos: z = {pos, room, dif}, t = [junto a la foto, en la orilla] */
function viste(z, t, oscuro) {
  const o = capa(), b = base(), pintada = b && b.mrZona && b.mrZona.pos === z.pos;
  const c = t || (o && o.mrFranja.pos === z.pos ? [o.mrFranja.c1, o.mrFranja.c2] : pintada ? null : oscuro), p = { op: 1, ...z, ...(c ? { c1: c[0], c2: c[1] } : {}) };
  previo = null; if (o) { o.mrFranja = { ...o.mrFranja, ...p }; o.visible = true; mide(o); refresca(o); } else pone(p); previo = null;
}
/* el mismo degradado suelto, para muestras e imágenes ya armadas */
function trazo(z, [c1, c2], w, h) {
  const f = { op: 1, ...z, c1, c2 }, s = lado(f.pos), L = (s ? w : h) * Math.min(1, f.room + TRASLAPE + f.dif);
  return new fabric.Rect({ left: f.pos === 'derecha' ? w - L : 0, top: f.pos === 'abajo' ? h - L : 0, width: s ? L : w, height: s ? h : L, strokeWidth: 0, fill: pintura(f) });
}
function cambia(p, medida) {
  let o = capa(); const nueva = !o;
  if (nueva) o = pone(p); else { o.mrFranja = { ...o.mrFranja, ...p }; if (medida) mide(o); }
  /* un fondo que ya traían los datos taparía el color nuevo; se esconde y vuelve al quitarlo */
  for (const x of datos()) if (FONDOS.includes(x.name) && x.visible !== false) x.visible = false;
  refresca(o); canvas.requestRenderAll(); histLabel = 'Color del degradado'; pushHistory(); if (nueva) renderLayers(); pinta();
}
function quita() {
  const o = capa(); if (!o) return; if (canvas.getActiveObject() === o) canvas.discardActiveObject(); canvas.remove(o);
  for (const x of datos()) if (FONDOS.includes(x.name)) x.visible = true;
  (function ve(l) { for (const q of l) { for (const k of ['fill', 'stroke']) { const de = original(q, k); if (de) { q.set(k, de); for (let g = q; g; g = g.group) g.dirty = true; } } delete q.mrTinta; if (q._objects) ve(q._objects); } })(canvas.getObjects());
  canvas.requestRenderAll(); histLabel = 'Quitar color del degradado'; pushHistory(); renderLayers(); pinta();
}
/* igualar: el color exacto junto a la foto y apenas más oscuro hacia la orilla */
const iguala = c => cambia({ c1: c, c2: mezcla(c, '#000000', .22) });

/* ---- que las letras se sigan leyendo ---- */
const caja = o => o.getBoundingRect(true, true), dentro = (r, x, y) => x > r.left && x < r.left + r.width && y > r.top && y < r.top + r.height;
function letras() { /* textos e íconos que van directo sobre la franja, con el color que tienen detrás */
  const o = capa(); if (!o || opaco(o.mrFranja) < .6) return []; const f = o.mrFranja, r = caja(o), l = canvas.getObjects(), sobre = l.slice(l.indexOf(o) + 1).filter(x => x.visible !== false && !x.temp && !FONDOS.includes(x.name));
  const textos = sobre.filter(isText).map(x => [x, caja(x)]), tapas = sobre.filter(x => !isText(x) && x.type !== 'group' && (isImg(x) || (typeof x.fill === 'string' ? x.fill && new fabric.Color(x.fill).getAlpha() > .5 : x.fill))).map(x => [x, caja(x)]).filter(([, b]) => textos.some(([, t]) => dentro(b, t.left + t.width / 2, t.top + t.height / 2)));
  const a = f.dif / (f.room + TRASLAPE + f.dif), out = [];
  for (const x of sobre) {
    if (isImg(x) || tapas.some(([t]) => t === x) || (!isText(x) && x.mrPart !== 'dato')) continue;
    const b = caja(x), cx = b.left + b.width / 2, cy = b.top + b.height / 2; if (!dentro(r, cx, cy) || tapas.some(([, t]) => dentro(t, cx, cy))) continue;
    let t = lado(f.pos) ? (cx - r.left) / r.width : (cy - r.top) / r.height; if (f.pos === 'arriba' || f.pos === 'izquierda') t = 1 - t; if (t < a * .7) continue;
    const fondo = mezcla(f.c1, f.c2, Math.max(0, (t - a) / (1 - a)));
    (function ve(q) { if (q._objects) return q._objects.forEach(ve); for (const k of ['fill', 'stroke']) { const c = q[k]; if (typeof c !== 'string' || !c || c === 'transparent' || (k === 'stroke' && !+q.strokeWidth)) continue; const s = new fabric.Color(c).getAlpha(); if (s > .3) out.push({ raiz: x, q, k, c: '#' + new fabric.Color(c).toHex(), s, fondo }); } })(x);
  }
  return out;
}
const flojas = () => letras().filter(e => isText(e.raiz) && e.k === 'fill' && contraste(e.c, e.fondo) < 3);
/* mrTinta guarda el color original y el ajustado: así se puede volver al original si la franja cambia otra vez */
function original(q, k) { const t = q.mrTinta && q.mrTinta[k]; return t && t[1] === q[k] ? t[0] : null; }
function ajusta() {
  for (const e of letras()) {
    const de = original(e.q, e.k); if (de && contraste(e.c, e.fondo) < 4.5) e.c = '#' + new fabric.Color(de).toHex();
    else if (contraste(e.c, e.fondo) >= 4.5) continue;
    const meta = luz(e.fondo) > .18 ? '#000000' : '#ffffff'; let c = e.c;
    for (let t = .1; t <= 1.001 && contraste(c, e.fondo) < 4.5; t += .1) c = mezcla(e.c, meta, t);
    const pon = e.s < 1 ? new fabric.Color(c).setAlpha(e.s).toRgba() : c; e.q.mrTinta = { ...e.q.mrTinta, [e.k]: [de || e.q[e.k], pon] }; e.q.set(e.k, pon); e.q.dirty = e.raiz.dirty = true;
  }
  canvas.requestRenderAll(); histLabel = 'Ajustar letras'; pushHistory(); renderProps(); pinta();
}

/* ---- panel ---- */
const p = el('section', 'txHoja frHoja'); p.setAttribute('aria-label', 'Color del degradado');
p.innerHTML = `<div class="txTop"><b>Color del degradado</b><button type="button" class="exOk">Listo</button></div><div class="txCuerpo">
<button type="button" class="frGota" data-fr="gota">💧 Igualar con el gotero</button>
<div class="frAviso" role="status" hidden><span>Con este color las letras casi no se leen.</span><button type="button" data-fr="letras">Ajustar letras</button></div>
<p data-fr="tit">Colores de tu foto</p><div class="exFila" data-fr="foto" role="group" aria-label="Colores de tu foto"></div>
<div class="frDos">${[['c1', 'Junto a la foto'], ['c2', 'En la orilla']].map(([k, n]) => `<div><span>${n}</span><input type="color" data-c="${k}" aria-label="Color: ${n}"><button type="button" data-g="${k}" aria-label="Gotero: ${n}" title="Tomar con el gotero">💧</button></div>`).join('')}</div>
${[['dif', 'Difuminado', 1, 35], ['room', 'Tamaño', 8, 60], ['op', 'Fuerza', 10, 100]].map(([k, n, a, b]) => `<label class="txNum"><span>${n}</span><input type="range" data-r="${k}" min="${a}" max="${b}"><output></output></label>`).join('')}
<button type="button" class="frQuita" data-fr="quita">Dejarlo como estaba</button></div>`;
document.body.append(p);
const x = k => p.querySelector('[data-fr=' + k + ']'), gotero = f => mrExtras.gotero(f);
let previo = null, sello = '';
const actual = () => { const o = capa(); if (o) return o.mrFranja; if (!previo) { const m = muestra(); previo = { c1: m ? promedio(m, .06) : '#3a2010', c2: m ? promedio(m, .97) : '#140b06' }; } return { dif: .05, op: 1, ...previo, ...zona() }; };
const firma = () => JSON.stringify([capa() && capa().mrFranja, base() && base().mrZona, W, H]);
function pinta() {
  sello = firma(); const f = actual(), hay = !!capa();
  for (const k of ['c1', 'c2']) p.querySelector('[data-c=' + k + ']').value = f[k];
  for (const r of p.querySelectorAll('[data-r]')) { const v = Math.round((r.dataset.r === 'op' ? opaco(f) : f[r.dataset.r]) * 100); r.value = v; r.nextElementSibling.textContent = v + '%'; }
  x('foto').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', hay && b.title === f.c1));
  p.querySelector('.frAviso').hidden = !flojas().length; x('quita').disabled = !hay; mrHoja.acomoda();
}
function colores() {
  const l = deLaFoto(); x('tit').hidden = x('foto').hidden = !l.length;
  x('foto').replaceChildren(...l.map(c => { const b = el('button', 'exCol'); b.style.setProperty('--c', c); b.title = c; b.setAttribute('aria-label', 'Igualar a ' + c); b.onclick = () => iguala(c); return b; }));
}
function abre() {
  if (!base() && !datos().length && !capa()) return toast('Primero crea o abre un diseño con foto');
  const a = canvas.getActiveObject(); if (a && a.isEditing) a.exitEditing(); if (window.desenfoque) desenfoque.cerrar();
  previo = null; colores(); mrHoja.abre(p); p.querySelector('.txCuerpo').scrollTop = 0; pinta();
}
p.querySelector('.exOk').onclick = () => { mrHoja.cierra(p); renderProps(); };
x('gota').onclick = () => gotero(iguala); x('letras').onclick = ajusta; x('quita').onclick = quita;
p.addEventListener('input', e => { const d = e.target.dataset; if (d.c) cambia({ [d.c]: e.target.value }); else if (d.r) cambia({ [d.r]: +e.target.value / 100 }, d.r !== 'op'); });
p.addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (b) gotero(c => cambia({ [b.dataset.g]: c })); });
/* tocar el degradado lo elige y abre sus colores, también en diseños hechos antes de que fuera una capa */
let toque = null;
canvas.on('mouse:down:before', e => { const o = capa(), t = e.e.touches; if (o) fija(o); toque = t && t.length > 1 ? null : { a: canvas.getActiveObject(), x: e.pointer.x, y: e.pointer.y, t: Date.now() }; });
for (const e of ['selection:created', 'selection:updated']) canvas.on(e, () => { const o = capa(); if (o) fija(o); });
canvas.on('mouse:up', e => {
  const q = toque, t = e.target; toque = null; if (!q || !t || Date.now() - q.t > 500 || Math.hypot(e.pointer.x - q.x, e.pointer.y - q.y) > 8 || t === q.a && (t.__corner || t.mrFranja) || canvas.getActiveObject() !== t) return;
  if (zone || canvas.isDrawingMode || t.__crop || document.body.classList.contains('dfOn') || document.querySelector('#cutBar.show,#wandBar.show,#drawBar.show,#eraseBar.show')) return;
  let o = t.mrFranja ? t : null;
  if (!o && t === base() && t.mrZona) {
    const r = { left: 0, top: 0, width: W, height: H }, z = t.mrZona, w = canvas.getPointer(e.e); if (lado(z.pos)) r.width *= z.room; else r.height *= z.room;
    if (z.pos === 'derecha') r.left = W - r.width; if (z.pos === 'abajo') r.top = H - r.height; if (!dentro(r, w.x, w.y) || !(o = crea())) return;
    canvas.setActiveObject(o); renderLayers(); histLabel = 'Degradado en su capa'; pushHistory();
  }
  if (o) setTimeout(abre, 0);
});
/* deshacer o cambiar de diseño vuelve a crear las capas */
canvas.on('after:render', () => { if (restoring || !p.classList.contains('show') || sello === firma()) return; previo = null; colores(); pinta(); });

const tool = document.getElementById('tDatos') || document.getElementById('tStickers');
if (tool) { const b = el('button'); b.id = 'tFranja'; b.title = 'Cambiar el degradado que va detrás de la dirección, teléfonos y horario'; b.innerHTML = '<span class="i">🎨</span>Color del degradado'; b.onclick = abre; tool.after(b); }
window.mrFranja = { abre, crea, viste, trazo, mezcla, refresca, hay: capa, de: o => !!o && (!!o.mrFranja || o.mrPart === 'dato' || (isImg(o) && o === base() && (!!o.mrZona || !!capa() || datos().length > 0))) };
try { renderProps(); } catch (e) {}
})();
