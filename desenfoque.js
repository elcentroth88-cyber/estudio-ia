/* =========================================================
   🌫 Desenfocar una foto viendo el resultado.
   · Panel chico abajo: el diseño queda a la vista mientras se mueve la barra.
   · Puede elegir la foto de fondo aunque esté tapada por otras capas.
   · Los filtros se ven al instante sobre una copia ligera; al soltar se aplican bien.
   ========================================================= */
(function () {
'use strict';
if (typeof canvas === 'undefined') return;
const VIVO = 900, SUAVE = 1600; /* lado mayor: mientras se arrastra / foto ya borrosa */
const ladoDe = el => Math.max(el.naturalWidth || el.width, el.naturalHeight || el.height);

/* ---- filtros: una foto borrosa no necesita todos sus pixeles; en el iPhone eso evita que falle por memoria ---- */
const aplicar = fabric.Image.prototype.applyFilters;
function reducida(o, lado) {
  const el = o._originalElement, w = el.naturalWidth || el.width, h = el.naturalHeight || el.height, k = lado / Math.max(w, h);
  return elToCanvas(el, Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)));
}
function filtrarReducida(o, base) {
  const el = o._originalElement, t = new fabric.Image(base);
  t.filters = o.filters; aplicar.call(t);
  if (o.cacheKey) o.removeTexture(o.cacheKey + '_filtered');
  o._element = o._filteredEl = t._element;
  o._filterScalingX = t._element.width / (el.naturalWidth || el.width); o._filterScalingY = t._element.height / (el.naturalHeight || el.height);
  t.removeTexture(t.cacheKey); t.removeTexture(t.cacheKey + '_filtered');
  o.dirty = true; return o;
}
fabric.Image.prototype.applyFilters = function (lista) {
  const el = this._originalElement;
  if (lista || !el) return aplicar.call(this, lista);
  /* siempre se parte de la foto original, no de la copia ligera de la vista previa */
  this._element = el; this._filteredEl = null; this._filterScalingX = this._filterScalingY = 1;
  const b = (this.filters || []).find(f => f && f.type === 'Blur');
  if (b && b.blur >= .025 && ladoDe(el) > SUAVE) return filtrarReducida(this, reducida(this, SUAVE));
  return aplicar.call(this);
};
/* aplica los ajustes en vivo; la versión final y el historial llegan al soltar */
window.fxEnVivo = function (o, push) {
  o._fxPush = o._fxPush || push;
  if (!o._fxRaf) o._fxRaf = requestAnimationFrame(() => {
    o._fxRaf = 0; if (!o._originalElement) return;
    if (ladoDe(o._originalElement) > VIVO && o.filters.length) { if (!o._fxBase || o._fxBaseDe !== o._originalElement) { o._fxBase = reducida(o, VIVO); o._fxBaseDe = o._originalElement; } filtrarReducida(o, o._fxBase); }
    else o.applyFilters();
    canvas.requestRenderAll();
  });
  clearTimeout(o._ft);
  o._ft = setTimeout(() => {
    cancelAnimationFrame(o._fxRaf); o._fxRaf = 0; o._fxBase = o._fxBaseDe = null;
    o.applyFilters(); canvas.requestRenderAll();
    const p = o._fxPush; o._fxPush = false; if (p) pushHistory();
  }, 220);
};

/* ---- difuminado sin ctx.filter: Safari (iPhone) lo ignora y la foto salía nítida ---- */
window.fotoBorrosa = function (src, px) {
  const W0 = src.width, H0 = src.height, k = Math.min(1, 6 / px), w = Math.max(2, Math.round(W0 * k)), h = Math.max(2, Math.round(H0 * k));
  let c = src; /* bajar por mitades para no dejar escalones */
  while (c.width > w * 2 && c.height > h * 2) c = elToCanvas(c, Math.ceil(c.width / 2), Math.ceil(c.height / 2));
  c = elToCanvas(c, w, h);
  const x = c.getContext('2d'), id = x.getImageData(0, 0, w, h), d = id.data, n = w * h, r = Math.max(1, Math.round(px * k)), t = new Float32Array(Math.max(w, h));
  const f = new Float32Array(n * 4);
  for (let i = 0; i < n * 4; i += 4) { const a = d[i + 3] / 255; f[i] = d[i] * a; f[i + 1] = d[i + 1] * a; f[i + 2] = d[i + 2] * a; f[i + 3] = d[i + 3]; }
  const linea = (ini, paso, largo) => {
    const at = i => f[ini + Math.max(0, Math.min(largo - 1, i)) * paso]; let s = 0;
    for (let i = -r; i <= r; i++) s += at(i);
    for (let i = 0; i < largo; i++) { t[i] = s / (2 * r + 1); s += at(i + r + 1) - at(i - r); }
    for (let i = 0; i < largo; i++) f[ini + i * paso] = t[i];
  };
  for (let v = 0; v < 3; v++) for (let q = 0; q < 4; q++) { for (let y = 0; y < h; y++) linea(y * w * 4 + q, 4, w); for (let z = 0; z < w; z++) linea(z * 4 + q, w * 4, h); }
  for (let i = 0; i < n * 4; i += 4) { const a = f[i + 3] / 255; for (let q = 0; q < 3; q++) d[i + q] = a > 0 ? f[i + q] / a : 0; d[i + 3] = f[i + 3]; }
  x.putImageData(id, 0, 0);
  return elToCanvas(c, W0, H0);
};

