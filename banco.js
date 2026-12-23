/* =========================================================
   🍽 Banco de platillos: guardas cada foto una sola vez (ya recortada,
   con nombre y precio) y la reusas en "Armar con mis fotos" o en el lienzo.
   ========================================================= */
(function () {
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const T = (m, t) => { try { toast(m, t || 4000); } catch (e) {} };
const btn = document.getElementById('bBank'); if (!btn) return;
const KEY = 'platBank';
let items = [], sel = new Set();

const st = document.createElement('style');
st.textContent = `#dlgBank{position:fixed;inset:auto;right:12px;top:64px;margin:0;width:min(430px,94vw);max-height:calc(100vh - 80px);overflow:auto;padding:0;border:1px solid var(--line);border-radius:12px;background:var(--panel);color:var(--txt);box-shadow:0 18px 60px #000a;z-index:61}
#dlgBank .dh{display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-bottom:1px solid var(--line);position:sticky;top:0;background:var(--panel);z-index:2}
#dlgBank .dh h2{margin:0;font-size:15px}#dlgBank .db{padding:10px 12px}#dlgBank .df{display:flex;gap:6px;flex-wrap:wrap;padding:10px 12px;border-top:1px solid var(--line);position:sticky;bottom:0;background:var(--panel)}
#dlgBank label{display:block;font-size:12px;margin:0 0 8px}#dlgBank select,#dlgBank input[type=text]{width:100%}
#bkGrid{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin:8px 0}
#bkGrid .cd{position:relative;border:1px solid #ffffff18;border-radius:10px;padding:5px;background:repeating-conic-gradient(#2a2d35 0 25%,#1f2229 0 50%) 0 0/12px 12px}
#bkGrid .cd.on{border-color:var(--acc);box-shadow:0 0 0 2px #ffd23f44}
#bkGrid img{width:100%;height:78px;object-fit:contain;display:block;cursor:pointer}
#bkGrid input{font-size:11px;padding:3px 5px;margin-top:3px;width:100%;box-sizing:border-box}
#bkGrid .x{position:absolute;top:2px;right:2px;font-size:11px;padding:0 5px;background:#000a;border-radius:6px}
#bkGrid .ck{position:absolute;top:3px;left:4px}`;
document.head.appendChild(st);

const dlg = document.createElement('dialog'); dlg.id = 'dlgBank';
dlg.innerHTML = `<div class="dh"><h2>🍽 Banco de platillos</h2><button type="button" id="bkClose">✕</button></div><div class="db">
<p class="muted" style="margin:0 0 8px;font-size:12px">Sube cada platillo una vez. Se guarda recortado, con su nombre y precio, y lo usas en cualquier diseño.</p>
<label>Cliente<select id="bkCli"><option value="">(todos)</option></select></label>
<label>Agregar fotos al banco<input type="file" id="bkFiles" accept="image/*" multiple></label>
<label class="chk" style="display:flex;gap:6px;align-items:center;margin:0 0 6px"><input type="checkbox" id="bkCut" checked> Quitar el fondo (gratis, tarda unos segundos por foto)</label>
<button type="button" id="bkFromCanvas" style="margin:0 0 6px">⭐ Guardar la foto seleccionada del lienzo</button>
<input type="text" id="bkSearch" placeholder="Buscar platillo…">
<div id="bkGrid"></div><div class="muted" id="bkInfo" style="font-size:11.5px"></div></div>
<div class="df"><button type="button" class="pri" id="bkArmar">📸 Armar con los marcados</button><button type="button" id="bkPut">➕ Poner en el diseño</button><button type="button" id="bkAll">Marcar todos</button></div>`;
document.body.appendChild(dlg);
const q = s => dlg.querySelector(s);

async function load() { try { items = (await idb.get(KEY)) || []; } catch (e) { items = []; } }
async function save() { try { await idb.set(KEY, items); } catch (e) { alertErr(e); } }
async function trimAlpha(png) {
  try {
    const im = await loadImg(png), c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const cx = c.getContext('2d', { willReadFrequently: true }); cx.drawImage(im, 0, 0);
    const d = cx.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 > x0 && y1 > y0) { const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1; o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height); return o.toDataURL('image/png'); }
  } catch (e) {} return png;
}
async function thumbOf(u) { const im = await loadImg(u), c = document.createElement('canvas'), k = Math.min(1, 220 / Math.max(im.naturalWidth, im.naturalHeight)); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/png'); }
function visible() { const cid = q('#bkCli').value, s = q('#bkSearch').value.trim().toLowerCase(); return items.filter(i => (!cid || i.brandId === cid) && (!s || (i.name || '').toLowerCase().includes(s))); }
function render() {
  const v = visible();
  q('#bkGrid').innerHTML = v.map(i => `<div class="cd${sel.has(i.id) ? ' on' : ''}" data-id="${i.id}"><input type="checkbox" class="ck" ${sel.has(i.id) ? 'checked' : ''}><button type="button" class="x" data-x="${i.id}" title="Borrar">✕</button><img src="${i.thumb}" data-s="${i.id}"><div class="muted" style="font-size:10px">${i.day ? '📅 ' + esc(i.day) : ''}</div><input type="text" data-n="${i.id}" placeholder="Nombre" value="${esc(i.name)}"><input type="text" data-p="${i.id}" placeholder="Precio" value="${esc(i.price)}"></div>`).join('') || '<div class="muted" style="grid-column:1/-1;font-size:12px">Aún no hay platillos. Agrega fotos arriba.</div>';
  q('#bkInfo').textContent = `${v.length} platillo${v.length === 1 ? '' : 's'} · ${sel.size} marcado${sel.size === 1 ? '' : 's'}`;
  const tog = id => { sel.has(id) ? sel.delete(id) : sel.add(id); render(); };
  q('#bkGrid').querySelectorAll('[data-s]').forEach(e => e.onclick = () => tog(e.dataset.s));
  q('#bkGrid').querySelectorAll('.ck').forEach(e => e.onchange = () => tog(e.closest('.cd').dataset.id));
  q('#bkGrid').querySelectorAll('[data-n]').forEach(e => e.onchange = async () => { const i = items.find(x => x.id === e.dataset.n); if (i) { i.name = e.value.slice(0, 40); await save(); } });
  q('#bkGrid').querySelectorAll('[data-p]').forEach(e => e.onchange = async () => { const i = items.find(x => x.id === e.dataset.p); if (i) { i.price = e.value.slice(0, 12); await save(); } });
  q('#bkGrid').querySelectorAll('[data-x]').forEach(e => e.onclick = async () => { items = items.filter(x => x.id !== e.dataset.x); sel.delete(e.dataset.x); await save(); render(); });
}
async function addOne(u, name, cut, extra) {
  let png = u; if (cut) { const blob = await (await fetch(u)).blob(); png = await trimAlpha(await readFileAsDataURL(await cutoutBlob(blob))); }
  items.unshift({ id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), brandId: (extra && extra.brandId) || q('#bkCli').value || '', name, price: (extra && extra.price) || '', day: (extra && extra.day) || '', u: png, thumb: await thumbOf(png), cut: !!cut, t: Date.now() });
}
q('#bkFiles').onchange = async e => {
  const fs = [...e.target.files].slice(0, 30); if (!fs.length) return; const cut = q('#bkCut').checked;
  try { let n = 0; for (const f of fs) { busy(`${cut ? 'Recortando' : 'Guardando'} ${++n} de ${fs.length}…`); const u = await fileToDataURL(f, 1400); const pn = window.parseFileName ? window.parseFileName(f.name) : { name: f.name.replace(/\.[^.]+$/, '') }; await addOne(u, (pn.name || (pn.generic ? 'Platillo' : '')).slice(0, 30), cut, pn); } await save(); busy(); T(fs.length + ' platillo(s) guardados en el banco'); }
  catch (err) { busy(); alertErr(err); } e.target.value = ''; render();
};
q('#bkFromCanvas').onclick = async () => {
  const o = canvas.getActiveObject(); if (!o || !isImg(o)) return T('Primero selecciona una foto en el lienzo');
  try { busy('Guardando en el banco…'); const c = o.toCanvasElement ? o.toCanvasElement({ multiplier: Math.min(1, 1400 / Math.max(o.getScaledWidth(), o.getScaledHeight())) }) : null; if (!c) throw new Error('No pude leer la foto'); await addOne(c.toDataURL('image/png'), (o.name || 'Platillo').slice(0, 30), q('#bkCut').checked); await save(); busy(); render(); T('Guardado en el banco'); }
  catch (err) { busy(); alertErr(err); }
};
q('#bkAll').onclick = () => { const v = visible(); const all = v.every(i => sel.has(i.id)); v.forEach(i => all ? sel.delete(i.id) : sel.add(i.id)); render(); };
q('#bkCli').onchange = render; q('#bkSearch').oninput = render;
q('#bkPut').onclick = async () => {
  const chosen = items.filter(i => sel.has(i.id)); if (!chosen.length) return T('Marca al menos un platillo');
  try { let n = 0; for (const i of chosen) { const img = await fabricImage(i.u); const s = Math.min(W * 0.5 / img.width, H * 0.35 / img.height); img.set({ left: W * (0.1 + 0.08 * n), top: H * (0.3 + 0.05 * n), scaleX: s, scaleY: s, name: i.name || 'Platillo' }); setShadow(img, true, '#000000', 24, 10); canvas.add(img); canvas.setActiveObject(img); n++; } canvas.requestRenderAll(); pushHistory(); renderLayers(); T('Puse ' + chosen.length + ' platillo(s) en el diseño'); }
  catch (e) { alertErr(e); }
};
q('#bkArmar').onclick = async () => {
  const chosen = items.filter(i => sel.has(i.id)); if (chosen.length < 2) return T('Marca al menos 2 platillos para armar un diseño');
  if (typeof window.armarOpenWith !== 'function') return T('No encuentro “Armar con mis fotos”');
  await window.armarOpenWith(chosen.slice(0, 7).map(i => ({ u: i.u, name: i.name, price: i.price, cut: i.cut ? i.u : null })), q('#bkCli').value); dlg.close();
};
q('#bkClose').onclick = () => dlg.close();
async function fillClients() { await loadBrands(); const s = q('#bkCli'), cur = s.value || store.get('genClient', '') || ''; s.innerHTML = '<option value="">(todos los clientes)</option>' + brands.map(b => `<option value="${esc(b.id)}">${esc(b.name || 'Cliente')}</option>`).join(''); s.value = brandById(cur) ? cur : ''; }
btn.onclick = async () => { await load(); await fillClients(); render(); if (!dlg.open) dlg.show(); };
window.bancoPlatillos = { load: async () => { await load(); return items; }, list: () => items,
  add: async (files, name, brandId) => { await load(); for (const f of files) await addOne(await fileToDataURL(f, 1400), String(name || 'Platillo').slice(0, 40), false, { brandId }); await save(); return items; } };
})();
