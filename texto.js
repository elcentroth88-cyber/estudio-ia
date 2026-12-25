/* =========================================================
   🔤 Formato del texto, a la mano.
   · Panel chico abajo: alinear, interlineado, espacio entre letras, anclar y posición, con el diseño a la vista.
   · En el celular, al escribir sale una barra justo encima del teclado.
   ========================================================= */
(function () {
'use strict';
if (typeof canvas === 'undefined') return;
const body = document.body, vv = window.visualViewport, mob = () => body.classList.contains('mob');
const svg = d => '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"/></svg>';
const IC = {
  left: 'M4 6h16M4 10h10M4 14h16M4 18h10', center: 'M4 6h16M7 10h10M4 14h16M7 18h10', right: 'M4 6h16M10 10h10M4 14h16M10 18h10',
  esp: 'M8 4h8M12 4v9M4 18h16M7 15l-3 3 3 3M17 15l3 3-3 3', lista: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01', ok: 'M5 12l5 5L20 6',
  top: 'M5 5h14M12 5v14M8 15l4 4 4-4', mid: 'M5 12h14M12 3v18M9 6l3-3 3 3M9 18l3 3 3-3', bottom: 'M5 19h14M12 19V5M8 9l4-4 4 4'
};
const bt = (k, label, html, cls) => '<button type="button" data-tx="' + k + '" title="' + label + '" aria-label="' + label + '"' + (cls ? ' class="' + cls + '"' : '') + '>' + html + '</button>';
const alinear = texto => [['left', 'Izquierda'], ['center', 'Centro'], ['right', 'Derecha']].map(([k, l]) => bt(k, l, svg(IC[k]) + (texto ? '<span>' + l + '</span>' : ''))).join('');
const LETRA = bt('mayus', 'Mayúsculas', 'aA') + bt('bold', 'Negrita', '<b>N</b>') + bt('italic', 'Cursiva', '<i>C</i>') + bt('underline', 'Subrayado', '<u>S</u>') + bt('linethrough', 'Tachado', '<s>T</s>') + bt('lista', 'Lista con puntos', svg(IC.lista));

const barra = document.createElement('div'); barra.id = 'txBar'; barra.setAttribute('role', 'toolbar'); barra.setAttribute('aria-label', 'Formato del texto');
barra.innerHTML = '<div class="txTira">' + alinear() + bt('esp', 'Interlineado y más', svg(IC.esp)) + LETRA + bt('estilo', 'Estilos de texto', 'Estilo') + '</div>' + bt('fin', 'Terminar', svg(IC.ok), 'txFin');
const panel = document.createElement('section'); panel.id = 'txPanel'; panel.className = 'txHoja'; panel.setAttribute('aria-label', 'Formato del texto');
const regla = (k, label, min, max, paso, nmin, nmax) => '<div class="txNum"><span>' + label + '</span><input type="range" data-r="' + k + '" min="' + min + '" max="' + max + '" step="' + paso + '" aria-label="' + label + '"><input type="number" data-n="' + k + '" min="' + nmin + '" max="' + nmax + '" step="' + paso + '" aria-label="' + label + ', valor"></div>';
panel.innerHTML = '<div class="txTop"><b>Formato del texto</b>' + bt('listo', 'Listo', 'Listo') + '</div><div class="txCuerpo">'
  + '<div class="txSeg" role="group" aria-label="Alinear">' + alinear(1) + '</div>'
  + regla('lineHeight', 'Interlineado', .5, 2.5, .01, .5, 3) + regla('charSpacing', 'Interletrado', -200, 800, 1, -300, 1500)
  + '<div class="txSeg" role="group" aria-label="Letra">' + LETRA + '</div>'
  + '<p>Anclar la caja de texto</p><div class="txSeg" role="group" aria-label="Anclar la caja de texto">' + bt('top', 'Fija arriba, crece hacia abajo', svg(IC.top)) + bt('mid', 'Fija al centro, crece a los dos lados', svg(IC.mid)) + bt('bottom', 'Fija abajo, crece hacia arriba', svg(IC.bottom)) + '</div>'
  + '<p>Posición del texto</p><div class="txSeg" role="group" aria-label="Posición del texto">' + bt('normal', 'Normal', 'A2') + bt('sup', 'Superíndice', 'A<sup>2</sup>') + bt('sub', 'Subíndice', 'A<sub>2</sub>') + '</div></div>';
body.append(barra, panel);
const todos = [...barra.querySelectorAll('[data-tx]'), ...panel.querySelectorAll('[data-tx]')];

const elegido = () => { const o = canvas.getActiveObject(); return isText(o) && !o.lockedLayer ? o : null; };
const abierto = () => panel.classList.contains('show'), escribiendo = () => barra.classList.contains('show');
let antes = 0; /* cuántas letras había, para notar un Enter */
let rango = null; /* letras seleccionadas al pasar de escribir al panel */
function sel(o) {
  if (o.isEditing) return o.selectionEnd > o.selectionStart ? [o.selectionStart, o.selectionEnd] : null;
  return rango && rango.o === o && rango.t === o.text ? [rango.a, rango.b] : null;
}

/* ---- leer y cambiar ---- */
const LETRAS = { bold: ['fontWeight', v => v === 'bold' || +v >= 600, 'bold', 'normal'], italic: ['fontStyle', v => v === 'italic', 'italic', 'normal'], underline: ['underline', v => !!v, true, false], linethrough: ['linethrough', v => !!v, true, false] };
function tiene(o, k) {
  const [p, si] = LETRAS[k], s = sel(o);
  return s ? o.getSelectionStyles(s[0], s[1], true).every(x => si(x[p])) : si(o[p]);
}
const todoMayus = t => /\p{L}/u.test(t) && t === t.toUpperCase() && t !== t.toLowerCase();
const esMayus = o => !!o.mayus || todoMayus(o.text);
const conPuntos = o => { const l = o.text.split('\n').filter(x => x.trim()); return l.length > 0 && l.every(x => x.startsWith('• ')); };
function posicion(o) {
  const s = sel(o); if (s) { const l = o.getSelectionStyles(s[0], s[1]).map(x => (x && x.pos) || 'normal'); return l.every(x => x === l[0]) ? l[0] : ''; }
  return Object.values(o.styles || {}).some(l => Object.values(l).some(x => x.pos)) ? '' : 'normal';
}
function escribe(o, texto, cursor) {
  o.set('text', texto);
  if (o.isEditing) { if (cursor != null) o.selectionStart = o.selectionEnd = Math.max(0, Math.min(o._text.length, cursor)); o.hiddenTextarea.value = o.text; o._updateTextarea(); antes = o._text.length; }
}
function rehacer(o, nombre) {
  o.dirty = true; o.initDimensions(); if (o.autofit) runAutofit(o); o.setCoords(); canvas.requestRenderAll();
  histLabel = nombre; pushHistory(); pinta();
}
function letra(o, k) {
  const [p, , si, no] = LETRAS[k], v = tiene(o, k) ? no : si, s = sel(o);
  if (s) o.setSelectionStyles({ [p]: v }, s[0], s[1]); else { o.removeStyle(p); o.set(p, v); }
  rehacer(o, { bold: 'Negrita', italic: 'Cursiva', underline: 'Subrayado', linethrough: 'Tachado' }[k]);
  if ((k === 'bold' || k === 'italic') && document.fonts) {
    const c = s ? o.getSelectionStyles(s[0], s[0] + 1, true)[0] : o;
    document.fonts.load((c.fontStyle === 'italic' ? 'italic ' : '') + c.fontWeight + ' 40px "' + c.fontFamily + '"').then(() => { fabric.util.clearFabricFontCache(c.fontFamily); if (!canvas._objects.includes(o)) return; o.initDimensions(); if (o.autofit) runAutofit(o); o.setCoords(); canvas.requestRenderAll(); pushHistory(); }).catch(() => {});
  }
}
function mayus(o) {
  if (o.mayus) o.mayus = false;
  else if (todoMayus(o.text)) { /* se escribió con mayúsculas: queda solo la primera letra de cada frase */
    const t = o.text.toLowerCase().replace(/(^|[.!?…]\s+|\n(?:• )?|^• )([¿¡"“«]*)(\p{L})/gu, (m, a, b, c) => a + b + c.toUpperCase());
    if (t.length === o.text.length) escribe(o, t); toast('Revisa los nombres propios: solo quedó con mayúscula la primera letra');
  } else o.mayus = true;
  rehacer(o, 'Mayúsculas');
}
function lista(o) {
  const quita = conPuntos(o), lin = o.text.split('\n'), st = {}; let ini = 0, cur = o.isEditing ? o.selectionEnd : 0, mov = 0;
  const nuevo = lin.map((l, i) => {
    const d = quita ? (l.startsWith('• ') ? -2 : 0) : l.trim() && !l.startsWith('• ') ? 2 : 0, viejo = (o.styles || {})[i];
    if (viejo) { st[i] = {}; for (const c in viejo) if (+c + d >= 0) st[i][+c + d] = viejo[c]; }
    if (ini <= cur) mov += d; ini += fabric.util.string.graphemeSplit(l).length + 1;
    return d > 0 ? '• ' + l : d < 0 ? l.slice(2) : l;
  });
  o.styles = st; rango = null; escribe(o, nuevo.join('\n'), cur + mov); rehacer(o, 'Lista');
}
function poner(o, pos) {
  const s = sel(o), limpia = x => { delete x.pos; delete x.fontSize; delete x.deltaY; };
  if (!s && pos !== 'normal') return toast(mob() ? 'Toca «Texto», pasa el dedo sobre las letras que quieres subir o bajar y vuelve aquí' : 'Primero da doble clic en el texto y selecciona las letras', 6000);
  if (!s) for (const l of Object.values(o.styles || {})) for (const x of Object.values(l)) { if (x.pos) limpia(x); }
  else if (pos !== 'normal') o.setSelectionStyles({ pos }, s[0], s[1]);
  else for (let i = s[0]; i < s[1]; i++) { const c = o.get2DCursorLocation(i), x = o._getStyleDeclaration(c.lineIndex, c.charIndex); if (x && x.pos) limpia(x); }
  rehacer(o, 'Posición del texto');
}
function numero(k, v) {
  const o = elegido(); if (!o || !Number.isFinite(v)) return;
  const n = panel.querySelector('[data-n=' + k + ']'); v = Math.max(+n.min, Math.min(+n.max, v));
  o.set(k, v); rehacer(o, k === 'lineHeight' ? 'Interlineado' : 'Interletrado');
}
function haz(k) {
  const o = elegido(); if (!o) return cerrar();
  if (k === 'fin') { o.exitEditing(); canvas.requestRenderAll(); return; }
  if (k === 'listo') return cerrar();
  if (k === 'esp') return abrir();
  if (k === 'estilo') { o.exitEditing(); canvas.requestRenderAll(); return setTimeout(() => { const b = document.querySelector('#u2Ctx button[title="Estilos de texto"]'); if (b) b.click(); else mobSide('props'); }, 80); }
  if (k in LETRAS) letra(o, k);
  else if (k === 'mayus') mayus(o);
  else if (k === 'lista') lista(o);
  else if (IC[k] && /^(left|center|right)$/.test(k)) { o.set('textAlign', k); rehacer(o, 'Alineación de texto'); }
  else if (/^(top|mid|bottom)$/.test(k)) { o.ancla = k === 'top' ? undefined : k; rehacer(o, 'Anclar texto'); }
  else poner(o, k);
  if (o.isEditing && o.hiddenTextarea) o.hiddenTextarea.focus({ preventScroll: true }); else renderProps();
}

/* ---- mostrar ---- */
function pinta() {
  const o = elegido(); if (!o || !(abierto() || escribiendo())) return;
  const curva = !!+o.curve, pos = posicion(o), on = {
    left: o.textAlign === 'left', center: o.textAlign === 'center', right: o.textAlign === 'right', mayus: esMayus(o), lista: conPuntos(o),
    top: !o.ancla || o.ancla === 'top', mid: o.ancla === 'mid', bottom: o.ancla === 'bottom', normal: pos === 'normal', sup: pos === 'sup', sub: pos === 'sub'
  };
  for (const k in LETRAS) on[k] = tiene(o, k);
  for (const b of todos) {
    const k = b.dataset.tx; if (k in on) b.setAttribute('aria-pressed', on[k]);
    b.disabled = curva && /^(left|center|right|underline|linethrough|lista|normal|sup|sub)$/.test(k); /* el texto en arco va en un solo renglón */
  }
  for (const k of ['lineHeight', 'charSpacing']) {
    const v = k === 'lineHeight' ? Math.round(o[k] * 100) / 100 : Math.round(o[k] || 0), r = panel.querySelector('[data-r=' + k + ']'), n = panel.querySelector('[data-n=' + k + ']');
    if (document.activeElement !== r) r.value = v; if (document.activeElement !== n) n.value = v;
    r.disabled = n.disabled = curva && k === 'lineHeight';
  }
}
/* el diseño se acomoda en lo que queda libre arriba del teclado o del panel */
let vista = null, raf = 0, otra = null; /* otra: hoja chica de otra herramienta */
const activa = () => abierto() || escribiendo() || !!otra;
function acomoda() {
  raf = 0;
  const pieza = escribiendo() ? barra : abierto() ? panel : otra;
  if (!pieza || !mob()) { soltar(); return; }
  if (!vista) vista = { ...viewSave(), ancho: innerWidth };
  const teclado = vv ? Math.max(0, Math.round(innerHeight - vv.offsetTop - vv.height)) : 0, dock = document.getElementById('phoneDock');
  body.style.setProperty('--txKb', teclado + 'px'); body.classList.add('txOn'); body.classList.toggle('txKb', teclado > 80);
  body.style.setProperty('--txTapa', Math.max(0, teclado + pieza.offsetHeight - (dock ? dock.offsetHeight : 0)) + 'px');
  fit(); canvas.calcOffset(); canvas.requestRenderAll();
}
function soltar() {
  if (!vista) return; const v = vista; vista = null;
  body.classList.remove('txOn', 'txKb'); if (v.ancho === innerWidth) viewRestore(v); else fit();
  if (v.W !== W || v.H !== H) fit(); canvas.calcOffset();
}
const pide = () => { if (!raf) raf = requestAnimationFrame(acomoda); };
if (vv) for (const e of ['resize', 'scroll']) vv.addEventListener(e, () => { if (activa()) pide(); });
addEventListener('resize', () => { if (activa()) pide(); });
const alLado = el => el.style.setProperty('--txDer', Math.max(12, innerWidth - document.getElementById('stage').getBoundingClientRect().right + 12) + 'px'); /* en la PC, a un lado del diseño */
window.mrHoja = {
  abre(el) { cerrar(); if (otra && otra !== el) otra.classList.remove('show'); try { mobCloseAll(); } catch (e) {} body.classList.remove('phoneSize', 'phoneZoom'); otra = el; alLado(el); el.classList.add('show'); pide(); },
  acomoda() { if (activa()) pide(); },
  cierra(el) { el.classList.remove('show'); if (otra === el) { otra = null; pide(); } }
};

function abrir() {
  const o = elegido(); if (!o) return toast('Primero elige un texto');
  if (mob()) {
    rango = o.isEditing && o.selectionEnd > o.selectionStart ? { o, t: o.text, a: o.selectionStart, b: o.selectionEnd } : rango;
    try { mobCloseAll(); } catch (e) {} body.classList.remove('phoneSize', 'phoneZoom');
    panel.classList.add('show'); if (o.isEditing) o.exitEditing();
  }
  if (otra) { otra.classList.remove('show'); otra = null; }
  alLado(panel);
  if (window.desenfoque) desenfoque.cerrar();
  panel.classList.add('show'); panel.querySelector('.txCuerpo').scrollTop = 0; pinta(); pide();
}
function cerrar() { rango = null; if (!abierto()) return; panel.classList.remove('show'); pide(); }
function escribir(o) {
  if (o.lockedLayer) return; canvas.setActiveObject(o);
  o.enterEditing(); if (!o.isEditing) return; /* el cursor queda al final */
  o.selectionStart = o.selectionEnd = o._text.length; o._updateTextarea(); canvas.requestRenderAll();
}

for (const caja of [barra, panel]) {
  caja.addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); }); /* no quitar el teclado ni la selección */
  caja.addEventListener('click', e => { const b = e.target.closest('[data-tx]'); if (b && !b.disabled) haz(b.dataset.tx); });
}
panel.addEventListener('input', e => { const d = e.target.dataset; if (d.r) numero(d.r, +e.target.value); else if (d.n && e.target.value !== '' && +e.target.value >= +e.target.min) numero(d.n, +e.target.value); });
panel.addEventListener('change', e => { e.target.blur(); pinta(); renderProps(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && abierto()) cerrar(); });

canvas.on('text:editing:entered', e => {
  antes = e.target._text.length; rango = null; if (!mob()) return pinta();
  try { mobCloseAll(); } catch (x) {} body.classList.remove('phoneSize', 'phoneZoom');
  panel.classList.remove('show'); barra.classList.add('show'); barra.firstElementChild.scrollLeft = 0; pinta(); pide();
});
canvas.on('text:editing:exited', () => { if (barra.classList.contains('show')) { barra.classList.remove('show'); pide(); } });
canvas.on('text:selection:changed', pinta);
/* tocar un texto ya elegido, sin moverlo, abre el teclado (el doble toque no llega en el celular) */
let toque = null;
canvas.on('mouse:down:before', e => { const o = elegido(), t = e.e.touches; toque = mob() && o && !o.isEditing && e.target === o && !(t && t.length > 1) ? { o, x: e.pointer.x, y: e.pointer.y, t: Date.now() } : null; });
canvas.on('mouse:up', e => {
  const q = toque; toque = null; if (!q || q.o !== elegido() || q.o.isEditing || q.o.__corner || Date.now() - q.t > 400 || Math.hypot(e.pointer.x - q.x, e.pointer.y - q.y) > 8) return;
  escribir(q.o); q.o.setCursorByClick(e.e); q.o._updateTextarea(); canvas.requestRenderAll();
});
canvas.on('text:changed', e => {
  const o = e.target, n = o._text.length, c = o.selectionStart;
  if (n === antes + 1 && c > 0 && o._text[c - 1] === '\n') { /* Enter dentro de una lista: sigue el punto */
    const l = o._text.slice(0, c - 1).join('').split('\n').pop();
    if (l.startsWith('• ') && l.length > 2) { const t = fabric.util.string.graphemeSplit(o.text); t.splice(c, 0, '•', ' '); o.insertNewStyleBlock(['•', ' '], c); escribe(o, t.join(''), c + 2); }
  }
  antes = o._text.length;
  if (mob() && o.autofit) runAutofit(o);
  canvas.requestRenderAll(); pinta();
});
const alElegir = () => { if (restoring || !abierto()) return; if (elegido()) { if (rango && rango.o !== elegido()) rango = null; pinta(); } else cerrar(); };
for (const e of ['selection:created', 'selection:updated', 'selection:cleared']) canvas.on(e, alElegir);
/* deshacer vuelve a crear las capas */
canvas.on('after:render', () => { if (restoring) return; if (abierto() && !elegido()) cerrar(); if (escribiendo() && !(elegido() && elegido().isEditing)) { barra.classList.remove('show'); pide(); } });

/* botón en la barra del texto elegido (celular) */
const ms = document.querySelector('#mobSel [data-ms=text]');
if (ms) {
  const b = document.createElement('button'); b.type = 'button'; b.id = 'txAbrir'; b.title = 'Alinear, interlineado y más'; b.innerHTML = svg(IC.center) + '<span>Formato</span>'; b.onclick = e => { e.stopPropagation(); abrir(); };
  ms.after(b); const ver = () => { b.hidden = !elegido(); }; for (const e of ['selection:created', 'selection:updated', 'selection:cleared']) canvas.on(e, ver); ver();
}
window.formatoTexto = { abrir, cerrar, escribir };
})();
