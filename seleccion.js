/* =========================================================
   Panel de selección (como el de Photoshop): mover, selección por rectángulo
   y lazo de varios objetos, separar textos en letras o palabras, mano, zoom.
   Además, cada capa de texto se ve distinta: número, color y lo que dice.
   ========================================================= */
(function () {
'use strict';
const stage = document.getElementById('stage'); if (!stage || typeof canvas === 'undefined') return;
const T = (m, t) => { try { toast(m, t || 4000); } catch (e) {} };
const esc2 = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const st = document.createElement('style');
st.textContent = `#selBox{position:fixed;z-index:30;width:76px;background:#2b2f39;border:1px solid #ffffff22;border-radius:10px;box-shadow:0 10px 30px #000a;user-select:none}
#selBox .hd{display:flex;justify-content:space-between;align-items:center;padding:3px 6px;font-size:10px;color:var(--muted);cursor:move;border-bottom:1px solid #ffffff14;touch-action:none}
#selBox .hd button{padding:0 5px;font-size:11px;background:transparent;border:0}
#selBox .gr{display:grid;grid-template-columns:1fr 1fr;gap:3px;padding:4px}
#selBox .gr button{height:32px;padding:0;font-size:15px;border:1px solid transparent;background:transparent;border-radius:7px;display:flex;align-items:center;justify-content:center}
#selBox .gr button:hover{background:#ffffff14}
#selBox .gr button.on{background:#ffffff2a;border-color:var(--acc)}
#selBox.min{width:auto}#selBox.min .gr{display:none}
#selCatch{position:fixed;z-index:29;display:none;touch-action:none}
#selCatch.show{display:block}
#layers .layer.txl{border-left:5px solid var(--tc)}
#layers .txchip{display:inline-flex;align-items:center;justify-content:center;min-width:30px;height:28px;border-radius:6px;padding:0 3px;font-size:14px;margin-right:6px;vertical-align:middle;border:1px solid #ffffff2a}
#layers .txnum{display:inline-block;font-size:10px;font-weight:700;color:#111;background:var(--tc);border-radius:5px;padding:0 5px;margin-right:5px;vertical-align:middle}
@media (max-width:800px){#selBox,#selCatch{display:none!important}}`;
document.head.appendChild(st);

const TOOLS = [
  ['move', '↖', 'Mover (Esc): clic para elegir y arrastrar'],
  ['rect', '⬚', 'Selección por rectángulo: arrastra para elegir varios textos u objetos (Mayús suma)'],
  ['lasso', '➰', 'Lazo de objetos: rodea los textos u objetos que quieres elegir (Mayús suma)'],
  ['photo', '✂️', 'Lazo de foto: recortar o borrar partes de una imagen'],
  ['letters', 'A|a', 'Separar el texto elegido en letras, para mover cada una'],
  ['lines', '≡', 'Separar el texto elegido en renglones (una capa por renglón)'],
  ['words', 'ab', 'Separar el texto elegido en palabras'],
  ['group', '🔗', 'Agrupar lo elegido (se mueve junto)'],
  ['ungroup', '⛓️‍💥', 'Desagrupar'],
  ['text', 'T', 'Escribir un texto nuevo'],
  ['hand', '✋', 'Mano: arrastra para moverte por el diseño'],
  ['zin', '🔍', 'Acercar'],
  ['zout', '🔎', 'Alejar']
];
const box = document.createElement('div'); box.id = 'selBox';
box.innerHTML = `<div class="hd"><span>⠿</span><button type="button" id="selMin" title="Ocultar o mostrar">«</button></div><div class="gr">${TOOLS.map(t => `<button type="button" data-sel="${t[0]}" title="${t[2]}">${t[1]}</button>`).join('')}</div>`;
document.body.appendChild(box);
const cv = document.createElement('canvas'); cv.id = 'selCatch'; document.body.appendChild(cv);
let mode = 'move', drag = null, moved = null;

/* ---- posición del panel ---- */
function place() {
  const r = stage.getBoundingClientRect(); if (!r.width) return;
  const p = moved || { x: r.left + 10, y: r.top + 44 };
  box.style.left = Math.max(0, Math.min(innerWidth - 80, p.x)) + 'px'; box.style.top = Math.max(0, Math.min(innerHeight - 40, p.y)) + 'px';
  if (cv.classList.contains('show')) { cv.style.left = r.left + 'px'; cv.style.top = r.top + 'px'; cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px'; cv.width = r.width; cv.height = r.height; }
}
new ResizeObserver(place).observe(stage); addEventListener('resize', place); setTimeout(place, 500); setTimeout(place, 2000);
const hd = box.querySelector('.hd'); let hdrag = null;
hd.onpointerdown = e => { if (e.target.closest('button')) return; hdrag = { x: e.clientX - box.offsetLeft, y: e.clientY - box.offsetTop }; hd.setPointerCapture(e.pointerId); };
hd.onpointermove = e => { if (hdrag) { moved = { x: e.clientX - hdrag.x, y: e.clientY - hdrag.y }; place(); } };
hd.onpointerup = () => { hdrag = null; };
const minBtn = box.querySelector('#selMin');
const setMin = v => { box.classList.toggle('min', v); minBtn.textContent = v ? '»' : '«'; try { store.set('selMin', v); } catch (e) {} };
minBtn.onclick = () => setMin(!box.classList.contains('min'));
try { if (store.get('selMin', false)) setMin(true); } catch (e) {}

function setMode(m) {
  mode = m; drag = null; box.querySelectorAll('[data-sel]').forEach(b => b.classList.toggle('on', b.dataset.sel === m));
  const catching = m === 'rect' || m === 'lasso' || m === 'hand'; cv.classList.toggle('show', catching); cv.style.cursor = m === 'hand' ? 'grab' : 'crosshair'; place();
}

/* ---- selección ---- */
const isBackground = o => { if (window.esFondo) return window.esFondo(o); const r = o.getBoundingRect(true, true); return isImg(o) && canvas.getObjects().find(x => !x.temp && x.visible) === o && r.left <= W * 0.03 && r.top <= H * 0.03 && r.left + r.width >= W * 0.97 && r.top + r.height >= H * 0.97; };
const candidates = () => canvas.getObjects().filter(o => o.visible !== false && !o.temp && o.selectable !== false && !o.lockedLayer && !isBackground(o));
const inPoly = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) c = !c; } return c; };
function select(list, add) {
  if (add) { const prev = canvas.getActiveObjects(); list = prev.concat(list.filter(o => !prev.includes(o))); }
  canvas.discardActiveObject();
  if (list.length === 1) canvas.setActiveObject(list[0]);
  else if (list.length > 1) { list.sort((a, b) => canvas.getObjects().indexOf(a) - canvas.getObjects().indexOf(b)); canvas.setActiveObject(new fabric.ActiveSelection(list, { canvas })); }
  canvas.requestRenderAll(); renderLayers(); renderProps();
}
function drawShape(e) {
  const x = cv.getContext('2d'), r = cv.getBoundingClientRect(); x.clearRect(0, 0, cv.width, cv.height); if (!drag) return;
  x.strokeStyle = '#ffd23f'; x.lineWidth = 1.5; x.setLineDash([6, 4]); x.fillStyle = 'rgba(255,210,63,.12)'; x.beginPath();
  if (mode === 'rect') { const a = drag.scr[0]; x.rect(a.x - r.left, a.y - r.top, e.clientX - a.x, e.clientY - a.y); }
  else { drag.scr.forEach((p, i) => i ? x.lineTo(p.x - r.left, p.y - r.top) : x.moveTo(p.x - r.left, p.y - r.top)); x.closePath(); }
  x.fill(); x.stroke();
}
const pt = e => canvas.getPointer(e);
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (_) {}
  if (mode === 'hand') { drag = { x: e.clientX, y: e.clientY, sl: stage.scrollLeft, st: stage.scrollTop }; cv.style.cursor = 'grabbing'; return; }
  canvas.calcOffset(); drag = { pts: [pt(e)], scr: [{ x: e.clientX, y: e.clientY }] };
});
cv.addEventListener('pointermove', e => {
  if (!drag) return;
  if (mode === 'hand') { stage.scrollLeft = drag.sl - (e.clientX - drag.x); stage.scrollTop = drag.st - (e.clientY - drag.y); return; }
  drag.pts.push(pt(e)); drag.scr.push({ x: e.clientX, y: e.clientY }); drawShape(e);
});
cv.addEventListener('pointerup', e => {
  if (!drag) return; const d = drag, m = mode; drag = null;
  if (m === 'hand') { cv.style.cursor = 'grab'; return; }
  const a = d.pts[0], b = pt(e); cv.getContext('2d').clearRect(0, 0, cv.width, cv.height);
  const x0 = Math.min(a.x, b.x), y0 = Math.min(a.y, b.y), x1 = Math.max(a.x, b.x), y1 = Math.max(a.y, b.y);
  const list = candidates().filter(o => { o.setCoords(); const r = o.getBoundingRect(true, true); if (m === 'rect') return r.left < x1 && r.left + r.width > x0 && r.top < y1 && r.top + r.height > y0; return inPoly({ x: r.left + r.width / 2, y: r.top + r.height / 2 }, d.pts); });
  setMode('move'); select(list, e.shiftKey);
  T(list.length ? `Elegí ${list.length} objeto(s). Ya puedes arrastrarlos.` : 'No quedó ningún objeto dentro. La foto de fondo no se cuenta.');
});

