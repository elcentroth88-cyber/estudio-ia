/* =========================================================
   ➰ Lazo: seleccionar el contorno de uno o varios objetos de una foto
   (libre, poligonal, varita o detectando el objeto), sumar/restar,
   invertir, borrar, conservar solo lo elegido o copiarlo a otra capa.
   ========================================================= */
(function () {
'use strict';
const btn = document.getElementById('tLasso'); if (!btn) return;
const T = (m, t) => { try { toast(m, t || 4000); } catch (e) {} };

const st = document.createElement('style');
st.textContent = `#lzWin{position:fixed;inset:0;z-index:90;background:#0b0d12;color:var(--txt);display:none;flex-direction:column}
#lzWin.show{display:flex}
#lzWin .bar{display:flex;gap:6px;flex-wrap:wrap;align-items:center;padding:8px 10px;border-bottom:1px solid var(--line);background:var(--panel);font-size:12.5px}
#lzWin .bar button{padding:6px 10px;font-size:12.5px}
#lzWin .bar button.on{border-color:var(--acc);background:#ffd23f22}
#lzWin .sep{width:1px;align-self:stretch;background:var(--line);margin:0 3px}
#lzWin input[type=range]{width:90px;vertical-align:middle}
#lzStage{flex:1;min-height:0;overflow:auto;display:flex;padding:18px}
#lzWrap{position:relative;margin:auto;flex:0 0 auto;background:repeating-conic-gradient(#2a2d35 0 25%,#1f2229 0 50%) 0 0/18px 18px;line-height:0}
#lzWrap canvas{display:block}
#lzOver{position:absolute;left:0;top:0;cursor:crosshair;touch-action:none}
#lzMsg{padding:6px 12px;font-size:12px;color:var(--muted);border-top:1px solid var(--line);background:var(--panel)}`;
document.head.appendChild(st);

const win = document.createElement('div'); win.id = 'lzWin'; win.tabIndex = -1;
win.innerHTML = `<div class="bar">
<b>➰ Lazo</b><span class="sep"></span>
<button type="button" data-tool="letters" title="Encierra unas letras o un objeto plano: se selecciona lo que es distinto del fondo (T)">🔤 Letras u objetos</button>
<button type="button" data-tool="free" title="Dibuja el contorno sin soltar el clic (L)">✏️ Lazo libre</button>
<button type="button" data-tool="mag" title="Como el lazo magnético de Photoshop: se pega solo a la orilla (M)">🧲 Magnético</button>
<button type="button" data-tool="poly" title="Clic punto por punto; doble clic o Enter para cerrar (P)">📐 Poligonal</button>
<button type="button" data-tool="obj" title="Encierra un objeto en un rectángulo y se busca su contorno solo (O)">🎯 Contorno del objeto</button>
<button type="button" data-tool="wand" title="Clic en un color parecido y junto (W)">🪄 Varita</button>
<button type="button" id="lzAuto" title="Selecciona solo a las personas u objeto principal">👤 Sujeto automático</button>
<span class="sep"></span>
<button type="button" data-op="add" title="Cada selección se suma (varios objetos)">＋ Sumar</button>
<button type="button" data-op="sub" title="Quita de la selección (o mantén Alt)">－ Restar</button>
<span id="lzTolBox">Tolerancia <input type="range" id="lzTol" min="4" max="120" value="32"></span>
<span class="sep"></span>
<button type="button" id="lzInv" title="Ctrl+Shift+I">🔁 Invertir</button>
<button type="button" id="lzNone" title="Ctrl+D">✖ Deseleccionar</button>
<button type="button" id="lzUndo" title="Ctrl+Z">↶ Deshacer</button>
<span title="Hasta qué distancia busca la orilla">Imán <input type="range" id="lzMag" min="4" max="80" value="26"></span>
<label id="lzAutoBox" style="display:inline-flex;gap:4px;align-items:center;margin:0" title="Al soltar el lazo libre, el trazo se pega solo a la orilla"><input type="checkbox" id="lzStick" checked style="width:auto;margin:0">Pegar a la orilla</label>
<span>Orilla suave <input type="range" id="lzFeather" min="0" max="20" value="1"></span>
</div>
<div class="bar">
<button type="button" id="lzDel" title="Tecla Supr">🗑 Borrar lo seleccionado</button>
<button type="button" id="lzKeep">✂️ Borrar lo NO seleccionado</button>
<button type="button" id="lzCopy">📄 Copiar a capa nueva</button>
<span class="sep"></span>
<button type="button" id="lzSnap" title="Corrige la selección que ya tienes y la pega a la orilla más cercana (R)">🧲 Ajustar a la orilla</button>
<button type="button" id="lzLess" title="Mete la selección 1 punto">Orilla −</button><button type="button" id="lzMore" title="Saca la selección 1 punto">Orilla ＋</button>
<span class="sep"></span>
<span>Zoom</span><button type="button" id="lzZm">－</button><button type="button" id="lzZp">＋</button><button type="button" id="lzFit">Ajustar</button>
<span style="flex:1"></span>
<button type="button" id="lzCancel">Cancelar</button>
<button type="button" class="pri" id="lzOk">✔ Aplicar al diseño</button>
</div>
<div id="lzStage"><div id="lzWrap"><canvas id="lzImg"></canvas><canvas id="lzOver"></canvas></div></div>
<div id="lzMsg"></div>`;
document.body.appendChild(win);
const q = s => win.querySelector(s);
const cImg = q('#lzImg'), over = q('#lzOver'), stage = q('#lzStage');

let S = null; /* {obj, iw, ih, work, mask, undo, copies, k, tool, op, pts, drag, edge} */
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const ctx2 = c => c.getContext('2d', { willReadFrequently: true });
const say = m => { q('#lzMsg').textContent = m; };
const HELP = { letters: 'Arrastra un rectángulo alrededor de las letras o del objeto, dejando un poco de fondo alrededor. Repite para sumar. Ajusta la tolerancia si toma de más o de menos. Si es un objeto con muchos colores, usa “Contorno del objeto”.', free: 'Mantén el clic y rodea el objeto; al soltar, el trazo se pega a la orilla. Se van sumando. Alt = restar.', mag: 'Haz clic en la orilla y mueve el ratón despacio alrededor: el trazo se pega solo. Clic = fijar un punto, Retroceso = quitarlo. Doble clic, Enter o clic en el inicio para cerrar.', poly: 'Haz clic punto por punto alrededor del objeto. Doble clic, Enter o clic en el primer punto para cerrar. Esc cancela el trazo.', obj: 'Arrastra un rectángulo alrededor de un objeto y busco su contorno. Repite con cada objeto.', wand: 'Haz clic sobre un color: se selecciona lo parecido que está junto. Sube la tolerancia para abarcar más.' };

function setTool(t) { if (!S) return; S.tool = t; S.pts = null; S.mag = null; S.drag = null; win.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === t)); q('#lzTolBox').style.display = t === 'wand' || t === 'letters' ? '' : 'none'; say(HELP[t]); paint(); }
function setOp(op) { if (!S) return; S.op = op; win.querySelectorAll('[data-op]').forEach(b => b.classList.toggle('on', b.dataset.op === op)); }
function snap() { S.undo.push({ mask: S.mask.getContext('2d').getImageData(0, 0, S.iw, S.ih), work: null }); if (S.undo.length > 15) S.undo.shift(); }
function snapWork() { S.undo.push({ mask: S.mask.getContext('2d').getImageData(0, 0, S.iw, S.ih), work: S.work.getContext('2d').getImageData(0, 0, S.iw, S.ih) }); if (S.undo.length > 15) S.undo.shift(); }
function undo() { if (!S || !S.undo.length) return T('No hay nada que deshacer'); const u = S.undo.pop(); ctx2(S.mask).putImageData(u.mask, 0, 0); if (u.work) { ctx2(S.work).putImageData(u.work, 0, 0); drawImg(); S.changed = S.undo.some(x => x.work); } edges(); paint(); }
function hasSel() { const d = ctx2(S.mask).getImageData(0, 0, S.iw, S.ih).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 127) return true; return false; }

