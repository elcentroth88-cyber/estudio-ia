/* =========================================================
   Agrandar y achicar fácil: barra − % + ⤢ junto a lo elegido,
   Ctrl/Alt + rueda del ratón, y en imágenes pequeñas se esconden
   las barras de recorte para que queden libres las esquinas.
   ========================================================= */
(function () {
'use strict';
const stage = document.getElementById('stage'); if (!stage || typeof canvas === 'undefined') return;

/* esquinas grandes, fáciles de atinar con el ratón o el dedo */
fabric.Object.prototype.set({ cornerSize: 14, touchCornerSize: 40 });
canvas.getObjects().forEach(o => { o.setCoords(); });

const css = document.createElement('style');
css.textContent = `#sizeBar{position:fixed;z-index:28;display:none;align-items:center;gap:2px;padding:3px;background:#2b2f39;border:1px solid #ffffff2e;border-radius:10px;box-shadow:0 8px 24px #000a;user-select:none;white-space:nowrap}
#sizeBar button{height:30px;min-width:32px;padding:0 8px;border:0;background:transparent;border-radius:7px;font-size:17px;line-height:1}
#sizeBar button:hover{background:#ffffff1c}
#sizeBar span{min-width:46px;text-align:center;font-size:11.5px;color:var(--muted)}
#sizeBar .full{font-size:12px}`;
document.head.appendChild(css);
const bar = document.createElement('div'); bar.id = 'sizeBar';
bar.innerHTML = `<button type="button" data-z="0.8" title="Achicar (Ctrl + rueda)">−</button><span></span><button type="button" data-z="1.25" title="Agrandar (Ctrl + rueda)">＋</button><button type="button" class="full" data-z="fit" title="Hacerlo tan grande como el diseño">⤢ Grande</button>`;
document.body.appendChild(bar);
const lbl = bar.querySelector('span');

const target = () => { const o = canvas.getActiveObject(); return o && !o.lockedLayer && !o.isEditing && !o.temp && o.selectable !== false ? o : null; };
const dims = o => ({ w: o.getScaledWidth(), h: o.getScaledHeight() });
let histT = null;
const later = () => { clearTimeout(histT); histT = setTimeout(() => { histLabel = 'Cambiar tamaño'; pushHistory(); renderProps(); }, 450); };

function resize(o, f) {
  const d = dims(o), big = Math.max(d.w, d.h), max = Math.max(W, H) * 4;
  f = Math.max(12 / Math.max(1, big), Math.min(max / Math.max(1, big), f));
  const c = o.getCenterPoint();
  o.set({ scaleX: o.scaleX * f, scaleY: o.scaleY * f });
  o.setPositionByOrigin(c, 'center', 'center'); o.setCoords(); canvas.requestRenderAll(); later();
}
function fill(o) {
  const b = o.getBoundingRect(true, true);
  resize(o, Math.min(W * 0.92 / b.width, H * 0.92 / b.height));
  o.setPositionByOrigin(new fabric.Point(W / 2, H / 2), 'center', 'center'); o.setCoords(); canvas.requestRenderAll(); place();
}
bar.querySelectorAll('[data-z]').forEach(b => b.onclick = () => { const o = target(); if (!o) return; if (b.dataset.z === 'fit') fill(o); else { resize(o, +b.dataset.z); place(); } });
stage.addEventListener('wheel', e => {
  if (!(e.ctrlKey || e.altKey || e.metaKey)) return; const o = target(); if (!o) return;
  e.preventDefault(); e.stopPropagation(); resize(o, e.deltaY < 0 ? 1.08 : 1 / 1.08); place();
}, { passive: false, capture: true });

let busyDrag = false;
function place() {
  const o = target(), blocked = busyDrag || !o || !!document.querySelector('dialog:modal') || !!document.querySelector('#lzWin.show,#busy.show');
  if (blocked) { bar.style.display = 'none'; return; }
  o.setCoords(); const r = o.getBoundingRect(), cr = canvas.upperCanvasEl.getBoundingClientRect(), sr = stage.getBoundingClientRect();
  lbl.textContent = Math.round(Math.max(o.getScaledWidth() / W, o.getScaledHeight() / H) * 100) + '%';
  bar.style.display = 'flex';
  const bw = bar.offsetWidth, x = cr.left + r.left + r.width / 2 - bw / 2, y = cr.top + r.top + r.height + 16;
  bar.style.left = Math.max(sr.left + 4, Math.min(sr.right - bw - 4, x)) + 'px';
  bar.style.top = Math.max(sr.top + 4, Math.min(sr.bottom - 44, y)) + 'px';
}

/* como Canva: barras de recorte en imágenes grandes; en las chicas solo esquinas, para que no estorben */
const SIDES = ['ml', 'mr', 'mt', 'mb'];
canvas.on('before:render', () => {
  const o = canvas.getActiveObject(); if (!o || !isImg(o)) return;
  const small = !o.__crop && Math.min(o.getScaledWidth(), o.getScaledHeight()) * zoom < 130;
  if (!!o.__smallCtl === small) return;
  o.__smallCtl = small; const v = {}; SIDES.forEach(k => { v[k] = !small; }); o.setControlsVisibility(v);
});

canvas.on('selection:created', place); canvas.on('selection:updated', place); canvas.on('selection:cleared', place);
canvas.on('object:scaling', () => { busyDrag = true; place(); }); canvas.on('object:moving', () => { busyDrag = true; place(); }); canvas.on('object:rotating', () => { busyDrag = true; place(); });
canvas.on('mouse:up', () => { busyDrag = false; place(); });
stage.addEventListener('scroll', place); addEventListener('resize', place);
setInterval(place, 350);
window.sizeBar = { resize, fill };
})();