/* ---- separar un texto en letras o palabras ---- */
async function split(byWord) {
  const o = canvas.getActiveObject(); if (!o || !isText(o)) return T('Primero selecciona un texto');
  if (o.isEditing) o.exitEditing();
  o.initDimensions(); const parts = []; let top = -o.height / 2;
  o._textLines.forEach((line, li) => {
    o.getLineWidth(li); if (!o.__charBounds || !o.__charBounds[li]) o.measureLine(li); const bounds = o.__charBounds[li], lh = o.getHeightOfLine(li), off = o._getLineLeftOffset(li);
    let i = 0;
    while (i < line.length) {
      if (/\s/.test(line[i])) { i++; continue; }
      let j = i + 1; if (byWord === 'lines') { j = line.length; while (j > i + 1 && /\s/.test(line[j - 1])) j--; } else if (byWord) while (j < line.length && !/\s/.test(line[j])) j++;
      const l = bounds[i].left, r = bounds[j - 1].left + bounds[j - 1].kernedWidth;
      parts.push({ text: line.slice(i, j).join(''), x: -o.width / 2 + off + (l + r) / 2, y: top + lh / 2, w: r - l });
      i = j;
    }
    top += lh;
  });
  if (parts.length < 2) return T('Ese texto ya no se puede separar más');
  if (parts.length > 120) return T('El texto es muy largo para separarlo en letras. Sepáralo en palabras.');
  const m = o.calcTransformMatrix(), at = canvas.getObjects().indexOf(o), made = [];
  for (const p of parts) {
    const c = await new Promise(res => o.clone(res, EXTRA));
    const pos = fabric.util.transformPoint(new fabric.Point(p.x, p.y), m);
    c.set({ styles: {}, text: p.text, width: p.w + o.fontSize * 0.25, textAlign: 'center', originX: 'center', originY: 'center', left: pos.x, top: pos.y, name: p.text, campo: undefined });
    c.initDimensions(); c.setCoords(); made.push(c);
  }
  canvas.discardActiveObject(); canvas.remove(o); made.forEach((c, i) => canvas.insertAt(c, at + i));
  canvas.requestRenderAll(); histLabel = 'Separar ' + (byWord === 'lines' ? 'renglones' : byWord ? 'palabras' : 'letras'); pushHistory(); renderLayers(); renderProps(); setMode('move');
  T(`Listo: ${made.length} ${byWord === 'lines' ? 'renglones' : byWord ? 'palabras' : 'letras'} por separado. Arrastra cada una. Con Ctrl+Z las vuelves a juntar.`, 6000);
}
function group() { const a = canvas.getActiveObject(); if (!a || a.type !== 'activeSelection') return T('Elige dos o más objetos (con ⬚ o ➰) para agrupar'); const g = a.toGroup(); g.set({ name: 'Grupo' }); canvas.requestRenderAll(); pushHistory(); renderLayers(); renderProps(); T('🔗 Agrupado'); }
function ungroup() { const a = canvas.getActiveObject(); if (!a || a.type !== 'group') return T('Elige un grupo para desagruparlo'); a.toActiveSelection(); canvas.requestRenderAll(); pushHistory(); renderLayers(); renderProps(); T('Desagrupado'); }

