/* =========================================================
   📇 Plantillas sueltas de datos: teléfono, dirección, horario o todo junto en una sola
   pieza que se coloca a mano sobre un diseño ya hecho. Los dibujos y estilos son los de acomodos.js.
   También avisa en el celular si se va a descargar un diseño sin datos.
   ========================================================= */
(() => {
const get = id => document.getElementById(id), A = window.mrAcomodos, dlg = get('dlgAcomodo'); if (!A || !dlg) return;
if (!EXTRA.includes('mrPieza')) EXTRA.push('mrPieza');
const { mesa, HAZ, aspecto, colores, lum, EJEMPLO } = A.taller, EST = window.mrEstilosDatos;
const QUE = [['todo', 'Todo junto'], ['tel', 'Teléfono'], ['addr', 'Dirección'], ['hours', 'Horario']];
const TITULO = { todo: 'Datos del negocio', tel: 'Teléfono', addr: 'Dirección', hours: 'Horario' };

/* ================= qué datos lleva ================= */
const vacio = { phone: '', address: '', hours: '', social: '' };
/* una sola sucursal, con lo que se escribió en el cuadro */
const unaSola = (t, name) => { const d = A.datos({ ...vacio, ...t, branches: [] }); if (d && d.list[0]) d.list[0].name = name || ''; return d; };
const filtra = (d, que) => {
  if (!d) return null;
  const list = que === 'hours' ? [] : d.list.map(q => ({ ...q, hours: [], addr: que === 'tel' ? [] : q.addr, tel: que === 'addr' ? [] : q.tel })).filter(q => q.addr.length || q.tel.length);
  const r = { list, hours: que === 'todo' || que === 'hours' ? d.hours : [], social: que === 'todo' ? d.social : '' };
  return r.list.length || r.hours.length || r.social ? r : null;
};

/* ================= dibujo ================= */
const holgura = t => t.width - Math.max(...t.textLines.map((_, i) => t.getLineWidth(i)));
function dibuja({ D, b, tipo, fondo, w, h }) {
  const S = aspecto(tipo, b), k = Math.min(w, h), varias = D.list.length > 1;
  if (!fondo) { /* directo sobre la foto: letra clara con sombra */
    S.bg = S.pn = null; const P = colores(b); if (S.bd === 'aro') S.bc = S.bi = '#ffffff'; for (const [q, min, c] of [['fill', .7, '#ffffff'], ['tel', .5, '#ffffff'], ['acc', .25, P.acc], ['ic', .25, P.acc], ['ln', .25, P.acc]]) if (S[q] && lum(S[q]) >= 0 && lum(S[q]) < min) S[q] = c;
  }
  const junto = q => D.list.some(x => x[q].length) ? 1 : 0, n = !varias ? 1 : S.haz === 'iconos' ? junto('addr') + junto('tel') + (D.hours.length ? 1 : 0) : D.list.length + (S.haz === 'columnas' && D.hours.length ? 1 : 0), aire = /centrado|color|elegante|barra|cabecera|pildoras/.test(S.haz) && junto('tel') ? 1.1 : 0; /* columnas que se ciñen y lugar para el ícono centrado */
  let f = k * (varias && D.hours.length ? .025 : .03), iw = k * (varias ? .84 : .62), m, alto;
  const traza = () => { m = mesa(D, S, f, iw, !varias); alto = HAZ[S.haz](m); };
  traza(); while (alto > h * .8 && f > k * .012) { f *= .94; traza(); }
  /* se ciñe al texto para que no sobre fondo a los lados */
  for (let i = 0; i < 2 && !(varias && /renglones|compacto|mitades/.test(S.haz)); i++) { const s = n * (Math.min(...m.list.filter(o => o.text).map(holgura)) - aire * f); if (!(s > f * .4)) break; iw -= s * .97; traza(); }
  const pw = iw * 1.0 + f * 2.4 + 2 * iw * (S.mx || 0), arriba = f * 1.1 + pw * ((S.in || 0) + (S.mx || 0) * .6), ph = arriba + alto + f * 1.1 + pw * (S.mx || 0) * .8, x0 = (pw - iw) / 2;
  let back = [];
  if (fondo) {
    back = EST.fondo(S, [0, 0, pw, ph], 'abajo', pw, pw, ph); for (const o of back) delete o.mrPart;
    if (!S.bg && !S.pn) back = [new fabric.Rect({ left: 0, top: 0, width: pw, height: ph, fill: 'rgba(18,11,8,.86)', strokeWidth: 0, rx: f * .7, ry: f * .7, name: 'Fondo de datos' })];
    else if (S.bg && ['solido', 'brillo', 'grad'].includes(S.bg[0])) for (const o of back) if (o.type === 'rect' && o.width >= pw - 1) o.set({ rx: f * .7, ry: f * .7 });
  }
  const tapas = m.list.filter(o => /^(Tarjeta|Fondo de horario|Barra|Botón|Listón)$/.test(o.name || '')), encima = o => tapas.some(t => t !== o && o.top + o.height / 2 > t.top && o.top + o.height / 2 < t.top + t.height && o.left + o.width / 2 > t.left && o.left + o.width / 2 < t.left + t.width), sombra = fondo ? [] : m.list.filter(o => !tapas.includes(o) && !encima(o) && o.name !== 'Filo de tarjeta');
  for (const o of m.list) {
    o.set({ left: o.left + x0, top: o.top + arriba }); delete o.mrPart;
    if (sombra.includes(o)) setShadow(o, true, '#000000', f * .45, f * .09);
  }
  if (back.length > 1) back = [new fabric.Group(back, { name: 'Fondo de datos', objectCaching: false })];
  return [...back, ...m.list];
}
/* d: {tipo, que, suc, cli, fondo, txt, look} · todo lo necesario para volver a armarla */
const cliente = d => brandById(d.cli) || null;
function datosDe(d) { const D = filtra(d.txt ? unaSola(d.txt, d.nombre) : A.datos(cliente(d)), d.que); return D || filtra(EJEMPLO, d.que); }
function junta(d, w, h) { const l = dibuja({ D: datosDe(d), b: cliente(d), tipo: d.tipo, fondo: d.fondo, w, h }); mrSueltas.viste(l, d.look); return new fabric.Group(l, { name: TITULO[d.que], objectCaching: false }); }
async function arma(d) { await A.listas(cliente(d), d.tipo); const g = junta(d, W, H); g.mrPieza = JSON.parse(JSON.stringify(d)); return g; }

/* ================= ventana ================= */
const db = dlg.querySelector('.db'), franja = document.createElement('div'), suelta = document.createElement('div'), modos = document.createElement('div');
franja.id = 'acFranja'; suelta.id = 'acSuelta'; modos.className = 'pzModo'; modos.setAttribute('role', 'group'); modos.setAttribute('aria-label', 'Cómo poner los datos');
const cli = get('acCli').parentElement; for (const x of [...db.children]) if (x !== cli) franja.append(x);
modos.innerHTML = '<button type="button" data-m="suelta"><b>Pieza suelta</b><small>La colocas donde quieras</small></button><button type="button" data-m="franja"><b>Franja completa</b><small>Se acomoda sola en la orilla</small></button>';
suelta.innerHTML = `<div class="acHead">¿Qué quieres poner?</div><div class="pzQue" id="pzQue" role="group" aria-label="Qué datos poner">${QUE.map(([k, n]) => `<button type="button" data-q="${k}">${n}</button>`).join('')}</div>
<label id="pzSucRow">Sucursal<select id="pzSuc"></select></label>
<div id="pzCampos"><label data-c="phone">Teléfonos<input id="pzTel" maxlength="90" inputmode="tel" autocomplete="off" placeholder="Ej. 238 000 0000"></label><label data-c="address">Dirección<textarea id="pzDir" rows="2" maxlength="160" placeholder="Calle y número, colonia, ciudad"></textarea></label><label data-c="hours">Horario<textarea id="pzHor" rows="2" maxlength="200" placeholder="Lunes a viernes 9:00 a 18:00"></textarea></label></div>
<div class="acHead">Elige la plantilla</div><div class="pzQue pzDos" id="pzFondo" role="group" aria-label="Fondo"><button type="button" data-f="1">Con fondo</button><button type="button" data-f="">Solo letras</button></div>
<div id="pzTipos" class="acTipos acAlto pzTipos" aria-label="Plantillas de datos"></div><p id="pzNote" class="muted" role="status"></p>`;
db.prepend(modos); db.append(franja, suelta);
const pie = dlg.querySelector('.df'), poner = document.createElement('button'); poner.type = 'button'; poner.className = 'pri'; poner.id = 'pzGo'; pie.append(poner);
const marcaB = (wrap, fn) => { for (const b of wrap.children) b.setAttribute('aria-pressed', String(fn(b))); };

let modo = 'franja', d = null, editando = null, reloj = 0;
const CAMPOS = [['pzTel', 'phone'], ['pzDir', 'address'], ['pzHor', 'hours']];
const sucursales = b => b ? brBranches(b) : [];
/* sucursal elegida: 'todas', 'matriz' o el número de la sucursal */
function llena() {
  const b = cliente(d), l = sucursales(b), i = +d.suc, s = d.suc === 'matriz' || !b ? null : l[i];
  if (d.suc === 'todas') { d.txt = null; d.nombre = ''; return; }
  const o = s || b || vacio; d.nombre = s ? s.name || '' : ''; d.txt = { phone: o.phone || '', address: o.address || '', hours: b ? brHours(b) : '', social: b ? String(b.social || '') : '' };
}
function sucursalLista() {
  const l = sucursales(cliente(d)), s = get('pzSuc');
  s.replaceChildren(...(l.length ? [new Option('Todas juntas', 'todas')] : []), new Option('Matriz', 'matriz'), ...l.map((x, i) => new Option(x.name || 'Sucursal ' + (i + 1), String(i))));
  if (![...s.options].some(o => o.value === d.suc)) d.suc = l.length ? 'todas' : 'matriz'; s.value = d.suc;
}
function campos() {
  get('pzSucRow').hidden = !sucursales(cliente(d)).length || d.que === 'hours';
  get('pzCampos').hidden = !d.txt; if (!d.txt) return;
  for (const [id, k] of CAMPOS) { if (document.activeElement !== get(id)) get(id).value = d.txt[k]; get(id).parentElement.hidden = d.que !== 'todo' && k !== { tel: 'phone', addr: 'address', hours: 'hours' }[d.que]; }
}
/* cada muestra se ve sobre un fondo de foto, recortada a la pieza */
function muestra(tipo) {
  const g = junta({ ...d, tipo }, W, H), R = 300, m = 14, w = R, h = 200, e = Math.min((w - m * 2) / g.width, (h - m * 2) / g.height);
  const c = new fabric.StaticCanvas(null, { width: w, height: h, renderOnAddRemove: false, enableRetinaScaling: false });
  c.add(new fabric.Rect({ left: 0, top: 0, width: w, height: h, strokeWidth: 0, fill: new fabric.Gradient({ type: 'linear', gradientUnits: 'pixels', coords: { x1: 0, y1: 0, x2: w, y2: h }, colorStops: [{ offset: 0, color: '#8a5a34' }, { offset: 1, color: '#4b3120' }] }) }));
  g.scale(e); g.setPositionByOrigin(new fabric.Point(w / 2, h / 2), 'center', 'center'); c.add(g); c.renderAll(); const u = c.toDataURL({ format: 'jpeg', quality: .88 }); c.dispose(); return u;
}
function pinta() {
  marcaB(modos, b => b.dataset.m === modo); franja.hidden = modo !== 'franja'; suelta.hidden = modo !== 'suelta';
  get('acGo').hidden = modo !== 'franja'; poner.hidden = modo !== 'suelta'; if (modo !== 'suelta') return;
  get('acDel').hidden = true; poner.textContent = editando ? 'Guardar cambios' : 'Poner en mi diseño · gratis';
  marcaB(get('pzQue'), b => b.dataset.q === d.que); marcaB(get('pzFondo'), b => !!b.dataset.f === d.fondo); campos();
  const real = filtra(d.txt ? unaSola(d.txt, d.nombre) : A.datos(cliente(d)), d.que);
  get('pzNote').textContent = real ? editando ? 'Al guardar se vuelve a armar la pieza: lo que hayas cambiado a mano, parte por parte, se reemplaza.' : '' : 'Se muestra un ejemplo. Escribe arriba los datos reales antes de ponerlos.'; poner.disabled = !real;
  A.galeria(get('pzTipos'), { b: cliente(d), tipo: d.tipo, w: 3, h: 2, dibuja: muestra, pick: t => { d.tipo = t; } }).catch(e => console.error(e));
}
const recuerda = () => store.set('pieza', { tipo: d.tipo, que: d.que, fondo: d.fondo });
const cambiaModo = m => { modo = m; if (m === 'franja') editando = null; else d.cli = get('acCli').value; if (m === 'suelta' && !editando) { sucursalLista(); llena(); } pinta(); if (m === 'franja') A.pinta(); };
modos.onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.m !== modo) { store.set('datosModo', b.dataset.m); cambiaModo(b.dataset.m); } };
get('pzQue').onclick = e => { const b = e.target.closest('button'); if (b) { d.que = b.dataset.q; pinta(); } };
get('pzFondo').onclick = e => { const b = e.target.closest('button'); if (b) { d.fondo = !!b.dataset.f; pinta(); } };
get('pzSuc').onchange = e => { d.suc = e.target.value; llena(); pinta(); };
for (const [id, k] of CAMPOS) get(id).oninput = e => { d.txt[k] = e.target.value; clearTimeout(reloj); reloj = setTimeout(pinta, 350); };
get('acCli').addEventListener('change', () => { if (modo !== 'suelta') return; d.cli = get('acCli').value; d.suc = ''; sucursalLista(); llena(); pinta(); });

