/* =========================================================
   Cuatro herramientas que faltaban frente a otros editores:
   🎨 Colores del diseño: cambiar un color en todas partes, con gotero.
   💟 Foto en forma: la foto dentro de un corazón, arco, estrella…
   🔳 Código QR que sí lleva a tu WhatsApp, página, teléfono o Wi-Fi.
   🔁 Buscar y cambiar un texto en todos los diseños abiertos.
   ========================================================= */
(function () {
'use strict';
if (typeof canvas === 'undefined' || !window.mrHoja) return;
const get = id => document.getElementById(id);
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; if (t === 'button') e.type = 'button'; return e; };
const recorre = (l, fn, tabla) => { for (const o of l) { if (o.temp) continue; if (tabla && o.mrTabla) { tabla(o); continue; } fn(o); if (o._objects) recorre(o._objects, fn, tabla); } };
function hoja(titulo, clase) {
  const p = el('section', 'txHoja ' + clase), top = el('div', 'txTop'), ok = el('button', 'exOk', 'Listo'), c = el('div', 'txCuerpo');
  p.setAttribute('aria-label', titulo); top.append(el('b', '', titulo), ok); p.append(top, c); document.body.append(p);
  ok.onclick = () => mrHoja.cierra(p); return [p, c];
}

/* ================= 🎨 colores ================= */
const [pCol, cCol] = hoja('Colores del diseño', 'exColores');
cCol.innerHTML = '<div class="exFila" data-x="hay" role="group" aria-label="Colores que usa el diseño"></div><p data-x="nota"></p><div class="exCambio" hidden><input type="color" aria-label="Color nuevo"><button type="button">Tomar del diseño</button></div><div class="exSug" hidden><p>O usa uno de estos</p><div class="exFila" data-x="sug"></div></div>';
const xc = k => cCol.querySelector('[data-x=' + k + ']'), cambio = cCol.querySelector('.exCambio'), pick = cambio.querySelector('input'), sug = cCol.querySelector('.exSug');
let paleta = [], cual = null, huella = '', marca = [];
function lee(v) { if (typeof v !== 'string' || !v || v === 'transparent') return null; try { const s = new fabric.Color(v).getSource(); return s && s[3] > 0 ? { hex: '#' + new fabric.Color(v).toHex().toLowerCase(), a: s[3] } : null; } catch (e) { return null; } }
const conAlfa = (h, a) => a >= 1 ? h : new fabric.Color(h).setAlpha(a).toRgba();
function junta() {
  const m = new Map(), sucio = o => { for (let x = o; x; x = x.group) x.dirty = true; };
  const suma = (v, pon, o) => { const c = lee(v); if (!c) return; if (!m.has(c.hex)) m.set(c.hex, { hex: c.hex, refs: [], de: new Set() }); const e = m.get(c.hex); e.refs.push(h => { pon(conAlfa(h, c.a)); if (o) sucio(o); }); let raiz = o || canvas; while (raiz.group) raiz = raiz.group; e.de.add(raiz); };
  const relleno = (o, p) => { const f = o[p]; if (f && f.colorStops) f.colorStops.forEach(s => suma(s.color, h => { s.color = h; }, o)); else suma(f, h => { o.set(p, h); }, o); };
  relleno(canvas, 'backgroundColor');
  recorre(canvas.getObjects(), o => {
    if (o.placeholder || o.type === 'group' || (isText(o) && inkAlive(o))) return;
    if (isImg(o)) { if (+o.borderP || +o.borderW) suma(o.borderC || '#ffffff', h => { o.borderC = h; }, o); if (+o.outlineW) suma(o.outlineColor || '#ffffff', h => { o.outlineColor = h; }, o); return; }
    if (o.mrFranja) { for (const k of ['c1', 'c2']) suma(o.mrFranja[k], h => { o.mrFranja[k] = h; mrFranja.refresca(o); }, o); return; }
    if (o.gfx) { for (const k of ['c1', 'c2']) if (+o.gfx[k === 'c1' ? 'a1' : 'a2']) suma(o.gfx[k], h => { o.gfx[k] = h; o.set('fill', gfxGradient(o.gfx)); }, o); return; }
    relleno(o, 'fill'); if (+o.strokeWidth) relleno(o, 'stroke');
    if (!isText(o)) return;
    if (+o.outerWidth) suma(o.outerColor, h => { o.outerColor = h; }, o); if (+o.extrude) suma(o.extrudeColor, h => { o.extrudeColor = h; }, o);
    if (+o.glow) suma(o.glowColor, h => { o.glowColor = h; }, o); if (o.tfx && o.tfx !== 'none') suma(o.fxColor, h => { o.fxColor = h; }, o);
    for (const l of Object.values(o.styles || {})) for (const s of Object.values(l)) if (s.fill) suma(s.fill, h => { s.fill = h; }, o);
  });
  /* una tabla guarda sus colores aparte: se cambian también ahí para que sigan al volver a abrirla */
  for (const t of canvas.getObjects()) if (t.mrTabla) for (const k in t.mrTabla.c) { const c = lee(t.mrTabla.c[k]), e = c && m.get(c.hex); if (e && e.de.has(t)) e.refs.push(h => { t.mrTabla.c[k] = h; t.mrTabla.propios = true; }); }
  paleta = [...m.values()].sort((a, b) => b.de.size - a.de.size).slice(0, 30); cual = null; huella = sello();
}
const ids = new WeakMap(); let nid = 0;
const sello = () => canvas._objects.filter(o => !o.temp).map(o => { if (!ids.has(o)) ids.set(o, ++nid); return ids.get(o); }).join();
function bolita(hex, on, fn, texto) { const b = el('button', 'exCol'); b.style.setProperty('--c', hex); b.title = hex; b.setAttribute('aria-label', texto + ' ' + hex); if (on != null) b.setAttribute('aria-pressed', on); b.onclick = fn; return b; }
function pintaCol() {
  const fila = xc('hay'), x = fila.scrollLeft;
  fila.replaceChildren(...paleta.map(e => bolita(e.hex, e === cual, () => { cual = e; pintaCol(); }, 'Color'))); fila.scrollLeft = x;
  xc('nota').textContent = !paleta.length ? 'Este diseño todavía no tiene textos ni formas con color. Los colores de las fotos no cuentan.' : cual ? 'Se usa en ' + cual.de.size + (cual.de.size === 1 ? ' elemento' : ' elementos') + '. Elige el color nuevo:' : 'Toca el color que quieres cambiar.';
  cambio.hidden = sug.hidden = !cual; if (cual) {
    pick.value = cual.hex;
    const l = [...new Set([...marca, ...paleta.filter(e => e !== cual).map(e => e.hex), '#ffffff', '#000000', '#e10600', '#ffcc00', '#0b57d0', '#14a44d'])].filter(c => c !== cual.hex).slice(0, 20);
    xc('sug').replaceChildren(...l.map(c => bolita(c, null, () => { ponColor(c); pintaCol(); }, 'Usar')));
  }
  mrHoja.acomoda();
}
function ponColor(hex) { if (!cual) return; cual.refs.forEach(f => f(hex)); cual.hex = hex; canvas.requestRenderAll(); histLabel = 'Cambiar color'; pushHistory(); const b = xc('hay').querySelector('[aria-pressed=true]'); if (b) b.style.setProperty('--c', hex); }
pick.oninput = () => ponColor(pick.value); pick.onchange = () => { pintaCol(); renderProps(); };
cambio.querySelector('button').onclick = () => gotero(c => { ponColor(c); pintaCol(); });
async function colores() {
  try { await loadBrands(); const b = brandById(store.get('genClient', '')); marca = b ? b.colors.map(c => c.toLowerCase()) : []; } catch (e) { marca = []; }
  canvas.discardActiveObject(); junta(); mrHoja.abre(pCol); pintaCol(); canvas.requestRenderAll();
}
/* deshacer o cambiar de diseño vuelve a crear las capas: hay que leer los colores otra vez */
canvas.on('after:render', () => { if (restoring || !pCol.classList.contains('show') || huella === sello()) return; junta(); pintaCol(); });

function gotero(listo) {
  canvas.discardActiveObject(); canvas.renderAll();
  const capa = el('div'), lupa = el('i'); capa.id = 'exGota'; capa.append(el('p', '', 'Pasa el dedo o el ratón y suelta sobre el color que quieres'), lupa); document.body.append(capa);
  const fin = () => { capa.remove(); document.removeEventListener('keydown', esc, true); }, esc = e => { if (e.key === 'Escape') { e.stopPropagation(); fin(); } };
  document.addEventListener('keydown', esc, true);
  const color = e => {
    const c = canvas.lowerCanvasEl, r = c.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) * c.width / r.width), y = Math.floor((e.clientY - r.top) * c.height / r.height);
    if (x < 0 || y < 0 || x >= c.width || y >= c.height) return null;
    /* promedio de unos pixeles: en una foto, uno solo casi nunca es el color que se ve */
    try { const n = Math.max(3, Math.round(c.width / 250)), l = Math.max(0, x - (n >> 1)), t = Math.max(0, y - (n >> 1)), g = c.getContext('2d').getImageData(l, t, Math.min(n, c.width - l), Math.min(n, c.height - t)).data, d = [0, 0, 0]; for (let i = 0; i < g.length; i++) if (i % 4 < 3) d[i % 4] += g[i] * 4 / g.length; return '#' + d.map(v => Math.round(v).toString(16).padStart(2, '0')).join(''); } catch (err) { return null; }
  };
  const ve = e => { const c = color(e); lupa.style.display = c ? 'block' : 'none'; if (c) { lupa.style.background = c; lupa.style.left = e.clientX + 'px'; lupa.style.top = e.clientY + 'px'; } };
  capa.addEventListener('pointerdown', e => { e.preventDefault(); ve(e); }); capa.addEventListener('pointermove', ve);
  capa.addEventListener('pointerup', e => { const c = color(e); fin(); if (c) listo(c); }); capa.addEventListener('pointercancel', fin);
}

