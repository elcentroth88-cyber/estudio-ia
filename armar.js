/* =========================================================
   📸 Armar con mis fotos: subes varias fotos REALES (con nombre y precio),
   eliges el formato y la app arma 3 propuestas con tu logo, los datos de
   Matriz y Sucursal y la tipografía del cliente. La IA no toca tus fotos.
   ========================================================= */
(function () {
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const T = (m, t) => { try { toast(m, t || 4000); } catch (e) {} };
const btn = document.getElementById('aArmar'); if (!btn) return;

const FMT = [
  ['hero', '⭐ Héroe + acompañantes', 'Un platillo grande y los demás chicos'],
  ['grid', '▦ Menú en cuadrícula', 'Todos iguales, cada uno con nombre y precio'],
  ['combo', '🍽 Combo', 'Todos juntos, uno encima de otro, con precio grande']
];
const ARM = { photos: [], fmt: 'hero', variant: 0, objs: [], built: false, bgAI: null, busy: false };

const st = document.createElement('style');
st.textContent = `#dlgArmar{position:fixed;inset:auto;right:12px;top:64px;margin:0;width:min(390px,94vw);max-height:calc(100vh - 80px);overflow:auto;padding:0;border:1px solid var(--line);border-radius:12px;background:var(--panel);color:var(--txt);box-shadow:0 18px 60px #000a;z-index:60}
#dlgArmar .dh{display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-bottom:1px solid var(--line);position:sticky;top:0;background:var(--panel);z-index:2}
#dlgArmar .dh h2{margin:0;font-size:15px}#dlgArmar .db{padding:10px 12px}#dlgArmar .df{display:flex;gap:6px;flex-wrap:wrap;padding:10px 12px;border-top:1px solid var(--line);position:sticky;bottom:0;background:var(--panel)}
#dlgArmar label{display:block;font-size:12px;margin:0 0 8px}#dlgArmar input[type=text],#dlgArmar select{width:100%}
#arList{display:flex;flex-direction:column;gap:5px;margin:4px 0 8px}
#arList .it{display:grid;grid-template-columns:44px 1fr 74px auto;gap:5px;align-items:center;padding:4px;border:1px solid #ffffff14;border-radius:8px;background:#ffffff05}
#arList .it.main{border-color:var(--acc)}#arList img{width:44px;height:44px;object-fit:cover;border-radius:6px}
#arList input{font-size:12px;padding:4px 6px;min-width:0}#arList .it button{padding:2px 6px;font-size:12px}
#arFmt{display:flex;flex-direction:column;gap:5px;margin:4px 0 8px}
#arFmt button{text-align:left;padding:7px 10px;border-radius:9px;border:1px solid #ffffff18;background:#ffffff06;color:var(--txt)}
#arFmt button small{display:block;color:var(--muted);font-size:11px;font-weight:400}
#arFmt button.on{border-color:var(--acc);background:#ffffff12}
#dlgArmar .chk{display:flex;gap:6px;align-items:center;margin:0 0 6px}`;
document.head.appendChild(st);

const dlg = document.createElement('dialog'); dlg.id = 'dlgArmar';
dlg.innerHTML = `<div class="dh"><h2>📸 Armar con mis fotos</h2><button type="button" id="arClose">✕</button></div><div class="db">
<p class="muted" style="margin:0 0 8px;font-size:12px">Sube tus fotos reales: la app las acomoda sin cambiarlas. Pone tu logo, los datos de Matriz y Sucursal y las letras del cliente.</p>
<label>1. Cliente<select id="arCli"><option value="">(sin cliente)</option></select></label>
<label>2. Título<input type="text" id="arTitle" placeholder="Ej. Menú de hoy · Combo familiar · Promo del martes"></label>
<label>Subtítulo (opcional)<input type="text" id="arSub" placeholder="Ej. Todos los días desde las 2:30 p. m."></label>
<label>3. Fotos (de 2 a 7). El ⭐ marca la principal<input type="file" id="arFiles" accept="image/*" multiple></label>
<div id="arList"></div>
<label>4. Formato</label><div id="arFmt"></div>
<label>Precio grande (combo o promo, opcional)<input type="text" id="arPrice" placeholder="Ej. $199"></label>
<label class="chk"><input type="checkbox" id="arCut"> Quitar el fondo a las fotos (gratis, tarda un poco)</label>
<label class="chk"><input type="checkbox" id="arData" checked> Poner datos del cliente (Matriz y Sucursal)</label>
<label class="chk"><input type="checkbox" id="arLogo" checked> Poner el logo del cliente</label>
<label class="chk"><input type="checkbox" id="arBgAI"> Fondo creado por la IA (cuesta ≈ $0.05)</label>
<label class="chk"><input type="checkbox" id="arClean" checked> Empezar en lienzo limpio</label>
<div id="arNote" class="muted" style="font-size:11.5px"></div></div>
<div class="df"><button type="button" class="pri" id="arGo">🧩 Armar propuesta</button><button type="button" id="arNext" disabled>↻ Otra propuesta</button><button type="button" id="arDone">✔ Listo</button></div>`;
document.body.appendChild(dlg);
const q = s => dlg.querySelector(s);

function renderFmt() {
  q('#arFmt').innerHTML = FMT.map(f => `<button type="button" data-f="${f[0]}" class="${ARM.fmt === f[0] ? 'on' : ''}">${f[1]}<small>${f[2]}</small></button>`).join('');
  q('#arFmt').querySelectorAll('button').forEach(b => b.onclick = () => { ARM.fmt = b.dataset.f; ARM.variant = 0; renderFmt(); if (ARM.built) build(); });
}
function renderList() {
  q('#arList').innerHTML = ARM.photos.map((p, i) => `<div class="it${i === 0 ? ' main' : ''}"><img src="${p.u}"><input type="text" data-n="${i}" placeholder="Nombre" value="${esc(p.name)}"><input type="text" data-p="${i}" placeholder="Precio" value="${esc(p.price)}"><span><button type="button" data-s="${i}" title="Poner como principal">⭐</button><button type="button" data-x="${i}" title="Quitar">✕</button></span></div>`).join('') || '<div class="muted" style="font-size:11.5px">Aún no hay fotos.</div>';
  q('#arList').querySelectorAll('[data-n]').forEach(e => e.oninput = () => { ARM.photos[+e.dataset.n].name = e.value; });
  q('#arList').querySelectorAll('[data-p]').forEach(e => e.oninput = () => { ARM.photos[+e.dataset.p].price = e.value; });
  q('#arList').querySelectorAll('[data-s]').forEach(e => e.onclick = () => { const i = +e.dataset.s; const [p] = ARM.photos.splice(i, 1); ARM.photos.unshift(p); renderList(); if (ARM.built) build(); });
  q('#arList').querySelectorAll('[data-x]').forEach(e => e.onclick = () => { ARM.photos.splice(+e.dataset.x, 1); renderList(); });
}
q('#arFiles').onchange = async e => {
  const fs = [...e.target.files].slice(0, 7 - ARM.photos.length); if (e.target.files.length > fs.length) T('Máximo 7 fotos');
  busy('Cargando fotos…');
  try { let nPr = 0, brId = ''; for (const f of fs) { const u = await fileToDataURL(f, 1800); const pn = window.parseFileName ? window.parseFileName(f.name) : { name: f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ') }; if (pn.price) nPr++; if (pn.brandId && !brId) brId = pn.brandId; const ph = { u, name: (pn.name || (pn.generic ? '' : f.name.replace(/\.[^.]+$/, ''))).slice(0, 30), price: pn.price || '', cut: null }; if (pn.main) ARM.photos.unshift(ph); else ARM.photos.push(ph); }
    if (brId && !q('#arCli').value && brandById(brId)) { q('#arCli').value = brId; store.set('genClient', brId); T('Reconocí al cliente por el nombre del archivo: ' + brandById(brId).name); }
    if (nPr) T('Leí el precio de ' + nPr + ' foto(s) por su nombre de archivo'); }
  catch (err) { alertErr(err); } finally { busy(); }
  e.target.value = ''; renderList();
};

async function fillClients() {
  await loadBrands(); const sel = q('#arCli'), cur = sel.value || store.get('genClient', '') || '';
  sel.innerHTML = '<option value="">(sin cliente)</option>' + brands.map(b => `<option value="${esc(b.id)}">${esc(b.name || 'Cliente')}</option>`).join('');
  sel.value = brandById(cur) ? cur : '';
}
btn.onclick = async () => { await fillClients(); renderFmt(); renderList(); if (!dlg.open) dlg.show(); };
q('#arClose').onclick = q('#arDone').onclick = () => dlg.close();

/* ---------- colores y fondo ---------- */
function shade(c, k) { try { const s = new fabric.Color(c).getSource(); return `rgb(${s[0] * k | 0},${s[1] * k | 0},${s[2] * k | 0})`; } catch (e) { return '#111'; } }
function palette(b) {
  const c = (b && b.colors && b.colors.length ? b.colors : ['#e10600', '#111111', '#ffcc00', '#ffffff']).slice();
  while (c.length < 4) c.push(['#e10600', '#111111', '#ffcc00', '#ffffff'][c.length]);
  return { main: c[0], dark: c[1], accent: c[2], light: c[3] };
}
function bgRect(v, pal) {
  const sets = [[pal.main, shade(pal.dark, 0.55), 0.5, 0.35], [pal.accent, shade(pal.main, 0.35), 0.5, 0.7], [pal.main, '#0b0b0f', 0.2, 0.85]];
  const s = sets[v % 3];
  const g = new fabric.Gradient({ type: 'radial', coords: { x1: W * s[2], y1: H * s[3], r1: 0, x2: W * s[2], y2: H * s[3], r2: H * 0.95 }, colorStops: [{ offset: 0, color: shade(s[0], 0.75) }, { offset: 1, color: s[1] }] });
  return new fabric.Rect({ left: 0, top: 0, width: W, height: H, fill: g, name: 'Fondo' });
}
async function aiBackground(pal) {
  if (ARM.bgAI) return ARM.bgAI;
  if (typeof needKey === 'function' && needKey()) return null;
  const prompt = `Fondo decorativo para un flyer de comida mexicana, sin comida, sin personas y sin ningún texto ni logotipo. Colores principales: ${pal.main} y ${pal.dark}, con destellos dorados, humo suave y luces desenfocadas. Zona central despejada.`;
  busy('La IA está creando el fondo…');
  try { const url = await aiGenerate({ prompt, model: settings.model, size: apiSize(settings.model, W, H, settings.quality), quality: settings.quality }); ARM.bgAI = url; return url; }
  catch (e) { alertErr(e); return null; } finally { busy(); }
}

/* ---------- foto (con recorte opcional) ---------- */
async function cutPhoto(p) {
  if (p.cut) return p.cut;
  const blob = await (await fetch(p.u)).blob();
  const png = await readFileAsDataURL(await cutoutBlob(blob));
  /* recorta los márgenes transparentes para que el platillo ocupe todo su espacio */
  try {
    const im = await loadImg(png), c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const cx = c.getContext('2d', { willReadFrequently: true }); cx.drawImage(im, 0, 0);
    const d = cx.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 > x0 && y1 > y0 && (x1 - x0 < c.width * 0.97 || y1 - y0 < c.height * 0.97)) { const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1; o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height); p.cut = o.toDataURL('image/png'); return p.cut; }
  } catch (e) {}
  p.cut = png; return p.cut;
}
async function addPhoto(p, c, useCut) {
  let img, cut = false;
  if (useCut && p.cut) { img = await fabricImage(p.cut); cut = true; } else img = await fabricImage(p.u);
  if (cut) {
    const s = Math.min(c.w / img.width, c.h / img.height);
    img.set({ originX: 'center', originY: 'center', left: c.x + c.w / 2, top: c.y + c.h / 2, scaleX: s, scaleY: s, angle: c.rot || 0, name: p.name || 'Platillo' });
    setShadow(img, true, '#000000', 28, 12);
  } else {
    fitCover(img, Math.max(4, c.w), Math.max(4, c.h));
    img.set({ originX: 'center', originY: 'center', left: c.x + c.w / 2, top: c.y + c.h / 2, angle: c.rot || 0, name: p.name || 'Platillo' });
    img.radius = Math.round(26 * W / 1080); img.shape = 'rect'; img.borderP = 3; img.borderC = '#ffffff'; img.borderW = 0;
    setShadow(img, true, '#000000', 24, 10); img.dirty = true;
  }
  canvas.add(img); return img;
}
function addLabel(p, c, pal, fonts, im) {
  /* se acomoda junto a la foto real (recortada puede ocupar menos que su espacio) */
  let pb = { left: c.x, top: c.y, right: c.x + c.w, bottom: c.y + c.h }; if (im) { const g = im.getCoords(true), xs = g.map(k => k.x), ys = g.map(k => k.y); pb = { left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) }; }
  const nm = (p.name || '').trim(), pr = (p.price || '').trim(); if (!nm && !pr) return;
  const fs = Math.round(W * 0.03), cx = c.x + c.w / 2;
  if (nm) {
    const t = newText(nm, { left: c.x, top: Math.min(c.y + c.h, pb.bottom + W * 0.012) + W * 0.008, width: c.w, fontSize: fs, fontFamily: fonts.text, fontWeight: 700, textAlign: 'center', fill: '#ffffff', name: 'Nombre ' + nm });
    t.autofit = true; t.maxLines = 2; t.boxW = c.w; t.baseFont = fs; runAutofit(t); setShadow(t, true, '#000000', 8, 3); canvas.add(t);
  }
  if (pr) {
    const pf = Math.round(W * 0.034), pw = Math.max(W * 0.13, pr.length * pf * 0.62 + W * 0.04), ph = pf * 1.7;
    const px = Math.max(W * 0.02, Math.min(W * 0.98 - pw, pb.right - pw * 0.8)), py = Math.max(H * 0.01, pb.top - ph * 0.1);
    const r = new fabric.Rect({ left: px, top: py, width: pw, height: ph, rx: ph / 2, ry: ph / 2, fill: pal.accent, name: 'Precio ' + pr, shadow: new fabric.Shadow({ color: 'rgba(0,0,0,.45)', blur: 12, offsetX: 0, offsetY: 4 }) });
    const t = newText(pr, { left: px, top: py + (ph - pf * 1.1) / 2, width: pw, fontSize: pf, fontFamily: fonts.title, textAlign: 'center', fill: shade(pal.dark, 0.5), name: 'Texto precio' });
    canvas.add(r); canvas.add(t);
  }
}

/* ---------- acomodos ---------- */
function cellsFor(fmt, v, n, X, Y, AW, AH, labelH, cut) {
  const g = W * 0.025, cells = [];
  if (fmt === 'hero') {
    const m = n - 1;
    if (n === 1) return [{ x: X, y: Y, w: AW, h: AH - labelH }];
    if (v === 1) { const lw = AW * 0.58; cells[0] = { x: X, y: Y, w: lw, h: AH - labelH }; const rest = colCells('grid', new Array(m).fill(1), X + lw + g, Y, AW - lw - g, AH, g); rest.forEach((c, i) => cells[i + 1] = { x: c.x, y: c.y, w: c.w, h: c.h - labelH }); return cells; }
    const hh = (AH - labelH) * (v === 2 ? 0.66 : 0.6), ww = v === 2 ? AW * 0.78 : AW;
    cells[0] = { x: X + (AW - ww) / 2, y: Y, w: ww, h: hh };
    const rowY = Y + hh + labelH + g * (v === 2 ? -0.2 : 1), rowH = AH - hh - labelH * 2 - g * 1.5; const cw = Math.min((AW - g * (m - 1)) / m, AW * 0.34), tw = cw * m + g * (m - 1), sx = X + (AW - tw) / 2;
    for (let i = 0; i < m; i++) cells[i + 1] = { x: sx + i * (cw + g), y: rowY, w: cw, h: Math.max(20, rowH), rot: v === 2 ? (i % 2 ? 4 : -4) : 0 };
    return cells;
  }
  if (fmt === 'grid') {
    const lay = ['grid', 'big', 'bigtop'][v % 3]; const cs = colCells(n < 3 && lay !== 'grid' ? 'grid' : lay, new Array(n).fill(1), X, Y, AW, AH, g);
    const ws = cs.map(c => c.w).sort((p, r) => p - r), med = ws[Math.floor(ws.length / 2)];
    return cs.map(c => { const o = { x: c.x, y: c.y, w: c.w, h: c.h - labelH }; if (lay === 'grid' && c.w > med * 1.3) { o.x = c.x + (c.w - med) / 2; o.w = med; } return o; });
  }
  if (cut) { /* combo con platillos recortados: más anchos, encimados, el principal al frente */
    const cw0 = AW * 0.74, ch0 = (AH - labelH) * 0.6, cy = Y + (AH - labelH) * 0.2; cells[0] = { x: X + (AW - cw0) / 2, y: cy, w: cw0, h: ch0 };
    const cwS = AW * 0.5, chS = ch0 * 0.78;
    for (let i = 0; i < n - 1; i++) { const left = i % 2 === 0, k = Math.floor(i / 2); const cx = X + AW / 2 + (left ? -1 : 1) * (cw0 * 0.36 + k * cwS * 0.5) - cwS / 2; const sx = Math.max(X - cwS * 0.05, Math.min(X + AW - cwS * 0.95, cx)); cells[i + 1] = { x: sx, y: cy + ch0 * (0.3 + k * 0.12), w: cwS, h: chS, rot: (left ? -1 : 1) * 3 }; }
    return cells;
  }
  /* combo: abanico, la principal al centro y al frente */
  const cw0 = AW * (n > 4 ? 0.36 : 0.46), ch0 = (AH - labelH) * 0.92; cells[0] = { x: X + (AW - cw0) / 2, y: Y + (AH - labelH) * 0.04, w: cw0, h: ch0 };
  const sideN = n - 1, per = Math.ceil(sideN / 2); const cwS = cw0 * 0.78, chS = ch0 * 0.74;
  for (let i = 0; i < sideN; i++) {
    const left = i % 2 === 0, k = Math.floor(i / 2); const off = (cw0 * 0.55 + k * cwS * 0.62);
    const cx = X + AW / 2 + (left ? -off : off) - cwS / 2; const sx = Math.max(X - cwS * 0.1, Math.min(X + AW - cwS * 0.9, cx));
    cells[i + 1] = { x: sx, y: Y + (AH - labelH) * (0.2 + (v === 1 ? 0.06 : 0) + k * 0.03), w: cwS, h: chS, rot: (left ? -1 : 1) * (5 + k * 2) };
  }
  return cells;
}

/* ---------- armar ---------- */
async function build() {
  if (ARM.busy) return; if (ARM.photos.length < (ARM.min == null ? 2 : ARM.min)) return T('Sube al menos 2 fotos');
  ARM.busy = true; q('#arGo').disabled = q('#arNext').disabled = true;
  try {
    const b = brandById(q('#arCli').value) || null, pal = palette(b), v = ARM.variant % 3, fmt = ARM.fmt;
    const fonts = { title: (b && b.fontTitle) || 'Anton', text: (b && b.fontText) || 'Poppins' };
    const useCut = q('#arCut').checked;
    if (useCut) { for (let i = 0; i < ARM.photos.length; i++) { if (!ARM.photos[i].cut) { busy(`Quitando el fondo a la foto ${i + 1} de ${ARM.photos.length}…`); try { await cutPhoto(ARM.photos[i]); } catch (e) { busy(); alertErr(e); q('#arCut').checked = false; break; } } } busy(); }
    const cutOk = q('#arCut').checked && ARM.photos.every(p => p.cut);
    let bgUrl = null; if (q('#arBgAI').checked) bgUrl = await aiBackground(pal);
    /* limpiar */
    if (!ARM.built && q('#arClean').checked) canvas.getObjects().slice().forEach(o => canvas.remove(o));
    else ARM.objs.forEach(o => { if (canvas.getObjects().includes(o)) canvas.remove(o); });
    const start = canvas.getObjects().length; canvas.discardActiveObject();
    /* fondo */
    const bg = bgRect(v, pal); canvas.add(bg); canvas.backgroundColor = shade(pal.dark, 0.5);
    if (bgUrl) { const im = await fabricImage(bgUrl); fitCover(im, W, H); im.set({ left: 0, top: 0, name: 'Fondo IA' }); canvas.add(im); canvas.add(new fabric.Rect({ left: 0, top: 0, width: W, height: H, fill: 'rgba(0,0,0,0.38)', name: 'Oscurecer fondo', selectable: true })); }
    const hasLogo = q('#arLogo').checked && b && b.logo;
    /* título */
    const tl = (q('#arTitle').value || '').trim() || 'MENÚ DEL DÍA'; const tw = hasLogo ? W * 0.66 : W * 0.9;
    const title = newText(tl, { left: W * 0.05, top: H * 0.045, width: tw, fontSize: Math.round(W * 0.115), fontFamily: fonts.title, textAlign: hasLogo ? 'left' : 'center', fill: pal.accent, name: 'Título' });
    title.autofit = true; title.maxLines = 2; title.boxW = tw; title.baseFont = title.fontSize; runAutofit(title); setShadow(title, true, '#000000', 14, 6); canvas.add(title);
    let topY = title.top + title.height * (title.scaleY || 1);
    const sub = (q('#arSub').value || '').trim();
    if (sub) { const sf = Math.round(W * 0.036); const st2 = newText(sub, { left: W * 0.05, top: topY + W * 0.008, width: tw, fontSize: sf, fontFamily: fonts.text, fontWeight: 700, textAlign: hasLogo ? 'left' : 'center', fill: '#ffffff', name: 'Subtítulo' }); st2.autofit = true; st2.maxLines = 2; st2.boxW = tw; st2.baseFont = sf; runAutofit(st2); canvas.add(st2); topY = st2.top + st2.height * (st2.scaleY || 1); }
    if (hasLogo) topY = Math.max(topY, W * 0.04 + W * 0.2 * 0.95);
    /* datos del cliente */
    let bandTop = H;
    if (b && q('#arData').checked) {
      const lines = genClientAdd(b, '*', { gcName: false, gcPhone: true, gcAddr: true, gcHours: true, gcSocial: true, gcExtra: false });
      if (lines.length) {
        const fs = Math.round(W * 0.03), m = W * 0.04;
        const tx = newText(lines.join('\n'), { left: m, top: 0, width: W - 2 * m, fontSize: fs, fontFamily: fonts.text, fontWeight: 700, textAlign: 'center', fill: '#ffffff', lineHeight: 1.25, name: 'Datos del cliente' });
        tx.initDimensions(); const bh = tx.height * (tx.scaleY || 1) + W * 0.05; bandTop = H - bh; tx.set({ top: bandTop + W * 0.025 });
        const band = new fabric.Rect({ left: 0, top: bandTop, width: W, height: bh, fill: 'rgba(0,0,0,0.72)', name: 'Franja de datos' }); const line = new fabric.Rect({ left: 0, top: bandTop, width: W, height: Math.max(4, W * 0.006), fill: pal.accent, name: 'Línea' });
        canvas.add(band); canvas.add(line); canvas.add(tx);
      }
    }
    /* fotos */
    const X = W * 0.05, AW = W * 0.9, Y = topY + H * 0.025, AH = bandTop - H * 0.025 - Y;
    const hasLabels = ARM.photos.some(p => (p.name || '').trim() || (p.price || '').trim()); const labelH = (hasLabels ? W * 0.075 : 0) + (fmt === 'combo' && ARM.photos.slice(1, 7).some(p => (p.name || '').trim()) ? W * 0.085 : 0);
    const list = ARM.photos.slice(0, 7); const cells = list.length ? cellsFor(fmt, v, list.length, X, Y, AW, AH, labelH, cutOk) : [];
    /* en combo las laterales primero y la principal al final (queda al frente) */
    const seq = fmt === 'combo' ? [...list.keys()].filter(i => i > 0).concat([0]) : [...list.keys()];
    const im = []; for (const i of seq) { if (!cells[i]) continue; im[i] = await addPhoto(list[i], cells[i], cutOk); im[i].setCoords(); }
    const prTxt = (q('#arPrice').value || '').trim(), bAvoid = prTxt && v % 3 !== 2 ? W * (prTxt.length > 5 ? 0.17 : 0.14) * 2.1 : 0;
    if (fmt === 'combo') {
      addLabel(list[0], cells[0], pal, fonts, im[0]);
      const rest = list.slice(1).map(p => (p.name || '').trim()).filter(Boolean);
      if (rest.length) { const fs2 = Math.round(W * 0.03); const inc = newText('Incluye: ' + rest.join(' · '), { left: X + (v % 3 === 1 ? bAvoid : 0), top: bandTop - H * 0.02 - fs2 * 2.4, width: AW - bAvoid, fontSize: fs2, fontFamily: fonts.text, fontWeight: 700, textAlign: 'center', fill: '#ffffff', name: 'Incluye' }); inc.autofit = true; inc.maxLines = 2; inc.boxW = AW - bAvoid; inc.baseFont = fs2; runAutofit(inc); setShadow(inc, true, '#000000', 8, 3); canvas.add(inc); }
    } else for (const i of seq) if (cells[i]) addLabel(list[i], cells[i], pal, fonts, im[i]);
    /* precio grande */
    const pr = (q('#arPrice').value || '').trim();
    if (pr) {
      const r = W * (pr.length > 5 ? 0.17 : 0.14), pos = [[W - r - W * 0.04, bandTop - r * 1.1], [r + W * 0.04, bandTop - r * 1.1], [W - r - W * 0.04, topY + r * 0.9]][v % 3];
      const ci = new fabric.Circle({ left: pos[0] - r, top: pos[1] - r, radius: r, fill: pal.accent, stroke: '#ffffff', strokeWidth: Math.round(W * 0.006), name: 'Precio grande', shadow: new fabric.Shadow({ color: 'rgba(0,0,0,.5)', blur: 20, offsetX: 0, offsetY: 8 }) });
      const pf = Math.round(r * (pr.length > 5 ? 0.62 : 0.8)); const pt = newText(pr, { left: pos[0] - r, top: pos[1] - pf * 0.55, width: r * 2, fontSize: pf, fontFamily: fonts.title, textAlign: 'center', fill: shade(pal.dark, 0.5), name: 'Texto precio grande' });
      canvas.add(ci); canvas.add(pt);
    }
    /* logo */
    if (hasLogo) { await addFixedLogo({ url: b.logo, pos: 'tr', size: 19, badge: false }); }
    ARM.objs = canvas.getObjects().slice(start); ARM.built = true;
    canvas.discardActiveObject(); canvas.requestRenderAll(); try { renderLayers(); renderProps(); } catch (e) {}
    try { histLabel = 'Armar con mis fotos'; pushHistory(); } catch (e) {}
    q('#arNote').textContent = `Propuesta ${v + 1} de 3 · ${FMT.find(f => f[0] === fmt)[1]}. Pulsa "Otra propuesta" para ver otro acomodo; luego puedes mover o cambiar cualquier cosa.`;
  } catch (e) { busy(); alertErr(e); }
  finally { ARM.busy = false; q('#arGo').disabled = false; q('#arNext').disabled = !ARM.built; }
}
q('#arGo').onclick = () => { ARM.variant = 0; build(); };
q('#arNext').onclick = () => { ARM.variant = (ARM.variant + 1) % 3; build(); };
window.armOpenWithDummy = null;
window.armarOpenWith = async (list, brandId) => { await fillClients(); if (brandId) q('#arCli').value = brandId; renderFmt(); ARM.photos = list.map(p => ({ u: p.u, name: p.name || '', price: p.price || '', cut: p.cut || null })); ARM.built = false; ARM.variant = 0; renderList(); q('#arCut').checked = list.every(p => p.cut); if (!dlg.open) dlg.show(); };
window.armarBuild = build; window.ARM = ARM;
})();
