/* =========================================================
   ↔ Cajas libres: jalar un lado reacomoda el texto sin deformarlo.
   · Ancha: se va juntando hasta quedar en un renglón. Estrecha: más renglones.
   · Igual en textos sueltos, stickers de datos y grupos con texto.
   · En lo pequeño, las manijas quedan por fuera para no tapar la letra.
   ========================================================= */
(function () {
'use strict';
if (typeof canvas === 'undefined') return;
if (!EXTRA.includes('cortes')) EXTRA.push('cortes');
const mob = () => document.body.classList.contains('mob');
const gira = (x, y, a) => fabric.util.rotateVector(new fabric.Point(x, y), fabric.util.degreesToRadians(a || 0));
const junto = s => String(s).replace(/\s+/g, '');

/* ================= juntar y partir renglones ================= */
/* Los renglones escritos con Enter se juntan solo si caben completos y porque se jaló la caja; las viñetas nunca. */
const VINETA = /^\s*([•▪◦●✅*–-]|\d+[.)])\s/;
function une(src, w, w0, ya, mide) {
  const p = src.split('\n'), puede = (a, b) => a.trim() && b.trim() && !VINETA.test(b);
  if (p.length < 2) return src;
  const holgada = !ya && p.some((x, i) => i && puede(p[i - 1], x) && mide(p[i - 1] + ' ' + x) <= w0);
  if (holgada) { const todo = p.join(' '), m = mide(todo); return p.every((x, i) => !i || puede(p[i - 1], x)) && m > w0 && m <= w ? todo : src; }
  const out = [p[0]];
  for (let i = 1; i < p.length; i++) { const a = out[out.length - 1]; if (puede(a, p[i]) && mide(a + ' ' + p[i]) <= w) out[out.length - 1] = a + ' ' + p[i]; else out.push(p[i]); }
  return out.join('\n');
}
const regla = f => { const m = new Map(); return s => { if (!m.has(s)) m.set(s, f(s)); return m.get(s); }; };
const partes = s => fabric.util.string.graphemeSplit(s);

/* ---- un texto normal ---- */
function toma(o) { /* cómo estaba al empezar a jalar */
  const ya = !!(o.cortes && o.cortes.t === o.text), src = ya ? o.cortes.o : o.text, plano = [], st = o.styles || {};
  o.text.split('\n').forEach((l, i) => { const n = partes(l).length; for (let c = 0; c < n; c++) plano.push(st[i] && st[i][c]); plano.push(null); });
  return { w: o.width, ya, src, plano: plano.some(x => x && Object.keys(x).length) ? plano : null, mide: regla(s => new fabric.Text(o._mayus ? o._mayus(s) : s, { fontFamily: o.fontFamily, fontSize: o.fontSize, fontWeight: o.fontWeight, fontStyle: o.fontStyle, charSpacing: o.charSpacing }).width) };
}
function anchoA(o, q, w) {
  w = Math.max(1, w); const t = +o.curve ? o.text : une(q.src, w, q.w, q.ya, q.mide);
  if (t !== o.text) {
    if (q.plano) { let k = 0; const st = {}; t.split('\n').forEach((l, i) => { const n = partes(l).length; for (let c = 0; c < n; c++, k++) if (q.plano[k]) (st[i] = st[i] || {})[c] = { ...q.plano[k] }; k++; }); o.styles = st; }
    o.text = t;
  }
  o.cortes = t !== q.src ? { t, o: q.src } : null;
  o.width = w; o.dirty = true; o.initDimensions();
  /* «Achicar si no cabe» respeta los renglones que se eligieron a mano */
  if (o.autofit) { o.boxW = o.width; o.baseFont = o.fontSize; o.maxLines = Math.max(1, o.textLines.length); }
}

/* ---- sticker con ícono y dato ---- */
const letra = g => g._objects.find(x => x.name === 'Texto' && x.text != null);
function tomaSticker(g) {
  const t = letra(g), v = g.mrStk, src = junto(t.text) === junto(v.t) ? v.t : t.text;
  return { w: t.width, src, ya: !!v.u, r: t.text, mide: regla(s => new fabric.Text(s, { fontFamily: t.fontFamily, fontSize: t.fontSize, fontWeight: t.fontWeight }).width) };
}
function stickerA(g, q, w) {
  const u = une(q.src, w + 1, q.w, q.ya, q.mide), out = [];
  for (const p of u.split('\n')) { let l = ''; for (const x of p.trim().split(/\s+/)) { if (l && q.mide(l + ' ' + x) > w + 1) { out.push(l); l = x; } else l = l ? l + ' ' + x : x; } if (l) out.push(l); }
  const r = out.join('\n'); if (r === q.r) return false; q.r = r;
  const n = dcStickers.buildTag({ ...g.mrStk, t: q.src, r, u: u !== q.src }), viejos = g._objects;
  /* se conservan los colores que se hayan cambiado a mano */
  n._objects.forEach((x, i) => { const a = viejos[i]; if (!a || a.type !== x.type) return; for (const k of ['fill', 'stroke']) if (typeof a[k] === 'string' && typeof x[k] === 'string') x[k] = a[k]; x.opacity = a.opacity; });
  viejos.forEach(x => { delete x.group; }); g._objects = n._objects; g._objects.forEach(x => { x.group = g; });
  g.width = n.width; g.height = n.height; g.mrStk = n.mrStk; g.dirty = true; return true;
}

/* ---- grupo cualquiera con texto en una columna ---- */
const esCaja = o => isText(o) && typeof o.initDimensions === 'function' && o instanceof fabric.Textbox;
const cuadro = o => { const c = o.getCenterPoint(), w = o.getScaledWidth(), h = o.getScaledHeight(); return { l: c.x - w / 2, r: c.x + w / 2, t: c.y - h / 2, b: c.y + h / 2, w, h, x: c.x, y: c.y }; };
function tomaGrupo(g) {
  const l = g._objects.map(o => ({ o, c: cuadro(o), w: o.width, h: o.height })), T = l.filter(k => esCaja(k.o));
  if (!T.length || l.some(k => (k.o.text != null && !esCaja(k.o)) || (k.o._objects && k.o._objects.some(x => x.text != null || x._objects)))) return null;
  if (T.some(k => k.o.angle || +k.o.curve || (typeof inkAlive === 'function' && inkAlive(k.o)))) return null;
  for (const a of T) for (const b of T) if (Math.min(a.c.r, b.c.r) - Math.max(a.c.l, b.c.l) < Math.min(a.c.w, b.c.w) * .3) return null;
  const L = Math.min(...T.map(k => k.c.l)), R = Math.max(...T.map(k => k.c.r));
  for (const k of T) k.q = toma(k.o);
  for (const k of l) {
    if (k.q) continue;
    const abarca = k.c.l <= L + 2 && k.c.r >= R - 2;
    if (abarca && k.c.b - k.c.t > 0 && !(k.o.type === 'rect' && !k.o.angle)) return null; /* foto o figura de fondo: no se puede estirar sin deformar */
    k.fondo = abarca; k.der = !abarca && k.c.x > R; k.medio = !abarca && !k.der && k.c.x > L;
  }
  const E = k => [Math.min(...l.map(k)), Math.max(...l.map(k))];
  return { l, T, R, W: g.width, H: g.height, l0: E(k => k.c.l)[0], r0: E(k => k.c.r)[1], t0: E(k => k.c.t)[0], b0: E(k => k.c.b)[1] };
}
function grupoA(g, q, d) {
  for (const k of q.T) { anchoA(k.o, k.q, k.w + d / Math.abs(k.o.scaleX || 1)); k.nw = k.o.getScaledWidth(); k.dh = k.o.getScaledHeight() - k.c.h; }
  const D = Math.max(...q.T.map(k => k.c.l + k.nw)) - q.R;
  for (const k of q.l) {
    let dy = 0; for (const t of q.T) if (t !== k) { if (t.c.b <= k.c.t + t.c.h * .2) dy += t.dh; else if (!k.fondo && Math.abs(t.c.y - k.c.y) < Math.max(t.c.h, k.c.h) * .15) dy += t.dh / 2; }
    let { l, t, w, h } = k.c; t += dy;
    if (k.q) { w = k.nw; h += k.dh; }
    else if (k.fondo) { w += D; h += q.T.filter(x => x.c.t >= k.c.t - 2 && x.c.b <= k.c.b + 2).reduce((a, x) => a + x.dh, 0); k.o.set({ width: k.w + D / k.o.scaleX, height: k.h + (h - k.c.h) / k.o.scaleY }); }
    else if (k.der) l += D; else if (k.medio) l += D / 2;
    k.n = { l, t, r: l + w, b: t + h };
  }
  const M = (f, s) => Math[f](...q.l.map(k => k.n[s])), l = -q.W / 2 + M('min', 'l') - q.l0, r = q.W / 2 + M('max', 'r') - q.r0, t = -q.H / 2 + M('min', 't') - q.t0, b = q.H / 2 + M('max', 'b') - q.b0, cx = (l + r) / 2, cy = (t + b) / 2;
  for (const k of q.l) { k.o.setPositionByOrigin(new fabric.Point((k.n.l + k.n.r) / 2 - cx, (k.n.t + k.n.b) / 2 - cy), 'center', 'center'); k.o.setCoords(); }
  g.width = r - l; g.height = b - t; g.dirty = true;
}

/* ================= jalar un lado ================= */
const conLetra = o => o.text != null || !!(o._objects && o._objects.some(conLetra));
const fijo = o => !!(o.mrTabla || o.mrQr || o.mrPieza || o.mrWa || o.impacto);
function jala(e, tr, x, y) {
  const o = tr.target; if (o.lockedLayer || o.lockScalingX) return false;
  let q = tr.caja;
  if (!q) {
    q = tr.caja = { tipo: isText(o) ? 'texto' : o.mrStk && letra(o) && window.dcStickers ? 'sticker' : 'grupo' };
    q.d = q.tipo === 'texto' ? toma(o) : q.tipo === 'sticker' ? tomaSticker(o) : tomaGrupo(o);
    q.ox = tr.altKey ? 'center' : tr.corner === 'ml' ? 'right' : 'left'; q.oy = { mid: 'center', bottom: 'bottom' }[o.ancla] || 'top';
    q.p = o.getPointByOrigin(q.ox, q.oy); q.cabia = o.top != null && (() => { const b = o.getBoundingRect(true, true); return b.top + b.height <= H + 2; })();
  }
  const d = gira(x - tr.ex, y - tr.ey, -(o.angle || 0)).x * (tr.corner === 'ml' ? -1 : 1) * (tr.altKey ? 2 : 1) / Math.abs(o.scaleX || 1), w = o.width, h = o.height;
  if (!q.d) { /* textos lado a lado o con foto: se agranda parejo; solo figuras: se estira */
    if (!conLetra(o)) return fabric.controlsUtils.scalingXOrSkewingY(e, tr, x, y);
    q.sx = q.sx || o.scaleX; q.sy = q.sy || o.scaleY; q.w = q.w || w * Math.abs(q.sx);
    const f = Math.max(24 / zoom / Math.min(q.w, h * Math.abs(q.sy)), 1 + d * Math.abs(o.scaleX) / q.w);
    o.set({ scaleX: q.sx * f, scaleY: q.sy * f }); o.setPositionByOrigin(q.p, q.ox, q.oy); o.setCoords(); histLabel = 'Cambiar tamaño'; canvas.fire('object:scaling', { e, target: o, transform: tr }); return true;
  }
  if (q.tipo === 'texto') anchoA(o, q.d, q.d.w + d); else if (q.tipo === 'sticker') { if (!stickerA(o, q.d, q.d.w + d)) return false; } else grupoA(o, q.d, d);
  o.setPositionByOrigin(q.p, q.ox, q.oy);
  /* al hacerse más alta junto al borde de abajo, crece hacia arriba y no se sale */
  if (!o.angle && q.cabia) { const b = o.getBoundingRect(true, true), sale = b.top + b.height - H; if (sale > 0) o.top -= Math.min(sale, Math.max(0, b.top)); }
  o.setCoords(); histLabel = 'Ancho de la caja'; canvas.fire('object:resizing', { e, target: o, transform: tr });
  return o.width !== w || o.height !== h;
}

/* ================= manijas ================= */
function pastilla(ctx, x, y, st, o) { const a = this.vert !== false, w = a ? 8 : 22, h = a ? 22 : 8; ctx.save(); ctx.translate(x, y); ctx.rotate(fabric.util.degreesToRadians(o.angle || 0)); ctx.fillStyle = o.__crop ? '#00e0ff' : '#ffffff'; ctx.strokeStyle = '#111'; ctx.lineWidth = 1; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 4); ctx.fill(); ctx.stroke(); ctx.restore(); }
const base = fabric.Object.prototype.controls;
/* nada se voltea al pasarse del otro lado, ni se achica tanto que ya no se pueda agarrar */
fabric.Object.prototype.lockScalingFlip = true;
for (const k of ['tl', 'tr', 'bl', 'br']) {
  const act = base[k].actionHandler;
  base[k].actionHandler = function (e, tr, x, y) {
    const o = tr.target, a = { scaleX: o.scaleX, scaleY: o.scaleY, left: o.left, top: o.top }, m = () => Math.min(o.getScaledWidth(), o.getScaledHeight()) * zoom, antes = m(), r = act.call(this, e, tr, x, y), ya = m();
    if (r && ya < 12 && ya < antes) { o.set(a); o.setCoords(); return false; }
    return r;
  };
}
const lado = k => new fabric.Control({ ...base[k], actionHandler: jala, getActionName: () => 'resizing', cursorStyleHandler: () => 'ew-resize', render: pastilla, sizeX: 16, sizeY: 30, touchSizeX: 42, touchSizeY: 42 });
const CAJA = { ...base, ml: lado('ml'), mr: lado('mr') };
fabric.Textbox.prototype.controls = { ...fabric.Textbox.prototype.controls, ml: CAJA.ml, mr: CAJA.mr };
/* copia de una manija, corrida (dx,dy) puntos de pantalla */
function corre(c, dx, dy, mas) {
  const pos = c.positionHandler, act = c.actionHandler;
  return new fabric.Control({ ...c, ...mas,
    positionHandler(dim, m, o, k) { const p = pos.call(this, dim, m, o, k); return new fabric.Point(p.x + m[0] * dx + m[2] * dy, p.y + m[1] * dx + m[3] * dy); },
    actionHandler(e, tr, x, y) {
      const k = tr.corner, o = tr.target;
      if (k === 'mtr' || (k[0] === 'm' && !(isImg(o) && (e.ctrlKey || o.__crop)))) return act.call(this, e, tr, x, y);
      /* la manija está fuera de la esquina: se descuenta para que no brinque */
      if (!tr.corrida) { const p = o.getPointByOrigin(k[1] === 'l' ? 'left' : k[1] === 'r' ? 'right' : 'center', k[0] === 't' ? 'top' : k[0] === 'b' ? 'bottom' : 'center'); tr.corrida = { x: tr.ex - p.x, y: tr.ey - p.y }; }
      return act.call(this, e, tr, x - tr.corrida.x, y - tr.corrida.y);
    } });
}
/* Al guardar solo o descargar, el lienzo cambia de tamaño un instante: si las manijas se acomodan ahí, quedan en otro lugar
   y al jalar un lado se agarraba otra cosa. */
