/* =========================================================
   🔒 Bloquear capas.
   · Una capa bloqueada no se mueve, no se estira ni se borra.
   · En el teléfono, pasar el dedo sobre una capa bloqueada ya no elige todo lo demás.
     Para elegir varias: dejar el dedo quieto un momento y luego arrastrar.
   · Con varias elegidas no hay manijas a los lados: solo se agrandan parejas.
   · «Quitar estirado» arregla lo que ya había quedado deforme.
   ========================================================= */
(function () {
'use strict';
if (typeof canvas === 'undefined') return;
const mob = () => document.body.classList.contains('mob');

window.bloquear = (list, on) => {
  list.forEach(o => { o.lockedLayer = on; o.selectable = o.evented = !on; });
  if (on && canvas.getActiveObjects().some(o => list.includes(o))) canvas.discardActiveObject();
  histLabel = on ? 'Bloquear' : 'Desbloquear';
};
/* avisa y devuelve true si algo de lo elegido está bloqueado */
window.estaBloqueada = () => {
  if (!canvas.getActiveObjects().some(o => o.lockedLayer)) return false;
  toast('🔒 Esta capa está bloqueada. Toca su candado en Capas para desbloquearla.'); return true;
};

/* elegida desde la lista de capas, una capa bloqueada no muestra manijas ni se puede jalar */
const P = fabric.Object.prototype, busca = P._findTargetCorner, pinta = P.drawControls;
P._findTargetCorner = function () { if (this.lockedLayer) { this.__corner = 0; return false; } return busca.apply(this, arguments); };
P.drawControls = function () { return this.lockedLayer ? this : pinta.apply(this, arguments); };

/* varias elegidas: estirar de un solo lado deformaba letras e íconos */
const S = fabric.ActiveSelection.prototype, c = { ...P.controls };
for (const k of ['ml', 'mr', 'mt', 'mb']) delete c[k];
S.controls = c;

/* arreglar lo que ya quedó estirado o volteado */
const conLetra = o => o.text != null || !!(o._objects && o._objects.some(conLetra));
window.volteada = o => !!o && !o.lockedLayer && o.type !== 'activeSelection' && !!(o.flipX || o.flipY) && conLetra(o);
window.estirada = o => !!o && !o.lockedLayer && (isText(o) || o.type === 'group') && Math.abs(Math.abs(o.scaleX / o.scaleY) - 1) > .03;
window.quitarEstirado = o => {
  if (volteada(o)) o.set({ flipX: false, flipY: false });
  const p = o.getCenterPoint(), s = Math.sqrt(Math.abs(o.scaleX * o.scaleY));
  o.set({ scaleX: s * Math.sign(o.scaleX), scaleY: s * Math.sign(o.scaleY), dirty: true }); o.setPositionByOrigin(p, 'center', 'center'); o.setCoords();
  canvas.requestRenderAll(); histLabel = 'Quitar estirado'; pushHistory(); renderLayers(); renderProps();
};

/* dedo sobre un lugar vacío o una capa bloqueada */
let espera = null;
const suelta = () => { if (espera) { clearTimeout(espera.t); espera = null; } };
canvas.on('mouse:down', ev => {
  suelta(); const e = ev.e, g = canvas._groupSelector;
  if (!mob() || !e.touches || !g) return;
  canvas._groupSelector = null; if (e.touches.length > 1) return;
  const p = e.touches[0];
  espera = { x: p.clientX, y: p.clientY, t: setTimeout(() => { espera = null; canvas._groupSelector = g; if (navigator.vibrate) navigator.vibrate(12); toast('Arrastra para elegir varias capas', 2000); }, 450) };
});
canvas.on('mouse:move', ev => {
  const p = espera && ev.e.touches && ev.e.touches[0]; if (!p) return;
  if (ev.e.touches.length > 1 || Math.hypot(p.clientX - espera.x, p.clientY - espera.y) > 8) suelta();
});
canvas.on('mouse:up', suelta);
document.getElementById('stage').addEventListener('touchstart', e => { if (e.touches.length > 1) { suelta(); if (canvas._groupSelector) { canvas._groupSelector = null; canvas.requestRenderAll(); } } }, { passive: true, capture: true });
})();