/* ================= 💟 foto en forma ================= */
const [pFor, cFor] = hoja('Foto en forma', 'exForma');
const notaF = el('p'), rej = el('div', 'exFormas'); cFor.append(rej, notaF);
const FIG = [['rect', { n: 'Normal', r: 0, d: 'M4 14 H96 V86 H4 Z' }], ['circle', { n: 'Círculo', r: 1, d: 'M50 2 A48 48 0 1 1 49.9 2 Z' }], ...Object.entries(FORMAS_FOTO)];
const foto = () => { const o = canvas.getActiveObject(); return o && (isImg(o) || o.placeholder) && !o.lockedLayer ? o : null; };
for (const [k, f] of FIG) {
  const b = el('button'); b.dataset.k = k; b.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="' + f.d + '"/></svg>'; b.append(el('span', '', f.n));
  b.onclick = () => { const o = foto(); if (o && !o.placeholder) ponForma(o, k, f.r); else espacio(o, k, f); pintaFor(); }; rej.append(b);
}
function ponForma(o, k, r) {
  const c = o.getCenterPoint(), V = ['cropX', 'cropY', 'width', 'height'], ve = () => V.map(p => Math.round(o[p] || 0)).join();
  /* probar varias formas parte siempre del mismo encuadre: así la foto no se va achicando */
  const base = o._encuadre && o._encuadre.ve === ve() ? o._encuadre.base : Object.fromEntries(V.map(p => [p, o[p] || 0])); o.set(base);
  if (r) { /* recorta al ancho y alto de la figura, desde el centro de lo que ya se ve */
    const w = o.width * o.scaleX, h = o.height * o.scaleY, W2 = w / h > r ? h * r : w, nw = W2 / o.scaleX, nh = W2 / r / o.scaleY;
    o.set({ cropX: base.cropX + (base.width - nw) / 2, cropY: base.cropY + (base.height - nh) / 2, width: nw, height: nh });
  }
  o._encuadre = { base, ve: ve() };
  o.shape = k; if (k !== 'rect') o.radius = 0; o.dirty = true; o.setPositionByOrigin(c, 'center', 'center'); o.setCoords(); canvas.requestRenderAll(); histLabel = 'Forma de la foto'; pushHistory(); renderProps();
}
/* sin foto elegida: queda el hueco con la figura, para tocarlo y poner la foto */
function espacio(o, k, f) {
  if (o) { o.shape = k; o.dirty = true; canvas.requestRenderAll(); histLabel = 'Forma'; pushHistory(); return; }
  const w = W * .5, h = f.r ? w / f.r : w * .75, p = new fabric.Placeholder({ left: (W - w) / 2, top: (H - h) / 2, width: w, height: h, name: 'Foto', campo: '' });
  p.shape = k; addAndSelect(p);
}
const poner = el('button', 'exOk', 'Poner foto'); poner.onclick = () => { const o = foto(); if (o && o.placeholder) pickImageFor(o); }; cFor.prepend(poner); poner.style.cssText = 'width:100%;margin-bottom:8px';
function pintaFor() {
  const o = foto(), hueco = !!(o && o.placeholder); poner.hidden = !hueco; poner.style.display = hueco ? '' : 'none';
  rej.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', !!o && (o.shape || 'rect') === b.dataset.k));
  notaF.textContent = o ? (hueco ? 'Toca «Poner foto» para llenar el hueco.' : 'La foto se acomoda sola dentro de la forma.') : 'Elige una forma y después pones la foto, o primero toca una foto del diseño.';
  mrHoja.acomoda();
}
const formas = () => { mrHoja.abre(pFor); pintaFor(); };
for (const e of ['selection:created', 'selection:updated', 'selection:cleared']) canvas.on(e, () => { if (!restoring && pFor.classList.contains('show')) pintaFor(); });