/* ---- panel ---- */
const p = document.createElement('section'); p.id = 'dfPanel'; p.setAttribute('aria-label', 'Desenfocar foto');
p.innerHTML = '<div class="dfTop"><b>Desenfocar</b><div class="dfCual" role="group" aria-label="Qué foto desenfocar"><button type="button" data-df="bg">Foto de fondo</button><button type="button" data-df="sel">Foto elegida</button></div></div>'
  + '<div class="dfBar"><input type="range" min="0" max="100" step="1" aria-label="Cantidad de desenfoque"><output>0</output></div>'
  + '<div class="dfPie"><button type="button" data-df="off">Quitar desenfoque</button><button type="button" data-df="ok">Listo</button></div>';
document.body.appendChild(p);
const barra = p.querySelector('input'), num = p.querySelector('output'), cual = p.querySelector('.dfCual'), en = k => p.querySelector('[data-df=' + k + ']');
let elegida = null, foto = null;
const vive = o => !!o && canvas._objects.includes(o);

/* la foto de más abajo que cubra buena parte del diseño */
function fondo() {
  return canvas._objects.find(o => {
    if (!isImg(o) || o.placeholder || o.temp || o.visible === false) return false;
    const r = o.getBoundingRect(true, true), w = Math.min(W, r.left + r.width) - Math.max(0, r.left), h = Math.min(H, r.top + r.height) - Math.max(0, r.top);
    return w > 0 && h > 0 && w * h >= W * H * .4;
  }) || null;
}
function pinta() {
  const bg = fondo(), v = getFx(foto).blur;
  barra.value = v; num.textContent = v; barra.style.setProperty('--v', v + '%');
  cual.hidden = !bg || !elegida || bg === elegida;
  en('bg').setAttribute('aria-pressed', foto === bg); en('sel').setAttribute('aria-pressed', foto === elegida);
  en('off').disabled = !v;
}
function abrir(o) {
  o = o || canvas.getActiveObject(); elegida = isImg(o) && !o.placeholder ? o : null; foto = elegida || fondo();
  if (!foto) return toast('Primero agrega una foto al diseño');
  if (document.body.classList.contains('mob')) { try { mobCloseAll(); } catch (e) {} document.body.classList.remove('phoneSize', 'phoneZoom'); }
  p.classList.add('show'); document.body.classList.add('dfOn'); pinta();
}
function cerrar() { if (!p.classList.contains('show')) return; p.classList.remove('show'); document.body.classList.remove('dfOn'); elegida = foto = null; try { renderProps(); } catch (e) {} }
function pon(v) {
  if (!vive(foto)) return cerrar();
  const f = getFx(foto); f.blur = v; histLabel = 'Desenfocar foto'; applyFx(foto, f); pinta();
}
barra.addEventListener('input', () => pon(+barra.value));
en('off').onclick = () => pon(0);
en('ok').onclick = cerrar;
en('bg').onclick = () => { foto = fondo() || foto; pinta(); };
en('sel').onclick = () => { if (vive(elegida)) foto = elegida; pinta(); };
document.addEventListener('keydown', e => { if (e.key === 'Escape') cerrar(); });
const alElegir = () => { if (!p.classList.contains('show') || restoring) return; const o = canvas.getActiveObject(); if (isImg(o) && !o.placeholder) { elegida = foto = o; pinta(); } else cerrar(); };
canvas.on('selection:created', alElegir); canvas.on('selection:updated', alElegir);
/* deshacer o cambiar de diseño vuelve a crear las capas */
canvas.on('after:render', () => { if (!foto || restoring || vive(foto)) return; const o = canvas.getActiveObject(); elegida = isImg(o) ? o : null; foto = elegida || fondo(); if (foto) pinta(); else cerrar(); });
window.desenfoque = { abrir, cerrar };
})();
