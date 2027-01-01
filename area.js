/* =========================================================
   Marcar área en la barra de IA: se marca una o varias zonas
   (rectángulo, lazo o pincel), se escribe el cambio y la IA
   solo modifica esa parte. Lo de afuera se conserva igual.
   ========================================================= */
(function () {
'use strict';
if (typeof canvas === 'undefined') return;
const q = s => document.querySelector(s), bar = q('#aiBar'); if (!bar) return;
const css = document.createElement('style');
css.textContent = `#arBtn{font-size:11.5px;padding:4px 11px;border-radius:999px;border:1px solid #ff3d7f;background:#ff3d7f22;color:#fff;font-weight:700;white-space:nowrap}
#arBtn.on{background:#ff0050}
#arRow{display:none;gap:5px;align-items:center;flex-wrap:wrap;font-size:11.5px}#arRow.show{display:flex}
#arRow button{font-size:11.5px;padding:4px 9px;border-radius:8px}#arRow button.on{background:#ff0050;border-color:#ff0050;color:#fff}
#arRow .st{flex:1;min-width:110px;color:var(--muted)}#aiBar.ar #aibIn{order:-1;flex:1 1 100%}#aiBar.ar #aibChips,#aiBar.ar #arBtn{display:none}#arRow input{width:80px}
#arOv{position:absolute;left:0;top:0;width:100%;height:100%;z-index:4;cursor:crosshair;touch-action:none}
#arGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px}#arGrid img{width:100%;border-radius:8px;border:2px solid var(--line);cursor:pointer;display:block}#arGrid img:hover{border-color:#ff3d7f}`;
document.head.appendChild(css);

const btn = document.createElement('button'); btn.id = 'arBtn'; btn.textContent = '⬚ Marcar área'; btn.title = 'Marca la parte que quieres cambiar con IA; lo demás se queda igual';
q('#aibChips').before(btn);
const row = document.createElement('div'); row.id = 'arRow';
row.innerHTML = `<button data-m="r" title="Arrastra un rectángulo">▭ Rectángulo</button><button data-m="l" title="Rodea la zona a mano">➰ Lazo</button><button data-m="b" title="Pinta la zona">🖌 Pincel</button><input type="range" id="arSize" min="15" max="250" value="80" title="Tamaño del pincel"><button data-x="iman" title="Al soltar el lazo, el trazo se pega a la orilla de lo que rodeaste">🧲 Pegar a la orilla</button><span class="st"></span><button data-x="undo" title="Quitar la última marca (Ctrl+Z)">↶</button><button data-x="clear">Limpiar</button><button data-x="exit" title="Salir (Esc)">✕ Salir</button>`;
bar.prepend(row);
const dlg = document.createElement('dialog'); dlg.id = 'dlgArea'; dlg.style.width = 'min(860px,94vw)';
dlg.innerHTML = '<div class="dh"><h2>Elige cómo queda el área</h2><button data-close>✕</button></div><div class="db"><p class="muted" style="margin-top:0">Haz clic en la que más te guste. Todas quedan guardadas en el historial de IA.</p><div id="arGrid"></div></div>';
document.body.appendChild(dlg); dlg.querySelector('[data-close]').onclick = () => dlg.close();

let S = null, mode = store.get('areaModo', 'r'), pega = store.get('areaIman', true);
const T = (m, t) => toast(m, t);

/* ---- dibujo de las marcas (en medidas del diseño) ---- */
function trace(x, s) {
  x.beginPath();
  if (s.t === 'r') { x.rect(s.x, s.y, s.w, s.h); return; }
  s.p.forEach((p, i) => i ? x.lineTo(p.x, p.y) : x.moveTo(p.x, p.y));
  if (s.t === 'l') x.closePath(); else if (s.p.length === 1) x.lineTo(s.p[0].x + .1, s.p[0].y);
}
function fillShape(x, s, grow) {
  x.lineJoin = x.lineCap = 'round'; trace(x, s);
  if (s.t === 'b') { x.lineWidth = s.s + grow * 2; x.stroke(); return; }
  x.fill(); if (grow > 0) { x.lineWidth = grow * 2; x.stroke(); }
}
function paint() {
  if (!S) return; const o = S.ov, r = window.devicePixelRatio || 1, w = Math.max(1, Math.round(o.clientWidth * r)), h = Math.max(1, Math.round(o.clientHeight * r));
  if (o.width !== w || o.height !== h) { o.width = w; o.height = h; }
  const x = o.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h);
  const all = S.cur ? S.shapes.concat(S.cur) : S.shapes; if (!all.length) return;
  const k = w / W, c = document.createElement('canvas'); c.width = w; c.height = h; const y = c.getContext('2d'); y.scale(k, k); y.fillStyle = y.strokeStyle = '#ff0050'; all.forEach(s => fillShape(y, s, 0));
  x.globalAlpha = .34; x.drawImage(c, 0, 0); x.globalAlpha = 1; x.scale(k, k); x.lineJoin = 'round';
  all.forEach(s => { if (s.t === 'b') return; trace(x, s); x.lineWidth = 2.5 * r / k; x.setLineDash([9 * r / k, 6 * r / k]); x.strokeStyle = '#fff'; x.stroke(); });
}
function bbox(L) {
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9; const add = (x, y, m) => { a = Math.min(a, x - m); b = Math.min(b, y - m); c = Math.max(c, x + m); d = Math.max(d, y + m); };
  (L || S.shapes).forEach(s => { if (s.t === 'r') { add(s.x, s.y, 0); add(s.x + s.w, s.y + s.h, 0); } else s.p.forEach(p => add(p.x, p.y, s.t === 'b' ? s.s / 2 : 0)); });
  a = Math.max(0, a); b = Math.max(0, b); c = Math.min(W, c); d = Math.min(H, d); return { x: a, y: b, w: c - a, h: d - b };
}
/* la imagen que está debajo de lo marcado */
function target(L) {
  const b = bbox(L), A = b.w * b.h; if (b.w < 4 || b.h < 4) return null;
  const l = canvas.getObjects().filter(o => isImg(o) && o.visible !== false && !o.temp).map(o => { const r = o.getBoundingRect(true, true); return { o, v: Math.max(0, Math.min(b.x + b.w, r.left + r.width) - Math.max(b.x, r.left)) * Math.max(0, Math.min(b.y + b.h, r.top + r.height) - Math.max(b.y, r.top)) / A }; }).filter(x => x.v > 0);
  if (!l.length) return null;
  const p = l.find(x => x.o === (L ? null : S.pref)); if (p && p.v >= .5) return p.o;
  const top = l.slice().reverse().find(x => x.v >= .6); return (top || l.sort((m, n) => n.v - m.v)[0]).o;
}

/* ---- entrar, salir y botones ---- */
function start() {
  if (S) return stop();
  if (!canvas.getObjects().some(o => isImg(o) && o.visible !== false)) return T('Primero agrega o genera una imagen; el área se marca sobre ella');
  const a = canvas.getActiveObject(), pref = isImg(a) ? a : chatTargetObj();
  canvas.discardActiveObject(); canvas.requestRenderAll();
  const ov = document.createElement('canvas'); ov.id = 'arOv'; canvas.wrapperEl.appendChild(ov);
  S = { ov, shapes: [], cur: null, pref, W, H }; S.ro = new ResizeObserver(paint); S.ro.observe(ov);
  ov.addEventListener('pointerdown', down); ov.addEventListener('pointermove', move); ov.addEventListener('pointerup', up); ov.addEventListener('pointercancel', () => { if (S) { S.cur = null; paint(); } });
  const z = zoom; aibUpd(); fit(); if (z > zoom * 1.15) setZoom(z); T('Marca sobre el diseño la parte que quieres cambiar', 3500);
}
function stop() { if (!S) return; S.ro.disconnect(); S.ov.remove(); S = null; aibUpd(); }
function ui() {
  btn.classList.toggle('on', !!S); bar.classList.toggle('ar', !!S); btn.textContent = S ? '⬚ Marcando área' : '⬚ Marcar área'; row.classList.toggle('show', !!S); if (!S) return;
  row.querySelectorAll('[data-m]').forEach(b => b.classList.toggle('on', b.dataset.m === mode)); q('#arSize').style.display = mode === 'b' ? '' : 'none'; const im = row.querySelector('[data-x=iman]'); im.style.display = mode === 'l' ? '' : 'none'; im.classList.toggle('on', pega);
  const n = S.shapes.length; row.querySelector('.st').textContent = n ? (n === 1 ? '1 zona marcada' : n + ' zonas marcadas') + ' · escribe el cambio y pulsa ➤' : 'Marca la zona en el diseño';
  if (!aib.busy) { q('#aibCtx').textContent = '⬚ IA · área'; q('#aibIn').placeholder = '¿Qué cambio en lo marcado? Ej: "pon esta fachada" y adjunta la foto con 📎'; }
  ['aibN', 'aibQ', 'aibFileL', 'aibStyleL'].forEach(i => { q('#' + i).style.display = ''; });
}
btn.onclick = start;
row.onclick = e => {
  const b = e.target.closest('button'); if (!b || !S) return;
  if (b.dataset.m) { mode = b.dataset.m; store.set('areaModo', mode); }
  else if (b.dataset.x === 'iman') { pega = !pega; store.set('areaIman', pega); }
  else if (b.dataset.x === 'undo') S.shapes.pop(); else if (b.dataset.x === 'clear') S.shapes = []; else return stop();
  paint(); ui();
};
const pt = e => { const r = S.ov.getBoundingClientRect(); return { x: Math.max(0, Math.min(W, (e.clientX - r.left) / r.width * W)), y: Math.max(0, Math.min(H, (e.clientY - r.top) / r.height * H)) }; };
function down(e) { if (e.button || aib.busy) return; if (!e.isPrimary) { S.cur = null; paint(); return; } e.preventDefault(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); try { S.ov.setPointerCapture(e.pointerId); } catch (_) {} const p = pt(e); S.p0 = p; S.cur = mode === 'r' ? { t: 'r', x: p.x, y: p.y, w: 0, h: 0 } : mode === 'l' ? { t: 'l', p: [p] } : { t: 'b', p: [p], s: +q('#arSize').value * W / 1080 }; paint(); }
function move(e) { if (!S || !S.cur || !e.isPrimary) return; const p = pt(e), c = S.cur; if (c.t === 'r') { c.x = Math.min(p.x, S.p0.x); c.y = Math.min(p.y, S.p0.y); c.w = Math.abs(p.x - S.p0.x); c.h = Math.abs(p.y - S.p0.y); } else c.p.push(p); paint(); }
function up() {
  if (!S || !S.cur) return; const c = S.cur, m = W * .012; S.cur = null; let ok = true;
  if (c.t === 'r') ok = c.w > m && c.h > m; else if (c.t === 'l') { const X = c.p.map(p => p.x), Y = c.p.map(p => p.y); ok = c.p.length > 4 && Math.max(...X) - Math.min(...X) > m && Math.max(...Y) - Math.min(...Y) > m; }
  if (ok && c.t === 'l' && pega) { try { if (!S.map) S.map = imanLib.mapa(canvas.toCanvasElement(Math.min(1400, Math.max(W, H)) / Math.max(canvas.getWidth(), canvas.getHeight()))); const f = S.map.iw / W, X = c.p.map(p => p.x), Y = c.p.map(p => p.y), z = Math.min(Math.max(...X) - Math.min(...X), Math.max(...Y) - Math.min(...Y)); c.p = imanLib.ajustar(S.map, c.p.map(p => ({ x: p.x * f, y: p.y * f })), Math.min(28 * Math.max(W, H) / 1400, z / 3) * f).map(p => ({ x: p.x / f, y: p.y / f })); c.ex = true; } catch (e) { console.warn(e); } }
  if (ok) { S.shapes.push(c); q('#aibIn').focus(); } paint(); ui();
}
document.addEventListener('keydown', e => {
  if (!S || document.querySelector('dialog:modal')) return; const tg = (e.target || {}).tagName, typing = tg === 'INPUT' && e.target.type !== 'range' || tg === 'TEXTAREA';
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (S.cur) { S.cur = null; paint(); } else stop(); }
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && S.shapes.length && !(typing && e.target.value)) { e.preventDefault(); e.stopPropagation(); S.shapes.pop(); paint(); ui(); }
}, true);