/* ================= 🔳 código QR ================= */
if (!EXTRA.includes('mrQr')) EXTRA.push('mrQr');
const dQr = el('dialog', 'exDlg'); dQr.id = 'dlgQr';
dQr.innerHTML = `<div class="dh"><h2>Código QR</h2><button type="button" data-close aria-label="Cerrar">✕</button></div><div class="db">
<div id="qrVista"></div><p class="exMsg" role="status"></p>
<label>¿Qué abre el código?<select data-q="t"><option value="wa">WhatsApp</option><option value="url">Una página, menú o Facebook</option><option value="tel">Llamar por teléfono</option><option value="wifi">Conectarse al Wi-Fi</option><option value="txt">Mostrar un texto</option></select></label>
<label data-de="wa tel">Número con lada<input data-q="n" type="tel" autocomplete="off" placeholder="238 123 4567"></label>
<label data-de="wa">Mensaje que ya sale escrito (opcional)<input data-q="m" placeholder="Hola, quiero hacer un pedido"></label>
<label data-de="url">Dirección de la página<input data-q="u" type="url" autocapitalize="off" placeholder="facebook.com/tunegocio"></label>
<label data-de="wifi">Nombre de la red<input data-q="s" autocapitalize="off"></label><label data-de="wifi">Contraseña<input data-q="p" autocapitalize="off" autocomplete="off"></label>
<label data-de="txt">Texto<input data-q="x"></label><label>Color<input data-q="c" type="color" value="#111111"></label></div>
<div class="df"><button type="button" data-close>Cancelar</button><button type="button" class="pri" data-ok>Poner en el diseño</button></div>`;
document.body.append(dQr);
const q = k => dQr.querySelector('[data-q=' + k + ']'), msgQ = dQr.querySelector('.exMsg'), okQ = dQr.querySelector('[data-ok]');
const NOM = { wa: 'WhatsApp', url: 'Página', tel: 'Teléfono', wifi: 'Wi-Fi', txt: 'Texto' };
let editando = null;
const datosQ = () => Object.fromEntries(['t', 'n', 'm', 'u', 's', 'p', 'x', 'c'].map(k => [k, q(k).value.trim()]));
function contenido(d) {
  let n = d.n.replace(/\D/g, ''); if (n.length === 10) n = '52' + n;
  if (d.t === 'wa' || d.t === 'tel') { if (!d.n) return ['']; if (n.length < 11 || n.length > 15) return ['', 'Revisa el número: deben ser 10 dígitos con lada.']; return [d.t === 'tel' ? 'tel:+' + n : 'https://wa.me/' + n + (d.m ? '?text=' + encodeURIComponent(d.m) : '')]; }
  if (d.t === 'url') { if (!d.u) return ['']; try { const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(d.u) ? d.u : 'https://' + d.u); if (/^https?:$/.test(u.protocol) && /\.[^.]{2,}$/.test(u.hostname)) return [u.href]; } catch (e) {} return ['', 'Esa dirección no parece completa. Ejemplo: facebook.com/tunegocio']; }
  if (d.t === 'wifi') { if (!d.s) return ['']; const e = s => s.replace(/([\\;,:"])/g, '\\$1'); return ['WIFI:T:' + (d.p ? 'WPA' : 'nopass') + ';S:' + e(d.s) + ';' + (d.p ? 'P:' + e(d.p) + ';' : '') + ';']; }
  return [d.x];
}
function cuadros(txt) {
  qrcode.stringToBytes = s => [...new TextEncoder().encode(s)];
  const c = qrcode(0, 'M'); c.addData(txt); c.make(); const n = c.getModuleCount(); let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (c.isDark(y, x)) { const i = x; while (x + 1 < n && c.isDark(y, x + 1)) x++; const h = y < n - 1 ? 1.02 : 1; d += 'M' + i + ' ' + y + 'h' + (x - i + 1) + 'v' + h + 'h-' + (x - i + 1) + 'z'; }
  return { n, d };
}
const claro = h => { const s = new fabric.Color(h).getSource().slice(0, 3).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * s[0] + .7152 * s[1] + .0722 * s[2]; };
function vistaQ() {
  const d = datosQ(); dQr.querySelectorAll('[data-de]').forEach(l => { l.hidden = !l.dataset.de.split(' ').includes(d.t); });
  let [t, falla] = contenido(d), r = null; const v = get('qrVista');
  if (t) try { r = cuadros(t); } catch (e) { falla = 'Es demasiado texto para un código QR.'; }
  if (r && claro(d.c) > .18) { falla = 'Ese color es muy claro y los celulares no lo leerían. Elige uno más oscuro.'; r = null; }
  if (r) v.innerHTML = '<svg viewBox="-4 -4 ' + (r.n + 8) + ' ' + (r.n + 8) + '"><path fill="' + d.c + '" d="' + r.d + '"/></svg>'; else v.textContent = 'Aquí verás tu código';
  msgQ.textContent = falla || (r ? 'Abre: ' + t : ''); okQ.disabled = !r; return r && { ...r, dato: d };
}
dQr.addEventListener('input', vistaQ);
async function qr() {
  const o = canvas.getActiveObject(); editando = o && o.mrQr && !o.lockedLayer ? o : null;
  if (editando) for (const k in editando.mrQr) { if (q(k)) q(k).value = editando.mrQr[k]; }
  else if (!q('n').value) try { await loadBrands(); const b = brandById(store.get('genClient', '')), n = b && (String(b.phone || '').match(/(?:\d[\s.()-]*){10}/) || [])[0]; if (n) q('n').value = n.trim(); } catch (e) {}
  okQ.textContent = editando ? 'Cambiar código' : 'Poner en el diseño'; try { mobCloseAll(); } catch (e) {} vistaQ(); openDialog('dlgQr');
}
okQ.onclick = () => {
  const r = vistaQ(); if (!r) return; const lado = Math.min(W, H) * .28, k = lado / (r.n + 8);
  const g = new fabric.Group([new fabric.Rect({ left: 0, top: 0, width: lado, height: lado, rx: lado * .05, ry: lado * .05, fill: '#ffffff' }), new fabric.Path(r.d, { left: 4 * k, top: 4 * k, scaleX: k, scaleY: k, fill: r.dato.c, strokeWidth: 0 })], { name: 'QR · ' + NOM[r.dato.t] });
  g.mrQr = r.dato; const v = editando && canvas._objects.includes(editando) ? editando : null; dQr.close();
  if (v) { const c = v.getCenterPoint(), i = canvas._objects.indexOf(v), e = v.getScaledWidth() / g.width; g.set({ scaleX: e, scaleY: e, angle: v.angle }); g.setPositionByOrigin(c, 'center', 'center'); canvas.remove(v); canvas.insertAt(g, i); canvas.setActiveObject(g); }
  else { g.setPositionByOrigin(new fabric.Point(W / 2, H / 2), 'center', 'center'); addAndSelect(g); }
  g.setCoords(); canvas.requestRenderAll(); histLabel = 'Código QR'; pushHistory(); toast('Código QR listo. Antes de publicar, pruébalo con la cámara de tu celular.', 6000);
};

/* ================= 🔁 buscar y cambiar ================= */
const dBus = el('dialog', 'exDlg'); dBus.id = 'dlgCambiar';
dBus.innerHTML = `<div class="dh"><h2>Buscar y cambiar texto</h2><button type="button" data-close aria-label="Cerrar">✕</button></div><div class="db">
<label>Buscar<input data-b="de" autocomplete="off" placeholder="$85, viernes, 24 de diciembre…"></label><label>Cambiar por<input data-b="a" autocomplete="off"></label>
<label class="exChk"><input type="checkbox" data-b="todos"><span></span></label><p class="exMsg" role="status"></p></div>
<div class="df"><button type="button" data-volver hidden>Regresar como estaba</button><button type="button" class="pri" data-ok>Cambiar</button></div>`;
document.body.append(dBus);
const bq = k => dBus.querySelector('[data-b=' + k + ']'), msgB = dBus.querySelector('.exMsg'), okB = dBus.querySelector('[data-ok]'), volver = dBus.querySelector('[data-volver]');
const letras = s => fabric.util.string.graphemeSplit(String(s || '')), plano = g => /\s/.test(g) ? ' ' : g.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function halla(texto, busca) { /* sin fijarse en acentos ni mayúsculas; un cambio de renglón cuenta como espacio */
  const g = letras(texto), p = g.map(plano), b = letras(busca).map(plano), r = []; if (!b.length) return { g, r };
  for (let i = 0; i + b.length <= p.length; i++) if (b.every((c, j) => p[i + j] === c)) { r.push(i); i += b.length - 1; } return { g, r };
}
/* devuelve texto y estilos por letra ya acomodados */
function cambia(texto, estilos, busca, por) {
  const { g, r } = halla(texto, busca), n = letras(busca).length; if (!r.length) return null;
  const st = []; let l = 0, c = 0; for (const x of g) { st.push((estilos && estilos[l] && estilos[l][c]) || null); if (x === '\n') { l++; c = 0; } else c++; }
  const ng = [], ns = []; let i = 0;
  for (const p of r) {
    while (i < p) { ng.push(g[i]); ns.push(st[i]); i++; }
    const era = g.slice(p, p + n).join(''), mayus = era.length > 1 && /\p{L}/u.test(era) && era === era.toUpperCase() && era !== era.toLowerCase();
    for (const x of letras(mayus ? por.toUpperCase() : por)) { ng.push(x); ns.push(st[p] && { ...st[p] }); } i = p + n;
  }
  while (i < g.length) { ng.push(g[i]); ns.push(st[i]); i++; }
  const e = {}; l = c = 0; ng.forEach((x, k) => { if (x === '\n') { l++; c = 0; return; } if (ns[k]) (e[l] = e[l] || {})[c] = ns[k]; c++; });
  return { texto: ng.join(''), estilos: e, n: r.length };
}
const esTexto = o => /^(fancyText|textbox|i-text|text)$/.test(o.type), hojas = o => o.objects || [];
const recJSON = (l, fn, tabla) => { for (const o of l) { if (o.temp) continue; if (o.mrTabla) { tabla(o); continue; } if (esTexto(o)) fn(o); recJSON(hojas(o), fn, tabla); } };
/* las tablas se cambian en sus datos y se vuelven a armar */
const enTabla = (o, b) => { let n = 0; mrTablas.textos(o.mrTabla, t => { n += halla(t, b).r.length; return null; }); return n; };
function cambiaTabla(o, de, a) { const d = mrTablas.copia(o.mrTabla); let n = 0; mrTablas.textos(d, t => { const r = cambia(t, null, de, a); if (!r) return null; n += r.n; return r.texto; }); return n ? { d, n } : null; }
const otros = () => pg.list.filter((p, i) => i !== pg.cur);
const jsonDe = async p => p.json || await idb.get('page_' + p.id) || null;
let turno = 0, antes = null;
async function cuenta() {
  const yo = ++turno, b = bq('de').value.trim(); let n = 0, d = 0; volver.hidden = !antes;
  if (b) { recorre(canvas.getObjects(), o => { if (isText(o)) n += halla(o.text, b).r.length; }, o => { n += enTabla(o, b); }); if (n) d = 1;
    if (bq('todos').checked) for (const p of otros()) { const j = await jsonDe(p); if (yo !== turno) return; let k = 0; if (j) recJSON(JSON.parse(j).canvas.objects || [], o => { k += halla(o.text, b).r.length; }, o => { k += enTabla(o, b); }); n += k; if (k) d++; } }
  if (yo !== turno) return; okB.disabled = !n;
  msgB.textContent = !b ? '' : !n ? 'No aparece en ' + (bq('todos').checked ? 'tus diseños abiertos.' : 'este diseño.') : 'Aparece ' + n + (n === 1 ? ' vez' : ' veces') + (bq('todos').checked ? ' en ' + d + (d === 1 ? ' diseño.' : ' diseños.') : '.');
}
let espera = 0; dBus.addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(cuenta, 180); });
async function miniatura(p) {
  try { const j = JSON.parse(p.json), c = new fabric.StaticCanvas(document.createElement('canvas'), { width: j.W, height: j.H, enableRetinaScaling: false, renderOnAddRemove: false });
    await new Promise(r => c.loadFromJSON(j.canvas, r)); c.renderAll(); p.thumb = c.toDataURL({ format: 'jpeg', quality: .6, multiplier: Math.min(1, 120 / Math.max(j.W, j.H)) }); c.dispose(); } catch (e) { console.warn(e); }
}
async function guardaPag(p, json) { p.json = json; await idb.set('page_' + p.id, json); await miniatura(p); }
okB.onclick = async () => {
  const de = bq('de').value.trim(), a = bq('a').value; if (!de) return; let n = 0, d = 0; okB.disabled = true;
  flushHistory(); const previo = { aqui: null, otros: [] }, tablas = [], base = JSON.stringify(project()); let aqui = 0;
  recorre(canvas.getObjects(), o => {
    if (!isText(o)) return; const r = cambia(o.text, o.styles, de, a); if (!r) return;
    o.styles = r.estilos; o.set('text', r.texto); o.initDimensions(); if (o.autofit) runAutofit(o); if (o.group) o.group.dirty = true; else o.setCoords(); aqui += r.n;
  }, o => { const r = cambiaTabla(o, de, a); if (r) { tablas.push([o, r.d]); aqui += r.n; } });
  for (const [o, d] of tablas) await mrTablas.cambiaEn(o, d);
  if (aqui) { previo.aqui = { base, id: pg.list[pg.cur] && pg.list[pg.cur].id }; n += aqui; d++; canvas.requestRenderAll(); histLabel = 'Cambiar texto'; pushHistory(); renderLayers(); renderProps(); }
  if (bq('todos').checked) for (const p of otros()) {
    const j = await jsonDe(p); if (!j) continue; const o = JSON.parse(j); let k = 0;
    recJSON(o.canvas.objects || [], t => { const r = cambia(t.text, fabric.util.stylesFromArray(t.styles, t.text), de, a); if (!r) return; t.text = r.texto; t.styles = fabric.util.stylesToArray(r.estilos, r.texto); delete t.originalInk; k += r.n; }, t => { const r = cambiaTabla(t, de, a); if (r) { t._nueva = r.d; k += r.n; } });
    const l = o.canvas.objects || []; for (let i = 0; i < l.length; i++) if (l[i]._nueva) l[i] = await mrTablas.cambiaJSON(l[i], l[i]._nueva);
    if (k) { previo.otros.push([p, j]); await guardaPag(p, JSON.stringify(o)); n += k; d++; }
  }
  antes = previo; if (previo.otros.length) { pgRender(); pgSave(true); }
  await cuenta(); msgB.textContent = 'Listo: cambié ' + n + (n === 1 ? ' texto' : ' textos') + (d > 1 ? ' en ' + d + ' diseños' : '') + '.';
};
volver.onclick = async () => {
  const v = antes; antes = null; if (!v) return;
  for (const [p, j] of v.otros) if (pg.list.includes(p) && p !== pg.list[pg.cur]) await guardaPag(p, j);
  if (v.aqui && pg.list[pg.cur] && pg.list[pg.cur].id === v.aqui.id) { flushHistory(); await new Promise(r => loadProject(JSON.parse(v.aqui.base), r)); histLabel = 'Regresar textos'; pushHistory(); }
  pgRender(); pgSave(true); await cuenta(); msgB.textContent = 'Listo: los textos quedaron como estaban.';
};
function cambiar() {
  const n = pg.list.length, c = bq('todos'); antes = null; c.closest('label').hidden = n < 2; c.checked = n > 1; c.nextElementSibling.textContent = 'En mis ' + n + ' diseños abiertos';
  const o = canvas.getActiveObject(); if (o && o.isEditing) o.exitEditing(); try { mobCloseAll(); } catch (e) {} cuenta(); openDialog('dlgCambiar');
}

/* gotero junto al relleno de textos y formas; el gotero suelta la selección, así que al terminar se recupera */
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-gota]'), o = canvas.getActiveObject(); if (!b || !o) return;
  const k = b.dataset.gota; if (o.isEditing) o.exitEditing(); try { mobCloseAll(); } catch (x) {}
  gotero(c => {
    if (!canvas._objects.includes(o)) return; canvas.setActiveObject(o); renderProps();
    const i = document.querySelector('#props [data-p=' + k + ']'); if (i) { i.value = c; i.dispatchEvent(new Event('input', { bubbles: true })); }
  });
});

get('tColores').onclick = colores; get('tForma').onclick = formas; get('tQr').onclick = qr; get('tCambiar').onclick = cambiar;
window.mrExtras = { colores, formas, qr, cambiar, gotero };
})();