/* m: 'suelta' o 'franja'; g: pieza que se va a cambiar */
async function abre(m, g) {
  const f = g ? mrSueltas.familia(g) : []; editando = f.length && !f.some(o => o.lockedLayer) ? f : null;
  await A.abre(); modo = editando ? 'suelta' : m || store.get('datosModo', 'suelta');
  if (editando) { d = JSON.parse(JSON.stringify(mrSueltas.datos(editando))); get('acCli').value = cliente(d) ? d.cli : ''; sucursalLista(); }
  else { d = { tipo: 'renglones', que: 'todo', fondo: true, ...(store.get('pieza', {}) || {}), cli: get('acCli').value, suc: '', txt: null, nombre: '' }; sucursalLista(); llena(); }
  modos.hidden = !!editando; db.scrollTop = 0; pinta();
}

/* ================= ponerla en el diseño ================= */
const caja = o => o.getBoundingRect(true, true), choca = (a, b) => a.left < b.left + b.width && a.left + a.width > b.left && a.top < b.top + b.height && a.top + a.height > b.top;
/* primero en el espacio libre del diseño; si ahí ya hay algo, arriba de lo que estorbe */
function lugar(g, max = 1) {
  const z = canvas.getObjects().map(o => o.mrZona).filter(Boolean).pop(), lado = z && (z.pos === 'izquierda' || z.pos === 'derecha'), zw = lado ? W * z.room : W, zh = z && !lado ? H * z.room : H;
  const e = Math.min(max, W * .94 / g.width, z ? zw * .94 / g.width : 1, z ? Math.max(.6, zh * .92 / g.height) : 1); g.scale(e);
  const w = g.width * e, h = g.height * e, cx = z && lado ? (z.pos === 'derecha' ? W - zw / 2 : zw / 2) : W / 2; let cy = z ? (lado ? H / 2 : z.pos === 'arriba' ? zh / 2 : H - zh / 2) : H - h / 2 - H * .03;
  cy = Math.max(h / 2 + H * .01, Math.min(H - h / 2 - H * .01, cy));
  const otros = canvas.getObjects().filter(o => o.visible !== false && !o.temp && (o.mrPieza || o.mrSuelta || o.mrWa || isText(o) || o.type === 'group')).map(caja), libre = y => !otros.some(r => choca({ left: cx - w / 2, top: y - h / 2, width: w, height: h }, r));
  if (!libre(cy)) for (let y = cy, n = 0; n < 40; n++, y -= H * .02) if (y - h / 2 < H * .01) break; else if (libre(y)) { cy = y; break; }
  g.setPositionByOrigin(new fabric.Point(cx, cy), 'center', 'center'); g.setCoords();
}
/* pone la pieza ya suelta en partes; con l, ocupa el lugar de esas partes */
async function pon(d, l) {
  const g = await arma(d); l = l && l.filter(o => canvas.getObjects().includes(o));
  if (l && l.length) mrSueltas.reemplaza(l, g); else { lugar(g); canvas.add(g); }
  const n = mrSueltas.separa(g); mrSueltas.elige(n); histLabel = l && l.length ? 'Cambiar datos' : 'Poner datos'; pushHistory(); renderLayers(); renderProps(); return n;
}
poner.onclick = async () => {
  poner.disabled = true;
  try {
    clearTimeout(reloj); const v = !!editando; await pon(d, editando); recuerda(); dlg.close(); editando = null;
    toast(v ? 'Datos cambiados' : 'Arrástrala a donde quieras. Para editar una sola parte, tócala: el nombre, el número o el ícono.', 7000);
  } catch (e) { alertErr(e); } finally { poner.disabled = false; }
};
/* las piezas de antes venían en grupo: con dos toques se sueltan y queda elegida la parte tocada */
canvas.on('mouse:dblclick', e => { const o = e.target; if (o && o.mrPieza && !o.lockedLayer) mrSueltas.porPartes(o, e.e && e.e.type ? canvas.getPointer(e.e) : null); });
const tool = get('tDatos'); if (tool) tool.onclick = () => abre().catch(alertErr);