/* ---- recorte que se manda a la IA: la zona con algo de contexto, para que salga con más detalle ---- */
function cropFor(b, iw, ih, fixed) {
  const pad = Math.max(b.w, b.h) * .3, x0 = Math.max(0, b.x - pad), y0 = Math.max(0, b.y - pad), w = Math.min(iw, b.x + b.w + pad) - x0, h = Math.min(ih, b.y + b.h + pad) - y0;
  let best = null;
  (fixed ? [1, 1.5, 2 / 3] : [1, 1.5, 2 / 3, .8, 1.25, .75, 4 / 3, 16 / 9, 9 / 16]).forEach(r => { let cw = Math.max(w, h * r, Math.min(iw, ih) * .35), ch = cw / r; if (ch < h) { ch = h; cw = ch * r; } if (cw <= iw + .5 && ch <= ih + .5 && (!best || cw * ch < best.w * best.h)) best = { w: Math.min(iw, cw), h: Math.min(ih, ch) }; });
  if (!best || best.w * best.h > iw * ih * .75) return { x: 0, y: 0, w: iw, h: ih };
  const W1 = Math.round(best.w), H1 = Math.round(best.h);
  return { x: Math.round(Math.max(0, Math.min(iw - W1, x0 + w / 2 - W1 / 2))), y: Math.round(Math.max(0, Math.min(ih - H1, y0 + h / 2 - H1 / 2))), w: W1, h: H1 };
}
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/* motor: cambia solo las zonas (shapes) de una imagen; lo de afuera y lo protegido (protect) queda idéntico */
async function edit(o) {
  const { img, shapes, txt, n = 1, qual } = o, pics = o.pics || [], sty = o.sty || [], protect = o.protect || [];
  const model = settings.model, el = o.el || img._originalElement || img.getElement(), iw = el.naturalWidth || el.width, ih = el.naturalHeight || el.height, m = fabric.util.invertTransform(img.calcTransformMatrix()), k = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])) || 1;
  const exact = shapes.every(s => s.t === 'l' && s.ex), mask = (grow, L) => { const c = mk(iw, ih), x = c.getContext('2d'); x.setTransform(m[0], m[1], m[2], m[3], m[4] + img.width / 2 + (img.cropX || 0), m[5] + img.height / 2 + (img.cropY || 0)); x.fillStyle = x.strokeStyle = '#fff'; (L || shapes).forEach(s => fillShape(x, s, grow / k)); return c; };
  const base = mask(0), pro = protect.length ? mask(1.5, protect) : null, sinPro = x => { if (pro) { x.save(); x.filter = 'none'; x.globalCompositeOperation = 'destination-out'; x.drawImage(pro, 0, 0); x.restore(); } };
  sinPro(base.getContext('2d')); const d = base.getContext('2d').getImageData(0, 0, iw, ih).data; let a = iw, b = ih, c = -1, e = -1;
  for (let y = 0; y < ih; y++) for (let x = 0; x < iw; x++) if (d[(y * iw + x) * 4 + 3] > 100) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > e) e = y; }
  if (c - a < 4 || e - b < 4) throw new Error('Lo marcado no cae sobre la imagen.');
  let txt2 = txt; const cr = cropFor({ x: a, y: b, w: c - a, h: e - b }, iw, ih, !isG2(model)), src = mk(cr.w, cr.h); src.getContext('2d').drawImage(el, -cr.x, -cr.y, iw, ih);
  const hole = mk(cr.w, cr.h), hx = hole.getContext('2d'); hx.fillStyle = '#000'; hx.fillRect(0, 0, cr.w, cr.h); hx.globalCompositeOperation = 'destination-out'; hx.drawImage(base, -cr.x, -cr.y);
  const images = [await canvasToBlob(src)]; for (const r of pics.concat(sty)) images.push(dataURLtoBlob(r.url));
  if (pro) txt2 += '. Los objetos que quedan fuera de la máscara dentro de la zona (comida, logotipos, personas, textos) se conservan en su lugar: no los repitas ni los muevas';
  let p = `La primera imagen es parte de un diseño publicitario. Cambia SOLAMENTE la zona marcada por la máscara. Instrucción: ${txt2}. Llena toda la zona marcada y haz que la unión con lo de alrededor no se note: misma perspectiva, luz y estilo. Todo lo que está fuera de la zona debe quedar exactamente igual, en el mismo lugar y tamaño. Si hay texto, escríbelo con ortografía perfecta en español. No dejes marcas, bordes ni recuadros de la selección.`;
  if (pics.length) p += ` ${pics.length > 1 ? 'Las ' + pics.length + ' fotos reales' : 'La foto real'} para esa zona ${pics.length > 1 ? 'van adjuntas' : 'va adjunta'} ${sty.length ? 'antes de las de estilo' : 'al final'}: respeta fielmente su contenido, sus letreros y sus colores, sin inventar otra.`;
  if (sty.length) p += ` ${sty.length > 1 ? `Las últimas ${sty.length} imágenes son solo ejemplos` : 'La última imagen es solo un ejemplo'} de estilo: no copies su contenido.`;
  const one = async () => {
    const res = await loadImg(await aiEdit({ prompt: p, model, images, mask: await canvasToBlob(hole), size: apiSize(model, cr.w, cr.h, qual), quality: qual }));
    const out = elToCanvas(el, iw, ih), pad = exact ? 1.2 : Math.max(2, Math.min(iw, ih) * .004), soft = mk(iw, ih), sx = soft.getContext('2d'); sx.filter = `blur(${pad}px)`; sx.drawImage(mask(exact ? .5 : o.justo ? 0 : pad), 0, 0); sinPro(sx);
    const t = mk(iw, ih), tx = t.getContext('2d'); tx.imageSmoothingQuality = 'high'; tx.drawImage(res, cr.x, cr.y, cr.w, cr.h); tx.globalCompositeOperation = 'destination-in'; tx.drawImage(soft, 0, 0);
    const g = mk(24, 24), gx = g.getContext('2d'); gx.drawImage(el, 0, 0, 24, 24); const gd = gx.getImageData(0, 0, 24, 24).data; let hol = 0; for (let i = 3; i < gd.length; i += 4) if (gd[i] < 40) hol++;
    const ox = out.getContext('2d'); if (hol > 12) ox.globalCompositeOperation = 'source-atop'; ox.drawImage(t, 0, 0); return out.toDataURL('image/png');
  };
  const rs = await Promise.allSettled(Array.from({ length: n }, one)), ok = rs.filter(r => r.status === 'fulfilled').map(r => r.value); if (!ok.length) throw rs[0].reason;
  return o.full ? { ok } : ok;
}