box.querySelectorAll('[data-sel]').forEach(b => b.onclick = () => {
  const k = b.dataset.sel;
  if (k === 'move' || k === 'rect' || k === 'lasso' || k === 'hand') return setMode(mode === k ? 'move' : k);
  setMode('move');
  if (k === 'photo') return window.lazoOpen ? window.lazoOpen() : T('No encuentro el lazo de foto');
  if (k === 'letters') return split(false).catch(alertErr);
  if (k === 'words') return split(true).catch(alertErr);
  if (k === 'lines') return split('lines').catch(alertErr);
  if (k === 'group') return group();
  if (k === 'ungroup') return ungroup();
  if (k === 'text') return document.getElementById('tText').click();
  if (k === 'zin') { setZoom(zoom * 1.25); return; }
  if (k === 'zout') { setZoom(zoom / 1.25); return; }
});
addEventListener('keydown', e => { if (e.key === 'Escape' && mode !== 'move') setMode('move'); });
setMode('move');
/* las ventanas que tapan el editor esconden el panel */
const hideIf = () => { const lz = document.getElementById('lzWin'); const off = !!document.querySelector('dialog:modal') || !!(lz && lz.classList.contains('show')); box.style.display = off ? 'none' : ''; if (off) cv.classList.remove('show'); else if (mode !== 'move') cv.classList.add('show'); };
setInterval(hideIf, 400);