/* ---- dibujo ---- */
function drawImg() { const x = cImg.getContext('2d'); x.clearRect(0, 0, cImg.width, cImg.height); x.drawImage(S.work, 0, 0, cImg.width, cImg.height); }
function fitK() { const w = stage.clientWidth - 36, h = stage.clientHeight - 36; return Math.max(0.02, Math.min(w / S.iw, h / S.ih, 4)); }
function zoomTo(k) { S.k = Math.max(0.02, Math.min(8, k)); const w = Math.max(1, Math.round(S.iw * S.k)), h = Math.max(1, Math.round(S.ih * S.k)); cImg.width = over.width = w; cImg.height = over.height = h; drawImg(); edges(); paint(); }
function edges() { /* orilla de la selección, a la resolución de pantalla */
  const w = over.width, h = over.height, m = mk(w, h); ctx2(m).drawImage(S.mask, 0, 0, w, h); const d = ctx2(m).getImageData(0, 0, w, h).data;
  const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 127;
  const e = [], tint = ctx2(m).createImageData(w, h); let any = false;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y)) { any = true; const i = (y * w + x) * 4; tint.data[i] = 255; tint.data[i + 1] = 43; tint.data[i + 2] = 214; tint.data[i + 3] = 70; if (!on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1) || !on(x, y + 1)) e.push(x, y); }
  ctx2(m).putImageData(tint, 0, 0); S.tint = any ? m : null; S.edge = e;
}
function paint() {
  if (!S) return; const x = over.getContext('2d'); x.clearRect(0, 0, over.width, over.height);
  if (S.tint) x.drawImage(S.tint, 0, 0);
  const e = S.edge || [], ph = S.phase || 0; x.fillStyle = '#fff'; for (let i = 0; i < e.length; i += 2) if (((e[i] + e[i + 1] + ph) >> 2) & 1) x.fillRect(e[i] - 1, e[i + 1] - 1, 2, 2); x.fillStyle = '#000'; for (let i = 0; i < e.length; i += 2) if (!(((e[i] + e[i + 1] + ph) >> 2) & 1)) x.fillRect(e[i] - 1, e[i + 1] - 1, 2, 2);
  const k = S.k; x.lineWidth = 1.5; x.strokeStyle = '#ffd23f'; x.setLineDash([6, 4]);
  if (S.pts && S.pts.length) { x.beginPath(); S.pts.forEach((p, i) => i ? x.lineTo(p.x * k, p.y * k) : x.moveTo(p.x * k, p.y * k)); if (S.mag) S.mag.live.forEach(p => x.lineTo(p.x * k, p.y * k)); if (S.tool === 'poly' && S.hover) x.lineTo(S.hover.x * k, S.hover.y * k); x.stroke(); if (S.tool === 'poly') { x.setLineDash([]); x.strokeRect(S.pts[0].x * k - 4, S.pts[0].y * k - 4, 8, 8); } if (S.mag) { x.setLineDash([]); x.fillStyle = '#ffd23f'; S.mag.anc.forEach((a, i) => { const p = i ? S.pts[a] : S.pts[0], z = i ? 5 : 9; if (p) { x.fillRect(p.x * k - z / 2, p.y * k - z / 2, z, z); } }); } }
  if (S.drag && S.drag.box) { const { a, b } = S.drag; x.strokeRect(Math.min(a.x, b.x) * k, Math.min(a.y, b.y) * k, Math.abs(b.x - a.x) * k, Math.abs(b.y - a.y) * k); }
  x.setLineDash([]);
}