async function send(over) {
  if (aib.busy || chat.busy) return T('Espera, la IA está trabajando…');
  if (!S.shapes.length) return T('Primero marca en el diseño la zona que quieres cambiar');
  const refs = aib.refs.slice(), pics = refs.filter(r => !r.style), sty = refs.filter(r => r.style);
  let txt = (over || q('#aibIn').value).trim(); if (/^Reemplaza la foto principal/.test(txt)) txt = 'Reemplaza lo que hay en la zona por la foto adjunta';
  if (!txt && pics.length) txt = 'Reemplaza lo que hay en la zona por la foto adjunta';
  if (!txt) { q('#aibIn').focus(); return T('Escribe qué quieres cambiar en lo marcado'); }
  if (S.W !== W || S.H !== H) { stop(); return T('Cambió el tamaño del diseño. Marca el área otra vez'); }
  const img = target(); if (!img) return T('Lo marcado no cae sobre ninguna imagen'); if (needKey()) return;
  const shapes = S.shapes.slice(), n = +q('#aibN').value || 1, qual = q('#aibQ').value;
  if (!mrCuantas.permiso(n, qual, img.width, img.height, 1 + refs.length)) return;
  aibState(true, n > 1 ? `⏳ ${n} propuestas del área…` : '⏳ Cambiando el área…'); busy(`Cambiando solo el área marcada${n > 1 ? ` (${n} propuestas)` : ''}… (30 s a 2 min)`);
  try {
    const { ok } = await edit({ img, shapes, txt, pics, sty, n, qual, full: true });
    ok.forEach(u => histAdd(u, { label: 'Área con IA', prompt: txt }));
    if (busyCancelled) { const x = new Error('Operación cancelada.'); x.aborted = true; throw x; }
    if (!canvas.getObjects().includes(img)) throw new Error('La imagen ya no está en el diseño. El resultado quedó guardado en el historial de IA.');
    const use = async u => { histLabel = 'Área con IA'; await replaceImageSrc(img, u, 'keep'); T('Área cambiada ✅ Si no te gusta, Ctrl+Z la regresa', 6000); };
    busy(); stop(); aib.refs = aib.refs.filter(r => !refs.includes(r)); aibRefs(); q('#aibIn').value = '';
    if (ok.length === 1) await use(ok[0]);
    else { const g = q('#arGrid'); g.innerHTML = ''; ok.forEach(u => { const i = new Image(); i.src = u; i.onclick = () => { dlg.close(); use(u).catch(alertErr); }; g.appendChild(i); }); dlg.showModal(); }
    if (ok.length < n) T(`${n - ok.length} propuesta(s) fallaron; te muestro las que salieron`, 6000);
  } catch (x) { alertErr(x); } finally { aibState(false); }
}
q('#pgList') && q('#pgList').addEventListener('click', stop, true);
window.areaIA = { start, stop, send, ui, on: () => !!S, _s: () => S, _crop: cropFor, edit, target };
aibUpd();
})();
