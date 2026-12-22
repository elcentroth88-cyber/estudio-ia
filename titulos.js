/* =========================================================
   Títulos 3D y letras grandes: galería de estilos con vista previa.
   Un clic agrega el título, o cambia el estilo del texto elegido.
   Las medidas van en proporción al tamaño de la letra.
   ========================================================= */
(function () {
'use strict';
if (typeof canvas === 'undefined' || !fabric.FancyText) return;

/* g: relleno (color o degradado) · s: contorno fino [color, grosor] · o: borde exterior [color, grosor]
   x: volumen 3D [color, fondo] · d: sombra · gl: brillo [color, fuerza] · fx: efecto [nombre, color] */
const F = { anton: ['Anton', 400], archivo: ['Archivo Black', 400], bangers: ['Bangers', 400], bebas: ['Bebas Neue', 400], lobster: ['Lobster', 400], pacifico: ['Pacifico', 400], russo: ['Russo One', 400], mont: ['Montserrat', 900], popp: ['Poppins', 900], play: ['Playfair Display', 900], osw: ['Oswald', 700] };
const S = [
  /* 3D */
  ['3d', 'Oro macizo', 'anton', { g: ['#fff8c9', '#ffd84a', '#f2a100', '#b35a00'], s: ['#7a3a00', .015], x: ['#7a3d00', .14], d: 1 }],
  ['3d', 'Oro y rojo', 'anton', { g: ['#fff6b0', '#ffcf2e', '#e08a00'], s: ['#7a2a00', .015], o: ['#ffffff', .05], x: ['#9e0b0b', .12], d: 1 }],
  ['3d', 'Plata cromo', 'russo', { g: ['#ffffff', '#cfd6de', '#7d8791', '#f4f7fa', '#9aa3ad'], s: ['#2b3036', .015], x: ['#30363d', .12], d: 1 }],
  ['3d', 'Bronce', 'archivo', { g: ['#ffe0bd', '#d68a47', '#8a4a1c'], s: ['#4a2408', .015], x: ['#4a2408', .12], d: 1 }],
  ['3d', 'Rojo pasión', 'anton', { g: ['#ff5a4a', '#d40000'], o: ['#ffffff', .05], x: ['#6e0000', .13], d: 1 }],
  ['3d', 'Azul eléctrico', 'russo', { g: ['#7fe3ff', '#0a84ff', '#0647b8'], o: ['#ffffff', .045], x: ['#052a6b', .12], d: 1 }],
  ['3d', 'Verde lima', 'archivo', { g: ['#e9ff70', '#63d121', '#1f8a0d'], o: ['#10330a', .055], x: ['#0c2a07', .11], d: 1 }],
  ['3d', 'Morado fiesta', 'bangers', { g: ['#f3b0ff', '#a23bff', '#5a12b8'], o: ['#ffffff', .05], x: ['#2e0a63', .13], d: 1 }],
  ['3d', 'Naranja fuego', 'bangers', { g: ['#fff176', '#ff9100', '#e53900'], o: ['#3a0d00', .055], x: ['#7a1f00', .13], d: 1 }],
  ['3d', 'Rosa chicle', 'popp', { g: ['#ffd1ea', '#ff5fb0', '#e0167f'], o: ['#ffffff', .055], x: ['#8a0a4d', .11], d: 1 }],
  ['3d', 'Blanco bloque', 'anton', { g: '#ffffff', x: ['#111111', .15], d: 1 }],
  ['3d', 'Negro lujo', 'mont', { g: ['#4a4a4a', '#0a0a0a'], s: ['#ffd34a', .02], x: ['#a87400', .1], d: 1 }],
  ['3d', 'Navidad', 'play', { g: ['#ff6b5e', '#c20012'], o: ['#fff6d8', .05], x: ['#0f5a26', .13], d: 1 }],
  ['3d', 'Hielo', 'russo', { g: ['#ffffff', '#c9f1ff', '#72cdf2'], s: ['#1c6f9c', .018], x: ['#1c6f9c', .12], d: 1 }],
  /* grandes para títulos */
  ['grande', 'Impacto blanco', 'anton', { g: '#ffffff', d: 1 }],
  ['grande', 'Amarillo cartel', 'anton', { g: '#ffd400', o: ['#000000', .06], x: ['#000000', .05] }],
  ['grande', 'Doble borde', 'archivo', { g: '#e10600', s: ['#ffffff', .03], o: ['#111111', .09], d: 1 }],
  ['grande', 'Sombra roja', 'bebas', { g: '#ffffff', x: ['#e10600', .09] }],
  ['grande', 'Sombra amarilla', 'mont', { g: '#111111', x: ['#ffcc00', .09] }],
  ['grande', 'Sello azul', 'osw', { g: '#ffffff', o: ['#0b3d91', .09], d: 1 }],
  ['grande', 'Oferta', 'bangers', { g: ['#fff36b', '#ffb300'], o: ['#c40000', .085], x: ['#5c0000', .07], d: 1 }],
  ['grande', 'Atardecer', 'bebas', { g: ['#ffe259', '#ff7a45', '#e0307a'], d: 1 }],
  ['grande', 'Océano', 'archivo', { g: ['#a8fff0', '#19b5c9', '#1560bd'], o: ['#ffffff', .04], d: 1 }],
  ['grande', 'Oro elegante', 'play', { g: ['#fbeeb0', '#d4a12a', '#f7dd7e', '#a97c14'], d: 1 }],
  ['grande', 'Solo contorno', 'mont', { g: 'rgba(0,0,0,0)', s: ['#ffffff', .03] }],
  ['grande', 'Caja amarilla', 'anton', { g: '#111111', fx: ['bg', '#ffd400'] }],
  ['grande', 'Caja roja', 'osw', { g: '#ffffff', fx: ['bg', '#d40000'] }],
  /* divertidos y neón */
  ['fiesta', 'Cómic', 'bangers', { g: '#ffffff', o: ['#111111', .08], x: ['#ff2d55', .09] }],
  ['fiesta', 'Taquería', 'lobster', { g: ['#fff6b0', '#ffc400'], o: ['#8a1200', .07], x: ['#3d0800', .09], d: 1 }],
  ['fiesta', 'Script blanco', 'pacifico', { g: '#ffffff', o: ['#d40055', .06], d: 1 }],
  ['fiesta', 'Script dorado', 'lobster', { g: ['#fff3b0', '#e9a800'], s: ['#6b3f00', .015], x: ['#4d2c00', .07], d: 1 }],
  ['fiesta', 'Neón rosa', 'pacifico', { g: '#ffe3f4', gl: ['#ff1f9a', 75] }],
  ['fiesta', 'Neón azul', 'bebas', { g: '#e8fdff', gl: ['#00c8ff', 75] }],
  ['fiesta', 'Neón verde', 'russo', { g: '#efffe8', gl: ['#39ff14', 70] }],
  ['fiesta', 'Retro', 'lobster', { g: '#ffe8c2', fx: ['splice', '#ff6a3d'] }],
  ['fiesta', 'Glitch', 'russo', { g: '#ffffff', fx: ['glitch', '#ffffff'] }],
  ['fiesta', 'Eco', 'bebas', { g: '#ffd400', fx: ['echo', '#ffd400'] }],
  ['fiesta', 'Dulce', 'popp', { g: ['#8ef6ff', '#b78bff', '#ff8ad0'], o: ['#ffffff', .07], x: ['#5b2a86', .08], d: 1 }]
];

function apply(o, i, keepFont) {
  const st = S[i], d = st[3], fs = o.fontSize, px = v => Math.round(v * fs * 10) / 10;
  if (!keepFont) { o.set({ fontFamily: F[st[2]][0], fontWeight: F[st[2]][1], fontStyle: 'normal', styles: {} }); }
  o.set({
    fill: Array.isArray(d.g) ? makeGrad(d.g) : d.g, stroke: d.s ? d.s[0] : null, strokeWidth: d.s ? px(d.s[1]) : 0,
    outerColor: d.o ? d.o[0] : '#ffffff', outerWidth: d.o ? px(d.o[1]) : 0, extrudeColor: d.x ? d.x[0] : '#000000', extrude: d.x ? px(d.x[1]) : 0,
    dropShadow: !!d.d, glow: d.gl ? d.gl[1] : 0, glowColor: d.gl ? d.gl[0] : '#00e5ff', tfx: d.fx ? d.fx[0] : 'none', fxColor: d.fx ? d.fx[1] : '#000000', shadow: null
  });
  o.initDimensions(); o.setCoords(); o.dirty = true;
}

/* la letra se achica hasta que ninguna palabra se corte */
function fitWidth(o, text, maxW) {
  const c = document.createElement('canvas').getContext('2d');
  c.font = `${o.fontWeight} ${o.fontSize}px "${o.fontFamily}"`;
  const widest = Math.max(...String(text).split('\n').map(l => c.measureText(l).width));
  if (widest > maxW * 0.96) o.set({ fontSize: Math.max(12, Math.floor(o.fontSize * maxW * 0.96 / widest)) });
  o.set({ width: maxW }); o.initDimensions();
}

async function add(i, text) {
  const st = S[i];
  try { await document.fonts.load(`${F[st[2]][1]} 80px "${F[st[2]][0]}"`); } catch (e) {}
  const sel = canvas.getActiveObjects().filter(isText);
  if (sel.length) {
    const keep = !dlg.querySelector('#ttFont').checked;
    sel.forEach(o => apply(o, i, keep));
  } else {
    const o = new fabric.FancyText(text, { left: W * 0.05, top: H * 0.12, width: W * 0.9, fontSize: Math.round(W * 0.15), fontFamily: F[st[2]][0], fontWeight: F[st[2]][1], textAlign: 'center', lineHeight: 1.05, name: 'Título' });
    fitWidth(o, text, W * 0.9); apply(o, i, false); canvas.add(o); canvas.setActiveObject(o);
  }
  canvas.requestRenderAll(); histLabel = 'Título ' + st[1]; pushHistory(); renderLayers(); renderProps();
  toast(sel.length ? `✨ Estilo “${st[1]}” aplicado` : `✨ Título “${st[1]}” agregado. Doble clic para escribir.`);
}

/* ---- galería ---- */
const css = document.createElement('style');
css.textContent = `#dlgTit{width:min(900px,94vw);max-height:88vh}
#dlgTit .tt-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px}
#dlgTit .tt-bar input[type=text]{flex:1;min-width:180px}
#dlgTit .tt-bar button.on{border-color:var(--acc);color:var(--acc)}
#ttGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px;max-height:56vh;overflow:auto}
#ttGrid button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px;background:#3a2a22;border:1px solid #ffffff1f;border-radius:10px}
#ttGrid button:nth-child(even){background:#1f2a3d}
#ttGrid button:hover{border-color:var(--acc)}
#ttGrid img{width:100%;height:auto;display:block}
#ttGrid small{font-size:11px;color:#fff;opacity:.85}`;
document.head.appendChild(css);
const dlg = document.createElement('dialog'); dlg.id = 'dlgTit';
dlg.innerHTML = `<div class="db"><h3 style="margin:0 0 8px">🔠 Títulos 3D y letras grandes <span class="muted" style="font-size:12px;font-weight:400">(${S.length} estilos)</span></h3>
<div class="tt-bar"><input type="text" id="ttText" maxlength="60" placeholder="Escribe tu título…"><button type="button" data-cat="" class="on">Todos</button><button type="button" data-cat="3d">3D</button><button type="button" data-cat="grande">Grandes</button><button type="button" data-cat="fiesta">Divertidos y neón</button></div>
<label style="display:flex;gap:6px;align-items:center;margin-bottom:8px;font-size:12px"><input type="checkbox" id="ttFont" checked> Si tengo un texto elegido, cambiar también su tipo de letra</label>
<div id="ttGrid"></div>
<div style="text-align:right;margin-top:10px"><button type="button" data-close>Cerrar</button></div></div>`;
document.body.appendChild(dlg);
const grid = dlg.querySelector('#ttGrid'), input = dlg.querySelector('#ttText');
let cat = '', run = 0;

function preview(i, text) {
  const st = S[i], c = new fabric.StaticCanvas(null, { width: 380, height: 130, enableRetinaScaling: false });
  const o = new fabric.FancyText(text, { originX: 'center', originY: 'center', left: 190, top: 62, width: 340, fontSize: 64, fontFamily: F[st[2]][0], fontWeight: F[st[2]][1], textAlign: 'center' });
  fitWidth(o, text, 340); apply(o, i, false); c.add(o); c.renderAll(); const url = c.toDataURL({ format: 'png' }); c.dispose(); return url;
}
async function draw() {
  const mine = ++run, text = (input.value.trim() || 'TÍTULO').slice(0, 22);
  await Promise.all(Object.values(F).map(([f, w]) => document.fonts.load(`${w} 60px "${f}"`).catch(() => {})));
  if (mine !== run) return; grid.innerHTML = '';
  S.forEach((st, i) => {
    if (cat && st[0] !== cat) return;
    const b = document.createElement('button'); b.type = 'button'; b.dataset.i = i;
    b.innerHTML = `<img alt=""><small></small>`; b.querySelector('img').src = preview(i, text); b.querySelector('small').textContent = st[1];
    b.onclick = () => { dlg.close(); add(i, input.value.trim() || 'TU TÍTULO').catch(alertErr); };
    grid.appendChild(b);
  });
}
dlg.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { cat = b.dataset.cat; dlg.querySelectorAll('[data-cat]').forEach(x => x.classList.toggle('on', x === b)); draw(); });
let t = null; input.oninput = () => { clearTimeout(t); t = setTimeout(draw, 250); };
function open() {
  const sel = canvas.getActiveObjects().filter(isText);
  input.value = sel.length === 1 ? String(sel[0].text).replace(/\s+/g, ' ').slice(0, 60) : input.value;
  dlg.showModal(); draw();
}
const btn = document.getElementById('tTitles'); if (btn) btn.onclick = open;
window.titulos3d = { open, add, count: S.length };
})();
