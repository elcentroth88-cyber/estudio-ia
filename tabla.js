/* =========================================================
   🧾 Tablas para menús y listas de precios.
   Se escriben los productos (o se pega la lista) y la app los acomoda.
   Queda como una sola pieza que se puede volver a abrir y cambiar.
   ========================================================= */
(function () {
'use strict';
if (typeof canvas === 'undefined') return;
const get = id => document.getElementById(id), $t = s => dlg.querySelector(s);
if (!EXTRA.includes('mrTabla')) EXTRA.push('mrTabla');
/* linea: cómo se separan los renglones; banda: el título va sobre una franja */
const ESTILOS = {
  puntos: { n: 'Puntitos', panel: 1, linea: 'puntos', c: ['#fff8ec', '#2b1a10', '#c1121f'] },
  bandas: { n: 'Bandas', panel: 1, linea: 'bandas', banda: 1, c: ['#ffffff', '#1c1c1c', '#c1121f'] },
  cuadros: { n: 'Cuadrícula', panel: 1, linea: 'cuadros', banda: 1, c: ['#ffffff', '#1c1c1c', '#0b57d0'] },
  rayas: { n: 'Rayitas', panel: 1, linea: 'rayas', c: ['#ffffff', '#1c1c1c', '#0a7a3a'] },
  pizarra: { n: 'Pizarra', panel: 1, linea: 'puntos', marco: 1, c: ['#1d2420', '#f5f2e8', '#ffcc33'] },
  libre: { n: 'Sin fondo', panel: 0, linea: 'puntos', c: ['#000000', '#ffffff', '#ffcc00'] }
};
const COL = ['fondo', 'letra', 'acento'], colores = l => Object.fromEntries(COL.map((k, i) => [k, l[i]]));
const vacia = () => ({ titulo: '', cols: 1, heads: ['', '', '', ''], filas: [fila(), fila(), fila()], estilo: 'puntos', bloques: 1, letra: 100, ft: 'Anton', fx: 'Poppins', c: colores(ESTILOS.puntos.c), pesos: true, W, H });
const fila = (n = '', p = []) => ({ t: 'p', n, p: [0, 1, 2, 3].map(i => p[i] || '') });
const copia = d => JSON.parse(JSON.stringify(d));
const llena = f => f.n.trim() || (f.t === 'p' && f.p.some(x => x.trim()));

/* ================= armar la pieza ================= */
const claro = h => { const s = new fabric.Color(h).getSource().slice(0, 3).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * s[0] + .7152 * s[1] + .0722 * s[2]; };
const encima = h => claro(h) > .35 ? '#111111' : '#ffffff', tenue = (h, a) => new fabric.Color(h).setAlpha(a).toRgba();
function piezas(d, fs) {
  const E = ESTILOS[d.estilo] || ESTILOS.puntos, C = d.c, out = [], ancho = d.W * .86, m = fs * (E.panel ? 1.1 : .5), sep = fs * 1.8;
  const T = (txt, x, y, w, o) => new fabric.FancyText(txt, { left: x, top: y, width: Math.max(4, w), fontFamily: d.fx, fontSize: fs, fontWeight: '600', fill: C.letra, textAlign: 'left', lineHeight: 1.1, name: 'Texto', ...o });
  const mide = (txt, o) => T(txt, 0, 0, 1e5, o).calcTextWidth();
  const R = (x, y, w, h, fill, o) => out.push(new fabric.Rect({ left: x, top: y, width: w, height: h, fill, strokeWidth: 0, objectCaching: false, ...o }));
  const L = (x1, y1, x2, y2, col, g, dash) => out.push(new fabric.Line([x1, y1, x2, y2], { stroke: col, strokeWidth: g, strokeDashArray: dash, strokeLineCap: dash ? 'round' : 'butt', objectCaching: false }));
  const filas = d.filas.filter(llena), nb = d.bloques === 2 && filas.length > 3 ? 2 : 1, bw = (ancho - m * 2 - sep * (nb - 1)) / nb, hay = d.heads.slice(0, d.cols).some(h => h.trim());
  const cel = E.linea === 'cuadros' || E.linea === 'bandas' ? fs * .55 : 0, aire = fs * (E.linea === 'puntos' ? .28 : .42), pr = { fontWeight: '800', fill: E.linea === 'puntos' ? C.acento : C.letra };
  let y = m; const fijos = [];
  if (d.titulo.trim()) {
    const t = T(d.titulo.trim(), m, y, ancho - m * 2, { fontFamily: d.ft, fontSize: fs * 2.1, fontWeight: 'normal', textAlign: 'center', lineHeight: 1, fill: E.banda ? encima(C.acento) : C.acento });
    if (E.banda) { t.set('top', fs * .7); fijos.push(['banda', t.height + fs * 1.4]); y = t.height + fs * 2.1; } else y += t.height + fs * .7;
    fijos.push(['t', t]);
  }
  /* ancho de cada precio */
  let pw = Array.from({ length: d.cols }, (_, j) => Math.max(0, ...filas.filter(f => f.t === 'p' && f.p[j].trim()).map(f => mide(f.p[j].trim(), pr)), hay && d.heads[j].trim() ? mide(d.heads[j].trim(), { fontSize: fs * .8, fontWeight: '700' }) : 0)).map(w => w ? w + fs * .9 : 0);
  const tot = pw.reduce((a, b) => a + b, 0), k = tot > bw * .62 ? bw * .62 / tot : 1; pw = pw.map(w => w * k); const nw = bw - tot * k - cel;
  let justo = false;
  const med = filas.map(f => {
    if (f.t === 's') { const t = T(f.n.trim(), 0, 0, bw - cel * 2, { fontFamily: d.ft, fontWeight: 'normal', fontSize: fs * 1.35, fill: E.linea === 'puntos' || E.linea === 'rayas' ? C.acento : encima(C.acento) }); return { f, t, h: t.height + fs * (E.linea === 'puntos' ? .8 : .7) }; }
    const [a, ...b] = f.n.trim().split('\n'), t = T(a || ' ', 0, 0, nw - fs * .3), x = b.join('\n').trim(), s = x ? T(x, 0, 0, nw - fs * .3, { fontSize: fs * .72, fontWeight: '400', opacity: .8 }) : null;
    const p = pw.map((w, j) => f.p[j].trim() && w ? T(f.p[j].trim(), 0, 0, w - fs * .2, { ...pr, textAlign: 'right' }) : null);
    if (Math.max(...f.n.split(/\s+/).map(w => mide(w || ' '))) > nw - fs * .3) justo = true; /* una palabra no cabe y taparía el precio */
    return { f, t, s, p, h: Math.max(t.height + (s ? s.height + fs * .12 : 0), ...p.map(q => q ? q.height : 0)) + aire * 2 };
  });
  /* dos columnas: se parte a la mitad de la altura y una sección nunca queda sola abajo */
  const bloques = [med]; if (nb === 2) { const total = med.reduce((a, r) => a + r.h, 0); let s = 0, i = 0; while (i < med.length - 1 && s + med[i].h / 2 < total / 2) s += med[i++].h; if (i > 1 && med[i - 1].f.t === 's') i--; bloques.splice(0, 1, med.slice(0, i), med.slice(i)); }
  const y0 = y; let fin = y;
  bloques.forEach((l, b) => {
    const x = m + b * (bw + sep); let yy = y0, par = 0;
    const cols = []; { let cx = x + nw + cel; for (const w of pw) { cols.push(cx); cx += w; } }
    if (hay) {
      const hh = fs * 1.5; if (cel) R(x, yy, bw, hh, tenue(C.acento, .22));
      d.heads.slice(0, d.cols).forEach((h, j) => { if (h.trim() && pw[j]) out.push(T(h.trim(), cols[j], yy + fs * .35, pw[j] - fs * .2 - cel * .3, { fontSize: fs * .8, fontWeight: '700', textAlign: 'right' })); }); yy += hh;
    }
    const arriba = yy;
    for (const r of l) {
      if (r.f.t === 's') {
        if (E.linea === 'puntos') { r.t.set({ left: x, top: yy + fs * .5 }); } else if (E.linea === 'rayas') { r.t.set({ left: x, top: yy + fs * .45 }); L(x, yy + r.h, x + bw, yy + r.h, C.acento, Math.max(2, fs * .09)); }
        else { R(x, yy, bw, r.h, C.acento); r.t.set({ left: x + cel, top: yy + fs * .35 }); }
        out.push(r.t); yy += r.h; par = 0; continue;
      }
      if (E.linea === 'bandas' && par++ % 2 === 0) R(x, yy, bw, r.h, tenue(C.acento, .1));
      const ty = yy + aire; r.t.set({ left: x + cel, top: ty }); out.push(r.t); if (r.s) { r.s.set({ left: x + cel, top: ty + r.t.height + fs * .12 }); out.push(r.s); }
      const baja = d.cols === 1 && r.t.textLines.length > 1 ? r.t.height - fs * 1.13 : 0; /* el precio va junto al último renglón del nombre */
      r.p.forEach((q, j) => { if (!q) return; q.set({ left: cols[j] - cel * .5, top: ty + baja }); out.push(q); });
      if (E.linea === 'puntos' && d.cols === 1 && r.p[0]) { const a = x + cel + r.t.getLineWidth(r.t.textLines.length - 1) + fs * .45, z = cols[0] + pw[0] - fs * .2 - r.p[0].calcTextWidth() - fs * .45, g = Math.max(1.5, fs * .09), py = ty + baja + fs * .86; if (z - a > fs * .5) L(a, py, z, py, tenue(C.letra, .55), g, [.01, g * 3.2]); }
      yy += r.h;
      if (E.linea === 'rayas') L(x, yy, x + bw, yy, tenue(C.letra, .22), Math.max(1, fs * .05));
      if (E.linea === 'cuadros') L(x, yy, x + bw, yy, tenue(C.letra, .35), Math.max(1, fs * .05));
    }
    if (E.linea === 'cuadros' && l.length) { const g = Math.max(1, fs * .05); R(x, y0, bw, yy - y0, 'rgba(0,0,0,0)', { stroke: tenue(C.letra, .35), strokeWidth: g });
      /* las rayas de arriba abajo se interrumpen en las secciones */
      let a = arriba; const corta = z => { if (z > a) pw.forEach((w, j) => { if (w) L(cols[j] - cel * .2, a, cols[j] - cel * .2, z, tenue(C.letra, .35), g); }); }; let q = arriba; for (const r of l) { if (r.f.t === 's') { corta(q); a = q + r.h; } q += r.h; } corta(q); }
    fin = Math.max(fin, yy);
  });
  const alto = fin + m, fondo = [];
  if (E.panel) fondo.push(new fabric.Rect({ left: 0, top: 0, width: ancho, height: alto, rx: fs * .5, ry: fs * .5, fill: C.fondo, strokeWidth: 0, objectCaching: false }));
  else fondo.push(new fabric.Rect({ left: 0, top: 0, width: ancho, height: alto, fill: 'rgba(0,0,0,0)', strokeWidth: 0, objectCaching: false })); /* margen invisible: que no se corten los acentos */
  if (E.marco) fondo.push(new fabric.Rect({ left: fs * .4, top: fs * .4, width: ancho - fs * .8, height: alto - fs * .8, rx: fs * .3, ry: fs * .3, fill: 'rgba(0,0,0,0)', stroke: C.acento, strokeWidth: Math.max(2, fs * .08), objectCaching: false }));
  for (const [q, v] of fijos) if (q === 'banda') { const r = Math.min(fs * .5, v / 2); fondo.push(new fabric.Path('M0 ' + v + 'V' + r + 'Q0 0 ' + r + ' 0H' + (ancho - r) + 'Q' + ancho + ' 0 ' + ancho + ' ' + r + 'V' + v + 'Z', { left: 0, top: 0, fill: C.acento, strokeWidth: 0, objectCaching: false })); }
  return { l: [...fondo, ...fijos.filter(x => x[0] === 't').map(x => x[1]), ...out], alto, justo };
}
async function arma(dato) {
  const d = copia(dato);
  await Promise.all([['normal', d.ft], ['400', d.fx], ['600', d.fx], ['700', d.fx], ['800', d.fx]].map(([w, f]) => document.fonts.load(w + ' 40px "' + f + '"').catch(() => {})));
  let fs = d.W * (d.bloques === 2 ? .028 : .036) * d.letra / 100, r = piezas(d, fs);
  for (let i = 0; i < 8 && r.alto > d.H * .92 && fs > d.W * .011; i++) { fs *= Math.max(.7, Math.min(.96, Math.sqrt(d.H * .9 / r.alto))); r = piezas(d, fs); }
  for (let i = 0; i < 12 && r.justo && fs > d.W * .011; i++) { fs *= .94; r = piezas(d, fs); }
  const g = new fabric.Group(r.l, { name: 'Tabla' + (d.titulo.trim() ? ' · ' + d.titulo.trim().slice(0, 24) : ''), objectCaching: false }); g.mrTabla = d; manijas(g); return g;
}
/* solo se agranda parejo: estirarla de un lado deformaría las letras */
function manijas(g) { g.setControlsVisibility({ ml: false, mr: false, mt: false, mb: false }); }
for (const e of ['selection:created', 'selection:updated']) canvas.on(e, () => { const o = canvas.getActiveObject(); if (o && (o.mrTabla || o.mrQr || o.mrPieza || o.mrWa)) manijas(o); });
/* misma esquina, tamaño y giro que la anterior */
function hereda(g, v) { g.set({ scaleX: v.scaleX, scaleY: v.scaleY, angle: v.angle || 0, opacity: v.opacity == null ? 1 : v.opacity, originX: 'left', originY: 'top', name: g.name, campo: v.campo, lockedLayer: v.lockedLayer }); if (v.lockedLayer) g.set({ selectable: false, evented: false }); return g; }
async function cambiaEn(v, d) {
  const g = await arma(d), i = canvas._objects.indexOf(v); if (i < 0) return null; const p = v.getPointByOrigin('left', 'top'), act = canvas.getActiveObject() === v;
  hereda(g, v); g.setPositionByOrigin(p, 'left', 'top'); const r = restoring; restoring = true; try { canvas.remove(v); canvas.insertAt(g, i); } finally { restoring = r; }
  if (act) canvas.setActiveObject(g); g.setCoords(); canvas.requestRenderAll(); return g;
}
/* lo mismo para un diseño guardado, sin abrirlo */
async function cambiaJSON(o, d) { const g = hereda(await arma(d), o); const j = g.toObject(EXTRA); return Object.assign(j, { left: o.left, top: o.top, originX: o.originX || 'left', originY: o.originY || 'top' }); }
/* aplica fn a cada texto; fn devuelve el texto nuevo o null */
function textos(d, fn) { const c = (o, k) => { if (o[k]) { const v = fn(o[k]); if (v != null) o[k] = v; } }; c(d, 'titulo'); d.heads.forEach((_, i) => i < d.cols && c(d.heads, i)); for (const f of d.filas) { c(f, 'n'); if (f.t === 'p') f.p.forEach((_, i) => i < d.cols && c(f.p, i)); } }

/* ================= leer una lista pegada ================= */
const UNO = '(?:\\$\\s*)?\\d{1,3}(?:,\\d{3})+(?:\\.\\d{1,2})?|(?:\\$\\s*)?\\d+(?:[.,]\\d{1,2})?';
const RE_X = /^(.*?\S)[\s.…·_:|–—-]+(\d+\s*x\s*\$?\s*\d+(?:\.\d{1,2})?)\s*(?:pesos|mxn)?\s*$/i;
const RE_P = new RegExp('^(.*?\\S)(?:[\\s.…·_:|–—-]+|(?=\\$))((?:' + UNO + ')(?:\\s*[/|\\t]\\s*(?:' + UNO + ')|\\s+(?=\\$)(?:' + UNO + ')){0,3})\\s*(?:pesos|mxn|\\.-|c/u)?\\s*$', 'i');
function lee(txt) {
  const l = []; let cols = 1;
  for (let s of txt.split(/\r?\n/)) {
    s = s.replace(/^[\s•*▪◦●✅🔸🔹>-]+/u, '').trim(); if (!s) continue;
    let m = s.match(RE_X), p; if (m) p = [m[2].replace(/\s+/g, ' ')]; else if ((m = s.match(RE_P))) p = m[2].split(/\s*[/|\t]\s*|\s+(?=\$)/).map(x => x.replace(/\$\s+/, '$').trim());
    if (p) { cols = Math.max(cols, p.length); l.push(fila(m[1].replace(/[\s.…·_:|–—-]+$/, ''), p)); continue; }
    const sec = /:$/.test(s) || (/\p{L}/u.test(s) && s === s.toUpperCase()), ant = l[l.length - 1];
    if (sec) l.push({ t: 's', n: s.replace(/\s*:$/, '') });
    else if (ant && ant.t === 'p' && ant.p[0] && (/^[(\p{Ll}]/u.test(s) || /,/.test(s))) ant.n += '\n' + s; /* ingredientes debajo del platillo */
    else l.push(fila(s));
  }
  return { l, cols };
}

/* ================= ventana ================= */
const dlg = document.createElement('dialog'); dlg.id = 'dlgTabla'; dlg.className = 'exDlg';
dlg.innerHTML = `<div class="dh"><h2>Tabla de precios</h2><button type="button" data-close aria-label="Cerrar">✕</button></div>
<div id="tbVista" aria-label="Así va quedando"></div><div class="db">
<div class="exFila" id="tbEst" role="group" aria-label="Estilo"></div>
<label>Título<input id="tbTit" placeholder="MENÚ DEL DÍA"></label>
<div class="tbDos"><label>Precios por producto<select id="tbCols"><option value="1">Uno</option><option value="2">Dos (chico, grande)</option><option value="3">Tres</option><option value="4">Cuatro</option></select></label><label>Acomodo<select id="tbBloq"><option value="1">Una columna</option><option value="2">Dos columnas</option></select></label></div>
<div id="tbHeads"></div>
<div class="tbDos"><button type="button" id="tbPega">Pegar una lista</button><button type="button" id="tbBanco">Traer de mis platillos</button></div>
<div id="tbPegaCaja" hidden><label>Un producto por renglón, con su precio al final<textarea id="tbTxt" rows="6" placeholder="TACOS&#10;Al pastor 18&#10;Bistec 20&#10;BEBIDAS&#10;Agua de sabor 25 / 40"></textarea></label><button type="button" class="pri" id="tbLee">Acomodar lista</button></div>
<div id="tbFilas"></div>
<div class="tbDos"><button type="button" id="tbMas">＋ Producto</button><button type="button" id="tbSec">＋ Sección</button></div>
<label class="exChk"><input type="checkbox" id="tbPesos"><span>Poner $ a los precios</span></label>
<details><summary>Letra y colores</summary><label>Tamaño de letra<input type="range" id="tbLetra" min="60" max="170" step="5"></label>
<div class="tbDos"><label>Letra del título<select id="tbFt"></select></label><label>Letra de la lista<select id="tbFx"></select></label></div>
<div class="tbDos tbTres"><label>Fondo<input type="color" data-c="fondo"></label><label>Letras<input type="color" data-c="letra"></label><label>Detalles<input type="color" data-c="acento"></label></div></details>
<p class="exMsg" role="status"></p></div>
<div class="df"><button type="button" data-close>Cancelar</button><button type="button" class="pri" id="tbOk">Poner en el diseño</button></div>`;
document.body.append(dlg);
let D = null, editando = null, turno = 0, reloj = 0;
const msg = t => { $t('.exMsg').textContent = t || ''; };
const pesos = v => { v = v.trim(); return D.pesos && /^\d+([.,]\d{1,3})*$/.test(v) ? '$' + v : v; };
const crea = (t, c, a = {}) => Object.assign(document.createElement(t), { className: c || '' }, a);
/* el cuadro crece con lo escrito */
const crece = n => { n.style.height = 'auto'; if (n.scrollHeight) n.style.height = n.scrollHeight + 2 + 'px'; };
function pintaFilas() {
  const caja = $t('#tbFilas'); caja.style.setProperty('--n', D.cols);
  caja.replaceChildren(...D.filas.map((f, i) => {
    const r = crea('div', 'tbFila' + (f.t === 's' ? ' tbS' : '') + (D.cols > 2 ? ' tbM' : '')), n = crea('textarea', 'tbN', { rows: f.n.split('\n').length, value: f.n, placeholder: f.t === 's' ? 'Sección: BEBIDAS' : 'Producto' });
    n.setAttribute('aria-label', f.t === 's' ? 'Sección' : 'Producto ' + (i + 1)); n.oninput = () => { f.n = n.value; crece(n); pide(); }; r.append(n);
    if (f.t === 'p') { const ps = crea('div', 'tbP'); for (let j = 0; j < D.cols; j++) { const p = crea('input', '', { value: f.p[j], placeholder: '$' }); p.setAttribute('aria-label', 'Precio ' + (j + 1) + ' del producto ' + (i + 1)); p.oninput = () => { f.p[j] = p.value; pide(); }; p.onchange = () => { f.p[j] = p.value = pesos(p.value); pide(); }; ps.append(p); } r.append(ps); }
    const b = crea('div', 'tbB'), sube = crea('button', '', { type: 'button', textContent: '↑', disabled: !i }), quita = crea('button', '', { type: 'button', textContent: '✕' });
    sube.setAttribute('aria-label', 'Subir'); quita.setAttribute('aria-label', 'Quitar'); sube.onclick = () => { D.filas.splice(i - 1, 0, D.filas.splice(i, 1)[0]); pintaFilas(); pide(); }; quita.onclick = () => { D.filas.splice(i, 1); pintaFilas(); pide(); }; b.append(sube, quita); r.append(b); return r;
  }));
  $t('#tbHeads').replaceChildren(...(D.cols > 1 ? Array.from({ length: D.cols }, (_, j) => { const h = crea('input', '', { value: D.heads[j], placeholder: ['Chico', 'Grande', 'Familiar', 'Orden'][j] }); h.setAttribute('aria-label', 'Nombre del precio ' + (j + 1)); h.oninput = () => { D.heads[j] = h.value; pide(); }; return h; }) : []));
  caja.querySelectorAll('textarea').forEach(crece);
}
function pintaTodo() {
  $t('#tbTit').value = D.titulo; $t('#tbCols').value = D.cols; $t('#tbBloq').value = D.bloques; $t('#tbPesos').checked = D.pesos; $t('#tbLetra').value = D.letra;
  $t('#tbFt').innerHTML = fontOpts(D.ft); $t('#tbFx').innerHTML = fontOpts(D.fx); for (const k of COL) $t('[data-c=' + k + ']').value = D.c[k]; $t('[data-c=fondo]').closest('label').hidden = !ESTILOS[D.estilo].panel;
  $t('#tbEst').replaceChildren(...Object.entries(ESTILOS).map(([k, e]) => { const b = crea('button', 'tbE', { type: 'button', textContent: e.n }); b.style.cssText = '--f:' + (e.panel ? e.c[0] : '#4a4f5a') + ';--l:' + e.c[1] + ';--a:' + e.c[2]; b.setAttribute('aria-pressed', D.estilo === k); b.onclick = () => { D.estilo = k; if (!D.propios) D.c = colores(marca && k !== 'pizarra' && k !== 'libre' ? [e.c[0], e.c[1], marca] : e.c); pintaTodo(); pide(); }; return b; }));
  pintaFilas();
}
let marca = '';
const pide = () => { clearTimeout(reloj); reloj = setTimeout(vista, 160); };
async function vista() {
  clearTimeout(reloj); const yo = ++turno, v = $t('#tbVista'), hay = D.filas.some(llena); $t('#tbOk').disabled = !hay; if (!editando) store.set('tablaBorrador', hay || D.titulo.trim() ? D : null);
  if (!hay) { v.textContent = 'Escribe tu primer producto y aquí verás la tabla'; return; }
  try { const d = copia(D); for (const f of d.filas) if (f.t === 'p') f.p = f.p.map(pesos); const g = await arma(d); if (yo !== turno) return; const k = Math.min(2, 900 / Math.max(g.width, g.height)), c = g.toCanvasElement({ multiplier: k }); c.setAttribute('role', 'img'); v.replaceChildren(c); } catch (e) { console.error(e); v.textContent = 'No se pudo mostrar la vista previa'; }
}
async function abrir(o) {
  o = o && o.mrTabla ? o : canvas.getActiveObject(); editando = o && o.mrTabla && !o.lockedLayer ? o : null; marca = '';
  try { await loadBrands(); } catch (e) {}
  const b = brandById(store.get('genClient', '')), guardado = !editando && store.get('tablaBorrador', null); if (b && b.colors[0]) marca = b.colors[0];
  if (editando) D = copia(editando.mrTabla); else if (guardado && guardado.filas) D = { ...vacia(), ...copia(guardado), W, H };
  else { D = vacia(); if (b) { D.ft = b.fontTitle || D.ft; D.fx = b.fontText || D.fx; if (marca && claro(marca) < .45) D.c.acento = marca; else marca = ''; } }
  if (marca && claro(marca) >= .45) marca = '';
  msg(''); $t('#tbPegaCaja').hidden = true; $t('#tbOk').textContent = editando ? 'Guardar cambios' : 'Poner en el diseño'; pintaTodo(); try { mobCloseAll(); } catch (e) {} openDialog('dlgTabla'); dlg.querySelectorAll('.tbN').forEach(crece); $t('.db').scrollTop = 0; vista();
}
$t('#tbTit').oninput = e => { D.titulo = e.target.value; pide(); };
$t('#tbCols').onchange = e => { D.cols = +e.target.value; pintaFilas(); pide(); };
$t('#tbBloq').onchange = e => { D.bloques = +e.target.value; pide(); };
$t('#tbPesos').onchange = e => { D.pesos = e.target.checked; for (const f of D.filas) if (f.t === 'p') f.p = f.p.map(v => D.pesos ? pesos(v) : /^\$\d+([.,]\d{1,3})*$/.test(v) ? v.slice(1) : v); pintaFilas(); pide(); };
$t('#tbLetra').oninput = e => { D.letra = +e.target.value; pide(); };
$t('#tbFt').onchange = e => { D.ft = e.target.value; pide(); }; $t('#tbFx').onchange = e => { D.fx = e.target.value; pide(); };
for (const k of COL) $t('[data-c=' + k + ']').oninput = e => { D.c[k] = e.target.value; D.propios = true; pide(); };
const agrega = f => { D.filas.push(f); pintaFilas(); pide(); const l = $t('#tbFilas').lastElementChild; l.scrollIntoView({ block: 'center' }); l.querySelector('textarea').focus(); };
$t('#tbMas').onclick = () => agrega(fila()); $t('#tbSec').onclick = () => agrega({ t: 's', n: '' });
$t('#tbPega').onclick = () => { const c = $t('#tbPegaCaja'); c.hidden = !c.hidden; if (!c.hidden) $t('#tbTxt').focus(); };
function suma(l, cols) { D.filas = D.filas.filter(llena).concat(l); if (cols > D.cols) D.cols = Math.min(4, cols); for (const f of D.filas) if (f.t === 'p') f.p = f.p.map(pesos); pintaTodo(); pide(); }
$t('#tbLee').onclick = () => { const r = lee($t('#tbTxt').value); if (!r.l.length) return msg('Pega primero tu lista en el cuadro.'); suma(r.l, r.cols); $t('#tbTxt').value = ''; $t('#tbPegaCaja').hidden = true; const sin = r.l.filter(f => f.t === 'p' && !f.p[0]).length; msg('Acomodé ' + r.l.filter(f => f.t === 'p').length + ' productos.' + (sin ? ' ' + sin + ' no traen precio: revísalos.' : ' Revisa que los precios estén bien.')); };
$t('#tbBanco').onclick = async () => {
  let l = []; try { l = (await idb.get('platBank')) || []; } catch (e) {} const c = store.get('genClient', ''), mios = l.filter(i => i.name && (!c || !i.brandId || i.brandId === c)), ya = new Set(D.filas.map(f => f.n.trim().toLowerCase())), n = mios.filter(i => !ya.has(i.name.trim().toLowerCase()));
  if (!n.length) return msg(mios.length ? 'Tus platillos guardados ya están en la tabla.' : 'Todavía no tienes platillos con nombre en tu Banco de platillos.');
  suma(n.map(i => fila(i.name.trim(), [String(i.price || '').trim()])), 1); msg('Agregué ' + n.length + ' platillos. Quita los que no quieras con ✕.');
};
$t('#tbOk').onclick = async () => {
  for (const f of D.filas) if (f.t === 'p') f.p = f.p.map(pesos); D.filas = D.filas.filter(llena); if (!D.filas.length) return;
  const b = $t('#tbOk'); b.disabled = true;
  try {
    const v = editando && canvas._objects.includes(editando) ? editando : null; histLabel = 'Tabla de precios';
    if (v) { await cambiaEn(v, D); } else { const g = await arma(D); g.setPositionByOrigin(new fabric.Point(W / 2, H / 2), 'center', 'center'); addAndSelect(g); store.set('tablaBorrador', null); }
    dlg.close(); histLabel = 'Tabla de precios'; pushHistory(); renderLayers(); renderProps();
  } catch (e) { alertErr(e); } finally { b.disabled = false; }
};
canvas.on('mouse:dblclick', e => { if (e.target && e.target.mrTabla && !e.target.lockedLayer) abrir(e.target); });
get('tTabla').onclick = () => abrir();
window.mrTablas = { abrir, arma, lee, textos, cambiaEn, cambiaJSON, copia };
})();
