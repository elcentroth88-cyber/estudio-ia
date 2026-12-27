/* =========================================================
   ✅ Revisar diseño: antes de exportar, avisa si falta el logo o los datos
   del cliente, si hay faltas de ortografía, textos que no se leen, tipografías
   mezcladas, cosas fuera de zona segura, fotos borrosas o espacios vacíos.
   ========================================================= */
(function () {
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const T = (m, t) => { try { toast(m, t || 4000); } catch (e) {} };
const btn = document.getElementById('bCheck'); if (!btn) return;

const st = document.createElement('style');
st.textContent = `#dlgRev{position:fixed;inset:auto;right:12px;top:64px;margin:0;width:min(400px,94vw);max-height:calc(100vh - 80px);overflow:auto;padding:0;border:1px solid var(--line);border-radius:12px;background:var(--panel);color:var(--txt);box-shadow:0 18px 60px #000a;z-index:61}
#dlgRev .dh{display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-bottom:1px solid var(--line);position:sticky;top:0;background:var(--panel);z-index:2}
#dlgRev .dh h2{margin:0;font-size:15px}#dlgRev .db{padding:10px 12px}#dlgRev .df{display:flex;gap:6px;flex-wrap:wrap;padding:10px 12px;border-top:1px solid var(--line);position:sticky;bottom:0;background:var(--panel)}
#dlgRev label{display:block;font-size:12px;margin:0 0 8px}#dlgRev select{width:100%}
#revList .it{display:flex;gap:8px;align-items:flex-start;padding:7px 8px;border:1px solid #ffffff14;border-radius:9px;margin:0 0 6px;font-size:12.5px;line-height:1.35;background:#ffffff05}
#revList .it.err{border-color:#ff6b6b66}#revList .it.warn{border-color:#ffb34766}#revList .it .ic{flex:0 0 auto}
#revList .it .tx{flex:1;min-width:0}#revList .it .bt{display:flex;gap:4px;flex-wrap:wrap;margin-top:5px}#revList .it .bt button{font-size:11.5px;padding:3px 8px}
#revSum{font-size:13px;font-weight:700;margin:0 0 8px}`;
document.head.appendChild(st);

const dlg = document.createElement('dialog'); dlg.id = 'dlgRev';
dlg.innerHTML = `<div class="dh"><h2>✅ Revisar diseño</h2><button type="button" id="revClose">✕</button></div><div class="db">
<label>Cliente a revisar (para comprobar su logo y sus datos)<select id="revCli"><option value="">(sin cliente)</option></select></label>
<div id="revSum"></div><div id="revList"></div>
<label class="chk" style="display:flex;gap:6px;align-items:center;margin:8px 0 0"><input type="checkbox" id="revAuto" checked> Revisar automáticamente al pulsar “Descargar”</label></div>
<div class="df"><button type="button" class="pri" id="revAgain">↻ Revisar de nuevo</button><button type="button" id="revAI">🔎 Ortografía con IA</button><button type="button" id="revForce" style="display:none">⬇ Descargar de todos modos</button></div>`;
document.body.appendChild(dlg);
const q = s => dlg.querySelector(s);
let forceCb = null, populated = false;

const MISS = { taqueria: 'taquería', tambien: 'también', telefono: 'teléfono', direccion: 'dirección', ubicacion: 'ubicación', promocion: 'promoción', sabado: 'sábado', miercoles: 'miércoles', mexico: 'México', tehuacan: 'Tehuacán', rapido: 'rápido', cafe: 'café', menu: 'menú', clasico: 'clásico', jamon: 'jamón', pina: 'piña', 'ñ': '' };
function walk(list, out) { list.forEach(o => { if (o.type === 'group' && o._objects) walk(o._objects, out); else out.push(o); }); return out; }
/* medidas reales en el lienzo, también para lo que va dentro de un grupo */
const raiz = o => { while (o.group) o = o.group; return o; };
function marco(o) { if (!o.group) return o.getBoundingRect(true, true); const m = o.calcTransformMatrix(), w = o.width / 2, h = o.height / 2, p = [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => fabric.util.transformPoint(new fabric.Point(x, y), m)), xs = p.map(q => q.x), ys = p.map(q => q.y), left = Math.min(...xs), top = Math.min(...ys); return { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top }; }
const objs = () => walk(canvas.getObjects(), []);
const lum = (r, g, b) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const digits = s => String(s || '').replace(/\D+/g, '');
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

function allTexts() { return objs().filter(o => isText(o) && o.visible !== false && String(o.text || '').trim()); }
function fillRGB(o) { try { if (!o.fill || typeof o.fill !== 'string') return null; const c = new fabric.Color(o.fill).getSource(); return c; } catch (e) { return null; } }
function bgBehind(o) {
  try {
    const r = marco(o); const pad = 2;
    const vis = o.visible; o.visible = false; canvas.renderAll();
    const c = canvas.toCanvasElement(Math.min(1, 160 / Math.max(r.width, r.height, 1)), { left: Math.max(0, r.left - pad), top: Math.max(0, r.top - pad), width: Math.max(4, r.width + pad * 2), height: Math.max(4, r.height + pad * 2) });
    o.visible = vis; canvas.renderAll();
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let R = 0, G = 0, B = 0, n = 0; for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 8) continue; R += d[i]; G += d[i + 1]; B += d[i + 2]; n++; }
    return n ? [R / n, G / n, B / n] : null;
  } catch (e) { return null; }
}

