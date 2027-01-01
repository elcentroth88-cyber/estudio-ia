/* =========================================================
   👆 Corregir con el dedo: Corregir zona, Borrador IA, borrador a mano,
   Quitar manchas, Recortar, Varita, Pincel y Pluma.
   · Mientras una de estas herramientas está abierta, una capa invisible cubre
     el lienzo: el dedo solo marca; la foto y la pantalla no se mueven.
   · Dos dedos acercan y mueven la vista sin dejar marcas.
   · Deshacer quita la última marca; si el diseño se vuelve a cargar, la
     herramienta se cierra en vez de quedarse a medias.
   ========================================================= */
(function () {
'use strict';
if (typeof canvas === 'undefined') return;
const q = s => document.querySelector(s), stage = q('#stage');
const tactil = () => document.body.classList.contains('mob') || matchMedia('(pointer:coarse)').matches;
const css = document.createElement('style');
css.textContent = `#dedoCapa{position:fixed;z-index:4;display:none;touch-action:none;cursor:crosshair;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
#dedoCapa.show{display:block}
#zoneHint.show{display:flex;align-items:center;gap:10px;width:max-content;max-width:calc(100% - 20px)}
#zoneHint button{flex:none;padding:4px 12px;border:0;border-radius:14px;background:#fff;color:#b00038;font-weight:700}
body.mob #zoneHint button{min-height:36px}
body.mob #zoneHint,body.mob #eraseHint,body.mob #retBar{position:fixed;top:54px;left:6px;right:6px;width:auto;max-width:none;transform:none;border-radius:14px;justify-content:center;flex-wrap:wrap;z-index:76;font-size:13px}
body.mob #zoneHint{flex-wrap:nowrap;justify-content:space-between;padding:8px 10px 8px 14px}
body.mob #eraseBar{flex-wrap:wrap;white-space:normal;justify-content:center}body.mob #eraseBar #erWhat{flex:1 1 130px;width:auto;min-width:0}
body.mob #stage{margin-top:var(--avisoH,0px)}
body.mob #eraseHint button,body.mob #retBar button{min-height:36px;padding:4px 14px!important}
body.mob #retBar .muted,body.mob #eraseHint .muted{display:none}`;
document.head.appendChild(css);

/* qué herramienta está abierta */
const modo = () => zone ? 'zona' : eraser ? 'borrador' : heal ? 'manchas' : skin ? 'piel' : wand ? 'varita' : cut ? 'recorte' : erase ? 'borrarIA' : drawMode === 'pen' ? 'pluma' : drawMode === 'brush' ? 'pincel' : '';
const dibuja = m => m === 'borrarIA' || m === 'pincel';
const deToque = m => m === 'manchas' || m === 'varita' || m === 'recorte' && cut.mode === 'sam';

const capa = document.createElement('div'); capa.id = 'dedoCapa'; stage.appendChild(capa);
function lugar() {
  const on = !!modo() && tactil(); capa.classList.toggle('show', on); if (!on) { suelta(); return; }
  const r = stage.getBoundingClientRect(); Object.assign(capa.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
}
const BARRAS = ['#zoneHint', '#eraseHint', '#retBar', '#wandBar', '#cutBar', '#drawBar', '#eraseBar'].map(q);
/* en el teléfono el letrero no tapa la foto: el lienzo baja. Si tenías acercado el diseño, así se queda. */
let alto = 0;
function aviso() {
  const b = document.body.classList.contains('mob') && BARRAS.find(x => x.classList.contains('show')), h = b ? b.offsetHeight + 4 : 0; if (h === alto) return;
  const entero = stage.scrollWidth <= stage.clientWidth + 1 && stage.scrollHeight <= stage.clientHeight + 1;
  alto = h; document.body.style.setProperty('--avisoH', h + 'px'); document.body.classList.toggle('dedoOn', !!h);
  if (entero) setTimeout(fit, 60);/* cuando ya se escondió la barra de la foto elegida */
}
const mira = new MutationObserver(() => { aviso(); lugar(); }), mide = new ResizeObserver(aviso);
BARRAS.forEach(b => { mira.observe(b, { attributes: true, attributeFilter: ['class'] }); mide.observe(b); });
new ResizeObserver(lugar).observe(stage); addEventListener('resize', lugar);

/* el mismo aviso que daría el lienzo, pero sin agarrar ningún objeto */
function manda(tipo, e) {
  const f = { isPrimary: true, type: 'mouse' + tipo, clientX: e.clientX, clientY: e.clientY, button: 0, altKey: !!e.altKey, shiftKey: !!e.shiftKey, ctrlKey: !!e.ctrlKey, metaKey: !!e.metaKey, target: canvas.upperCanvasEl, preventDefault() {}, stopPropagation() {} };
  canvas._resetTransformEventData();
  if (dibuja(modo())) canvas[{ down: '_onMouseDownInDrawingMode', move: '_onMouseMoveInDrawingMode', up: '_onMouseUpInDrawingMode' }[tipo]](f);
  else canvas.fire('mouse:' + tipo, { e: f, target: null, pointer: canvas.getPointer(f, true), absolutePointer: canvas.getPointer(f) });
  canvas._resetTransformEventData();
}
/* llegó el segundo dedo: quitar lo que alcanzó a marcar el primero */
function anula() {
  const m = modo();
  if (m === 'zona') { if (zone.rect) canvas.remove(zone.rect); zone.rect = zone.start = null; }
  else if (m === 'borrador') { eraser.down = false; eraserUndo(); }
  else if (m === 'recorte' && cut.drag) { const d = cut.drag; cut.drag = null; if (d.rect) canvas.remove(d.rect); else { cut.matte = cut.hist.pop(); cutDraw(); } }
  else if (m === 'pluma') { pen.drag = false; pen.pts.pop(); penPreview(); }
  else if (dibuja(m)) { canvas._isCurrentlyDrawing = false; const b = canvas.freeDrawingBrush; if (b._reset) b._reset(); canvas.clearContext(canvas.contextTop); }
  canvas.requestRenderAll();
}

const dedos = new Set(); let t = null, ocupado = false;/* ocupado: hubo dos dedos; no se marca hasta soltar todos */
let quita = 0;
function aro(e) { clearTimeout(quita); ringXY = e ? { x: e.clientX, y: e.clientY } : null; ringUpdate(); }
function suelta() { dedos.clear(); t = null; ocupado = false; }
capa.addEventListener('pointerdown', e => {
  if (e.button) return; e.preventDefault();
  if (e.isPrimary) suelta();
  const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur();
  dedos.add(e.pointerId); try { capa.setPointerCapture(e.pointerId); } catch (_) {}
  if (dedos.size > 1) { if (t && t.ya) anula(); t = null; ocupado = true; aro(null); return; }
  t = { id: e.pointerId, e, ya: false }; aro(e);
  if (e.pointerType === 'mouse' && !deToque(modo())) { t.ya = true; manda('down', e); }
});
capa.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse' && !t) { aro(e); if (modo() === 'pluma') manda('move', e); return; }
  if (!t || e.pointerId !== t.id) return; aro(e);
  if (!t.ya) { if (deToque(modo()) || Math.hypot(e.clientX - t.e.clientX, e.clientY - t.e.clientY) < 6) return; t.ya = true; manda('down', t.e); }
  manda('move', e);
});
function fin(e) {
  dedos.delete(e.pointerId);
  if (t && e.pointerId === t.id) {
    const s = t; t = null;
    if (e.type === 'pointercancel') { if (s.ya) anula(); } else { if (!s.ya) manda('down', e); if (modo()) manda('up', e); }
    if (e.pointerType !== 'mouse') quita = setTimeout(() => aro(null), 500);
  }
  if (!dedos.size) ocupado = false;
}
capa.addEventListener('pointerup', fin); capa.addEventListener('pointercancel', fin);
capa.addEventListener('touchmove', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
capa.addEventListener('contextmenu', e => { e.preventDefault(); e.stopPropagation(); });

/* lo que llega al diseño con la herramienta abierta tampoco se deja agarrar */
canvas.on('object:added', e => { const o = e.target; if (!o || o.temp || restoring || !modo() || dibuja(modo()) || '_prevEv' in o) return; o._prevEv = o.evented; o.evented = false; });

/* el diseño se volvió a cargar (deshacer, otra página): las fotos ya son otras, así que la herramienta se cierra */
canvas.on('canvas:cleared', () => {
  const m = modo(); if (!m) return; suelta();
  if (erase || drawMode === 'brush') canvas.isDrawingMode = false;
  zone = eraser = heal = skin = wand = cut = erase = pen = drawMode = null;
  canvas.selection = true; canvas.defaultCursor = 'default';
  BARRAS.forEach(b => b.classList.remove('show'));
  if (q('#dlgZone').open) q('#dlgZone').close(); aro(null);
});

/* Deshacer con la herramienta abierta: primero la última marca */
const antes = undo;
undo = function () {
  if (zone) return endZone();
  if (erase) return erase.paths.length ? q('#erUndo').click() : eraseEnd();
  if (cut) return cut.hist.length ? q('#cutUndo').click() : cutEnd();
  if (wand) return wandEnd();
  if (pen && pen.pts.length) { pen.pts.pop(); pen.drag = false; return penPreview(); }
  return antes();
};
q('#bUndo').onclick = () => undo();

/* una herramienta a la vez. Devuelve true si hay un retoque sin guardar */
window.unaHerramienta = () => {
  if (heal || skin) { toast('Primero termina el retoque que tienes abierto: toca Listo, Aplicar o Cancelar.'); return true; }
  if (eraser) endEraser(); if (wand) wandEnd(); if (cut) cutEnd(); if (drawMode) drawStop(); if (erase) eraseEnd();
  return false;
};

/* letreros para el teléfono */
q('#zoneStop').onclick = () => endZone();
window.dedoTexto = () => { q('#zoneTxt').textContent = tactil() ? 'Arrastra el dedo sobre lo que quieres corregir. Con dos dedos acercas.' : 'Arrastra un rectángulo sobre el error · Esc para cancelar'; };
})();
