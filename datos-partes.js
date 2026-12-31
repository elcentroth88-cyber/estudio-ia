/* =========================================================
   ✏ Datos por partes: el ícono, el nombre, los números y el fondo de una pieza de datos quedan
   sueltos para editarlos uno por uno, pero recuerdan que van juntos (mrSuelta) para moverlos,
   cambiarles la plantilla o vestirlos de una vez con colores, sombra y trazo.
   ========================================================= */
(() => {
if (!EXTRA.includes('mrSuelta')) EXTRA.push('mrSuelta');
const lum = c => [1, 3, 5].reduce((s, k, i) => s + [.2126, .7152, .0722][i] * Math.pow(parseInt(c.slice(k, k + 2), 16) / 255, 2.2), 0);
const nada = c => !c || c === 'transparent' || typeof c === 'string' && new fabric.Color(c).getAlpha() < .05;

/* ================= qué es cada parte ================= */
const TAPAS = /^(Tarjeta|Fondo de horario|Barra|Botón|Listón|Filo de tarjeta)$/;
function rol(o) {
  if (isText(o)) return /^(Sucursal|Título|Días)/.test(o.name || '') ? 'tit' : 'txt';
  return o.name === 'Ícono' ? 'ic' : o.name === 'Círculo' ? 'aro' : /^(Línea|Marco)$/.test(o.name || '') ? 'linea' : TAPAS.test(o.name || '') ? 'tapa' : 'fondo';
}
/* letras e íconos que van sobre una tarjeta, botón o barra de color */
function sobreTapa(l) {
  const c = o => o.getBoundingRect(true, true), t = l.filter(o => rol(o) === 'tapa' && o.name !== 'Filo de tarjeta').map(c);
  return new Set(l.filter(o => { if (!/^(tit|txt|ic)$/.test(rol(o))) return false; const b = c(o), x = b.left + b.width / 2, y = b.top + b.height / 2; return t.some(q => x > q.left && x < q.left + q.width && y > q.top && y < q.top + q.height); }));
}
/* si la plantilla tiene letras sobre la foto y otras sobre un botón, el color es para las primeras: las del botón ya contrastan con él */
function libres(l) {
  const s = l.some(o => o.mrSuelta) ? new Set(l.filter(o => o.mrSuelta && o.mrSuelta.c)) : sobreTapa(l), hay = r => l.some(o => rolDe(o) === r && !s.has(o));
  const m = { tit: hay('tit'), txt: hay('txt'), ic: hay('ic') }; return o => !(s.has(o) && m[rolDe(o)]);
}
const rolDe = o => o.mrSuelta ? o.mrSuelta.r : rol(o);
/* del fondo cambia de color la pieza que lo cubre; los adornos de encima se quedan */
function base(l) {
  const f = l.filter(o => rolDe(o) === 'fondo').flatMap(o => o._objects || [o]).filter(o => !nada(o.fill)), area = o => o.width * o.height * Math.abs(o.scaleX * o.scaleY), M = Math.max(0, ...f.map(area));
  return f.find(o => area(o) >= M * .6) || null;
}

/* ================= vestirla ================= */
const TRAZO = [0, .05, .085, .13], SOMBRA = [0, 18, 45, 85];
const centrado = (o, fn) => { const p = o.group ? null : o.getCenterPoint(), l = o.left, t = o.top, c = o.originX === 'center'; fn(); if (c) o.set({ left: l, top: t }); else if (p) o.setPositionByOrigin(p, 'center', 'center'); o.setCoords(); };
/* look: tit, txt, ic y bg son colores; tz y so van de 0 a 3 con su color tc y sc. Lo que no viene se queda como en la plantilla. */
function viste(l, k) {
  if (!k) return;
  const aro = l.find(o => rolDe(o) === 'aro' && !nada(o.fill)), libre = libres(l);
  for (const o of l) {
    const r = rolDe(o), texto = isText(o), pinta = libre(o);
    if (pinta && r === 'tit' && k.tit) o.set('fill', k.tit);
    if (pinta && r === 'txt' && k.txt) o.set('fill', k.txt);
    if (k.ic) {
      if (pinta && r === 'ic') o.set('fill', aro ? lum(k.ic) > .3 ? '#1a120d' : '#ffffff' : k.ic);
      if (r === 'aro') o.set(nada(o.fill) ? 'stroke' : 'fill', k.ic);
      if (r === 'linea') o.set(nada(o.fill) ? 'stroke' : 'fill', k.ic);
    }
    const lleno = r === 'aro' && !nada(o.fill), suelto = r === 'ic' && !aro;
    if (k.tz != null) {
      if (texto) o.set({ outerWidth: o.fontSize * TRAZO[k.tz], outerColor: k.tc || '#000000' });
      else if (lleno || suelto) centrado(o, () => o.set({ paintFirst: 'stroke', strokeLineJoin: 'round', stroke: k.tz ? k.tc || '#000000' : null, strokeWidth: k.tz ? o.width * TRAZO[k.tz] * (suelto ? 1.7 : .6) : 0 }));
    }
    if (k.so != null) {
      const c = k.sc || '#000000', n = SOMBRA[k.so];
      if (texto) o.set({ shadow: null, dropShadow: false, tfx: n ? 'shadow' : 'none', fxColor: c, fxAmt: n, fxDir: 75 });
      else if (lleno || suelto) { const q = o.width * .9; o.set('shadow', n ? new fabric.Shadow({ color: c, blur: q * .08 * (.3 + n / 67), offsetX: q * .0006 * n, offsetY: q * .0023 * n }) : null); }
    }
    o.dirty = true; if (o.group) o.group.dirty = true;
  }
  const b = k.bg && base(l); if (b) { b.set('fill', k.bg); b.dirty = true; for (let g = b.group; g; g = g.group) g.dirty = true; }
}

/* ================= la pieza y sus partes ================= */
const vivos = () => canvas.getObjects();
/* todas las partes de la misma pieza; si se duplicó, solo las de esa copia */
function familia(o) {
  if (!o) return [];
  if (o.type === 'activeSelection') { const l = o.getObjects(), f = l.length ? familia(l[0]) : []; return f.length && l.every(x => f.includes(x)) ? f : []; }
  if (o.mrPieza) return [o]; if (!o.mrSuelta) return [];
  const l = vivos().filter(x => x.mrSuelta && x.mrSuelta.id === o.mrSuelta.id); if (new Set(l.map(x => x.mrSuelta.i)).size === l.length) return l;
  const g = [[]]; for (const x of l) { const u = g[g.length - 1]; if (u.length && x.mrSuelta.i <= u[u.length - 1].mrSuelta.i) g.push([x]); else u.push(x); } return g.find(u => u.includes(o));
}
const partes = f => f.length === 1 && f[0].mrPieza ? f[0]._objects : f, datos = f => f[0] && (f[0].mrPieza || f[0].mrSuelta.d) || null;
function elige(l) { canvas.discardActiveObject(); const q = l.filter(o => !o.lockedLayer && o.visible !== false); if (q.length) canvas.setActiveObject(q.length > 1 ? new fabric.ActiveSelection(q, { canvas }) : q[0]); canvas.requestRenderAll(); renderLayers(); renderProps(); }
/* deja sueltas las partes de un grupo, en su mismo lugar */
function separa(g) {
  const d = g.mrPieza, id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), op = g.opacity == null ? 1 : g.opacity, i = vivos().indexOf(g), l = g._objects.slice(), tapa = sobreTapa(l);
  canvas.discardActiveObject(); g._restoreObjectsState(); canvas.remove(g);
  l.forEach((o, n) => { o.mrSuelta = { id, i: n, r: rol(o), c: tapa.has(o) || undefined, d }; o.opacity = (o.opacity == null ? 1 : o.opacity) * op; canvas.insertAt(o, i + n); o.setCoords(); });
  return l;
}
function porPartes(g, punto) {
  if (!g || !g.mrPieza || g.lockedLayer) return; const l = separa(g), q = punto && l.slice().reverse().find(o => rolDe(o) !== 'fondo' && o.containsPoint(punto, null, true));
  elige(q ? [q] : l); histLabel = 'Datos por partes'; pushHistory(); toast('Listo: toca cualquier parte para editarla.', 5000);
}
/* cambia la pieza por otra ya armada, con el mismo centro, tamaño y giro */
function reemplaza(l, g) {
  const act = canvas.getActiveObject(); if (act) canvas.discardActiveObject();
  const cajas = l.map(o => o.getBoundingRect(true, true)), m = (k, f) => Math[f](...cajas.map(k)), x = (m(b => b.left, 'min') + m(b => b.left + b.width, 'max')) / 2, y = (m(b => b.top, 'min') + m(b => b.top + b.height, 'max')) / 2;
  const t = l[0].mrPieza ? l : l.filter(isText), e = (t.length ? t : l).map(o => Math.abs(o.scaleX)).sort((a, b) => a - b), s = e[e.length >> 1], ang = l.map(o => o.angle || 0), i = Math.min(...l.map(o => vivos().indexOf(o))), ancho = m(b => b.left + b.width, 'max') - m(b => b.left, 'min');
  const z = Math.min(s, g.width * s > ancho * 1.6 ? ancho * 1.6 / g.width : s); g.set({ scaleX: z, scaleY: z, angle: ang.every(a => Math.abs(a - ang[0]) < .1) ? ang[0] : 0 });
  if (l.length === 1) g.opacity = l[0].opacity; g.setPositionByOrigin(new fabric.Point(x, y), 'center', 'center'); canvas.remove(...l); canvas.insertAt(g, i); g.setCoords();
}

/* ================= botones para el panel y la barra ================= */
const actual = () => familia(canvas.getActiveObject());
const suelta = o => { const f = familia(o); return f.length && !(f.length === 1 && f[0].mrPieza) && o.type !== 'activeSelection' && f.length > 1; };
function botones(o) {
  const f = familia(o); if (!f.length) return '';
  return `<div class="pzProp"><button type="button" class="pri" onclick="mrSueltas.abre()">🎨 Colores, sombra y trazo</button>${o.mrPieza ? '<button type="button" onclick="mrSueltas.porPartes(canvas.getActiveObject())">✂ Editar por partes</button>' : ''}${suelta(o) ? '<button type="button" onclick="mrSueltas.todo()">⬚ Elegir toda la pieza</button>' : ''}<button type="button" onclick="mrSueltas.cambia()">✏ Cambiar datos o plantilla</button></div>`;
}
const cambia = () => mrPiezas.abre('suelta', canvas.getActiveObject()).catch(alertErr), todo = () => elige(actual());
function barra(o, B) { /* los mismos, para la barra del elemento */
  const f = familia(o); if (!f.length) return [];
  return [B('palette', o.type === 'activeSelection' || o.mrPieza ? 'Colores y trazo' : 'Colores de todo', 'Colores, sombra y trazo de toda la pieza', () => abre()), ...(o.mrPieza ? [B('scissors', 'Por partes', 'Editar cada parte por separado', () => porPartes(o))] : []), ...(suelta(o) ? [B('group', 'Elegir todo', 'Elegir toda la pieza para moverla', todo)] : []), B('pencil', 'Cambiar datos', 'Cambiar los datos o la plantilla', cambia)];
}

/* ================= panel de colores, sombra y trazo ================= */
const p = document.createElement('section'); p.className = 'txHoja frHoja pzHoja'; p.setAttribute('aria-label', 'Colores, sombra y trazo');
const color = (k, n) => `<div data-fila="${k}"><span>${n}</span><input type="color" data-c="${k}" aria-label="${n}"><button type="button" data-g="${k}" aria-label="Gotero: ${n}" title="Tomar un color del diseño">💧</button></div>`;
const nivel = (k, n) => `<div class="pzNivel" data-n="${k}" role="group" aria-label="${n}">${['No', ...(k === 'tz' ? ['Fino', 'Medio', 'Grueso'] : ['Suave', 'Media', 'Fuerte'])].map((t, i) => `<button type="button" data-v="${i}">${t}</button>`).join('')}</div>`;
p.innerHTML = `<div class="txTop"><b>Colores, sombra y trazo</b><button type="button" class="exOk">Listo</button></div><div class="txCuerpo">
<div class="frDos">${color('tit', 'Nombres')}${color('txt', 'Datos')}${color('ic', 'Ícono y líneas')}${color('bg', 'Fondo')}</div>
<p>Trazo</p>${nivel('tz', 'Trazo')}<div class="frDos pzUno">${color('tc', 'Color del trazo')}</div>
<p>Sombra</p>${nivel('so', 'Sombra')}<div class="frDos pzUno">${color('sc', 'Color de la sombra')}</div>
<button type="button" class="frQuita">Volver a los colores de la plantilla</button></div>`;
document.body.append(p);
let meta = null, sello = '';
/* se busca de nuevo cada vez: deshacer crea otros objetos */
const mia = () => { if (!meta) return []; const o = vivos().find(x => x === meta.o) || vivos().find(x => meta.id ? x.mrSuelta && x.mrSuelta.id === meta.id : x.mrPieza); return familia(o); };
const fija = o => { meta = { o, id: o.mrSuelta && o.mrSuelta.id }; };
const seña = f => JSON.stringify([f.length, (datos(f) || {}).look, f.map(o => o.fill)]);
function pinta() {
  const f = mia(); if (!f.length) return cierra(); const l = partes(f), k = (datos(f) || {}).look || {}, libre = libres(l), uno = r => l.find(o => rolDe(o) === r && libre(o)), b = base(l), solido = c => typeof c === 'string' ? c : c && c.colorStops ? c.colorStops[0].color : '#000000';
  const aro = uno('aro'), ic = aro || uno('ic') || uno('linea'), hay = { tit: uno('tit'), txt: uno('txt'), ic, bg: b }; sello = seña(f);
  for (const c of ['tit', 'txt', 'ic', 'bg']) { const o = hay[c]; p.querySelector(`[data-fila=${c}]`).hidden = !o; if (o) p.querySelector(`[data-c=${c}]`).value = hex(solido(nada(o.fill) ? o.stroke : o.fill)); }
  p.querySelector('[data-c=tc]').value = k.tc || '#000000'; p.querySelector('[data-c=sc]').value = k.sc || '#000000';
  const t = l.filter(isText), nv = { tz: k.tz != null ? k.tz : 0, so: k.so != null ? k.so : t.some(o => o.shadow) ? 1 : 0 };
  for (const n of ['tz', 'so']) { for (const x of p.querySelector(`[data-n=${n}]`).children) x.setAttribute('aria-pressed', String(+x.dataset.v === nv[n])); p.querySelector(`[data-fila=${n === 'tz' ? 'tc' : 'sc'}]`).parentElement.hidden = !nv[n]; }
  mrHoja.acomoda();
}
let reloj = 0;
const guarda = () => { clearTimeout(reloj); reloj = setTimeout(() => { histLabel = 'Colores de los datos'; pushHistory(); renderLayers(); }, 250); };
function aplica(q) {
  const f = mia(); if (!f.length) return; const look = { ...((datos(f) || {}).look || {}), ...q };
  /* solo se toca lo que se cambió: una parte pintada a mano conserva lo demás */
  const solo = { ...q }; if ('tc' in q) solo.tz = look.tz || 0; if ('sc' in q) solo.so = look.so == null ? 1 : look.so; if ('tz' in q) solo.tc = look.tc; if ('so' in q) solo.sc = look.sc;
  viste(partes(f), solo); for (const o of f) if (o.mrPieza) o.mrPieza = { ...o.mrPieza, look }; else o.mrSuelta = { ...o.mrSuelta, d: { ...o.mrSuelta.d, look } };
  canvas.requestRenderAll(); pinta(); guarda();
}
function abre(o = canvas.getActiveObject()) {
  const f = familia(o); if (!f.length) return toast('Primero toca los datos de tu diseño'); const a = canvas.getActiveObject(); if (a && a.isEditing) a.exitEditing(); if (window.desenfoque) desenfoque.cerrar();
  fija(f[0]); mrHoja.abre(p); p.querySelector('.txCuerpo').scrollTop = 0; pinta();
}
function cierra() { meta = null; mrHoja.cierra(p); }
p.querySelector('.exOk').onclick = () => { cierra(); renderProps(); };
p.addEventListener('input', e => { const c = e.target.dataset.c; if (c) aplica({ [c]: e.target.value }); });
p.addEventListener('click', e => {
  const g = e.target.closest('[data-g]'), n = e.target.closest('[data-v]');
  if (g) mrExtras.gotero(c => aplica({ [g.dataset.g]: c })); else if (n) aplica({ [n.parentElement.dataset.n]: +n.dataset.v });
});
p.querySelector('.frQuita').onclick = async () => {
  const f = mia(), d = datos(f); if (!d) return;
  try { const l = await mrPiezas.pon({ ...d, look: null }, f); if (l) { fija(l[0]); pinta(); } } catch (e) { alertErr(e); }
};
canvas.on('after:render', () => { if (restoring || !p.classList.contains('show')) return; const f = mia(); if (!f.length) cierra(); else if (sello !== seña(f)) pinta(); });

window.mrSueltas = { viste, familia, datos, separa, reemplaza, elige, porPartes, botones, barra, abre, cambia, todo };
try { renderProps(); } catch (e) {}
})();
