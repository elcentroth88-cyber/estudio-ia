/* =========================================================
   Mover como en Photoshop: tocar y arrastrar, sin botones.
   · Las partes transparentes no estorban a lo que está debajo.
   · Las fotos se mueven directamente. Los fondos sólidos requieren Alt.
   · Con varios elegidos, un clic sin arrastrar deja solo ese.
   ========================================================= */
(function () {
'use strict';
if (typeof canvas === 'undefined') return;
canvas.targetFindTolerance = 8;

/* fondo = la capa de hasta abajo (foto opaca o rectángulo) que cubre casi toda la página, aunque esté un poco movida */
const solid = o => {
  if (!isImg(o)) return true;
  const el = o._originalElement || o._element; if (!el) return true; if (o.__solidEl === el) return o.__solid;
  let ok = true;
  try { const c = document.createElement('canvas'); c.width = c.height = 12; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(el, 0, 0, 12, 12); const d = x.getImageData(0, 0, 12, 12).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) n++; ok = n >= 130; } catch (e) {}
  o.__solidEl = el; o.__solid = ok; return ok;
};
const isBg = o => {
  if (!o || o.placeholder || !(isImg(o) || o.type === 'rect')) return false;
  for (const x of canvas._objects) {
    if (x.temp || !x.visible) continue;
    const r = x.getBoundingRect(true, true), w = Math.min(W, r.left + r.width) - Math.max(0, r.left), h = Math.min(H, r.top + r.height) - Math.max(0, r.top);
    if (!(isImg(x) || x.type === 'rect') || x.placeholder || w <= 0 || h <= 0 || w * h < W * H * 0.8 || !solid(x)) return false;
    if (x === o) return true;
  }
  return false;
};
window.esFondo = isBg;

const find = canvas.findTarget;
canvas.findTarget = function (e, skipGroup) {
  const t = find.call(this, e, skipGroup);
  try {
    if (!t || skipGroup || this._currentTransform || t.type === 'activeSelection') return t;
    const a = this._activeObject; if (a && a === t && a.__corner) return t; /* esquina u orilla del elegido */
    if (isText(t)) return t; /* un texto se agarra de cualquier parte de su caja, también entre las letras */
    const p = this.getPointer(e, true);
    if (!this.isTargetTransparent(t, p.x, p.y)) return t;
    /* tocó un hueco: buscar un objeto con algo dibujado justo ahí (sin contar el fondo) */
    for (let i = this._objects.length - 1; i >= 0; i--) {
      const o = this._objects[i];
      if (o === t || isBg(o) || !o.visible || !o.evented || o.temp) continue;
      if (this._checkTarget(p, o, p) && !this.isTargetTransparent(o, p.x, p.y)) return o;
    }
  } catch (err) { console.warn('mover', err); }
  return t;
};

/* Proteger los rectángulos de fondo, incluso bajo una foto. */
let held = null, hint = 0;
const free = () => { if (held) { held.lockMovementX = held.lockMovementY = false; held = null; } };
canvas.on('mouse:down:before', ev => {
  free(); const o = canvas.findTarget(ev.e, false);
  if (o && !isImg(o) && !ev.e.altKey && isBg(o) && !o.lockMovementX && !o.lockMovementY) { held = o; o.lockMovementX = o.lockMovementY = true; }
});
window.addEventListener('blur', free);
let down = null;
canvas.on('mouse:down', ev => { down = { x: ev.e.clientX, y: ev.e.clientY, multi: !!(ev.target && ev.target.type === 'activeSelection') && !ev.e.shiftKey }; });
canvas.on('mouse:up', ev => {
  const was = held; free();
  if (was && down && ev.e && !was.__corner && Math.hypot(ev.e.clientX - down.x, ev.e.clientY - down.y) > 12 && Date.now() - hint > 15000) { hint = Date.now(); toast('Ese es el fondo y se queda fijo. Para moverlo, arrástralo con la tecla Alt. Si querías mover un texto que viene dibujado en la foto, primero hay que separarlo: clic derecho en la foto → «Separar en capas» (usa IA).', 9000); }
  const d = down; down = null;
  if (!d || !d.multi || !ev.e || Math.hypot(ev.e.clientX - d.x, ev.e.clientY - d.y) > 4) return;
  const a = canvas.getActiveObject(); if (!a || a.type !== 'activeSelection' || a.__corner) return;
  const p = canvas.getPointer(ev.e, true), list = a.getObjects();
  canvas.discardActiveObject();
  /* el de arriba que tenga algo dibujado ahí; si todos están huecos, el de arriba */
  const under = canvas._objects.slice().reverse().filter(o => { if (!list.includes(o)) return false; o.setCoords(); return o.containsPoint(p); });
  const pick = under.find(o => !canvas.isTargetTransparent(o, p.x, p.y)) || under[0];
  if (pick) canvas.setActiveObject(pick);
  canvas.requestRenderAll(); renderLayers(); renderProps();
});
})();