/* ---- selección ---- */
function combine(shape, sub) { snap(); const x = ctx2(S.mask); x.save(); x.globalCompositeOperation = sub ? 'destination-out' : 'source-over'; x.drawImage(shape, 0, 0); x.restore(); edges(); paint(); }
function fillPoly(pts, sub) { if (pts.length < 3) return; const c = mk(S.iw, S.ih), x = c.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p.x, p.y) : x.moveTo(p.x, p.y)); x.closePath(); x.fill(); combine(c, sub); }
/* ---- imán: orillas de la foto ---- */
function mapa() { if (!S.map || S.mapOf !== S.undo.filter(u => u.work).length) { S.map = imanLib.mapa(S.work); S.mapOf = S.undo.filter(u => u.work).length; } return S.map; }
const radio = () => +q('#lzMag').value * Math.max(S.iw, S.ih) / 1400;
function stick() { /* pega a la orilla lo que ya está seleccionado */
  if (!S || S.busy) return; if (!hasSel()) return T('Primero selecciona algo');
  const m = mapa(), r = radio(), c = mk(S.iw, S.ih), x = c.getContext('2d'); x.fillStyle = '#fff'; x.beginPath();
  imanLib.contornos(S.mask).forEach(l => { const xs = l.map(p => p.x), ys = l.map(p => p.y), sz = Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)); const p = sz > r * 1.5 ? imanLib.ajustar(m, l, Math.min(r, sz / 3)) : l; p.forEach((a, i) => i ? x.lineTo(a.x, a.y) : x.moveTo(a.x, a.y)); x.closePath(); });
  x.fill('evenodd'); snap(); const y = ctx2(S.mask); y.clearRect(0, 0, S.iw, S.ih); y.drawImage(c, 0, 0); edges(); paint(); say('Pegué la selección a la orilla. Si se fue a otra línea, baja “Imán” y usa Deshacer; si no alcanzó, súbelo y repite.');
}
function grow(n) { if (!S || !hasSel()) return T('Primero selecciona algo'); snap(); const s = Math.max(1, Math.max(S.iw, S.ih) / 1400), dil = c => { const o = mk(S.iw, S.ih), x = o.getContext('2d'); x.drawImage(c, 0, 0); for (let i = 0; i < 16; i++) x.drawImage(c, Math.cos(i * Math.PI / 8) * s, Math.sin(i * Math.PI / 8) * s); return o; }, inv = c => { const o = mk(S.iw, S.ih), x = o.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, S.iw, S.ih); x.globalCompositeOperation = 'destination-out'; x.drawImage(c, 0, 0); return o; }; const r = n > 0 ? dil(S.mask) : inv(dil(inv(S.mask))), y = ctx2(S.mask); y.clearRect(0, 0, S.iw, S.ih); y.drawImage(r, 0, 0); edges(); paint(); }
/* lazo magnético: S.pts = trazo ya fijo, S.mag.live = tramo que sigue al cursor */
function magStart(p, sub) { S.pts = [imanLib.iman(mapa(), p, radio() * .6)]; S.sub = sub; S.mag = { anc: [0], live: [], at: S.pts[0], run: 0 }; }
function magMove(p) {
  const g = S.mag, m = mapa(), a = S.pts[S.pts.length - 1]; if (Math.hypot(p.x - g.at.x, p.y - g.at.y) * S.k < 2) return; g.run += Math.hypot(p.x - g.at.x, p.y - g.at.y) * S.k; g.at = p; const t = imanLib.iman(m, p, radio() * .6);
  g.live = imanLib.camino(m, a, t); /* cuando el tramo ya es largo, la parte lejana queda fija */
  if (g.run > 36 && g.live.length > 6) { const c = Math.max(2, Math.floor(g.live.length * .6)); g.run *= .4; S.pts.push(...g.live.slice(1, c)); g.anc.push(S.pts.length - 1); g.live = g.live.slice(c - 1); }
  paint();
}
function magFix() { const g = S.mag; if (g.live.length > 1) { S.pts.push(...g.live.slice(1)); g.anc.push(S.pts.length - 1); g.live = []; } g.run = 0; paint(); }
function magBack() { const g = S.mag; if (g.anc.length < 2) { S.pts = null; S.mag = null; } else { g.anc.pop(); S.pts.length = g.anc[g.anc.length - 1] + 1; g.live = []; } paint(); }
function magClose(e) { magFix(); const p = S.pts; if (p.length > 2) { const a = p[p.length - 1], b = p[0]; if (Math.hypot(a.x - b.x, a.y - b.y) > 2) p.push(...imanLib.camino(mapa(), a, b).slice(1)); } S.mag = null; S.pts = null; fillPoly(p.length > 20 ? imanLib.ajustar(mapa(), p, radio() * .45) : p, S.sub || !!(e && isSub(e))); paint(); }
function wand(p, sub) {
  const w = S.iw, h = S.ih, px = Math.floor(p.x), py = Math.floor(p.y); if (px < 0 || py < 0 || px >= w || py >= h) return;
  const d = ctx2(S.work).getImageData(0, 0, w, h).data, tol = +q('#lzTol').value, t2 = tol * tol * 3, s = (py * w + px) * 4, r = d[s], g = d[s + 1], b = d[s + 2], a = d[s + 3];
  const seen = new Uint8Array(w * h), stack = [py * w + px], out = new ImageData(w, h); seen[py * w + px] = 1;
  while (stack.length) { const i = stack.pop(), j = i * 4; const dr = d[j] - r, dg = d[j + 1] - g, db = d[j + 2] - b; if (dr * dr + dg * dg + db * db > t2 || Math.abs(d[j + 3] - a) > tol * 2) continue; out.data[j] = out.data[j + 1] = out.data[j + 2] = out.data[j + 3] = 255; const cx = i % w;
    if (cx > 0 && !seen[i - 1]) { seen[i - 1] = 1; stack.push(i - 1); } if (cx < w - 1 && !seen[i + 1]) { seen[i + 1] = 1; stack.push(i + 1); } if (i >= w && !seen[i - w]) { seen[i - w] = 1; stack.push(i - w); } if (i < w * (h - 1) && !seen[i + w]) { seen[i + w] = 1; stack.push(i + w); } }
  const c = mk(w, h); c.getContext('2d').putImageData(out, 0, 0); combine(c, sub);
}
/* letras u objetos planos: dentro del rectángulo, lo que no se parece a los colores de la orilla (sin buscar personas) */
function lettersBox(a, b, sub) {
  const x0 = Math.max(0, Math.floor(Math.min(a.x, b.x))), y0 = Math.max(0, Math.floor(Math.min(a.y, b.y))), x1 = Math.min(S.iw, Math.ceil(Math.max(a.x, b.x))), y1 = Math.min(S.ih, Math.ceil(Math.max(a.y, b.y)));
  const w = x1 - x0, h = y1 - y0; if (w < 8 || h < 8) return say(HELP.letters);
  const d = ctx2(S.work).getImageData(x0, y0, w, h).data, ring = Math.max(2, Math.round(Math.min(w, h) * 0.02)), bins = new Map(); let total = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (x >= ring && x < w - ring && y >= ring && y < h - ring) continue; const i = (y * w + x) * 4; if (d[i + 3] < 20) continue; const k = (d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | (d[i + 2] >> 4); let c = bins.get(k); if (!c) bins.set(k, c = [0, 0, 0, 0]); c[0] += d[i]; c[1] += d[i + 1]; c[2] += d[i + 2]; c[3]++; total++; }
  const bg = []; let cum = 0; for (const c of [...bins.values()].sort((p, n) => n[3] - p[3])) { bg.push([c[0] / c[3], c[1] / c[3], c[2] / c[3]]); cum += c[3]; if (cum >= total * 0.97 || bg.length >= 40) break; }
  const tol = +q('#lzTol').value * 1.6, on = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p++) { const i = p * 4; if (d[i + 3] < 20) continue; let far = true; for (const c of bg) { const r = d[i] - c[0], g = d[i + 1] - c[1], bl = d[i + 2] - c[2]; if (r * r + g * g + bl * bl <= tol * tol) { far = false; break; } } if (far) on[p] = 1; }
  /* quitar motitas sueltas */
  const seen = new Uint8Array(w * h), min = Math.max(6, Math.round(w * h * 0.0004)), out = new ImageData(w, h); let kept = 0;
  for (let s = 0; s < w * h; s++) { if (!on[s] || seen[s]) continue; const st2 = [s], comp = []; seen[s] = 1; while (st2.length) { const i = st2.pop(); comp.push(i); const cx = i % w; for (const n of [cx > 0 ? i - 1 : -1, cx < w - 1 ? i + 1 : -1, i - w, i + w]) if (n >= 0 && n < w * h && on[n] && !seen[n]) { seen[n] = 1; st2.push(n); } }
    if (comp.length >= min) { kept++; for (const i of comp) { out.data[i * 4] = out.data[i * 4 + 1] = out.data[i * 4 + 2] = out.data[i * 4 + 3] = 255; } } }
  if (!kept) return say('No encontré nada distinto del fondo. Baja la tolerancia o deja más fondo alrededor.');
  const part = mk(w, h); part.getContext('2d').putImageData(out, 0, 0); const full = mk(S.iw, S.ih); full.getContext('2d').drawImage(part, x0, y0); combine(full, sub);
  say('Listo. “Copiar a capa nueva” las saca para moverlas; “Borrar lo NO seleccionado” deja solo eso. Encierra más para sumar.');
}
function alphaShape(data, w, h) { const o = new ImageData(w, h); for (let i = 0; i < w * h; i++) { const on = data[i * 4 + 3] > 110 ? 255 : 0; o.data[i * 4] = o.data[i * 4 + 1] = o.data[i * 4 + 2] = 255; o.data[i * 4 + 3] = on ? data[i * 4 + 3] : 0; } return o; }
async function objectBox(a, b, sub) {
  const x0 = Math.max(0, Math.floor(Math.min(a.x, b.x))), y0 = Math.max(0, Math.floor(Math.min(a.y, b.y))), x1 = Math.min(S.iw, Math.ceil(Math.max(a.x, b.x))), y1 = Math.min(S.ih, Math.ceil(Math.max(a.y, b.y)));
  if (x1 - x0 < 8 || y1 - y0 < 8) return say(HELP.obj);
  const pw = Math.round((x1 - x0) * 0.08), ph = Math.round((y1 - y0) * 0.08), X0 = Math.max(0, x0 - pw), Y0 = Math.max(0, y0 - ph), w = Math.min(S.iw, x1 + pw) - X0, h = Math.min(S.ih, y1 + ph) - Y0;
  const me = S; S.busy = true; say('Buscando el contorno… (la primera vez descarga el modelo, puede tardar un minuto)');
  try {
    const c = mk(w, h); c.getContext('2d').drawImage(me.work, X0, Y0, w, h, 0, 0, w, h); const d = await cutMatteFrom(c); if (S !== me) return;
    const part = mk(w, h); part.getContext('2d').putImageData(alphaShape(d.data || d, w, h), 0, 0);
    const full = mk(S.iw, S.ih), fx = full.getContext('2d'); fx.beginPath(); fx.rect(x0, y0, x1 - x0, y1 - y0); fx.clip(); fx.drawImage(part, X0, Y0); combine(full, sub); say('Listo. Encierra otro objeto para sumarlo, o usa “Restar” para quitar partes.');
  } catch (e) { say('No pude buscar el contorno. Usa el lazo libre o el poligonal.'); alertErr(e); } finally { if (S === me) S.busy = false; }
}
async function subjectAuto() {
  if (!S || S.busy) return; const me = S; S.busy = true; say('Buscando el sujeto principal…');
  try { const d = await autoMatte(me.work); if (S !== me) return; const c = mk(S.iw, S.ih); c.getContext('2d').putImageData(alphaShape(d.data || d, S.iw, S.ih), 0, 0); combine(c, S.op === 'sub'); say('Sujeto seleccionado. “Borrar lo NO seleccionado” quita el fondo.'); }
  catch (e) { say('No pude detectar el sujeto en esta foto.'); if (!/Cancelado/.test(String(e && e.message))) alertErr(e); } finally { if (S === me) S.busy = false; try { busy(); } catch (e) {} }
}
function invert() { if (!S) return; snap(); const x = ctx2(S.mask), m = x.getImageData(0, 0, S.iw, S.ih), d = m.data; for (let i = 0; i < d.length; i += 4) { d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = 255 - d[i + 3]; } x.putImageData(m, 0, 0); edges(); paint(); }
function none() { if (!S) return; snap(); ctx2(S.mask).clearRect(0, 0, S.iw, S.ih); edges(); paint(); }
function soft() { const f = +q('#lzFeather').value; if (!f) return S.mask; const c = mk(S.iw, S.ih), x = c.getContext('2d'); x.filter = `blur(${(f * Math.max(S.iw, S.ih) / 2000).toFixed(2)}px)`; x.drawImage(S.mask, 0, 0); return c; }
function erase(keep) {
  if (!S) return; if (!hasSel()) return T('Primero selecciona algo');
  snapWork(); const x = ctx2(S.work); x.save(); x.globalCompositeOperation = keep ? 'destination-in' : 'destination-out'; x.drawImage(soft(), 0, 0); x.restore();
  ctx2(S.mask).clearRect(0, 0, S.iw, S.ih); S.changed = true; drawImg(); edges(); paint(); say(keep ? 'Borré todo lo que no estaba seleccionado. Pulsa “Aplicar al diseño” (o Deshacer).' : 'Borré lo seleccionado. Pulsa “Aplicar al diseño” (o Deshacer).');
}
function copy() {
  if (!S) return; if (!hasSel()) return T('Primero selecciona algo');
  const c = mk(S.iw, S.ih), x = c.getContext('2d'); x.drawImage(S.work, 0, 0); x.globalCompositeOperation = 'destination-in'; x.drawImage(soft(), 0, 0);
  const d = ctx2(S.mask).getImageData(0, 0, S.iw, S.ih).data; let x0 = S.iw, y0 = S.ih, x1 = -1, y1 = -1; for (let j = 0; j < S.ih; j++) for (let i = 0; i < S.iw; i++) if (d[(j * S.iw + i) * 4 + 3] > 8) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
  const out = mk(x1 - x0 + 1, y1 - y0 + 1); out.getContext('2d').drawImage(c, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
  S.copies.push({ url: out.toDataURL('image/png'), x: x0, y: y0 }); say(`Copié la selección (${S.copies.length} capa${S.copies.length > 1 ? 's' : ''}). Aparecerá al pulsar “Aplicar al diseño”.`); T('📄 Copiado a capa nueva');
}

/* ---- abrir, aplicar, cerrar ---- */
function target() { const a = canvas.getActiveObject(); if (a && isImg(a) && !a.placeholder) return a; const l = canvas.getObjects().filter(o => isImg(o) && !o.placeholder && o.visible !== false && !o.temp); return l.length ? l.sort((p, n) => n.getScaledWidth() * n.getScaledHeight() - p.getScaledWidth() * p.getScaledHeight())[0] : null; }
function open(tool) {
  const o = target(); if (!o) return T('Primero pon una foto en el diseño y selecciónala');
  let work; try { const el = o._originalElement || o.getElement(); work = elToCanvas(el, el.naturalWidth || el.width, el.naturalHeight || el.height); ctx2(work).getImageData(0, 0, 1, 1); } catch (e) { return T('No pude leer esa imagen'); }
  canvas.discardActiveObject(); canvas.requestRenderAll();
  S = { obj: o, iw: work.width, ih: work.height, work, mask: mk(work.width, work.height), undo: [], copies: [], tool: 'free', op: 'add', phase: 0, edge: [] };
  win.classList.add('show'); setOp('add'); setTool(typeof tool === 'string' ? tool : 'free'); zoomTo(fitK()); win.focus();
  S.timer = setInterval(() => { if (S && S.edge.length && !S.drag) { S.phase = (S.phase + 2) % 8; paint(); } }, 140);
}
function close() { if (!S) return; clearInterval(S.timer); const o = S.obj; S = null; win.classList.remove('show'); if (canvas.getObjects().includes(o)) canvas.setActiveObject(o); canvas.requestRenderAll(); }
async function apply() {
  if (!S) return; const s = S;
  if (!s.changed && !s.copies.length) { close(); return T('No borraste ni copiaste nada, tu foto sigue igual'); }
  try {
    const o = s.obj;
    if (s.changed) await replaceImageSrc(o, s.work.toDataURL('image/png'), 'keep');
    let n = 0;
    for (const c of s.copies) {
      const im = await fabricImage(c.url), p = fabric.util.transformPoint(new fabric.Point(c.x - (o.cropX || 0) - o.width / 2, c.y - (o.cropY || 0) - o.height / 2), o.calcTransformMatrix());
      im.set({ originX: 'left', originY: 'top', left: p.x, top: p.y, scaleX: o.scaleX, scaleY: o.scaleY, angle: o.angle || 0, flipX: o.flipX, flipY: o.flipY, name: 'Selección ' + (++n) });
      canvas.insertAt(im, canvas.getObjects().indexOf(o) + n);
    }
    canvas.requestRenderAll(); histLabel = 'Lazo'; pushHistory(); renderLayers(); close(); renderProps(); T('✅ Listo. Con Ctrl+Z lo deshaces.');
  } catch (e) { alertErr(e); }
}

/* ---- ratón y teclado ---- */
const pos = e => { const r = over.getBoundingClientRect(); return { x: Math.max(0, Math.min(S.iw, (e.clientX - r.left) / r.width * S.iw)), y: Math.max(0, Math.min(S.ih, (e.clientY - r.top) / r.height * S.ih)) }; };
const isSub = e => S.op === 'sub' || e.altKey;
function closePoly(e) { const pts = S.pts; S.pts = null; S.hover = null; if (pts) fillPoly(pts, S.sub || (e && isSub(e))); paint(); }
over.addEventListener('pointerdown', e => {
  if (!S || S.busy || e.button !== 0 || !e.isPrimary) return; e.preventDefault(); const p = pos(e);
  if (S.tool === 'wand') return wand(p, isSub(e));
  if (S.tool === 'poly') { if (!S.pts) { S.pts = [p]; S.sub = isSub(e); } else if (S.pts.length > 2 && Math.hypot(p.x - S.pts[0].x, p.y - S.pts[0].y) * S.k < 9) return closePoly(e); else S.pts.push(p); return paint(); }
  if (S.tool === 'mag') { if (!S.mag) { magStart(p, isSub(e)); S.mag.press = p; } else if (S.pts.length > 8 && Math.hypot(p.x - S.pts[0].x, p.y - S.pts[0].y) * S.k < 11) return magClose(e); else { magMove(p); magFix(); } over.setPointerCapture(e.pointerId); return paint(); }
  over.setPointerCapture(e.pointerId);
  if (S.tool === 'obj' || S.tool === 'letters') S.drag = { box: true, a: p, b: p, sub: isSub(e) }; else { S.pts = [p]; S.drag = { sub: isSub(e) }; }
});
over.addEventListener('pointermove', e => {
  if (!S || !e.isPrimary) return; const p = pos(e);
  if (S.tool === 'poly') { if (S.pts) { S.hover = p; paint(); } return; }
  if (S.tool === 'mag') { if (S.mag) magMove(p); return; }
  if (!S.drag) return; if (S.drag.box) S.drag.b = p; else { const l = S.pts[S.pts.length - 1]; if (Math.hypot(p.x - l.x, p.y - l.y) * S.k > 2) S.pts.push(p); } paint();
});
over.addEventListener('pointerup', e => {
  if (!e.isPrimary) return;
  if (S && S.mag && S.mag.press) { const a = S.mag.press, p = pos(e); S.mag.press = null; if (S.mag.anc.length > 1 || Math.hypot(p.x - a.x, p.y - a.y) * S.k > 40) return magClose(e); }
  if (!S || !S.drag) return; const d = S.drag; S.drag = null;
  if (d.box) { paint(); if (S.tool === 'letters') lettersBox(d.a, d.b, d.sub); else objectBox(d.a, d.b, d.sub); } else { let pts = S.pts; S.pts = null; if (q('#lzStick').checked && pts.length > 5) { const xs = pts.map(p => p.x), ys = pts.map(p => p.y), sz = Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)); if (sz * S.k > 14) pts = imanLib.ajustar(mapa(), pts, Math.min(radio(), sz / 3)); } fillPoly(pts, d.sub); paint(); }
});
over.addEventListener('dblclick', e => { if (S && S.tool === 'poly' && S.pts) closePoly(e); else if (S && S.mag && S.pts.length > 8) magClose(e); });
stage.addEventListener('wheel', e => { if (!S || !(e.ctrlKey || e.altKey)) return; e.preventDefault(); const r = over.getBoundingClientRect(), u = (e.clientX - r.left) / r.width, v = (e.clientY - r.top) / r.height; zoomTo(S.k * (e.deltaY < 0 ? 1.2 : 1 / 1.2)); const n = over.getBoundingClientRect(); stage.scrollLeft += n.left + u * n.width - e.clientX; stage.scrollTop += n.top + v * n.height - e.clientY; }, { passive: false });
window.addEventListener('keydown', e => {
  if (!S) return; e.stopImmediatePropagation(); const k = e.key.toLowerCase(), c = e.ctrlKey || e.metaKey;
  if (k === 'escape') { e.preventDefault(); if (S.pts) { S.pts = null; S.mag = null; S.drag = null; paint(); } else if (!S.changed && !S.copies.length || confirm('¿Salir sin aplicar los cambios?')) close(); }
  else if (k === 'enter') { e.preventDefault(); if (S.mag) magClose(); else if (S.pts && S.tool === 'poly') closePoly(); }
  else if (k === 'delete' || k === 'backspace') { e.preventDefault(); if (S.mag) magBack(); else if (S.tool === 'poly' && S.pts) { S.pts.pop(); if (!S.pts.length) S.pts = null; paint(); } else erase(false); }
  else if (c && k === 'z') { e.preventDefault(); undo(); }
  else if (c && e.shiftKey && k === 'i') { e.preventDefault(); invert(); }
  else if (!c && k === 'r') stick();
  else if (c && k === 'd') { e.preventDefault(); none(); }
  else if (!c && { t: 'letters', m: 'mag', l: 'free', p: 'poly', o: 'obj', w: 'wand' }[k]) setTool({ t: 'letters', m: 'mag', l: 'free', p: 'poly', o: 'obj', w: 'wand' }[k]);
}, true);
win.querySelectorAll('[data-tool]').forEach(b => b.onclick = () => setTool(b.dataset.tool));
win.querySelectorAll('[data-op]').forEach(b => b.onclick = () => setOp(b.dataset.op));
q('#lzAuto').onclick = subjectAuto; q('#lzInv').onclick = invert; q('#lzNone').onclick = none; q('#lzUndo').onclick = undo;
q('#lzDel').onclick = () => erase(false); q('#lzKeep').onclick = () => erase(true); q('#lzCopy').onclick = copy;
q('#lzZm').onclick = () => zoomTo(S.k / 1.35); q('#lzZp').onclick = () => zoomTo(S.k * 1.35); q('#lzFit').onclick = () => zoomTo(fitK());
q('#lzSnap').onclick = stick; q('#lzLess').onclick = () => grow(-1); q('#lzMore').onclick = () => grow(1);
q('#lzCancel').onclick = close; q('#lzOk').onclick = apply;
btn.onclick = () => open();
const bl = document.getElementById('tCutLet'); if (bl) bl.onclick = () => open('letters');
window.lazoOpen = open;
})();
