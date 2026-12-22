/* =========================================================
   🎨 Guía de marca bloqueada: por cliente se guardan sus fuentes y colores
   y un candado. Con el candado puesto, la app avisa cuando una letra o un
   color se sale de la guía y lo corrige con un clic. También alimenta a
   “Revisar diseño”.
   ========================================================= */
(function () {
'use strict';
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const T = (m, t) => { try { toast(m, t || 4000); } catch (e) {} };
const btn = document.getElementById('bBrandG'); if (!btn) return;
const clientId = () => store.get('genClient', '') || '';
const cur = () => { const id = clientId(); return id ? brandById(id) : null; };
const locked = b => !!(b && b.guide && b.guide.lock);
const fams = s => String(s || '').split(',')[0].replace(/["']/g, '').trim().toLowerCase();
const hex2 = c => { const m = /^#?([0-9a-f]{6})$/i.exec(String(c || '').trim()) || /^#?([0-9a-f]{3})$/i.exec(String(c || '').trim()); if (!m) return null; let h = m[1]; if (h.length === 3) h = h.split('').map(x => x + x).join(''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; };
const rgbOf = c => { if (!c || typeof c !== 'string') return null; const h = hex2(c); if (h) return h; const m = /rgba?\((\d+)[ ,]+(\d+)[ ,]+(\d+)/.exec(c); return m ? [+m[1], +m[2], +m[3]] : null; };
const toHex = a => '#' + a.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
function walk(list, out) { list.forEach(o => { if (o.type === 'group' && o._objects) walk(o._objects, out); else out.push(o); }); return out; }
const texts = () => walk(canvas.getObjects(), []).filter(o => isText(o) && o.visible !== false);
const palette = b => (b.colors || []).map(rgbOf).filter(Boolean);
function nearest(rgb, pal) { let best = pal[0], d = Infinity; pal.forEach(p => { const x = dist(rgb, p); if (x < d) { d = x; best = p; } }); return { c: best, d }; }
function wantFont(b, o) { const big = (o.fontSize || 0) * (o.scaleY || 1) >= W * 0.055; return big ? b.fontTitle : b.fontText; }
/* blanco, negro y grises casi puros siempre se permiten: son neutros */
const neutral = c => { const a = Math.max(...c), z = Math.min(...c); return a - z < 14 && (z > 225 || a < 40); };
function issuesFor(b) {
  const out = []; if (!b) return out; const ok = new Set([fams(b.fontTitle), fams(b.fontText)].filter(Boolean)); const pal = palette(b);
  texts().forEach(o => {
    const nm = String(o.text || '').replace(/\s+/g, ' ').slice(0, 26);
    if (ok.size && !ok.has(fams(o.fontFamily))) out.push({ o, kind: 'font', msg: `La letra “${String(o.fontFamily || '').split(',')[0]}” no es de la guía de ${b.name || 'la marca'} (${b.fontTitle} / ${b.fontText}): “${nm}”.` });
    const f = typeof o.fill === 'string' ? rgbOf(o.fill) : null;
    if (f && pal.length && !neutral(f)) { const n = nearest(f, pal); if (n.d > 60) out.push({ o, kind: 'color', msg: `El color ${toHex(f)} no está en la paleta de ${b.name || 'la marca'}: “${nm}”.` }); }
  });
  return out;
}
async function fixAll(b) {
  const pal = palette(b); let nf = 0, nc = 0;
  for (const i of issuesFor(b)) {
    if (i.kind === 'font') { i.o.set('fontFamily', wantFont(b, i.o)); nf++; }
    else if (i.kind === 'color' && pal.length) { const n = nearest(rgbOf(i.o.fill), pal); i.o.set('fill', toHex(n.c)); nc++; }
  }
  try { await ensureFonts(walk(canvas.getObjects(), [])); } catch (e) {}
  walk(canvas.getObjects(), []).forEach(o => { if (isText(o)) { try { o.initDimensions && o.initDimensions(); o.setCoords(); } catch (e) {} } });
  canvas.requestRenderAll(); try { pushHistory(); renderLayers(); renderProps(); } catch (e) {}
  return { nf, nc };
}

const st = document.createElement('style');
st.textContent = `#dlgBrG{position:fixed;inset:auto;right:12px;top:64px;margin:0;width:min(420px,94vw);max-height:calc(100vh - 80px);overflow:auto;padding:0;border:1px solid var(--line);border-radius:12px;background:var(--panel);color:var(--txt);box-shadow:0 18px 60px #000a;z-index:61}
#dlgBrG .dh{display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-bottom:1px solid var(--line);position:sticky;top:0;background:var(--panel);z-index:2}
#dlgBrG .dh h2{margin:0;font-size:15px}#dlgBrG .db{padding:10px 12px}#dlgBrG .df{display:flex;gap:6px;flex-wrap:wrap;padding:10px 12px;border-top:1px solid var(--line);position:sticky;bottom:0;background:var(--panel)}
#dlgBrG label{display:block;font-size:12px;margin:0 0 8px}#dlgBrG select{width:100%}
#bgPal{display:flex;gap:6px;margin:4px 0 10px}#bgPal i{width:34px;height:34px;border-radius:8px;border:1px solid #fff3;display:block}
#bgLst .it{font-size:12px;padding:6px 8px;border:1px solid #ffffff14;border-left:3px solid #ff9f1c;border-radius:8px;margin:0 0 5px;background:#ffffff06}`;
document.head.appendChild(st);

const dlg = document.createElement('dialog'); dlg.id = 'dlgBrG';
dlg.innerHTML = `<div class="dh"><h2>🎨 Guía de marca</h2><button type="button" id="bgClose">✕</button></div><div class="db">
<label>Cliente<select id="bgCli"></select></label>
<div class="muted" style="font-size:12px">Colores de su marca</div><div id="bgPal"></div>
<div id="bgFonts" style="font-size:13px;margin:0 0 10px"></div>
<label style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" id="bgLock" style="margin-top:2px"><span><b>🔒 Bloquear la guía</b><br><span class="muted" style="font-size:11.5px">Con el candado, te aviso cuando una letra o color se salga de la marca, y “Revisar diseño” lo marca como problema.</span></span></label>
<div id="bgLst"></div><div class="muted" style="font-size:11.5px" id="bgNote">Para cambiar sus fuentes o colores usa Archivo → Clientes.</div></div>
<div class="df"><button type="button" class="pri" id="bgFix">✔ Corregir este diseño</button><button type="button" id="bgScan">↻ Revisar de nuevo</button></div>`;
document.body.appendChild(dlg);
const q = s => dlg.querySelector(s);

function render() {
  const b = brandById(q('#bgCli').value); if (!b) { q('#bgPal').innerHTML = ''; q('#bgFonts').textContent = 'Elige un cliente.'; q('#bgLst').innerHTML = ''; return; }
  q('#bgPal').innerHTML = (b.colors || []).map(c => `<i style="background:${esc(c)}" title="${esc(c)}"></i>`).join('');
  q('#bgFonts').innerHTML = `Títulos: <b style="font-family:'${esc(b.fontTitle)}'">${esc(b.fontTitle)}</b> · Textos: <b style="font-family:'${esc(b.fontText)}'">${esc(b.fontText)}</b>`;
  q('#bgLock').checked = locked(b);
  const l = issuesFor(b); q('#bgLst').innerHTML = l.length ? l.slice(0, 12).map(i => `<div class="it">${esc(i.msg)}</div>`).join('') + (l.length > 12 ? `<div class="muted" style="font-size:11px">…y ${l.length - 12} más</div>` : '') : '<div class="it" style="border-left-color:#2ecc71">✔ El diseño cumple la guía de marca.</div>';
  q('#bgFix').disabled = !l.length;
}
q('#bgCli').onchange = () => { store.set('genClient', q('#bgCli').value); render(); };
q('#bgLock').onchange = async () => { const b = brandById(q('#bgCli').value); if (!b) return; b.guide = Object.assign({}, b.guide, { lock: q('#bgLock').checked }); await saveBrands(); T(q('#bgLock').checked ? '🔒 Guía bloqueada para ' + b.name : 'Guía desbloqueada'); };
q('#bgFix').onclick = async () => { const b = brandById(q('#bgCli').value); if (!b) return; const r = await fixAll(b); T(`✔ Corregí ${r.nf} letra(s) y ${r.nc} color(es)`); render(); };
q('#bgScan').onclick = render; q('#bgClose').onclick = () => dlg.close();
btn.onclick = async () => { await loadBrands(); const s = q('#bgCli'), c = clientId(); s.innerHTML = '<option value="">(elige un cliente)</option>' + brands.map(b => `<option value="${esc(b.id)}">${esc(b.name || 'Cliente')}${locked(b) ? ' 🔒' : ''}</option>`).join(''); s.value = brandById(c) ? c : ''; render(); if (!dlg.open) dlg.show(); };

/* aviso mientras editas (solo si el cliente tiene el candado) */
let warnT = null, lastWarn = 0;
canvas.on('object:modified', e => {
  const b = cur(); if (!locked(b) || !e.target) return; const o = e.target;
  clearTimeout(warnT); warnT = setTimeout(() => {
    const l = issuesFor(b).filter(i => o === i.o || (o._objects && o._objects.includes(i.o))); if (!l.length || Date.now() - lastWarn < 4000) return; lastWarn = Date.now();
    T('🔒 ' + l[0].msg + ' Pulsa Pro → Guía de marca → “Corregir este diseño”.', 7000);
  }, 400);
});
window.brandGuideIssues = () => { const b = cur(); return locked(b) ? issuesFor(b) : []; };
window.brandGuideFix = async () => { const b = cur(); return b ? fixAll(b) : null; };
})();
