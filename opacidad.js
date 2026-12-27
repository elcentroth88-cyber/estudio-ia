/* =========================================================
   Opacidad a la vista: botón en la barra del elemento elegido (celular) y control
   arriba del panel de Propiedades (ui2.js). Con varios elegidos, cambia todos a la vez.
   ========================================================= */
(function () {
'use strict';
const sel = document.getElementById('mobSel'); if (!sel || typeof canvas === 'undefined') return;
const body = document.body;
const elegidos = () => canvas.getActiveObjects().filter(o => !o.lockedLayer && !o.temp);
const valor = o => Math.round((o.opacity == null ? 1 : o.opacity) * 100);

const bar = document.createElement('div'); bar.id = 'opBar'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Opacidad');
bar.innerHTML = '<b>Opacidad</b><input type="range" min="0" max="100" aria-label="Opacidad"><output></output><button type="button" aria-label="Cerrar opacidad">✕</button>';
body.append(bar);
const [, rango, dice, x] = bar.children;

const btn = document.createElement('button'); btn.type = 'button'; btn.title = 'Opacidad'; btn.dataset.action = 'opac'; btn.setAttribute('aria-expanded', 'false');
btn.innerHTML = '<svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="3"/><path stroke="none" fill="currentColor" d="M3 3h6v6H3zM9 9h6v6H9zM15 3h6v6h-6zM3 15h6v6H3zM15 15h6v6h-6z"/></svg><span>Opacidad</span>';
sel.querySelector('[data-ms=edit]').after(btn);

const abierta = () => body.classList.contains('opOn');
function pinta() { const l = elegidos(); if (!l.length) return; rango.value = valor(l[0]); dice.textContent = rango.value + '%'; }
function cerrar() { body.classList.remove('opOn'); btn.classList.remove('chosen'); btn.setAttribute('aria-expanded', 'false'); }
function abrir() {
  if (abierta()) return cerrar();
  if (!elegidos().length) return toast('🔒 Capa bloqueada. Desbloquéala para cambiar su opacidad.');
  body.classList.remove('phoneSize', 'phoneZoom'); body.classList.add('opOn'); btn.classList.add('chosen'); btn.setAttribute('aria-expanded', 'true'); pinta();
  const r = document.getElementById('stage').getBoundingClientRect(); bar.style.left = isMob() ? '' : r.left + r.width / 2 + 'px'; /* en la PC, centrada sobre el diseño */
}
btn.onclick = abrir; x.onclick = cerrar;
rango.oninput = () => { for (const o of elegidos()) { o.set('opacity', rango.value / 100); o.dirty = true; } dice.textContent = rango.value + '%'; canvas.requestRenderAll(); };
rango.onchange = () => { histLabel = 'Opacidad'; pushHistory(); renderProps(); }; /* un solo paso de Deshacer por cada ajuste */

for (const e of ['selection:created', 'selection:updated']) canvas.on(e, () => { if (abierta()) elegidos().length ? pinta() : cerrar(); });
canvas.on('selection:cleared', cerrar); canvas.on('text:editing:entered', cerrar);
document.getElementById('stage').addEventListener('pointerdown', cerrar);
/* Tamaño, Zoom o un panel abierto ocupan el mismo lugar */
new MutationObserver(() => { if (abierta() && (body.classList.contains('phoneSize') || body.classList.contains('phoneZoom') || body.classList.contains('txOn') || (isMob() && !sel.classList.contains('show')))) cerrar(); })
  .observe(body, { attributes: true, attributeFilter: ['class'] });
new MutationObserver(() => { if (abierta() && isMob() && !sel.classList.contains('show')) cerrar(); }).observe(sel, { attributes: true, attributeFilter: ['class'] });
window.mrOpacidad = { abrir, cerrar };
})();
