/* =========================================================
   🧩 IA por partes: en lugar de volver a dibujar todo el diseño,
   la IA primero lo mira y hace un plan; luego solo se mueve, se
   agrega o se cambia esa parte. Los platillos, logos y personas
   se protegen: esos puntos de la imagen no se tocan.
   ========================================================= */
(function () {
'use strict';
if (typeof canvas === 'undefined' || !window.areaIA) return;
const q = s => document.querySelector(s), chips = q('#aibChips'); if (!chips) return;
const css = document.createElement('style');
css.textContent = `#paBtn{font-size:11.5px;padding:4px 11px;border-radius:999px;border:1px solid #22c55e;background:transparent;color:#fff;font-weight:700;white-space:nowrap}
#paBtn.on{background:#16a34a}#aiBar.ar #paBtn{display:none}#aiBar.pa #aibN{display:none!important}#aibChips button.pa{border-color:#22c55e88}`;
document.head.appendChild(css);
const btn = document.createElement('button'); btn.id = 'paBtn'; q('#arBtn').before(btn);
let on = store.get('iaPartes', true);
btn.onclick = () => { on = !on; store.set('iaPartes', on); aibUpd(); toast(on ? '🧩 Por partes: la IA solo cambia lo que pidas y no vuelve a dibujar tus fotos' : 'Diseño completo: la IA vuelve a dibujar toda la imagen en cada cambio', 5000); };

const applies = () => { const k = aibKind(); return on && k !== 'new' && k !== 'text'; };
const CH = [['🔤', 'Acomodar letras', 'letras'], ['➕', 'Agregar elemento', 'Agrega '], ['✏️', 'Cambiar una parte', 'Cambia solo ']];
function ui() {
  const k = aibKind(), show = k !== 'new' && k !== 'text'; btn.style.display = show ? '' : 'none'; btn.classList.toggle('on', on); btn.textContent = on ? '🧩 Por partes ✓' : '🧩 Por partes';
  btn.title = on ? 'Encendido: la IA no vuelve a dibujar tus fotos. Clic para apagar' : 'Apagado: la IA dibuja todo el diseño otra vez. Clic para encender';
  const a = applies() && !areaIA.on(); q('#aiBar').classList.toggle('pa', a); if (!a) return;
  if (!aib.busy) { q('#aibCtx').textContent = '🧩 IA · por partes'; q('#aibIn').placeholder = 'Ej: "agrega esferas arriba", "acomoda las letras", "cambia el mantel"'; }
  chips.insertAdjacentHTML('afterbegin', CH.map((c, i) => `<button class="pa" data-pa="${i}">${c[0]} ${c[1]}</button>`).join(''));
}
chips.addEventListener('click', e => {
  const b = e.target.closest('[data-pa]'); if (!b) return; e.stopImmediatePropagation(); const c = CH[+b.dataset.pa], i = q('#aibIn');
  if (c[2] === 'letras') return aibSend('Acomoda mejor los textos: alinéalos, dales tamaños con buena jerarquía y espacios parejos, sin tapar la comida, el logo ni las personas. No cambies lo que dicen.');
  i.value = c[2]; i.focus(); i.setSelectionRange(99, 99);
}, true);

/* ---- el plan ---- */
const SYS = () => `Eres director de arte dentro de un editor de diseño por capas. Ves una captura del diseño, la lista de sus capas y una petición. Haz un plan para cumplirla cambiando LO MENOS POSIBLE: nunca se vuelve a dibujar el diseño completo. Responde SOLO con JSON válido:
{"ops":[...],"reply":"frase corta en español de lo que hiciste"}
Todas las coordenadas van de 0 a 1000 respecto al ancho y al alto del diseño (box = [x, y, ancho, alto]). Operaciones:
1. {"op":"capa","i":n,"x":n,"y":n,"w":n,"tam":n,"align":"left|center|right","color":"#hex","fuente":"","texto":"","borrar":true}  mueve o ajusta una capa que YA existe (solo los campos que cambian). x,y = esquina superior izquierda; w = ancho; tam = tamaño de letra en puntos del diseño. Gratis: úsala siempre que se pueda.
2. {"op":"texto","texto":"","box":[],"tam":n,"fuente":"","color":"#hex","align":""}  agrega un texto nuevo editable.
3. {"op":"elemento","nombre":"","descripcion":"","box":[]}  crea UN objeto nuevo suelto y sin fondo (esferas, moño, hojas, etiqueta sin letras) y lo pone encima. Describe forma, materiales, luz y colores para que combine con el diseño. Es la forma correcta de AGREGAR cosas.
4. {"op":"foto","n":0,"puntos":[[x,y],...]}  coloca la foto adjunta n, tal cual, dentro de ese contorno (para cambiar una foto por otra real). Preferida cuando adjuntan una foto.
5. {"op":"borrar","que":"","box":[]}  quita algo que está DIBUJADO dentro de una imagen y reconstruye el fondo. Para mover o cambiar un texto dibujado: "borrar" en su lugar + "texto" con lo mismo, letra por letra, en el lugar nuevo.
6. {"op":"cambiar","que":"","box":[] o "puntos":[[x,y],...],"instruccion":"","proteger":[{"nombre":"","puntos":[[x,y],...]}]}  modifica solo esa parte de una imagen.
Reglas:
- box y puntos lo más justos posible. "puntos" sigue la silueta con 12 a 40 puntos.
- En "cambiar", pon en "proteger" cada platillo con su plato, bebida, logotipo, persona, foto real o texto que caiga dentro o toque la zona y que no se pidió cambiar. Para cambiar el fondo usa una zona grande y protege todo lo demás.
- La comida, los logotipos y las personas NO se cambian salvo que la petición los nombre.
- Los elementos y textos nuevos no deben tapar comida, textos, logotipos ni caras. Usa espacios libres y orillas.
- Conserva palabras, precios, teléfonos y direcciones exactamente, salvo que pidan cambiarlos. Ortografía perfecta.
- Si hay una capa seleccionada y la petición es ambigua, se refiere a esa capa.
- Máximo 3 "cambiar" y 4 "elemento". Si no se puede cumplir, ops vacío y explica en reply.
- Fuentes disponibles: ${FONTS.join(', ')}.`;
function capas(objs) {
  const act = canvas.getActiveObjects();
  return objs.map((o, i) => { const b = o.getBoundingRect(true, true), d = { i, tipo: isText(o) ? 'texto' : isImg(o) ? 'imagen' : o.type === 'group' ? 'grupo' : 'figura', nombre: o.name || '', box: [b.left / W * 1000, b.top / H * 1000, b.width / W * 1000, b.height / H * 1000].map(Math.round) };
    if (isText(o)) { d.texto = String(o.text || '').slice(0, 300); d.tam = Math.round(o.fontSize * o.scaleY); d.fuente = o.fontFamily; d.align = o.textAlign; } if (o.visible === false) d.oculta = true; if (act.includes(o)) d.seleccionada = true; return d; });
}
const num = v => typeof v === 'number' && isFinite(v), lim = (v, a, b) => Math.max(a, Math.min(b, v));
const hex = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
function caja(b) { if (!Array.isArray(b) || b.length < 4 || !b.slice(0, 4).every(v => isFinite(+v))) return null; const x = lim(+b[0], 0, 990), y = lim(+b[1], 0, 990), w = lim(+b[2], 5, 1000 - x), h = lim(+b[3], 5, 1000 - y); return { x: x / 1000 * W, y: y / 1000 * H, w: w / 1000 * W, h: h / 1000 * H }; }
/* contorno de la IA → contorno pegado a la orilla real */
function silueta(pts, M) {
  if (!Array.isArray(pts)) return null; let p = pts.filter(a => Array.isArray(a) && isFinite(+a[0]) && isFinite(+a[1])).map(a => ({ x: lim(+a[0], 0, 1000) / 1000 * W, y: lim(+a[1], 0, 1000) / 1000 * H })); if (p.length < 3) return null;
  const X = p.map(a => a.x), Y = p.map(a => a.y), z = Math.min(Math.max(...X) - Math.min(...X), Math.max(...Y) - Math.min(...Y)); if (z < 4) return null;
  if (M && p.length > 5 && z > W * .03) try { const f = M.iw / W; p = imanLib.ajustar(M, p.map(a => ({ x: a.x * f, y: a.y * f })), Math.min(26 * Math.max(W, H) / 1400, z / 4) * f).map(a => ({ x: a.x / f, y: a.y / f })); } catch (e) { console.warn(e); }
  return { t: 'l', p, ex: true };
}
const zona = (o, M) => { const s = silueta(o.puntos, M); if (s) return s; const b = caja(o.box); return b && Object.assign({ t: 'r' }, b); };
const lados = s => { if (s.t === 'r') return s; const X = s.p.map(a => a.x), Y = s.p.map(a => a.y), x = Math.min(...X), y = Math.min(...Y); return { x, y, w: Math.max(...X) - x, h: Math.max(...Y) - y }; };

/* ---- objeto nuevo suelto, con transparencia real ---- */
async function elemento(op, qual) {
  const b = caja(op.box) || { w: W * .3, h: H * .3 }, r = b.w / b.h, size = r > 1.25 ? '1536x1024' : r < .8 ? '1024x1536' : '1024x1024', d = String(op.descripcion || op.nombre || '');
  const base = `Un solo elemento gráfico suelto para poner encima de un diseño publicitario: ${fondoFalso.sinTransp(d)}. Completo, centrado, sin cortarse en las orillas, ocupando casi toda la imagen, con bordes limpios. Sin letras, sin números, sin marco, sin escenario ni superficie debajo. PROHIBIDO dibujar una cuadrícula o tablero de cuadritos grises y blancos detrás.`;
  let u;
  if (settings.key && !altImg()) u = await aiGenerate({ prompt: base + ' Fondo transparente.', model: transpModel(), size, quality: qual, transparent: true, hist: false });
  else { const k = /verde|pino|hoja|rama|planta|nopal|lim[oó]n|cilantro|aguacate/i.test(d) ? 'magenta' : 'verde', [w, h] = size.split('x').map(Number); u = await chromaKeyURL(await altImage({ png: true, prompt: base + ` Fondo completamente liso de un solo color ${k === 'verde' ? 'verde croma puro (#00FF00)' : 'magenta puro (#FF00FF)'}, sin sombras ni degradados; el elemento NO lleva nada de ese color.`, w, h, quality: qual }), k); }
  const f = await fondoFalso.limpiaFondo(u, { sombra: true }); u = await trimTransparentURL(f.url); histAdd(u, { label: 'Elemento por partes', prompt: d }); return { u, sucio: !f.fondo };
}
/* foto real recortada al contorno, sin IA */
async function foto(url, s) {
  const im = await loadImg(url), b = lados(s), iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, k = lim(Math.min(iw / b.w, ih / b.h), 1, 3), c = document.createElement('canvas'); c.width = Math.max(2, Math.round(b.w * k)); c.height = Math.max(2, Math.round(b.h * k));
  const x = c.getContext('2d'); if (s.t === 'l') { x.beginPath(); s.p.forEach((p, i) => i ? x.lineTo((p.x - b.x) * k, (p.y - b.y) * k) : x.moveTo((p.x - b.x) * k, (p.y - b.y) * k)); x.closePath(); x.clip(); }
  const z = Math.max(c.width / iw, c.height / ih); x.imageSmoothingQuality = 'high'; x.drawImage(im, (c.width - iw * z) / 2, (c.height - ih * z) / 2, iw * z, ih * z);
  const o = await fabricImage(c.toDataURL('image/png')); o.set({ left: b.x, top: b.y, scaleX: b.w / c.width, scaleY: b.h / c.height, name: 'Foto real' }); return o;
}
async function capa(o, op) {
  if (isText(o)) {
    const s = {}; if (typeof op.texto === 'string' && op.texto.trim()) s.text = op.texto; if (hex(op.color)) s.fill = op.color; if (FONTS.includes(op.fuente)) s.fontFamily = op.fuente; if (['left', 'center', 'right'].includes(op.align)) s.textAlign = op.align;
    if (num(op.tam)) s.fontSize = lim(op.tam, W * .012, W * .4) / (o.scaleY || 1); if (num(op.w)) s.width = lim(op.w, 20, 1000) / 1000 * W / (o.scaleX || 1);
    if (s.fontSize) ['outerWidth', 'extrude', 'strokeWidth'].forEach(k => { if (o[k]) s[k] = o[k] * s.fontSize / o.fontSize; });
    o.set(s); if (s.fontFamily) { await ensureFonts([o]); fabric.util.clearFabricFontCache(); } if (o.autofit) { if (s.width) o.boxW = s.width; if (s.fontSize) o.baseFont = s.fontSize; } o.initDimensions(); if (o.autofit) runAutofit(o);
  } else { if (num(op.w)) { const b = o.getBoundingRect(true, true), k = lim(op.w, 10, 1000) / 1000 * W / b.width; o.set({ scaleX: o.scaleX * k, scaleY: o.scaleY * k }); } if (hex(op.color) && typeof o.fill === 'string') o.set('fill', op.color); }
  o.setCoords(); let b = o.getBoundingRect(true, true); const nx = num(op.x) ? op.x / 1000 * W : b.left, ny = num(op.y) ? op.y / 1000 * H : b.top;
  /* nada se sale del diseño, si cabe */
  const fx = b.width <= W && (num(op.x) || num(op.w)) ? lim(nx, 0, W - b.width) : nx, fy = b.height <= H && (num(op.y) || num(op.tam)) ? lim(ny, 0, H - b.height) : ny;
  o.set({ left: o.left + fx - b.left, top: o.top + fy - b.top }); o.setCoords();
}

async function send(txt, fromInput) {
  const refs = aib.refs.slice(), pics = refs.filter(r => !r.style), qual = q('#aibQ').value, objs = canvas.getObjects().filter(o => !o.temp);
  const stopIf = () => { if (busyCancelled) { const x = new Error('Operación cancelada.'); x.aborted = true; throw x; } };
  aibState(true, '⏳ Mirando el diseño…'); busy('Viendo qué parte hay que cambiar…');
  try {
    const mul = 1400 / Math.max(canvas.getWidth(), canvas.getHeight()), act = canvas.getActiveObjects(), user = `Lienzo: ${W}x${H}\nCapas (de atrás hacia adelante):\n${JSON.stringify(capas(objs))}\nFotos adjuntas: ${pics.length}${typeof curRules === 'string' && curRules ? '\nReglas del diseño: ' + curRules : ''}\n\nPetición: ${txt}`;
    if (act.length) { canvas.discardActiveObject(); canvas.renderAll(); }
    const shot = canvas.toCanvasElement(mul), M = imanLib.mapa(shot); if (act.length === 1) canvas.setActiveObject(act[0]);
    const cont = [{ type: 'text', text: user }, { type: 'image_url', image_url: { url: shot.toDataURL('image/jpeg', .9), detail: 'high' } }]; pics.slice(0, 4).forEach(r => cont.push({ type: 'image_url', image_url: { url: r.url, detail: 'low' } }));
    const plan = parseJsonLoose(await aiText(SYS(), cont), '{', '}'); stopIf();
    const ops = (Array.isArray(plan.ops) ? plan.ops : []).filter(o => o && o.op), de = k => ops.filter(o => o.op === k);
    const cam = de('cambiar').slice(0, 3), ele = de('elemento').slice(0, 4), bor = de('borrar').map(o => ({ o, s: zona(o, null) })).filter(x => x.s);
    /* lo que se borra se agrupa por imagen: una sola llamada */
    const G = new Map(); bor.forEach(x => { const t = areaIA.target([x.s]); if (t) { if (!G.has(t)) G.set(t, []); G.get(t).push(x); } });
    const pagadas = cam.length + ele.length + G.size; if (!ops.length) { busy(); return toast(plan.reply || 'No encontré qué cambiar. Dilo con más detalle, por ejemplo: "agrega esferas en la esquina de arriba".', 8000); }
    if (pagadas > 2) { busy(); if (!confirm(`Este cambio usa ${pagadas} imágenes de IA (cada una gasta crédito). ¿Continuar?`)) return; }
    /* 1) se prepara todo sin tocar el diseño */
    const nuevas = new Map(), src = o => nuevas.get(o), fallas = []; let paso = 0; const dice = m => busy(`${m}${pagadas > 1 ? ` (${++paso} de ${pagadas})` : ''}… (30 s a 2 min)`);
    const edita = async (img, shapes, o) => { const u = (await areaIA.edit(Object.assign({ img, el: src(img) || null, shapes, qual, n: 1 }, o)))[0]; nuevas.set(img, await loadImg(u)); };
    const pEle = ele.map(o => elemento(o, qual).then(r => ({ o, r }), e => { fallas.push(e); return null; })); if (pEle.length && !cam.length && !G.size) dice('Creando el elemento nuevo');
    for (const [img, l] of G) { dice('Quitando solo esa parte'); try { await edita(img, l.map(x => x.s), { protect: [], txt: `Borra por completo ${l.map(x => x.o.que || 'lo que hay en la zona').join('; ')} y reconstruye de forma natural el fondo que había detrás. No agregues textos ni objetos nuevos` }); } catch (e) { fallas.push(e); } stopIf(); }
    for (const o of cam) {
      const s = zona(o, o.puntos ? M : null), img = s && areaIA.target([s]); if (!img) { fallas.push(new Error('No encontré en qué imagen está esa parte.')); continue; } dice('Cambiando solo esa parte');
      const pro = (Array.isArray(o.proteger) ? o.proteger : []).map(p => p && zona(p, M)).filter(Boolean);
      try { await edita(img, [s], { justo: true, protect: pro, txt: o.instruccion || txt, pics, sty: refs.filter(r => r.style) }); } catch (e) { fallas.push(e); } stopIf();
    }
    const E = (await Promise.all(pEle)).filter(Boolean); stopIf();
    const hechas = nuevas.size + E.length + de('capa').length + de('texto').length + de('foto').length; if (!hechas) throw fallas[0] || new Error('No pude hacer el cambio. Intenta decirlo de otra forma.');
    /* 2) se aplica junto: un solo Ctrl+Z lo regresa */
    flushHistory(); restoring = true; const nuevos = [], sobre = () => { const a = canvas.getObjects(), i = a.findIndex(o => isText(o)); return i < 0 ? a.length : i; };
    try {
      for (const [img, im] of nuevas) if (canvas.getObjects().includes(img)) await replaceImageSrc(img, im.src, 'keep');
      for (const o of de('foto')) { const f = pics[+o.n || 0], s = zona(o, M); if (!f || !s) continue; const im = await foto(f.url, s), t = areaIA.target([s]), i = t ? canvas.getObjects().indexOf(t) + 1 : sobre(); canvas.insertAt(im, i); nuevos.push(im); }
      for (const { o, r } of E) { const im = await fabricImage(r.u), b = caja(o.box) || { x: W * .35, y: H * .35, w: W * .3, h: H * .3 }, k = Math.min(b.w / im.width, b.h / im.height); im.set({ scaleX: k, scaleY: k, left: b.x + (b.w - im.width * k) / 2, top: b.y + (b.h - im.height * k) / 2, name: String(o.nombre || 'Elemento IA').slice(0, 40) }); canvas.insertAt(im, sobre()); nuevos.push(im); }
      for (const o of de('capa')) { const c = objs[o.i]; if (!c || !canvas.getObjects().includes(c)) continue; if (o.borrar === true) canvas.remove(c); else await capa(c, o); }
      for (const o of de('texto')) { const b = caja(o.box); if (!b || !String(o.texto || '').trim()) continue; const s = String(o.texto).replace(/\\n/g, '\n'), n = s.split('\n').length, t = newText(s, { left: b.x, top: b.y, width: b.w, fontSize: num(o.tam) ? lim(o.tam, W * .012, W * .4) : b.h / n / 1.2, fontFamily: FONTS.includes(o.fuente) ? o.fuente : 'Montserrat', fill: hex(o.color) ? o.color : '#ffffff', textAlign: ['left', 'center', 'right'].includes(o.align) ? o.align : 'center', name: 'Texto: ' + s.slice(0, 24), autofit: true, maxLines: Math.max(n, Math.round(b.h / ((num(o.tam) ? o.tam : b.h / n) * 1.2)) || 1) }); await ensureFonts([t]); fabric.util.clearFabricFontCache(); runAutofit(t); canvas.add(t); nuevos.push(t); }
    } finally { restoring = false; }
    busy(); refreshFonts(); if (nuevos.length === 1 && !isText(nuevos[0])) canvas.setActiveObject(nuevos[0]); canvas.requestRenderAll(); histLabel = 'IA por partes'; pushHistory(); renderLayers(); renderProps();
    aib.refs = aib.refs.filter(r => !refs.includes(r)); aibRefs(); if (fromInput) q('#aibIn').value = '';
    toast((fallas.length ? '⚠ Una parte no salió: ' + aiErrorMsg(fallas[0]) + ' · Lo demás sí quedó' : '✅ ' + (plan.reply || 'Listo, solo cambié esa parte')) + ' (Ctrl+Z regresa)', 8000);
    if (E.some(x => x.r.sucio)) toast('⚠ Un elemento trae fondo que no reconocí. Selecciónalo y usa «🔤 Recortar letras y objetos».', 8000);
  } catch (e) { alertErr(e); } finally { busy(); aibState(false); }
}
/* pedidos que ya resuelve la app sin dibujar (deshacer, guardar, recortar…) siguen su camino */
const mio = (txt, refs) => applies() && !areaIA.on() && !!txt && !chatIntent(txt) && !(refs.length && refs.every(r => r.style));
window.partesIA = { send, ui, mio, on: () => on };
aibUpd();
})();