/* ---- capas de texto distinguibles ---- */
const COLORS = ['#ffd23f', '#3b9cff', '#2ecc71', '#ff5c8a', '#b06bff', '#ff9f1c', '#21d4c4', '#ff4d4d'];
const layers = document.getElementById('layers');
const lum = c => { const m = /^#([0-9a-f]{6})/i.exec(String(c)); if (!m) return 0.8; const n = parseInt(m[1], 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
function decorate() {
  if (!layers) return; const objs = canvas.getObjects(), texts = objs.filter(o => !o.temp && isText(o));
  layers.querySelectorAll('.layer').forEach(row => {
    const o = objs[+row.dataset.i]; if (!o || !isText(o)) return;
    const n = texts.indexOf(o) + 1, color = COLORS[(n - 1) % COLORS.length], name = row.querySelector('.lname'); if (!name) return;
    const said = String(o.text || '').replace(/\s+/g, ' ').trim() || '(vacío)', own = o.name && o.name !== 'Texto' && o.name !== said ? o.name + ': ' : '';
    const fill = typeof o.fill === 'string' ? o.fill : '#ffd23f', fam = String(o.fontFamily || '').replace(/['"<>]/g, '');
    const html = `<span class="txchip" style="font-family:'${fam}';color:${esc2(fill)};background:${lum(fill) < 0.45 ? '#e8eaf0' : '#14161c'}">Aa</span><span class="txnum">T${n}</span>${esc2(own + said)}${o.campo ? ` <em>{${esc2(o.campo)}}</em>` : ''}`;
    row.classList.add('txl'); row.style.setProperty('--tc', color);
    if (name.dataset.tx !== html) { name.dataset.tx = html; name.innerHTML = html; name.title = said; }
  });
}
if (layers) { new MutationObserver(decorate).observe(layers, { childList: true }); canvas.on('text:changed', () => renderLayers()); canvas.on('text:editing:exited', () => renderLayers()); decorate(); }
window.selPanel = { mode: setMode, split };
})();
