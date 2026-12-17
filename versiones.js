/* =========================================================
   🕘 Versiones y aprobación del cliente: guardas v1, v2, v3 de un diseño,
   las comparas lado a lado, marcas su estado y bajas una página de
   aprobación (un solo archivo) para mandarla por WhatsApp o correo.
   ========================================================= */
(function () {
'use strict';
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const T = (m, t) => { try { toast(m, t || 4000); } catch (e) {} };
const btn = document.getElementById('bVers'); if (!btn) return;
const KEY = 'designVersions';
const STATES = { borrador: ['📝 Borrador', '#8892a6'], enviado: ['📤 Enviado', '#3b9cff'], cambios: ['✏️ Pide cambios', '#ff9f1c'], aprobado: ['✅ Aprobado', '#2ecc71'] };
let list = [], sel = new Set();

const st = document.createElement('style');
st.textContent = `#dlgVer{position:fixed;inset:auto;right:12px;top:64px;margin:0;width:min(450px,95vw);max-height:calc(100vh - 80px);overflow:auto;padding:0;border:1px solid var(--line);border-radius:12px;background:var(--panel);color:var(--txt);box-shadow:0 18px 60px #000a;z-index:61}
#dlgVer .dh{display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-bottom:1px solid var(--line);position:sticky;top:0;background:var(--panel);z-index:2}
#dlgVer .dh h2{margin:0;font-size:15px}#dlgVer .db{padding:10px 12px}#dlgVer .df{display:flex;gap:6px;flex-wrap:wrap;padding:10px 12px;border-top:1px solid var(--line);position:sticky;bottom:0;background:var(--panel)}
#dlgVer label{display:block;font-size:12px;margin:0 0 8px}#dlgVer input[type=text],#dlgVer select{width:100%;box-sizing:border-box}
#vrList .vr{display:grid;grid-template-columns:20px 64px 1fr;gap:8px;padding:7px;border:1px solid #ffffff14;border-radius:10px;margin:0 0 7px;background:#ffffff05;font-size:12px;align-items:start}
#vrList .vr.on{border-color:var(--acc)}#vrList img{width:64px;height:80px;object-fit:cover;border-radius:6px;display:block;background:#222}
#vrList .tag{display:inline-block;font-size:10.5px;padding:1px 7px;border-radius:999px;color:#000;font-weight:600}
#vrList .bt{display:flex;gap:4px;flex-wrap:wrap;margin-top:5px}#vrList .bt button{font-size:11px;padding:3px 7px}
#vrCmp{position:fixed;inset:0;background:#000d;z-index:9999;display:none;align-items:center;justify-content:center;gap:14px;padding:20px;flex-wrap:wrap;overflow:auto}
#vrCmp .c{text-align:center;color:#fff;font-size:13px}#vrCmp img{max-height:82vh;max-width:44vw;border-radius:8px;display:block;margin:0 auto 6px;background:#222}`;
document.head.appendChild(st);

const dlg = document.createElement('dialog'); dlg.id = 'dlgVer';
dlg.innerHTML = `<div class="dh"><h2>🕘 Versiones y aprobación</h2><button type="button" id="vrClose">✕</button></div><div class="db">
<p class="muted" style="margin:0 0 8px;font-size:12px">Guarda una versión cada vez que le muestres algo al cliente. Si pide cambios, regresas a cualquiera.</p>
<label>Nombre del diseño<input type="text" id="vrName" placeholder="Ej. Promo tortas junio"></label>
<label>Nota de esta versión (opcional)<input type="text" id="vrNote" placeholder="Ej. Cambié el precio y el color del título"></label>
<button type="button" class="pri" id="vrSave">💾 Guardar como nueva versión</button>
<div id="vrList" style="margin-top:10px"></div><div class="muted" id="vrInfo" style="font-size:11.5px"></div></div>
<div class="df"><button type="button" id="vrCompare">⚖ Comparar las 2 marcadas</button><button type="button" id="vrPage">📄 Página de aprobación para el cliente</button></div>
<div id="vrCmp"></div>`;
document.body.appendChild(dlg);
const q = s => dlg.querySelector(s);

async function load() { try { list = (await idb.get(KEY)) || []; } catch (e) { list = []; } }
async function save() { try { await idb.set(KEY, list); } catch (e) { alertErr(e); } }
const names = () => [...new Set(list.map(v => v.name))];
const mine = () => { const n = q('#vrName').value.trim(); return list.filter(v => v.name === n).sort((a, b) => a.n - b.n); };
function shot(maxSide) { canvas.discardActiveObject(); canvas.requestRenderAll(); const z = canvas.getZoom() || 1; return canvas.toDataURL({ format: 'jpeg', quality: 0.82, multiplier: maxSide / Math.max(W, H) / z }); }
function render() {
  const v = mine(), nm = q('#vrName').value.trim();
  q('#vrList').innerHTML = v.map(x => { const s = STATES[x.state] || STATES.borrador; return `<div class="vr${sel.has(x.id) ? ' on' : ''}" data-id="${x.id}"><input type="checkbox" data-c="${x.id}" ${sel.has(x.id) ? 'checked' : ''}><img src="${x.thumb}"><div><b>Versión ${x.n}</b> <span class="tag" style="background:${s[1]}">${s[0]}</span><div class="muted" style="font-size:11px">${new Date(x.t).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })}</div>${x.note ? `<div>${esc(x.note)}</div>` : ''}<div class="bt"><button type="button" data-o="${x.id}">↩ Abrir esta</button><select data-s="${x.id}">${Object.entries(STATES).map(([k, t]) => `<option value="${k}"${k === x.state ? ' selected' : ''}>${t[0]}</option>`).join('')}</select><button type="button" data-d="${x.id}">⬇ PNG</button><button type="button" data-x="${x.id}">🗑</button></div></div></div>`; }).join('') || `<div class="muted" style="font-size:12px">${nm ? 'Aún no hay versiones con ese nombre.' : 'Escribe un nombre para ver o crear versiones.'}</div>`;
  q('#vrInfo').textContent = nm ? `${v.length} versión(es) de “${nm}”.` : (names().length ? 'Diseños con versiones: ' + names().join(' · ') : '');
  const g = (a, f) => q('#vrList').querySelectorAll(a).forEach(f);
  g('[data-c]', e => e.onchange = () => { e.checked ? sel.add(e.dataset.c) : sel.delete(e.dataset.c); if (sel.size > 2) sel = new Set([...sel].slice(-2)); render(); });
  g('[data-o]', e => e.onclick = () => openV(e.dataset.o));
  g('[data-s]', e => e.onchange = async () => { const x = list.find(i => i.id === e.dataset.s); if (x) { x.state = e.value; await save(); render(); } });
  g('[data-d]', e => e.onclick = () => { const x = list.find(i => i.id === e.dataset.d); if (x) dl(x.full, `${x.name}-v${x.n}.jpg`); });
  g('[data-x]', e => e.onclick = async () => { if (!confirm('¿Borrar esta versión?')) return; list = list.filter(i => i.id !== e.dataset.x); sel.delete(e.dataset.x); await save(); render(); });
}
function dl(url, name) { const a = document.createElement('a'); a.href = url; a.download = name.replace(/[^\w.\-áéíóúñÁÉÍÓÚÑ ]+/g, '_'); document.body.appendChild(a); a.click(); a.remove(); }
async function openV(id) {
  const x = list.find(i => i.id === id); if (!x) return;
  if (!confirm('Esto reemplaza lo que tienes en el lienzo por la versión ' + x.n + '. ¿Guardaste lo actual como versión?')) return;
  try { busy('Abriendo la versión ' + x.n + '…'); await new Promise(r => loadProject(JSON.parse(x.json), r)); fit(); busy(); T('Abrí la versión ' + x.n); }
  catch (e) { busy(); alertErr(e); }
}
q('#vrSave').onclick = async () => {
  const nm = q('#vrName').value.trim(); if (!nm) return T('Ponle un nombre al diseño');
  try {
    const prev = mine(), n = (prev.length ? Math.max(...prev.map(v => v.n)) : 0) + 1;
    const full = shot(1200), thumb = shot(220);
    list.push({ id: 'v' + Date.now().toString(36), name: nm, n, note: q('#vrNote').value.trim(), t: Date.now(), state: 'borrador', json: JSON.stringify(project()), full, thumb, w: W, h: H, cli: store.get('genClient', '') || '' });
    await save(); q('#vrNote').value = ''; store.set('verName', nm); render(); T('💾 Guardé la versión ' + n);
  } catch (e) { alertErr(e); }
};
q('#vrName').oninput = () => { sel.clear(); render(); };
q('#vrCompare').onclick = () => {
  const ids = [...sel]; if (ids.length !== 2) return T('Marca exactamente 2 versiones (casilla de la izquierda)');
  const [a, b] = ids.map(i => list.find(x => x.id === i)).sort((x, y) => x.n - y.n), c = q('#vrCmp');
  c.innerHTML = [a, b].map(x => `<div class="c"><img src="${x.full}"><b>Versión ${x.n}</b> · ${(STATES[x.state] || STATES.borrador)[0]}${x.note ? '<br>' + esc(x.note) : ''}</div>`).join('') + '<div style="width:100%;text-align:center;color:#fff9;font-size:12px">Toca en cualquier lugar para cerrar</div>';
  c.style.display = 'flex'; c.onclick = () => { c.style.display = 'none'; };
};
q('#vrPage').onclick = () => {
  const v = mine(); if (!v.length) return T('Guarda al menos una versión primero');
  const nm = q('#vrName').value.trim(), b = v[0].cli && brandById(v[0].cli), first = ((String((b && b.phone) || '').match(/\d[\d ()]{8,}\d/) || [''])[0]).replace(/\D/g, ''), tel = first.slice(-10);
  const wa = tel.length >= 10 ? 'https://wa.me/52' + tel : 'https://wa.me/';
  const cards = v.slice().reverse().map(x => `<section><h2>Versión ${x.n}</h2><img src="${x.full}" alt="Versión ${x.n}">${x.note ? `<p class="n">${esc(x.note)}</p>` : ''}<div class="bt"><a class="ok" href="${wa}?text=${encodeURIComponent('Apruebo la versión ' + x.n + ' de ' + nm + ' ✅')}">✅ Aprobar esta versión</a><a class="ch" href="${wa}?text=${encodeURIComponent('Quiero cambios en la versión ' + x.n + ' de ' + nm + ': ')}">✏️ Pedir cambios</a></div></section>`).join('');
  const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(nm)} · Aprobación</title><style>body{margin:0;font-family:system-ui,Segoe UI,Arial,sans-serif;background:#0f1117;color:#f2f4f8}header{padding:22px 16px 6px;text-align:center}h1{font-size:21px;margin:0}header p{color:#9aa3b5;font-size:14px;margin:6px 0 0}section{max-width:560px;margin:18px auto;padding:14px;background:#181b24;border:1px solid #ffffff18;border-radius:16px}h2{font-size:16px;margin:0 0 10px}img{width:100%;border-radius:10px;display:block}.n{color:#c7cddb;font-size:14px}.bt{display:flex;gap:8px;margin-top:12px}.bt a{flex:1;text-align:center;padding:12px 8px;border-radius:10px;font-weight:700;text-decoration:none;font-size:14px}.ok{background:#2ecc71;color:#06220f}.ch{background:#ffb02e;color:#2a1a00}footer{text-align:center;color:#6f7787;font-size:12px;padding:12px 0 30px}</style></head><body><header><h1>${esc(nm)}</h1><p>Revisa tu diseño y dinos si lo aprobamos o qué cambiar.</p></header>${cards}<footer>Hecho con Diseño Centro</footer></body></html>`;
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' })); dl(url, `aprobacion-${nm}.html`); setTimeout(() => URL.revokeObjectURL(url), 4000);
  T('📄 Descargué la página de aprobación. Mándala por WhatsApp o correo; el cliente toca “Aprobar” o “Pedir cambios”.', 9000);
};
q('#vrClose').onclick = () => dlg.close();
btn.onclick = async () => { await load(); try { await loadBrands(); } catch (e) {} if (!q('#vrName').value) q('#vrName').value = store.get('verName', '') || ''; render(); if (!dlg.open) dlg.show(); };
})();
