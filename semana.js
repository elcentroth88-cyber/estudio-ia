/* =========================================================
   📅 Semana completa: eliges el cliente y los platillos de cada día y la app
   arma todas las publicaciones de la semana (una página por día) con el mismo
   estilo, logo, datos de Matriz y Sucursal y tipografía de la marca.
   ========================================================= */
(function () {
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const T = (m, t) => { try { toast(m, t || 4000); } catch (e) {} };
const btn = document.getElementById('bWeek'); if (!btn) return;
const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
let bank = [];

const st = document.createElement('style');
st.textContent = `#dlgWeek{position:fixed;inset:auto;right:12px;top:64px;margin:0;width:min(470px,95vw);max-height:calc(100vh - 80px);overflow:auto;padding:0;border:1px solid var(--line);border-radius:12px;background:var(--panel);color:var(--txt);box-shadow:0 18px 60px #000a;z-index:61}
#dlgWeek .dh{display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-bottom:1px solid var(--line);position:sticky;top:0;background:var(--panel);z-index:2}
#dlgWeek .dh h2{margin:0;font-size:15px}#dlgWeek .db{padding:10px 12px}#dlgWeek .df{display:flex;gap:6px;flex-wrap:wrap;padding:10px 12px;border-top:1px solid var(--line);position:sticky;bottom:0;background:var(--panel)}
#dlgWeek label{display:block;font-size:12px;margin:0 0 8px}#dlgWeek select,#dlgWeek input[type=text]{width:100%;box-sizing:border-box}
#wkRows .rw{display:grid;grid-template-columns:22px 70px 1fr;gap:5px;align-items:start;padding:6px;border:1px solid #ffffff14;border-radius:9px;margin:0 0 6px;background:#ffffff05;font-size:12px}
#wkRows .rw.off{opacity:.45}#wkRows .rw b{padding-top:5px}#wkRows .rw .c{display:grid;grid-template-columns:1fr 70px;gap:4px}
#wkRows .rw .c input,#wkRows .rw .c select{font-size:11.5px;padding:4px 6px;min-width:0}#wkRows .rw .c .w2{grid-column:1/-1}`;
document.head.appendChild(st);

const dlg = document.createElement('dialog'); dlg.id = 'dlgWeek';
dlg.innerHTML = `<div class="dh"><h2>📅 Semana completa</h2><button type="button" id="wkClose">✕</button></div><div class="db">
<p class="muted" style="margin:0 0 8px;font-size:12px">Una publicación por día, todas con el mismo estilo del cliente. Quedan como páginas, abajo en “Páginas”, y las bajas juntas en ZIP.</p>
<label>Cliente<select id="wkCli"><option value="">(elige un cliente)</option></select></label>
<div class="grid2" style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><label>Estilo de fondo<select id="wkVar"><option value="0">1 · Rojo de la marca</option><option value="1">2 · Cálido dorado</option><option value="2">3 · Oscuro con brillo</option></select></label><label>Frase de arriba (opcional)<input type="text" id="wkSub" placeholder="Ej. Hoy en El Pastorcito"></label></div>
<div class="row" style="margin:0 0 8px"><button type="button" id="wkFill">🪄 Repartir los platillos del banco en la semana</button></div>
<div id="wkRows"></div><div class="muted" id="wkInfo" style="font-size:11.5px"></div></div>
<div class="df"><button type="button" class="pri" id="wkGo">📅 Armar la semana</button><button type="button" id="wkBank">🍽 Abrir banco de platillos</button></div>`;
document.body.appendChild(dlg);
const q = s => dlg.querySelector(s);

function dishes() { const cid = q('#wkCli').value; return bank.filter(i => !cid || !i.brandId || i.brandId === cid); }
function rows() {
  const ds = dishes();
  q('#wkRows').innerHTML = DAYS.map((d, i) => `<div class="rw" data-i="${i}"><input type="checkbox" data-on="${i}" ${i < 5 ? 'checked' : ''}><b>${d}</b><div class="c"><select data-d="${i}" class="w2"><option value="">— sin foto (solo texto) —</option>${ds.map(x => `<option value="${x.id}">${esc(x.name || 'Platillo')}${x.price ? ' · ' + esc(x.price) : ''}</option>`).join('')}</select><input type="text" data-t="${i}" placeholder="Título del día"><input type="text" data-p="${i}" placeholder="Precio"><input type="text" data-s="${i}" class="w2" placeholder="Promoción o detalle (opcional)"></div></div>`).join('');
  q('#wkRows').querySelectorAll('[data-on]').forEach(c => c.onchange = () => c.closest('.rw').classList.toggle('off', !c.checked));
  q('#wkRows').querySelectorAll('.rw').forEach((r, i) => r.classList.toggle('off', i >= 5));
  q('#wkRows').querySelectorAll('[data-d]').forEach(s => s.onchange = () => pick(+s.dataset.d));
  q('#wkInfo').textContent = ds.length ? `${ds.length} platillo(s) del banco disponibles.` : 'Este cliente aún no tiene platillos en el banco: puedes armar la semana solo con texto o agregarlos primero.';
}
function pick(i) {
  const r = q(`.rw[data-i="${i}"]`), id = r.querySelector('[data-d]').value, it = bank.find(x => x.id === id);
  if (it) { const t = r.querySelector('[data-t]'); if (!t.value) t.value = `${DAYS[i].toUpperCase()} DE ${String(it.name || 'PLATILLO').toUpperCase()}`; const p = r.querySelector('[data-p]'); if (it.price) p.value = it.price; }
}
const DN = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
q('#wkFill').onclick = () => { const ds = dishes(); if (!ds.length) return T('Primero agrega platillos al banco'); /* primero los que no tienen día, luego se repiten todos por turno, sin poner dos días seguidos el mismo */ const free = ds.filter(x => !x.day).concat(ds); let fi = 0, last = null; q('#wkRows').querySelectorAll('.rw').forEach((r, i) => { const byDay = ds.find(x => x.day === DN[i]); let it = byDay; if (!it) { it = free[fi < free.length ? fi : (fi - free.length) % ds.length + free.length - ds.length]; fi++; if (it === last && ds.length > 1) it = ds[(ds.indexOf(it) + 1) % ds.length]; } last = it; r.querySelector('[data-d]').value = it.id; r.querySelector('[data-t]').value = ''; r.querySelector('[data-p]').value = ''; pick(i); }); };
q('#wkCli').onchange = () => { store.set('genClient', q('#wkCli').value); rows(); };
q('#wkClose').onclick = () => dlg.close();
q('#wkBank').onclick = () => document.getElementById('bBank').click();
btn.onclick = async () => {
  await loadBrands(); try { bank = (await idb.get('platBank')) || []; } catch (e) { bank = []; }
  const s = q('#wkCli'), cur = s.value || store.get('genClient', '') || ''; s.innerHTML = '<option value="">(elige un cliente)</option>' + brands.map(b => `<option value="${esc(b.id)}">${esc(b.name || 'Cliente')}</option>`).join(''); s.value = brandById(cur) ? cur : '';
  rows(); if (!dlg.open) dlg.show();
};

async function makePages(n, draw) {
  const snap = JSON.stringify(project()), keepU = undoStack.slice(), keepR = redoStack.slice(), W0 = W, H0 = H, made = [], prevSw = pgSwitching;
  try {
    if (typeof pgSyncCur === 'function') pgSyncCur(); pgSwitching = true;
    for (let k = 0; k < n; k++) { busy(`Armando la publicación ${k + 1} de ${n}…`); resetCanvas(W0, H0, '#ffffff'); await draw(k); canvas.discardActiveObject(); await new Promise(r => setTimeout(r, 60)); made.push({ id: pgId(), w: W, h: H, json: JSON.stringify(project()), thumb: pgThumb() }); }
    await new Promise(r => loadProject(JSON.parse(snap), r)); W = W0; H = H0; fit(); undoStack = keepU; redoStack = keepR; pgSwitching = prevSw;
    const at = pg.cur + 1; pg.list.splice(at, 0, ...made); for (const m of made) { try { await idb.set('page_' + m.id, m.json); } catch (e) {} } pgRender(); pgSave(true); busy();
    return made.length;
  } catch (e) { busy(); pgSwitching = prevSw; try { await new Promise(r => loadProject(JSON.parse(snap), r)); W = W0; H = H0; fit(); undoStack = keepU; redoStack = keepR; } catch (_) {} throw e; }
}

q('#wkGo').onclick = async () => {
  const cid = q('#wkCli').value; if (!cid) return T('Elige primero el cliente');
  if (typeof window.armarBuild !== 'function' || !window.ARM) return T('No encuentro “Armar con mis fotos”');
  const days = [...q('#wkRows').querySelectorAll('.rw')].map((r, i) => ({ i, on: r.querySelector('[data-on]').checked, dish: bank.find(x => x.id === r.querySelector('[data-d]').value), title: r.querySelector('[data-t]').value.trim(), price: r.querySelector('[data-p]').value.trim(), sub: r.querySelector('[data-s]').value.trim() })).filter(d => d.on);
  if (!days.length) return T('Marca al menos un día');
  const A = id => document.getElementById(id);
  const keep = { cli: A('arCli').value, ttl: A('arTitle').value, sub: A('arSub').value, price: A('arPrice').value, cut: A('arCut').checked, data: A('arData').checked, logo: A('arLogo').checked, bg: A('arBgAI').checked, clean: A('arClean').checked, photos: ARM.photos, fmt: ARM.fmt, variant: ARM.variant, built: ARM.built, min: ARM.min };
  try {
    store.set('genClient', cid);
    await window.armarOpenWith([], cid); const dA = document.getElementById('dlgArmar'); dA.close();
    A('arCli').value = cid; A('arData').checked = true; A('arLogo').checked = true; A('arBgAI').checked = false; A('arClean').checked = true; ARM.fmt = 'hero'; ARM.variant = +q('#wkVar').value; ARM.min = 0;
    const baseSub = q('#wkSub').value.trim();
    const n = await makePages(days.length, async k => {
      const d = days[k], b = brandById(cid);
      ARM.photos = d.dish ? [{ u: d.dish.u, name: '', price: '', cut: d.dish.cut ? d.dish.u : null }] : [];
      A('arCut').checked = !!(d.dish && d.dish.cut); A('arTitle').value = d.title || (DAYS[d.i].toUpperCase() + (d.dish ? ' DE ' + String(d.dish.name || '').toUpperCase() : '')); A('arSub').value = d.sub || baseSub; A('arPrice').value = d.price; ARM.built = false;
      await window.armarBuild();
    });
    T(`📅 ${n} publicaciones listas, abajo en “Páginas”. Las bajas juntas con “Descargar todas las páginas (ZIP)”.`, 9000); dlg.close();
  } catch (e) { alertErr(e); }
  finally { A('arCli').value = keep.cli; A('arTitle').value = keep.ttl; A('arSub').value = keep.sub; A('arPrice').value = keep.price; A('arCut').checked = keep.cut; A('arData').checked = keep.data; A('arLogo').checked = keep.logo; A('arBgAI').checked = keep.bg; A('arClean').checked = keep.clean; ARM.photos = keep.photos; ARM.fmt = keep.fmt; ARM.variant = keep.variant; ARM.built = false; ARM.min = keep.min; }
};
window.semanaCompleta = { open: () => btn.click() };
})();