/* ================= aviso al descargar sin datos (celular) ================= */
const vistos = new WeakSet(), hoja = () => pg.list[pg.cur] || canvas;
function tieneDatos() {
  const b = brandById(store.get('genClient', '')), locs = b ? [b, ...brBranches(b)] : [], pal = s => String(s || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]+/g, ' ').split(' ').filter(x => x.length > 3).slice(0, 3);
  let t = ''; const ve = l => { for (const o of l) { if (o.temp || o.visible === false) continue; if (o.mrPart === 'dato' && isText(o) || o.mrPieza || o.mrSuelta || o.mrWa) return true; if (isText(o)) t += ' ' + o.text; if (o._objects && ve(o._objects)) return true; } return false; };
  if (ve(canvas.getObjects())) return true; if (/\d(?:[\s().-]*\d){6,}/.test(t)) return true;
  const n = t.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]+/g, ' '); return locs.some(q => { const p = pal(q.address); return p.length > 1 && p.filter(x => n.includes(x)).length > 1; });
}
const falta = () => store.get('avisoDatos', true) !== false && !vistos.has(hoja()) && canvas.getObjects().some(o => !o.temp) && !tieneDatos();
const av = document.createElement('dialog'); av.id = 'dlgSinDatos';
av.innerHTML = `<div class="dh"><h2>¿Va sin datos?</h2><button type="button" id="sdX" aria-label="Cerrar">✕</button></div><div class="db"><p>No encontré teléfono, dirección ni horario en este diseño.</p><p class="muted">Si la IA ya los dibujó dentro de la imagen, puedes seguir.</p><label class="chk"><input type="checkbox" id="sdNo"> No volver a avisar</label></div><div class="df"><button type="button" id="sdSigue"></button><button type="button" class="pri" id="sdPon">Poner datos</button></div>`;
document.body.append(av); let sigue = null;
const cierra = () => { if (get('sdNo').checked) store.set('avisoDatos', false); av.close(); };
get('sdX').onclick = cierra; get('sdPon').onclick = () => { cierra(); abre('suelta').catch(alertErr); };
get('sdSigue').onclick = () => { vistos.add(hoja()); cierra(); const f = sigue; sigue = null; if (f) f(); };
/* regresa true si detuvo la descarga para preguntar */
function avisa(texto, seguir) { if (!falta()) return false; sigue = seguir; get('sdSigue').textContent = texto; get('sdNo').checked = false; av.showModal(); return true; }

window.mrPiezas = { pon, lugar, abre, arma, avisa, falta };
})();
