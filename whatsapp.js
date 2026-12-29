/* =========================================================
   💬 Botón de WhatsApp: un botón que abre el chat del negocio.
   Una foto no puede llevar enlaces, así que el botón y los teléfonos se tocan en el PDF;
   para las fotos se da el enlace, listo para pegarlo en la publicación.
   ========================================================= */
(() => {
const get = id => document.getElementById(id); if (typeof canvas === 'undefined' || !get('dlgAcomodo')) return;
if (!EXTRA.includes('mrWa')) EXTRA.push('mrWa');
const VERDE = '#25d366', OSCURO = '#075e54';
/* id, nombre, fondo, letra, borde, redondez (1 = pastilla) */
const LOOK = [['verde', 'Verde', VERDE, '#ffffff', null, 1], ['recto', 'Verde cuadrado', VERDE, '#06371a', null, .22], ['blanco', 'Blanco', '#ffffff', OSCURO, VERDE, 1], ['negro', 'Negro', '#111414', '#ffffff', VERDE, 1], ['marca', 'Tu marca', '@main', '#ffffff', null, 1], ['icono', 'Solo ícono', VERDE, '#ffffff', '#ffffff', 1]];

/* ================= número y enlace ================= */
/* 10 dígitos de México o el número completo con su país */
function numero(s) { let n = String(s || '').replace(/\D/g, ''); if (/^521\d{10}$/.test(n)) n = '52' + n.slice(3); return n.length === 10 ? '52' + n : n.length >= 11 && n.length <= 15 ? n : ''; }
const enlace = d => { const n = numero(d.n); return n ? 'https://wa.me/' + n + (d.m && d.m.trim() ? '?text=' + encodeURIComponent(d.m.trim()) : '') : ''; };
/* teléfonos dentro de un texto: [{n, en}] */
function busca(s) { const re = /(?:\+?52[\s.-]*(?:1[\s.-]*)?)?\d(?:[\s().-]{0,2}\d){9}(?!\d)/g, out = []; let m; while ((m = re.exec(s))) if (!/\d/.test(s[m.index - 1] || '')) out.push({ n: m[0], en: m.index }); return out; }

/* lugares del diseño que se podrán tocar: botones y teléfonos escritos */
function marco(o, l, t, w, h) { const m = o.calcTransformMatrix(), p = [[l, t], [l + w, t], [l + w, t + h], [l, t + h]].map(([x, y]) => fabric.util.transformPoint(new fabric.Point(x, y), m)), x = p.map(q => q.x), y = p.map(q => q.y), a = Math.max(0, Math.min(...x)), b = Math.max(0, Math.min(...y)); return { l: a, t: b, w: Math.min(W, Math.max(...x)) - a, h: Math.min(H, Math.max(...y)) - b }; }
function telefonos(o) {
  const out = []; let y = -o.height / 2;
  (o._textLines || []).forEach((g, i) => {
    const alto = o.getHeightOfLine(i), texto = g.join('');
    for (const { n, en } of busca(texto)) {
      const url = enlace({ n }); if (!url) continue; if (o.curve) { out.push({ url, ...marco(o, -o.width / 2, -o.height / 2, o.width, o.height) }); continue; }
      let a = 0, c = 0; while (c < en) c += g[a++].length; let b = a; while (b < g.length && c < en + n.length) c += g[b++].length;
      o.getLineWidth(i); if (!o.__charBounds || !o.__charBounds[i]) o.measureLine(i); const q = o.__charBounds[i], x0 = -o.width / 2 + o._getLineLeftOffset(i), l = q[a].left, r = q[b - 1].left + q[b - 1].kernedWidth, ico = o.name === 'Teléfono' ? alto * 1.35 : 0; /* también su ícono */
      out.push({ url, ...marco(o, x0 + l - ico, y, r - l + ico, alto) });
    }
    y += alto;
  });
  return out;
}
function enlaces() {
  const out = []; (function ve(l) { for (const o of l) { if (o.temp || o.visible === false) continue; if (o.mrWa) { const url = enlace(o.mrWa); if (url) out.push({ url, boton: true, ...marco(o, -o.width / 2, -o.height / 2, o.width, o.height) }); } else if (o._objects) ve(o._objects); else if (isText(o)) out.push(...telefonos(o)); } })(canvas.getObjects());
  return out.filter(e => e.w > 2 && e.h > 2);
}
const boton = () => canvas.getObjects().find(o => o.mrWa && o.visible !== false) || null;

/* ================= dibujo ================= */
const color = c => c === '@main' ? mrAcomodos.taller.colores(brandById(store.get('genClient', ''))).main : c;
async function arma(d) {
  const [, , f0, letra, borde, r] = LOOK.find(x => x[0] === d.look) || LOOK[0], fondo = color(f0), fs = Math.min(W, H) * .046, alto = fs * (d.ver && d.look !== 'icono' ? 2.75 : 2.2), l = [];
  await Promise.all(['700', '600'].map(w => document.fonts.load(w + ' 40px "Poppins"').catch(() => {}))); fabric.util.clearFabricFontCache('Poppins');
  const sw = borde ? fs * .1 : 0, caja = (w, h, rx) => new fabric.Rect({ left: sw / 2, top: sw / 2, width: w - sw, height: h - sw, rx, ry: rx, fill: fondo, stroke: borde, strokeWidth: sw, name: 'Botón' });
  if (d.look === 'icono') { const s = fs * 2.8; l.push(caja(s, s, s / 2), dcStickers.icon('whatsapp', s * .62, letra, s / 2, s / 2)); }
  else {
    const iz = fs * 1.55, x = fs * .95 + iz + fs * .4, t = (s, y, z, w) => { const o = newText(s, { left: x, top: y, width: 20, fontSize: z, fontFamily: 'Poppins', fontWeight: w, fill: letra, textAlign: 'left', lineHeight: 1, name: 'Texto del botón' }); o.set('width', W * 2); o.initDimensions(); o.set('width', Math.ceil(o.getLineWidth(0)) + 2); o.initDimensions(); return o; };
    const a = t(d.t.trim() || 'WhatsApp', 0, fs, '700'), b = d.ver ? t(d.n.trim(), 0, fs * .82, '600') : null, suma = a.height + (b ? b.height + fs * .1 : 0); a.set('top', (alto - suma) / 2 + fs * .04); if (b) b.set('top', a.top + a.height + fs * .1);
    const w = x + Math.max(a.width, b ? b.width : 0) + fs * 1.1; l.push(caja(w, alto, r === 1 ? alto / 2 : alto * r), dcStickers.icon('whatsapp', iz, d.look === 'blanco' || d.look === 'negro' ? VERDE : letra, fs * .95 + iz / 2, alto / 2), a, ...(b ? [b] : []));
  }
  const g = new fabric.Group(l, { name: 'Botón de WhatsApp', objectCaching: false }); g.mrWa = { ...d }; return g;
}

/* ================= ventana ================= */
const dlg = document.createElement('dialog'); dlg.id = 'dlgWa';
dlg.innerHTML = `<div class="dh"><h2>💬 Botón de WhatsApp</h2><button type="button" id="waX" aria-label="Cerrar">✕</button></div><div class="db">
<div id="waVista" aria-hidden="true"></div>
<div class="acHead">¿A qué número llega?</div><div id="waNums" class="waFila" role="group" aria-label="Teléfonos del cliente"></div><label>Número de WhatsApp<input id="waN" type="tel" maxlength="22" autocomplete="off" placeholder="238 000 0000"></label>
<label>Texto del botón<input id="waT" maxlength="32"></label>
<label>Mensaje que ya les sale escrito<textarea id="waM" rows="2" maxlength="220"></textarea></label>
<label class="chk"><input type="checkbox" id="waVer"> Mostrar también el número en el botón</label>
<div class="acHead">Estilo</div><div id="waLook" class="waFila" role="group" aria-label="Estilo del botón">${LOOK.map(([k, n]) => `<button type="button" data-l="${k}">${n}</button>`).join('')}</div>
<div class="acHead">Enlace para tu publicación</div><p id="waLink"></p><div class="waFila"><button type="button" id="waCopia">Copiar enlace</button><button type="button" id="waPrueba">Probar</button></div>
<p class="muted">En PDF se tocan el botón y los teléfonos escritos. En foto (PNG o JPG) nada se puede tocar: pega el enlace junto a la foto.</p></div>
<div class="df"><button type="button" class="pri" id="waGo"></button></div>`;
document.body.append(dlg);
let d = null, editando = null, turno = 0, reloj = 0;
const telsDe = b => b ? [...new Map([b, ...brBranches(b)].flatMap((o, i) => busca(String(o.phone || '')).map(({ n }) => [numero(n), [n.trim(), i ? o.name || 'Sucursal' : 'Matriz']]))).values()] : [];
async function vista() {
  const yo = ++turno, url = enlace(d); get('waLink').textContent = url || 'Escribe un número de 10 dígitos.'; for (const id of ['waCopia', 'waPrueba', 'waGo']) get(id).disabled = !url;
  for (const x of get('waLook').children) x.setAttribute('aria-pressed', String(x.dataset.l === d.look)); for (const x of get('waNums').children) x.setAttribute('aria-pressed', String(numero(x.dataset.n) === numero(d.n)));
  try { const g = await arma(d); if (yo !== turno) return; get('waVista').replaceChildren(g.toCanvasElement({ multiplier: Math.min(2, 600 / g.width, 170 / g.height) })); } catch (e) { console.error(e); }
}
async function abre(o) {
  await loadBrands(); editando = o && o.mrWa && !o.lockedLayer ? o : null; const nums = telsDe(brandById(store.get('genClient', '')));
  d = editando ? { ...editando.mrWa } : { n: '', t: 'Pide por WhatsApp', m: 'Hola, vi su publicación y quiero hacer un pedido', ver: false, look: 'verde', ...(store.get('botonWa', {}) || {}), ...(nums.length ? { n: nums[0][0] } : {}) };
  get('waNums').replaceChildren(...nums.map(([n, de]) => { const x = document.createElement('button'); x.type = 'button'; x.dataset.n = n; const s = document.createElement('small'); s.textContent = de; x.append(n, s); x.onclick = () => { d.n = get('waN').value = n; vista(); }; return x; })); get('waNums').hidden = !nums.length;
  get('waN').value = d.n; get('waT').value = d.t; get('waM').value = d.m; get('waVer').checked = d.ver; get('waGo').textContent = editando ? 'Guardar cambios' : 'Poner en mi diseño · gratis';
  try { mobCloseAll(); } catch (e) {} openDialog('dlgWa'); dlg.querySelector('.db').scrollTop = 0; vista();
}
for (const [id, k] of [['waN', 'n'], ['waT', 't'], ['waM', 'm']]) get(id).oninput = e => { d[k] = e.target.value; clearTimeout(reloj); reloj = setTimeout(vista, 200); };
get('waVer').onchange = e => { d.ver = e.target.checked; vista(); };
get('waLook').onclick = e => { const b = e.target.closest('button'); if (b) { d.look = b.dataset.l; vista(); } };
get('waX').onclick = () => dlg.close();
async function copia(url) { try { await navigator.clipboard.writeText(url); } catch (e) { const t = document.createElement('textarea'); t.value = url; (document.querySelector('dialog[open]') || document.body).append(t); t.select(); const bien = document.execCommand('copy'); t.remove(); if (!bien) return toast('No se pudo copiar. Mantén el dedo sobre el enlace para copiarlo.', 6000); } toast('Enlace copiado. Pégalo en el texto de tu publicación.', 5000); }
get('waCopia').onclick = () => copia(enlace(d)); get('waPrueba').onclick = () => window.open(enlace(d), '_blank', 'noopener');
get('waGo').onclick = async () => {
  const b = get('waGo'); b.disabled = true;
  try {
    clearTimeout(reloj); const v = editando && canvas.getObjects().includes(editando) ? editando : null, g = await arma(d); store.set('botonWa', { t: d.t, m: d.m, ver: d.ver, look: d.look, ...(brandById(store.get('genClient', '')) ? {} : { n: d.n }) });
    if (v) { const i = canvas.getObjects().indexOf(v), c = v.getCenterPoint(); g.set({ scaleX: v.scaleX, scaleY: v.scaleY, angle: v.angle || 0, opacity: v.opacity == null ? 1 : v.opacity }); g.setPositionByOrigin(c, 'center', 'center'); canvas.discardActiveObject(); canvas.remove(v); canvas.insertAt(g, i); canvas.setActiveObject(g); g.setCoords(); canvas.requestRenderAll(); }
    else { g.scale(Math.min(1, W * .9 / g.width)); mrPiezas.lugar(g, g.scaleX); addAndSelect(g); }
    histLabel = v ? 'Cambiar botón de WhatsApp' : 'Botón de WhatsApp'; pushHistory(); renderLayers(); renderProps(); dlg.close(); editando = null;
    toast(v ? 'Botón cambiado' : 'Muévelo a donde quieras. Para que se pueda tocar, compártelo o descárgalo en PDF.', 7000);
  } catch (e) { alertErr(e); } finally { b.disabled = false; }
};
canvas.on('mouse:dblclick', e => { const o = e.target; if (o && o.mrWa && !o.lockedLayer) abre(o).catch(alertErr); });
/* a la vista: dentro de Datos y en la lista de herramientas */
const modos = document.querySelector('.pzModo'); if (modos) { const b = document.createElement('button'); b.type = 'button'; b.id = 'pzWa'; b.innerHTML = '<b>Botón WhatsApp</b><small>Abre el chat</small>'; b.onclick = e => { e.stopPropagation(); get('dlgAcomodo').close(); abre().catch(alertErr); }; modos.append(b); }
const tool = get('tDatos'); if (tool) { const b = document.createElement('button'); b.id = 'tWa'; b.title = 'Botón que abre el WhatsApp del negocio'; b.innerHTML = '<span class="i">💬</span>Botón de WhatsApp'; b.onclick = () => abre().catch(alertErr); tool.after(b); }

/* ================= al descargar ================= */
const aviso = document.createElement('div'); aviso.id = 'dlWa'; aviso.hidden = true; get('dlFmt').closest('label').after(aviso);
function avisa() {
  const l = enlaces(), b = boton(), pdf = get('dlFmt').value === 'pdf'; aviso.hidden = !(pdf ? l.length : b); if (aviso.hidden) return;
  const p = document.createElement('p'); p.textContent = pdf ? (l.length === 1 ? 'En este PDF se podrá tocar 1 enlace de WhatsApp.' : 'En este PDF se podrán tocar ' + l.length + ' enlaces de WhatsApp.') : 'En una foto el botón de WhatsApp no se puede tocar.'; aviso.replaceChildren(p); if (pdf) return;
  const f = document.createElement('div'), a = document.createElement('button'), c = document.createElement('button'); f.className = 'waFila'; a.type = c.type = 'button'; a.textContent = 'Cambiar a PDF'; c.textContent = 'Copiar enlace'; a.onclick = () => { get('dlFmt').value = 'pdf'; get('dlFmt').dispatchEvent(new Event('change')); }; c.onclick = () => copia(enlace(b.mrWa)); f.append(a, c); aviso.append(f);
}
get('dlFmt').addEventListener('change', avisa); new MutationObserver(() => { if (get('dlgDl').open) avisa(); }).observe(get('dlgDl'), { attributes: true, attributeFilter: ['open'] });

/* ================= al compartir desde el celular ================= */
const comp = document.createElement('dialog'); comp.id = 'dlgWaComp';
comp.innerHTML = `<div class="dh"><h2>¿Cómo lo compartes?</h2><button type="button" data-k="x" aria-label="Cerrar">✕</button></div><div class="db"><button type="button" class="pri" data-k="pdf"><b>PDF</b><small>El botón y los teléfonos se pueden tocar</small></button><button type="button" data-k="foto"><b>Foto</b><small>El botón no se toca; para Facebook, Instagram o estados</small></button><button type="button" data-k="copia"><b>Copiar enlace</b><small>Pégalo en el texto de tu publicación</small></button></div>`;
document.body.append(comp); let sigue = null;
async function pdf() {
  const nombre = (curDesign && norm(curDesign.name) || 'diseno') + '.pdf'; busy('Preparando tu PDF…'); let blob;
  try { blob = await mrImprenta.crea({ marca: !!(wm.on && wm.img), titulo: nombre.slice(0, -4) }); }
  catch (e) { console.error(e); blob = pdfFromJpeg(await applyWatermark(renderOut('jpeg', 2, .92, false), 'jpeg'), Math.round(W * 2), Math.round(H * 2)); }
  finally { busy(); }
  const data = { files: [new File([blob], nombre, { type: 'application/pdf' })] };
  if (navigator.canShare && navigator.canShare(data)) try { return await navigator.share(data); } catch (e) { if (e.name === 'AbortError') return; }
  download(blob, nombre);
}
comp.onclick = e => { const k = e.target.closest('button')?.dataset.k; if (!k) return; if (k === 'copia') { const b = boton(); if (b) copia(enlace(b.mrWa)); return; } comp.close(); if (k === 'pdf') pdf().catch(alertErr); if (k === 'foto' && sigue) sigue(); };
/* regresa true si detuvo el envío para preguntar */
const pregunta = foto => { if (!boton()) return false; sigue = foto; comp.showModal(); return true; };

window.mrWhats = { numero, telsDe, abre, arma, enlace, enlaces, pregunta };
})();
