/* =========================================================
   Mover como en Photoshop: tocar y arrastrar, sin botones.
   · Las partes transparentes no estorban a lo que está debajo.
   · El fondo no se mueve sin querer: primero un clic para elegirlo.
   · Con varios elegidos, un clic sin arrastrar deja solo ese.
   ========================================================= */
(function () {
'use strict';
if (typeof canvas === 'undefined') return;
canvas.targetFindTolerance = 8;

const isBg = o => { if (!o || !isImg(o) || o.placeholder) return false; if (canvas._objects.find(x => !x.temp && x.visible) !== o) return false; /* solo la capa de hasta abajo puede ser fondo */
  const r = o.getBoundingRect(true, true); return r.left <= W * 0.03 && r.top <= H * 0.03 && r.left + r.width >= W * 0.97 && r.top + r.height >= H * 0.97; };

const find = canvas.findTarget;
canvas.findTarget = function (e, skipGroup) {
  const t = find.call(this, e, skipGroup);
  try {
    if (!t || skipGroup || this._currentTransform || t.type === 'activeSelection') return t;
    const a = this._activeObject; if (a && a === t && a.__corner) return t; /* esquina u orilla del elegido */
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

/* fondo: arrastrarlo solo cuando ya está elegido */
let held = null;
canvas.on('mouse:down:before', ev => {
  const o = canvas.findTarget(ev.e, false);
  if (o && o !== canvas.getActiveObject() && isBg(o) && !o.lockMovementX && !o.lockMovementY) { held = o; o.lockMovementX = o.lockMovementY = true; }
});
let down = null;
canvas.on('mouse:down', ev => { down = { x: ev.e.clientX, y: ev.e.clientY, multi: !!(ev.target && ev.target.type === 'activeSelection') && !ev.e.shiftKey }; });
canvas.on('mouse:up', ev => {
  if (held) { held.lockMovementX = held.lockMovementY = false; held = null; }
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