let copiando = 0; const copia = canvas.toCanvasElement;
canvas.toCanvasElement = function () {
  copiando++; try { return copia.apply(this, arguments); }
  finally { copiando--; const o = this.getActiveObject(); if (o && !this._currentTransform) o.setCoords(); }
};
function acomoda() {
  const o = canvas.getActiveObject(); if (copiando || !o || canvas._currentTransform || o.isEditing || o.type === 'activeSelection') return;
  const foto = isImg(o), grupo = o.type === 'group'; if (!foto && !grupo && !isText(o)) return;
  const w = o.getScaledWidth() * zoom, h = o.getScaledHeight() * zoom, chico = foto ? Math.min(w, h) < 86 : h < (mob() ? 72 : 44) || w < (mob() ? 90 : 60);
  const b = o.getBoundingRect(), cw = canvas.getWidth(), ch = canvas.getHeight(), recto = !(o.angle % 360), s = mob() ? 15 : 12, sale = s + 7;
  const izq = !recto || b.left > sale, der = !recto || b.left + b.width < cw - sale, arr = !recto || b.top > sale, aba = !recto || b.top + b.height < ch - sale;
  /* cuánto meter un lado que quedó fuera de la página */
  const mete = { ml: recto ? Math.round(Math.max(0, 6 - b.left)) : 0, mr: recto ? Math.round(Math.max(0, b.left + b.width - cw + 6)) : 0 }, giro = !recto || b.top > 52;
  const clave = [chico, izq, der, arr, aba, giro, izq && der ? '' : Math.round(b.left) + '/' + Math.round(b.width), chico ? Math.round(h / 6) : '', mob(), foto, !!fijo(o)].join();
  if (o.__clave === clave && Object.prototype.hasOwnProperty.call(o, 'controls')) return;
  o.__clave = clave; const P = foto ? fabric.Image.prototype.controls : fijo(o) ? base : grupo ? CAJA : fabric.Textbox.prototype.controls, c = {};
  if (!chico) {
    if (foto) { delete o.controls; o.setCoords(); return; }
    for (const k in P) c[k] = mete[k] && mete[k] < w - 20 ? corre(P[k], k === 'ml' ? mete[k] : -mete[k], 0) : P[k];
    if (o.mrStk || conLetra(o)) { delete c.mt; delete c.mb; }
  } else {
    const alto = Math.max(26, Math.min(40, h + 8)), toca = { touchSizeX: 38, touchSizeY: alto };
    /* junto a la orilla de la página se meten lo justo para verse */
    c.ml = corre(P.ml, Math.max(-s, 6 - (recto ? b.left : 99)), 0, toca); c.mr = corre(P.mr, Math.min(s, (recto ? cw - b.left - b.width : 99) - 6), 0, toca);
    if (foto) { if (arr || !aba) c.mt = corre(P.mt, 0, arr ? -s : 8, { touchSizeX: alto, touchSizeY: 30 }); if (aba || !arr) c.mb = corre(P.mb, 0, aba ? s : -8, { touchSizeX: alto, touchSizeY: 30 }); }
    const v = aba || !arr ? 'b' : 't', l = der || !izq ? 'r' : 'l', dy = Math.max(s, (alto + 34) / 2 - h / 2);
    c[v + l] = corre(P[v + l], (l === 'r' ? 1 : -1) * (der || izq ? s : -4), (v === 'b' ? 1 : -1) * (aba || arr ? dy : 0), { sizeX: 14, sizeY: 14, touchSizeX: 38, touchSizeY: 34 });
    /* girar: arriba, o abajo cuando arriba no hay lugar */
    c.mtr = giro ? corre(P.mtr, 0, foto ? -14 : 0) : new fabric.Control({ ...P.mtr, y: .5, offsetY: foto ? 54 : 40 });
  }
  o.controls = c; o.setCoords();
}
canvas.on('before:render', acomoda);
window.mrCajas = { une, jala, acomoda };
})();