function check() {
  const out = []; const add = (sev, msg, o, fix) => out.push({ sev, msg, o, fix });
  const texts = allTexts(), imgs = objs().filter(o => isImg(o) && o.visible !== false);
  const cid = populated ? q('#revCli').value : (store.get('genClient', '') || ''); const b = (cid && brandById(cid)) || null;
  if (!objs().length) { add('warn', 'El lienzo está vacío.'); return out; }
  /* logo */
  if (b) {
    const hasLogo = objs().some(o => /logo/i.test(o.name || '') || /logo/i.test(o.campo || '') || (b.logo && o.type === 'image' && o._originalElement && o._originalElement.src === b.logo));
    if (!hasLogo) add('err', `No encuentro el logo de ${esc(b.name)}.`, null, b.logo ? { t: '➕ Poner el logo', f: async () => { await addFixedLogo({ url: b.logo, pos: 'tr', size: 20, badge: false }); } } : null);
    /* datos */
    const full = norm(texts.map(o => o.text).join(' ')), fd = digits(texts.map(o => o.text).join(' '));
    const locs = [brLoc(b, null)].concat(brBranches(b).map(x => brLoc(b, x)));
    const miss = [];
    locs.forEach((l, k) => {
      const tit = k === 0 ? 'Matriz' : l.label;
      String(l.phone || '').split(/[-–·\/y,]+/).map(digits).filter(d => d.length >= 7).forEach(d => { if (!fd.includes(d)) miss.push(`${tit}: teléfono ${d.replace(/(\d{3})(\d{3})(\d+)/, '$1 $2 $3')}`); });
      const adr = norm(l.address).split(' ').filter(w => w.length > 3).slice(0, 4); if (adr.length && adr.filter(w => full.includes(w)).length < Math.min(2, adr.length)) miss.push(`${tit}: dirección`);
    });
    if (miss.length) add('err', 'Faltan datos del cliente: ' + miss.map(esc).join(' · '), null, { t: '➕ Poner datos', f: async () => { dlg.close(); await window.mrPiezas.abre('suelta'); } });
  } else add('info', 'No elegiste cliente: no puedo comprobar su logo ni sus datos.');
  /* ortografía básica */
  const bad = [];
  texts.forEach(o => { const t = String(o.text); Object.keys(MISS).forEach(w => { if (!MISS[w]) return; const re = new RegExp('(^|[^a-záéíóúñü])' + w + '(?![a-záéíóúñü])', 'i'); if (re.test(t)) bad.push({ o, w, ok: MISS[w] }); }); if (/ {2,}/.test(t.replace(/\n/g, ' '))) bad.push({ o, w: 'doble espacio', ok: '1 espacio' }); });
  bad.slice(0, 6).forEach(x => add('warn', `Ortografía: “${esc(x.w)}” debería ser “${esc(x.ok)}”.`, x.o));
  /* tipografías */
  const fams = new Set(texts.map(o => String(o.fontFamily || '').split(',')[0].replace(/['"]/g, '').trim()).filter(Boolean));
  if (fams.size > 3) add('warn', `Usas ${fams.size} tipografías distintas (${[...fams].slice(0, 5).map(esc).join(', ')}). Lo normal son 2 o 3 para que se vea uniforme.`);
  else if (b && b.fontTitle && fams.size && ![...fams].some(f => f.toLowerCase() === String(b.fontTitle).toLowerCase())) add('info', `El título no usa la fuente de la marca (${esc(b.fontTitle)}).`);
  /* legibilidad, tamaño y bordes */
  const story = H / W > 1.7; let contrastN = 0;
  texts.forEach(o => {
    const r = marco(o), size = (o.fontSize || 0) * (o.group ? o.getObjectScaling().scaleY : o.scaleY || 1), nm = esc(String(o.text).replace(/\s+/g, ' ').slice(0, 28));
    if (size < W * 0.016) add('warn', `Texto muy pequeño para celular: “${nm}”.`, o);
    if (r.left < W * 0.015 || r.top < H * 0.01 || r.left + r.width > W * 0.985 || r.top + r.height > H * 0.99) add('warn', `Texto pegado al borde o cortado: “${nm}”.`, o);
    else if (story && (r.top < H * 0.12 || r.top + r.height > H * 0.84)) add('info', `Está en la zona que tapan los botones de historias: “${nm}”.`, o);
    if (contrastN < 30) { const f = fillRGB(o), bg = f && bgBehind(o); contrastN++; if (f && bg) { const l1 = lum(f[0], f[1], f[2]), l2 = lum(bg[0], bg[1], bg[2]); const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); const help = (o.strokeWidth > 0 || o.shadow); if (ratio < (help ? 1.6 : 2.6)) add('warn', `Se lee poco (letra y fondo parecidos): “${nm}”.`, o); } }
  });
  /* fotos */
  imgs.forEach(o => { const el = o._originalElement || (o.getElement && o.getElement()); const nw = el && (el.naturalWidth || el.width); if (nw && o.width && !o.placeholder && o.scaleX > 1.7 && o.width * o.scaleX > W * 0.25) add('warn', `Foto con poca resolución (se estira ${o.scaleX.toFixed(1)}×): “${esc(o.name || 'imagen')}”. Puede verse borrosa.`, o); });
  objs().filter(o => o.placeholder).forEach(o => add('err', 'Quedó un “Espacio imagen” vacío.', o));
  try { if (b && b.guide && b.guide.lock && window.brandGuideIssues && (!populated || q('#revCli').value === store.get('genClient', ''))) window.brandGuideIssues().slice(0, 6).forEach(i => add('warn', '🔒 ' + i.msg, i.o)); } catch (e) {}
  return out;
}

function render(list) {
  const e = list.filter(x => x.sev === 'err').length, w = list.filter(x => x.sev === 'warn').length;
  q('#revSum').innerHTML = !list.length ? '🎉 Todo en orden: no encontré problemas.' : (e ? `❌ ${e} problema${e > 1 ? 's' : ''} importante${e > 1 ? 's' : ''}` : '') + (e && w ? ' · ' : '') + (w ? `⚠ ${w} aviso${w > 1 ? 's' : ''}` : '') + (!e && !w ? 'ℹ Solo sugerencias' : '');
  q('#revList').innerHTML = list.map((x, i) => `<div class="it ${x.sev}"><span class="ic">${x.sev === 'err' ? '❌' : x.sev === 'warn' ? '⚠' : 'ℹ'}</span><div class="tx">${x.msg}<div class="bt">${x.o ? `<button type="button" data-v="${i}">👁 Ver</button>` : ''}${x.fix ? `<button type="button" data-f="${i}">${x.fix.t}</button>` : ''}</div></div></div>`).join('');
  q('#revList').querySelectorAll('[data-v]').forEach(b => b.onclick = () => { const o = raiz(list[+b.dataset.v].o); try { canvas.setActiveObject(o); canvas.requestRenderAll(); try { renderProps(); } catch (e) {} } catch (e) {} });
  q('#revList').querySelectorAll('[data-f]').forEach(b => b.onclick = async () => { try { b.disabled = true; await list[+b.dataset.f].fix.f(); if (dlg.open) run(); } catch (e) { alertErr(e); } });
  return e;
}
function run() { canvas.discardActiveObject(); const l = check(); const e = render(l); return { list: l, errs: e }; }
async function fillClients() {
  await loadBrands(); const sel = q('#revCli'), cur = sel.value || store.get('genClient', '') || '';
  sel.innerHTML = '<option value="">(sin cliente)</option>' + brands.map(b => `<option value="${esc(b.id)}">${esc(b.name || 'Cliente')}</option>`).join(''); sel.value = brandById(cur) ? cur : ''; populated = true;
}
async function open(fromDownload, cb) {
  await fillClients(); q('#revAuto').checked = store.get('revAuto', true) !== false; forceCb = cb || null; q('#revForce').style.display = cb ? '' : 'none';
  if (!dlg.open) dlg.show(); return run();
}
btn.onclick = () => open(false);
q('#revClose').onclick = () => dlg.close();
q('#revAgain').onclick = run; q('#revCli').onchange = () => { store.set('genClient', q('#revCli').value); run(); };
q('#revAuto').onchange = () => store.set('revAuto', q('#revAuto').checked);
q('#revForce').onclick = () => { dlg.close(); const cb = forceCb; forceCb = null; cb && cb(); };
q('#revAI').onclick = async () => {
  if (typeof needKey === 'function' && needKey()) return;
  const texts = allTexts().map(o => String(o.text).replace(/\s+/g, ' ').trim()); if (!texts.length) return T('No hay textos que revisar');
  busy('Revisando la ortografía…');
  try {
    const r = await aiText('Eres corrector de textos publicitarios en español de México. Revisa SOLO ortografía, acentos y mayúsculas. No cambies precios, teléfonos ni nombres propios. Responde una línea por error con el formato: ORIGINAL => CORRECCIÓN. Si todo está bien responde exactamente: TODO BIEN.', texts.map((t, i) => (i + 1) + '. ' + t).join('\n'));
    busy(); const s = String(r || '').trim();
    const extra = /TODO BIEN/i.test(s) ? [{ sev: 'info', msg: '🔎 La IA no encontró errores de ortografía.' }] : s.split('\n').filter(l => l.includes('=>')).slice(0, 10).map(l => { const [a, b2] = l.split('=>'); const orig = a.replace(/^\s*\d+[.)]\s*/, '').trim(), fixd = (b2 || '').trim(); const tgt = allTexts().find(o => String(o.text).replace(/\s+/g, ' ').includes(orig)); return { sev: 'warn', msg: `🔎 IA: “${esc(orig)}” → “${esc(fixd)}”`, o: tgt, fix: tgt ? { t: '✔ Corregir', f: async () => { tgt.set('text', String(tgt.text).replace(orig, fixd)); tgt.initDimensions && tgt.initDimensions(); canvas.requestRenderAll(); pushHistory(); } } : null }; });
    const cur = check().concat(extra); render(cur);
  } catch (e) { busy(); alertErr(e); }
};

/* al descargar: revisa antes (solo muestra el panel si hay problemas importantes) */
let passOnce = false;
const dl = document.getElementById('bDownload');
if (dl) dl.addEventListener('click', ev => {
  if (passOnce) { passOnce = false; return; } if (store.get('revAuto', true) === false) return; if (ev.isTrusted === false) return;
  try {
    const l = check(); const errs = l.filter(x => x.sev === 'err'); if (!errs.length) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    forceCb = () => { passOnce = true; dl.click(); }; q('#revForce').style.display = ''; if (!dlg.open) dlg.show(); fillClients().then(() => render(check())); render(l); T('Antes de descargar: encontré ' + errs.length + ' problema(s) importante(s)', 5000);
  } catch (e) { console.warn('revisión', e); }
}, true);
window.revisarDiseno = run;
})();
