/* =========================================================
   ✨ Diseño completo PRO: pasos, cliente compacto, pedidos guardados,
   sugerir frases, arrastrar fotos a frases, preferencias por cliente,
   resumen antes de generar y varios tamaños a la vez.
   No quita nada: solo acomoda el panel y agrega funciones.
   ========================================================= */
(function () {
'use strict';
const $ = s => document.querySelector(s);
const dlg = $('#dlgGen'); if (!dlg) return;
const body = dlg.querySelector('.db'), foot = dlg.querySelector('.df');
const lsGet = (k, d) => { try { const v = localStorage.getItem('eia_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem('eia_' + k, JSON.stringify(v)); } catch (e) {} };
const escH = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const T = (m, t) => { try { toast(m, t || 4000); } catch (e) {} };

/* ---------------- estilos ---------------- */
const css = `
#dlgGen{width:min(860px,96vw)}
#gpSteps{display:flex;gap:6px;margin:0 0 12px;position:sticky;top:-14px;z-index:3;background:var(--panel);padding:6px 0 8px;border-bottom:1px solid var(--line)}
#gpSteps button{flex:1;display:flex;align-items:center;gap:8px;justify-content:flex-start;padding:8px 10px;border-radius:10px;background:#ffffff05;border:1px solid #ffffff12;color:var(--muted);font-size:12.5px;white-space:nowrap}
#gpSteps button b{display:inline-flex;width:22px;height:22px;border-radius:50%;align-items:center;justify-content:center;background:#ffffff12;color:var(--txt);font-size:11.5px;flex-shrink:0}
#gpSteps button.on{border-color:var(--acc);color:var(--txt);background:#ffcc0012}#gpSteps button.on b{background:var(--acc);color:#111}
#gpSteps button.done b{background:#2fbf71;color:#fff}
.gpStep{display:none}.gpStep.on{display:block}
.gpH{font-size:15px;font-weight:800;margin:2px 0 2px}.gpSub{font-size:12px;color:var(--muted);margin:0 0 10px}
#gpClientCard{display:none;align-items:center;gap:12px;padding:10px 12px;border:1px solid #ffffff14;border-radius:12px;background:#ffffff06;margin:8px 0 4px}
#gpClientCard .lg{width:54px;height:54px;border-radius:10px;background:#fff center/contain no-repeat;flex-shrink:0;display:flex;align-items:center;justify-content:center;color:#999;font-size:20px}
#gpClientCard .tx{flex:1;min-width:0}#gpClientCard b{font-size:14px}#gpClientCard small{display:block;color:var(--muted);font-size:11.5px;line-height:1.35;margin-top:2px}
#gpOptToggle{font-size:11.5px;padding:3px 9px;border-radius:20px;background:transparent;border:1px solid #ffffff18;color:var(--muted)}
#gpOrders{display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:8px 10px;border:1px dashed #ffffff20;border-radius:10px;margin:0 0 12px;font-size:12px}
#gpOrders select{flex:1;min-width:180px;width:auto}
#gpSizes{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 10px}
#gpSizes label{display:flex;align-items:center;gap:6px;margin:0;padding:7px 10px;border:1px solid #ffffff14;border-radius:10px;font-size:12px;cursor:pointer;background:#ffffff05}
#gpSizes label:has(input:checked){border-color:var(--acc);background:#ffcc0010}
#gpSizes input{width:auto;margin:0}
#gpSummary{border:1px solid #ffffff14;border-radius:12px;padding:10px 12px;background:#ffffff06;font-size:12.5px;line-height:1.6;margin:8px 0}
#gpSummary b{color:var(--acc)}#gpSummary .warn{color:#ff9f7a}
#gpSuggest{font-size:12px;padding:4px 10px}
#gpSugBox{display:none;border:1px solid #8b5cf655;border-radius:10px;padding:8px;margin:-4px 0 10px;background:#8b5cf610}
#gpSugBox .gpSugList{display:flex;flex-direction:column;gap:3px;max-height:240px;overflow:auto;margin:4px 0}
#gpSugBox label{display:flex;gap:8px;align-items:center;margin:0;font-size:12.5px;padding:3px 4px;border-radius:6px;color:var(--txt)}
#gpSugBox label:hover{background:#ffffff0a}#gpSugBox input{width:auto;margin:0}
#genPhrPicList [data-gprow].gpOver{border-color:var(--acc)!important;background:#ffcc0014}
#gpNav{display:flex;gap:6px;margin-right:auto}
#gpSea{border:1px solid #2fbf7155;border-radius:12px;padding:8px 12px;margin:10px 0;background:#2fbf7108}#gpSea>summary{cursor:pointer;font-weight:800;font-size:13.5px}#gpSea h5{margin:12px 0 5px;font-size:12px;color:var(--muted);font-weight:700}#gpSea .chips{display:flex;flex-wrap:wrap;gap:5px}#gpSea .chips button{font-size:11.5px;padding:4px 10px;border-radius:20px;background:#ffffff08;border:1px solid #ffffff18;color:var(--txt);display:inline-flex;align-items:center;gap:6px}#gpSea .chips button.rec{border-color:#2fbf71}#gpSea .chips button.on{background:var(--acc);color:#111;border-color:var(--acc);font-weight:700}#gpSea .sw{display:inline-flex;border-radius:6px;overflow:hidden;border:1px solid #ffffff30}#gpSea .sw i{width:13px;height:16px}
#gpPro{border:1px solid #ffcc0040;border-radius:12px;padding:8px 12px;margin:10px 0;background:#ffcc0008}
#gpPro>summary{cursor:pointer;font-weight:800;font-size:13.5px}
#gpPro h5{margin:12px 0 5px;font-size:12px;color:var(--muted);font-weight:700}
#gpPro .chips{display:flex;flex-wrap:wrap;gap:5px}
#gpPro .chips button{font-size:11.5px;padding:4px 10px;border-radius:20px;background:#ffffff08;border:1px solid #ffffff18;color:var(--txt)}
#gpPro .chips button.on{background:var(--acc);color:#111;border-color:var(--acc);font-weight:700}
#gpPro .chips.idea button{text-align:left;border-radius:10px}
#gpPro .gpF{display:grid;grid-template-columns:1fr 1fr;gap:6px 10px}
#gpPro .gpF label{margin:0;font-size:11.5px}
#gpProNote{font-size:11.5px;color:var(--muted);margin:6px 0 0}
`;
const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

/* ---------------- piezas existentes ---------------- */
const lab = id => { const e = document.getElementById(id); return e ? (e.closest('label') || e) : null; };
const P = {
  enhance: $('#genEnhance') && $('#genEnhance').parentElement,
  fut: $('#genFut'),
  client: $('#genClient') && $('#genClient').closest('fieldset'),
  quick: $('#genQuick'),
  prompt: lab('genPrompt'),
  gm1: $('#gm1') && $('#gm1').closest('.radio'), gm2: $('#gm2') && $('#gm2').closest('.radio'),
  texts: lab('genTexts'),
  refs: lab('genRefs'), bgs: lab('genBgs'),
  logo: $('#genLogo') && $('#genLogo').closest('fieldset'),
  elems: lab('genElems'),
  styBox: $('#genStyBox'), style: lab('genStyle'), stySave: $('#genStySave') && $('#genStySave').parentElement,
  nq: $('#genN') && $('#genN').closest('.grid2'),
  gvTitle: dlg.querySelector('.gvTitle'), gvCards: $('#genVarCards'), gvMore: dlg.querySelector('.gvMore'), gvSel: lab('genVar'),
  phr: $('#genPhrBox'), phrPics: $('#genPhrPicBox'), varBox: $('#genVarBox'),
  costP: $('#genCost') && $('#genCost').closest('p')
};

/* ---------------- pasos ---------------- */
const STEPS = [['cliente', 'Cliente'], ['contenido', 'Contenido'], ['estilo', 'Estilo'], ['generar', 'Generar']];
const bar = document.createElement('div'); bar.id = 'gpSteps';
bar.innerHTML = STEPS.map((s, i) => `<button type="button" data-gs="${i}"><b>${i + 1}</b>${s[1]}</button>`).join('');
const secs = STEPS.map(() => { const d = document.createElement('div'); d.className = 'gpStep'; return d; });
const head = (t, sub) => { const d = document.createElement('div'); d.innerHTML = `<div class="gpH">${t}</div><div class="gpSub">${sub}</div>`; return d; };
const put = (k, ...els) => els.forEach(e => { if (e) secs[k].appendChild(e); });

/* 1 · Cliente */
const orders = document.createElement('div'); orders.id = 'gpOrders';
orders.innerHTML = `<span>📂 Pedidos guardados:</span><select id="gpOrderSel"><option value="">(elige uno para cargarlo)</option></select><button type="button" id="gpOrderLoad">Cargar</button><button type="button" id="gpOrderDel" title="Borrar el pedido elegido">🗑</button>`;
const card = document.createElement('div'); card.id = 'gpClientCard';
card.innerHTML = `<div class="lg" id="gpCLogo">🏪</div><div class="tx"><b id="gpCName"></b><small id="gpCInfo"></small></div><button type="button" id="gpOptToggle">⚙ Qué datos poner</button>`;
put(0, head('① ¿Para qué cliente es?', 'Sus datos, logo y colores se ponen solos. Si es un pedido de cada semana, cárgalo de "Pedidos guardados".'), orders, P.client, P.fut);
if (P.client) { const info = $('#genClientInfo'); P.client.insertBefore(card, $('#genClientOpts')); if (info) info.style.display = 'none'; }

/* ---------------- ⚙ Opciones PRO + 💡 ideas ---------------- */
const PRO = [
  { k: 'amb', t: 'Ambiente y luz', m: 0, o: [['Cálido y acogedor', 'ambiente cálido y acogedor con luz dorada suave'], ['Nocturno con neón', 'ambiente nocturno con luces de neón y reflejos'], ['Luminoso y fresco', 'ambiente luminoso, fresco y limpio con luz natural brillante'], ['Rústico de madera', 'ambiente rústico con madera, manteles de tela y aspecto artesanal'], ['Elegante oscuro', 'ambiente oscuro y elegante con acentos dorados y sombras suaves']] },
  { k: 'let', t: 'Letras del título', m: 0, o: [['3D dorado', 'título con letras 3D doradas con brillo y profundidad'], ['Neón', 'título con letras de neón brillante'], ['Fuego', 'título con letras con efecto de fuego y brasas'], ['Pintadas a mano', 'título con letras estilo rotulado a mano, de taquería tradicional'], ['Moderno limpio', 'título con tipografía moderna, limpia y muy legible']] },
  { k: 'tip', t: 'Tipografía (para que todos tus diseños salgan iguales)', m: 0, o: [['Fuentes de mi marca', () => { const b = (typeof brandById === 'function' && brandById($('#genClient').value)) || {}; return 'tipografía de marca: los títulos con letras tipo ' + (b.fontTitle || 'Anton') + ' y todos los demás textos tipo ' + (b.fontText || 'Poppins') + ', siempre las mismas en todo el diseño'; }], ['Gruesa y condensada', 'una sola familia tipográfica: títulos en letras gruesas y condensadas estilo cartel, y datos de contacto en sans-serif condensada en negritas, nítida, sin 3D ni efectos'], ['Redondeada y amable', 'una sola familia tipográfica redondeada y amable: títulos gruesos redondeados y datos de contacto en la misma familia, nítida y muy legible'], ['Script y limpia', 'títulos en letra script rotulada y todos los demás textos en una sans-serif limpia, siempre el mismo par de tipografías']] },
  { k: 'comp', t: 'Composición', m: 0, o: [['Platillo grande al centro', 'platillo muy grande al centro como protagonista'], ['Platillo en diagonal', 'platillo en diagonal con movimiento y dinamismo'], ['Título arriba, platillo abajo', 'título grande arriba y platillo grande abajo'], ['Platillo a un lado', 'platillo a un lado y los textos en el otro lado'], ['Vista desde arriba', 'vista cenital (desde arriba) con el platillo sobre la mesa']] },
  { k: 'fon', t: 'Fondo', m: 0, o: [['Interior del local', 'fondo del interior de una taquería, desenfocado'], ['Madera', 'fondo de mesa de madera'], ['Color con degradado', 'fondo de color liso con degradado y destellos'], ['Papel picado', 'fondo festivo con papel picado mexicano'], ['Cocina difuminada', 'fondo de cocina con comal y flamas desenfocadas']] },
  { k: 'fx', t: 'Efectos (puedes marcar varios)', m: 1, o: [['Vapor', 'vapor saliendo de la comida'], ['Fuego', 'llamas y brasas alrededor'], ['Ingredientes volando', 'ingredientes volando alrededor del platillo'], ['Destellos', 'destellos y brillos dorados'], ['Listones', 'listones dorados decorativos'], ['Salpicaduras', 'salpicaduras de salsa'], ['Gotas frescas', 'gotas de agua frescas sobre los ingredientes']] },
  { k: 'int', t: 'Intensidad', m: 0, o: [['Sobrio', 'diseño más sobrio y limpio, con pocos adornos'], ['Muy llamativo', 'diseño muy llamativo, lleno de energía, con muchos destellos y adornos']] },
  { k: 'real', t: 'Foto', m: 1, o: [['Foto real de estudio', 'la comida debe verse como fotografía real de estudio, nítida y apetitosa, sin aspecto de ilustración'], ['Sin personas', 'no incluyas personas']] }
];
const IDEAS = [
  'Torta al pastor: pan crujiente, carne jugosa y queso derretido, con vapor y brillo',
  'Tacos al pastor con piña, cilantro y salsa en tabla de madera, ambiente de taquería',
  'Promo 2x1 en tacos: platillo grande y sello de oferta muy llamativo',
  'Martes de taquiza: variedad de tacos con salsas y limones, ambiente de fiesta',
  'Servicio a domicilio: bolsa de entrega y tacos humeantes, mensaje de "te lo llevamos"',
  'Combo familiar: charola con tacos, refrescos y salsas para compartir',
  'Antojo de noche: tacos con ambiente nocturno y luces, abierto hasta medianoche',
  'Fin de semana de futbol: tacos y botanas para ver el partido con los amigos',
  'Nuevo platillo: presentación espectacular con fuego y letras de "NUEVO"',
  'Aniversario de la taquería: ambiente de celebración con globos, listones y destellos',
  'Reto del picante: tacos con salsa roja y chiles, llamas y mucha energía',
  'Menú del día: platillo del día bonito y claro, con espacio limpio para precios'
];
const IDEA_NAME = x => { const t = x.split(':')[0]; return t.length > 34 ? t.slice(0, 32).replace(/[ ,]+\S*$/, '') + '…' : t; };
const proSel = {};
const proBox = document.createElement('details'); proBox.id = 'gpPro'; proBox.open = true;
proBox.innerHTML = `<summary>⚙ Opciones PRO · 💡 Ideas para tus diseños</summary>
<h5>💡 Ideas (un clic las pone en "¿Qué diseño quieres?")</h5>
<div class="chips idea" id="gpIdeas">${IDEAS.map((x, i) => `<button type="button" data-idea="${i}">${escH(IDEA_NAME(x))}</button>`).join('')}</div>
<div class="chips idea" id="gpIdeasAI" style="margin-top:5px"></div>
<div style="margin-top:6px"><button type="button" id="gpIdeasMore" class="ai">✨ Más ideas con IA para este cliente</button></div>
${PRO.map(g => `<h5>${g.t}</h5><div class="chips" data-pg="${g.k}">${g.o.map((o, i) => `<button type="button" data-pi="${i}">${escH(o[0])}</button>`).join('')}</div>`).join('')}
<h5>Textos que quieres que salgan (solo si usas "Con estos textos exactos")</h5>
<div class="gpF"><label>Sello o etiqueta<input id="proSeal" placeholder="NUEVO · PROMO · SOLO HOY"></label><label>Promoción<input id="proPromo" placeholder="2x1 los martes"></label><label>Precio<input id="proPrice" placeholder="Solo $85"></label><label>Llamado a la acción<input id="proCta" placeholder="Pide por WhatsApp"></label></div>
<div class="muted" style="font-size:11.5px;margin-top:4px">💡 Para que todos queden idénticos: elige una tipografía arriba (se recuerda por cliente) y, en el paso ③, guarda un diseño que te guste en “Estilo a imitar”.</div><div id="gpProNote"></div><div class="row" style="margin:6px 0 0"><button type="button" id="gpProClear">Quitar todas las opciones PRO</button></div>`;
/* ---------------- 🎄 Temporada y 🎨 colores ---------------- */
/* n nombre · m meses en que toca · s escena · a adornos · c paletas que mejor le van (índices de PALS) */
const SEAS = [
  { n: '🎄 Navidad', m: [12], s: 'temática navideña cálida y elegante', c: [0, 1, 2, 3], a: [['Esferas', 'esferas navideñas brillantes'], ['Ramas de pino', 'ramas de pino con piñas en las esquinas'], ['Luces', 'series de luces cálidas desenfocadas al fondo'], ['Nochebuenas', 'flores de nochebuena rojas'], ['Nieve', 'copos de nieve cayendo suavemente'], ['Moños y regalos', 'regalos con moños de listón'], ['Bastones de dulce', 'bastones de caramelo'], ['Piñata y ponche', 'piñata de siete picos y ponche navideño mexicano'], ['Gorro de Santa', 'un gorro de Santa Claus colocado con gracia sobre un elemento'], ['Estrella dorada', 'una estrella dorada luminosa']] },
  { n: '🎆 Año Nuevo', m: [12, 1], s: 'celebración elegante de Año Nuevo', c: [4, 0, 5], a: [['Fuegos artificiales', 'fuegos artificiales dorados en el cielo'], ['Confeti', 'confeti dorado y serpentinas'], ['Copas de brindis', 'copas de brindis con burbujas'], ['Reloj', 'un reloj cerca de la medianoche'], ['Doce uvas', 'racimos de uvas'], ['Globos', 'globos dorados y negros']] },
  { n: '👑 Día de Reyes', m: [1], s: 'temática de Día de Reyes', c: [0, 5, 2], a: [['Rosca de Reyes', 'una rosca de Reyes con fruta cristalizada'], ['Coronas', 'tres coronas doradas'], ['Estrella de Belén', 'una estrella brillante en el cielo nocturno'], ['Chocolate caliente', 'tazas de chocolate caliente con vapor'], ['Regalos', 'regalos envueltos']] },
  { n: '💘 Amor y amistad', m: [2], s: 'temática romántica de Día del Amor y la Amistad', c: [6, 7], a: [['Corazones', 'corazones de distintos tamaños'], ['Rosas', 'rosas rojas y pétalos'], ['Velas', 'velas encendidas de cena romántica'], ['Globos de corazón', 'globos en forma de corazón'], ['Listones', 'listones de satín']] },
  { n: '🌸 Primavera', m: [3, 4], s: 'temática primaveral fresca y alegre', c: [8, 7, 9], a: [['Flores', 'flores de colores en las orillas'], ['Mariposas', 'mariposas'], ['Hojas verdes', 'hojas verdes frescas'], ['Luz de sol', 'rayos suaves de sol']] },
  { n: '🎈 Día del Niño', m: [4], s: 'temática infantil divertida de Día del Niño', c: [9, 8], a: [['Globos', 'globos de colores'], ['Confeti', 'confeti de colores'], ['Juguetes', 'juguetes tradicionales mexicanos'], ['Dulces', 'dulces y paletas'], ['Papalotes', 'papalotes en el cielo']] },
  { n: '💐 Día de las Madres', m: [5], s: 'temática tierna y elegante de Día de las Madres', c: [7, 6, 0], a: [['Ramo de flores', 'un ramo de flores elegante'], ['Pétalos', 'pétalos cayendo'], ['Corazones', 'corazones delicados'], ['Listón y regalo', 'un regalo con moño'], ['Perlas y brillos', 'brillos suaves y perlas']] },
  { n: '👔 Día del Padre', m: [6], s: 'temática sobria y varonil de Día del Padre', c: [10, 4], a: [['Tarro de cerveza', 'tarros de cerveza fría'], ['Parrilla', 'parrilla con carne y brasas'], ['Bigote y sombrero', 'íconos de bigote y sombrero'], ['Corbata', 'una corbata']] },
  { n: '🏖 Verano', m: [6, 7, 8], s: 'temática de verano fresca y soleada', c: [9, 11], a: [['Palmeras', 'hojas de palmera'], ['Hielos y gotas', 'hielos y gotas de agua fresca'], ['Fruta fresca', 'rebanadas de fruta fresca'], ['Sol', 'sol brillante con destellos'], ['Aguas frescas', 'aguas frescas de colores']] },
  { n: '🎒 Regreso a clases', m: [8], s: 'temática de regreso a clases', c: [9, 10], a: [['Lápices de colores', 'lápices de colores'], ['Pizarrón', 'fondo de pizarrón con dibujos de gis'], ['Mochila y cuadernos', 'mochila y cuadernos'], ['Manzana', 'una manzana roja']] },
  { n: '🇲🇽 Fiestas Patrias', m: [9], s: 'temática de Fiestas Patrias mexicanas, noche del Grito', c: [12, 0], a: [['Papel picado', 'papel picado verde, blanco y rojo'], ['Banderas', 'banderas de México'], ['Fuegos artificiales', 'fuegos artificiales tricolores'], ['Sombrero de charro', 'sombreros de charro'], ['Rehiletes', 'rehiletes y listones tricolores'], ['Trompetas', 'trompetas de fiesta']] },
  { n: '🍂 Otoño', m: [10, 11], s: 'temática otoñal cálida', c: [13, 10], a: [['Hojas secas', 'hojas de otoño cayendo'], ['Calabazas', 'calabazas'], ['Canela y café', 'rajas de canela y café caliente'], ['Mantas tejidas', 'texturas de tejido cálido']] },
  { n: '🎃 Halloween', m: [10], s: 'temática de Halloween divertida, no sangrienta', c: [14, 13], a: [['Calabazas', 'calabazas talladas iluminadas'], ['Murciélagos', 'murciélagos volando'], ['Telarañas', 'telarañas en las esquinas'], ['Luna llena', 'luna llena con niebla'], ['Fantasmitas', 'fantasmitas simpáticos'], ['Dulces', 'dulces de Halloween']] },
  { n: '💀 Día de Muertos', m: [10, 11], s: 'temática mexicana de Día de Muertos, colorida y respetuosa', c: [15, 14], a: [['Cempasúchil', 'flores y pétalos de cempasúchil'], ['Calaveritas', 'calaveritas de azúcar decoradas'], ['Velas', 'velas encendidas'], ['Papel picado', 'papel picado morado, rosa y naranja'], ['Catrina', 'una catrina elegante'], ['Pan de muerto', 'pan de muerto'], ['Mariposas monarca', 'mariposas monarca']] },
  { n: '🛍 Buen Fin', m: [11], s: 'temática de grandes ofertas de Buen Fin', c: [4, 12], a: [['Etiquetas', 'etiquetas de oferta sin texto'], ['Bolsas', 'bolsas de compras'], ['Confeti', 'confeti cayendo'], ['Rayos de energía', 'rayos y destellos de energía']] },
  { n: '❄ Invierno', m: [12, 1, 2], s: 'temática invernal acogedora', c: [3, 1], a: [['Nieve', 'copos de nieve'], ['Bebida caliente', 'tazas humeantes'], ['Ramas nevadas', 'ramas con nieve'], ['Escarcha', 'bordes con escarcha']] }
];
const PALS = [
  ['Rojo, verde y oro', ['#b3121d', '#0f5a2e', '#e8b84a', '#fff4dc'], 'rojo profundo, verde pino, dorado y crema'],
  ['Verde esmeralda y oro', ['#063b2c', '#0f6b4c', '#e3b54a', '#f8f1df'], 'verde esmeralda oscuro, verde medio, dorado y marfil'],
  ['Vino y oro rosa', ['#4a0a1e', '#8d1f3c', '#e0a899', '#fdf0ea'], 'vino profundo, rojo cereza, oro rosa y blanco cálido'],
  ['Azul noche y plata', ['#0a1c3f', '#2a5b9c', '#c9d6e4', '#ffffff'], 'azul noche, azul invierno, plata y blanco'],
  ['Negro y oro', ['#0b0b0d', '#2b2420', '#d9a634', '#fff0c2'], 'negro, café muy oscuro, dorado brillante y crema'],
  ['Morado real y oro', ['#2b0f52', '#6a2bb0', '#f0b83b', '#fff3d6'], 'morado real, violeta, dorado y crema'],
  ['Rojo pasión y rosa', ['#a80d2b', '#e8375b', '#ffb3c4', '#fff5f6'], 'rojo intenso, rosa fuerte, rosa claro y blanco'],
  ['Rosa pastel y dorado', ['#f7b9c8', '#fde4e4', '#d6a24c', '#8a4a5c'], 'rosa pastel, rosa muy claro, dorado suave y ciruela'],
  ['Pastel fresco', ['#a8dcc0', '#ffd9a8', '#ffb6b9', '#fffdf2'], 'verde menta, durazno, coral claro y blanco cálido'],
  ['Fiesta de colores', ['#ff3d7f', '#ffb400', '#00b8a9', '#5b3df5'], 'rosa mexicano, amarillo, turquesa y morado vivos'],
  ['Madera y crema', ['#2d1b12', '#7a4a26', '#d9a066', '#f7ead7'], 'café oscuro, madera, caramelo y crema'],
  ['Tropical', ['#ff6b35', '#ffd23f', '#06b6a4', '#0b4f6c'], 'naranja, amarillo sol, turquesa y azul mar'],
  ['Tricolor mexicano', ['#006847', '#ffffff', '#ce1126', '#d9a634'], 'verde bandera, blanco, rojo bandera y acentos dorados'],
  ['Otoño cálido', ['#5c1f0e', '#c4501b', '#f0a030', '#fbeccb'], 'terracota oscuro, naranja quemado, mostaza y crema'],
  ['Noche de Halloween', ['#1a0b2e', '#5b1d8c', '#ff7a00', '#b6ff3b'], 'morado muy oscuro, violeta, naranja y verde neón'],
  ['Cempasúchil', ['#ff8c00', '#e0177d', '#5b1a7a', '#1d0b2b'], 'naranja cempasúchil, rosa mexicano, morado y morado oscuro'],
  ['Rojo y amarillo antojo', ['#c5121b', '#ff8a00', '#ffd400', '#2a0a06'], 'rojo, naranja, amarillo y café casi negro'],
  ['Neón nocturno', ['#0d0221', '#ff2a9d', '#00e5ff', '#ffe600'], 'azul noche casi negro, rosa neón, cian y amarillo neón']
];
const seaBox = document.createElement('details'); seaBox.id = 'gpSea'; seaBox.open = true;
seaBox.innerHTML = `<summary>🎄 Temporada y 🎨 colores</summary><h5>Temporada (⭐ = va con este mes)</h5>
<div class="chips" data-pg="tem">${SEAS.map((s, i) => `<button type="button" data-pi="${i}">${s.m.includes(new Date().getMonth() + 1) ? '⭐ ' : ''}${s.n}</button>`).join('')}</div>
<div id="gpAdo"></div>
<h5>Colores del diseño <span style="font-weight:400">(si no eliges, se usan los del cliente)</span></h5>
<div class="chips pals" data-pg="col">${PALS.map((p, i) => `<button type="button" data-pi="${i}" title="${escH(p[2])}"><span class="sw">${p[1].map(c => `<i style="background:${c}"></i>`).join('')}</span>${p[0]}</button>`).join('')}</div>
<div class="row" style="margin:8px 0 0"><button type="button" id="gpSeaClear">Quitar temporada y colores</button></div>`;
function seaPaint() {
  const t = (proSel.tem || [])[0], s = SEAS[t], ad = seaBox.querySelector('#gpAdo'), rec = s ? s.c : [];
  if (ad.dataset.t !== String(t)) { ad.dataset.t = String(t); ad.innerHTML = s ? `<h5>Adornos de ${escH(s.n)} (marca los que quieras; si no, la IA elige)</h5><div class="chips" data-pg="ado">${s.a.map((a, i) => `<button type="button" data-pi="${i}">${escH(a[0])}</button>`).join('')}</div>` : ''; }
  seaBox.querySelectorAll('.pals [data-pi]').forEach(b => { b.classList.toggle('rec', rec.includes(+b.dataset.pi)); b.style.order = rec.includes(+b.dataset.pi) ? -1 : 0; });
}
function seaStyle() {
  const s = SEAS[(proSel.tem || [])[0]], p = PALS[(proSel.col || [])[0]]; let out = '';
  if (s) { const a = (proSel.ado || []).map(i => s.a[i]).filter(Boolean).map(x => x[1]); out += '\nTEMPORADA: ' + s.s + '. ' + (a.length ? 'Incluye estos adornos: ' + a.join(', ') : 'Incluye algunos adornos propios de la temporada') + '. Intégralos con buen gusto en las orillas, las esquinas y el fondo, con luz y perspectiva coherentes; no deben tapar el producto, los textos ni la zona del logotipo, y no llevan letras.'; }
  if (p) out += '\nPALETA DE COLOR OBLIGATORIA: ' + p[2] + ' (' + p[1].join(', ') + '). Úsala en fondo, títulos y adornos, con buen contraste para que los textos se lean; la comida y los productos conservan sus colores naturales.';
  return out;
}
window.genProPalette = () => !!PALS[(proSel.col || [])[0]];
window.genProSeason = () => { const s = SEAS[(proSel.tem || [])[0]], p = PALS[(proSel.col || [])[0]]; return [s && s.n, p && p[0]].filter(Boolean).join(' · '); };
seaBox.querySelector('#gpSeaClear').onclick = () => { delete proSel.tem; delete proSel.ado; delete proSel.col; proPaint(); summary(); };

function proStyle() {
  const parts = []; PRO.forEach(g => (proSel[g.k] || []).forEach(i => { const t = g.o[i][1]; parts.push(typeof t === 'function' ? t() : t); }));
  if ((proSel.tip || []).length) parts.push('IMPORTANTE: usa exactamente el mismo estilo de letras en TODOS los diseños de este cliente: nada de mezclar estilos distintos; los datos de contacto siempre con la misma tipografía y tamaño parecido');
  return (parts.length ? '\nDetalles de arte que debes respetar: ' + parts.join('; ') + '.' : '') + seaStyle();
}
function proTexts() { return ['proSeal', 'proPromo', 'proPrice', 'proCta'].map(id => (proBox.querySelector('#'+id).value || '').trim()).filter(Boolean); }
function proGet() { return { sel: JSON.parse(JSON.stringify(proSel)), f: ['proSeal', 'proPromo', 'proPrice', 'proCta'].map(id => proBox.querySelector('#'+id).value) }; }
function proPaint() {
  seaPaint();
  [proBox, seaBox].forEach(r => r.querySelectorAll('[data-pg]').forEach(box => { const s = proSel[box.dataset.pg] || []; box.querySelectorAll('[data-pi]').forEach(b => b.classList.toggle('on', s.includes(+b.dataset.pi))); }));
  const note = proBox.querySelector('#gpProNote'); const nOpt = PRO.reduce((a, g) => a + (proSel[g.k] || []).length, 0);
  note.textContent = nOpt ? nOpt + ' opción(es) PRO elegida(s): se agregan al pedido.' : 'Sin opciones PRO: la IA decide todo.';
}
function proSet(o) {
  Object.keys(proSel).forEach(k => delete proSel[k]);
  if (o && o.sel) Object.entries(o.sel).forEach(([k, v]) => { if (Array.isArray(v)) proSel[k] = v; });
  ['proSeal', 'proPromo', 'proPrice', 'proCta'].forEach((id, i) => { proBox.querySelector('#'+id).value = (o && o.f && o.f[i]) || ''; });
  proPaint();
}
seaBox.addEventListener('click', e => { const pb = e.target.closest('[data-pi]'); if (!pb) return; const k = pb.closest('[data-pg]').dataset.pg, i = +pb.dataset.pi, s = proSel[k] || []; proSel[k] = s.includes(i) ? s.filter(x => x !== i) : k === 'ado' ? s.concat(i) : [i]; if (k === 'tem') delete proSel.ado; proPaint(); summary(); });
proBox.addEventListener('click', e => {
  const pb = e.target.closest('[data-pi]'); const idea = e.target.closest('[data-idea]'); const ai = e.target.closest('[data-aiidea]');
  if (pb) { const k = pb.closest('[data-pg]').dataset.pg, i = +pb.dataset.pi, g = PRO.find(x => x.k === k); let s = proSel[k] || [];
    if (s.includes(i)) s = s.filter(x => x !== i); else s = g.m ? s.concat(i) : [i]; proSel[k] = s; proPaint(); summary(); return; }
  if (idea || ai) { const t = idea ? IDEAS[+idea.dataset.idea] : ai.dataset.aiidea; const ta = $('#genPrompt'); ta.value = t; ta.dispatchEvent(new Event('input')); T('💡 Idea puesta: puedes editarla o usar "Mejorar mi pedido"'); }
});
proBox.querySelectorAll('input').forEach(i => i.addEventListener('input', summary));
proBox.querySelector('#gpProClear').onclick = () => proSet({ sel: { tem: proSel.tem, ado: proSel.ado, col: proSel.col } });
proBox.querySelector('#gpIdeasMore').onclick = async function () {
  if (typeof needKey === 'function' && needKey()) return;
  const b = this; b.disabled = true; const old = b.textContent; b.textContent = '✨ Pensando…';
  try {
    const cl = $('#genClient').value && typeof brandById === 'function' ? brandById($('#genClient').value) : null;
    const sys = 'Eres un director creativo mexicano de publicidad para negocios locales. Responde SOLO con ideas, una por renglón, sin numerar, sin comillas, sin explicaciones.';
    const user = `Dame 8 ideas distintas de flyers para redes sociales. Cada idea en UN renglón, de máximo 25 palabras, describiendo qué se ve (platillo o producto, ambiente, elementos). En español de México.\nNegocio: ${cl ? cl.name : '(negocio de comida)'}${cl && cl.phrases ? '\nFrases que usa: ' + cl.phrases.replace(/\n/g, ' | ') : ''}\nNo repitas estas: ${IDEAS.map(IDEA_NAME).join(' | ')}`;
    const out = await aiText(sys, user);
    const list = String(out).split('\n').map(x => x.replace(/^\s*(?:[-•*]+|\d{1,2}[.)])\s+/, '').replace(/^["“”']|["“”']$/g, '').trim()).filter(x => x && x.length < 220).slice(0, 8);
    if (!list.length) throw new Error('La IA no regresó ideas. Intenta otra vez.');
    $('#gpIdeasAI').innerHTML = list.map(x => `<button type="button" data-aiidea="${escH(x)}">${escH(x.length > 60 ? x.slice(0, 58) + '…' : x)}</button>`).join('');
  } catch (e) { if (typeof alertErr === 'function') alertErr(e); else T(String(e.message || e)); }
  finally { b.disabled = false; b.textContent = old; }
};
proPaint();
window.genProStyle = proStyle; window.genProTexts = proTexts;

/* 2 · Contenido */
put(1, head('② ¿Qué diseños quieres?', 'Describe la idea, elige cómo quieres las propuestas y agrega tus fotos.'), P.enhance, P.quick, P.prompt, seaBox, proBox, P.gvTitle, P.gvCards, P.gvMore, P.gvSel, P.phr);
const sug = document.createElement('div'); sug.id = 'gpSugBox';
sug.innerHTML = `<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><b style="font-size:12.5px">✨ Frases sugeridas</b><span class="muted" style="font-size:11.5px">marca las que quieras usar</span><span style="margin-left:auto;display:flex;gap:6px"><button type="button" id="gpSugMore">Otras</button><button type="button" id="gpSugUse" class="pri">Usar las marcadas</button><button type="button" id="gpSugClose">✕</button></span></div><div class="gpSugList" id="gpSugList"></div>`;
put(1, sug, P.phrPics, P.varBox, P.gm1, P.gm2, P.texts, P.refs, P.bgs, lab('genBgMode'));
if (P.phr) { const b = document.createElement('button'); b.type = 'button'; b.id = 'gpSuggest'; b.className = 'ai'; b.textContent = '✨ Sugerir frases'; b.title = 'La IA te propone frases vendedoras para este cliente'; const t = P.phr.querySelector('textarea'); P.phr.insertBefore(b, t); }

/* 3 · Estilo */
put(2, head('③ ¿Cómo se debe ver?', 'Logo fijo, estilo guardado o flyers de ejemplo para imitar. Todo es opcional.'), P.logo, P.styBox, P.style, P.stySave, P.elems);

/* 4 · Generar */
const sizes = document.createElement('div');
const SZ_OPTS = [['cur', null, null, 'El tamaño de mi diseño'], ['vert', 1080, 1350, 'Post vertical 4:5'], ['sq', 1080, 1080, 'Post cuadrado'], ['story', 1080, 1920, 'Historia / Reel'], ['hor', 1920, 1080, 'Horizontal']];
sizes.innerHTML = `<div style="font-size:12px;color:var(--muted);margin:6px 0 4px">Tamaños (puedes elegir varios: se hace cada propuesta en cada tamaño)</div><div id="gpSizes">${SZ_OPTS.map(o => `<label><input type="checkbox" data-gsz="${o[0]}" ${o[0] === 'cur' ? 'checked' : ''}> <span>${o[3]}<span class="muted" data-gszl="${o[0]}">${o[1] ? ' · ' + o[1] + '×' + o[2] : ''}</span></span></label>`).join('')}</div>`;
const sum = document.createElement('div'); sum.id = 'gpSummary';
const saveRow = document.createElement('div'); saveRow.className = 'row'; saveRow.innerHTML = `<button type="button" id="gpOrderSave">💾 Guardar este pedido para repetirlo</button>`;
put(3, head('④ Revisa y genera', 'Confirma cuántos diseños salen y cuánto cuesta antes de gastar.'), P.nq, sizes, sum, saveRow, P.costP);

/* armar */
const frag = document.createDocumentFragment();
frag.appendChild(bar); secs.forEach(s => frag.appendChild(s));
const left = Array.from(body.children); /* lo que quede suelto va al paso 2 para no perder nada */
body.appendChild(frag);
left.forEach(e => { if (!secs.some(s => s.contains(e)) && e !== bar && !e.contains(bar)) secs[1].appendChild(e); });

/* navegación */
const nav = document.createElement('div'); nav.id = 'gpNav';
nav.innerHTML = `<button type="button" id="gpPrev">‹ Atrás</button><button type="button" id="gpNext">Siguiente ›</button>`;
foot.insertBefore(nav, foot.firstChild);
let cur = 0;
function go(i) { cur = Math.max(0, Math.min(3, i)); secs.forEach((s, k) => s.classList.toggle('on', k === cur)); bar.querySelectorAll('button').forEach((b, k) => { b.classList.toggle('on', k === cur); b.classList.toggle('done', k < cur); });
  $('#gpPrev').style.visibility = cur ? '' : 'hidden'; $('#gpNext').style.display = cur < 3 ? '' : 'none'; body.scrollTop = 0; if (cur === 3) summary(); }
bar.querySelectorAll('button').forEach(b => b.onclick = () => go(+b.dataset.gs));
$('#gpPrev').onclick = () => go(cur - 1); $('#gpNext').onclick = () => go(cur + 1);
go(0);
const gGo = $('#genGo'); const _go = gGo.onclick;
gGo.onclick = function (e) { if (!$('#genPrompt').value.trim()) { go(1); setTimeout(() => $('#genPrompt').focus(), 50); return T('Describe el diseño que quieres'); } return _go.call(this, e); };
/* al abrir: empieza en el paso 1 si no hay cliente, si no en el 2 */
new MutationObserver(() => { if (dlg.open) { go($('#genClient').value ? 1 : 0); clientCard(); summary(); } }).observe(dlg, { attributes: true, attributeFilter: ['open'] });

/* ---------------- cliente compacto ---------------- */
function clientCard() {
  const id = $('#genClient').value; const b = id && typeof brandById === 'function' ? brandById(id) : null;
  const opts = $('#genClientOpts');
  if (!b) { card.style.display = 'none'; return; }
  card.style.display = 'flex'; $('#gpCName').textContent = b.name || 'Cliente';
  const lg = $('#gpCLogo'); if (b.logo) { lg.style.backgroundImage = `url('${b.logo}')`; lg.textContent = ''; } else { lg.style.backgroundImage = ''; lg.textContent = '🏪'; }
  { let up = document.getElementById('gpLogoUp'); if (!up) { up = document.createElement('label'); up.id = 'gpLogoUp'; card.style.flexWrap = 'wrap'; up.style.cssText = 'flex-basis:100%;display:none;margin:6px 0 0;font-size:12px;color:#ff9f7a;cursor:pointer'; up.innerHTML = '⚠ Este cliente no tiene logo guardado. <u>Subir su logo ahora</u><input type="file" accept="image/*" hidden>'; card.appendChild(up);
    up.querySelector('input').onchange = async e => { const f = e.target.files[0]; if (!f) return; const cb = brandById($('#genClient').value); if (!cb) return; try { cb.logo = await fileToDataURL(f, 1200); await saveBrands(); genLogoOwn = false; await genClientApply(); clientCard(); summary(); T('Logo guardado en ' + (cb.name || 'el cliente') + ': saldrá en todos sus diseños', 5000); } catch (err) { alertErr(err); } e.target.value = ''; }; }
    up.style.display = b.logo ? 'none' : 'block'; }
  const info = $('#genClientInfo'); $('#gpCInfo').textContent = info ? info.textContent : '';
  if (opts && !opts.dataset.gpShown) opts.style.display = 'none';
}
$('#gpOptToggle').onclick = () => { const o = $('#genClientOpts'); const show = o.style.display === 'none'; o.style.display = show ? 'flex' : 'none'; o.dataset.gpShown = show ? '1' : ''; };
const infoEl = $('#genClientInfo'); if (infoEl) new MutationObserver(clientCard).observe(infoEl, { childList: true, characterData: true, subtree: true });
$('#genClient').addEventListener('change', () => { setTimeout(() => { clientCard(); applyClientPrefs(); summary(); }, 60); });

/* ---------------- tamaños ---------------- */
function sizesSel() {
  const out = []; document.querySelectorAll('#gpSizes [data-gsz]').forEach(c => { if (!c.checked) return; const o = SZ_OPTS.find(x => x[0] === c.dataset.gsz); const w = o[1] || W, h = o[2] || H; if (!out.some(z => z[0] === w && z[1] === h)) out.push([w, h, o[0] === 'cur' ? 'actual' : o[3]]); });
  return out.length ? out : [[W, H, 'actual']];
}
window.genSizesSel = sizesSel;
document.querySelectorAll('#gpSizes input').forEach(c => c.addEventListener('change', () => { if (typeof genCostUpd === 'function') genCostUpd(); summary(); }));

/* ---------------- resumen ---------------- */
function summary() {
  { const l = document.querySelector('[data-gszl=cur]'); if (l) l.textContent = ' · ' + W + '×' + H; }
  const n = +$('#genN').value || 1, q = window.daQuality?.() || $('#genQ').value, sz = sizesSel(); const tot = n * sz.length;
  const fixed=$('#genBgs').files.length && $('#genBgMode').value==='original';
  const price = (typeof IMG_PRICE !== 'undefined' && IMG_PRICE[q]) || 0.05;
  const v = $('#genVar').value; const pl = $('#genPhrLines').value.split('\n').map(x => x.trim()).filter(Boolean);
  const pair = v === 'phrases' && typeof genPhrFiles !== 'undefined' && genPhrFiles.length;
  const nPairs = pair ? genPhrMap.filter(x => x >= 0).length : 0;
  const cl = $('#genClient').value && typeof brandById === 'function' ? brandById($('#genClient').value) : null;
  const mins = Math.max(1, Math.ceil(tot / 4) * 1);
  const tipo = { free: 'varias versiones del mismo pedido', same: 'todas con el mismo pedido', custom: 'personalizadas', phrases: pair ? 'una frase y una foto por diseño' : 'una frase por diseño' }[v] || v;
  try { genLogoEnsure(); } catch (e) {}
  const extra = $('#daMode').value==='classic'&&!fixed ? '' : $('#daReview').checked ? 'El análisis y la revisión con IA se cobran aparte.' : 'El análisis con IA se cobra aparte.';
  const warn = [];
  if(v==='phrases'&&pl.length&&n>pl.length)warn.push('Se repetirán las frases en orden para completar las propuestas.');
  if(v==='phrases'&&n<pl.length)warn.push('Solo se usarán las primeras '+n+' frases. Ajusta Propuestas para incluirlas todas.');
  $('#genCost').parentElement.hidden=true;
  if (v === 'phrases' && !pl.length) warn.push('Escribe tus frases en el paso ②.');
  if (pair && nPairs < Math.min(pl.length, 12)) warn.push(`${Math.min(pl.length, 12) - nPairs} frase(s) no tienen foto propia: usarán las fotos generales.`);
  if (!$('#genPrompt').value.trim()) warn.push('Falta describir el diseño en el paso ②.');
  try { const rn = typeof genRefCount === 'function' ? genRefCount() : 0; if (rn > 1 && ($('#genRefMode') || {}).value === 'each' && n < rn) warn.push(`Tienes ${rn} referencias pero pides ${n} propuesta${n > 1 ? 's' : ''}: solo se usarán las primeras ${n}. Pulsa “Hacer una propuesta por cada referencia” en el paso ③.`); } catch (e) {}
  if (cl && !(typeof genLogo !== 'undefined' && genLogo)) warn.push(cl.logo ? 'No se pondrá logo (lo quitaste o está desmarcado “logo” en ⚙ Qué datos poner).' : 'Este cliente no tiene logo guardado: súbelo en el paso ③ (Logo fijo) o en Clientes y marcas, si no, saldrá sin logo.');
  if (proTexts().length && $('#gm1').checked) warn.push('Tus textos PRO (sello, promoción, precio) no saldrán: elige "Con estos textos exactos" en el paso ②.');
  sum.innerHTML = `Vas a generar <b>${tot} diseño${tot > 1 ? 's' : ''}</b> (${n} propuesta${n > 1 ? 's' : ''}${sz.length > 1 ? ' × ' + sz.length + ' tamaños' : ''}) · ${tipo}.<br>
    Cliente: <b>${cl ? escH(cl.name) : 'sin cliente'}</b> · Logo: <b>${typeof genLogo !== 'undefined' && genLogo ? '✔ se pone solo' : 'no'}</b> · ${window.genProSeason() ? 'Temporada y colores: <b>' + escH(window.genProSeason()) + '</b> · ' : ''}Tamaño${sz.length > 1 ? 's' : ''}: ${sz.map(z => z[0] + '×' + z[1]).join(', ')} · Calidad: ${escH(({low:'Baja',medium:'Media',high:'Alta'})[q]||q)}<br>
     ${fixed?'Fondo original · Sin generación de imagen. '+extra:q==='max'?'Calidad máxima · costo y tiempo variables':`Costo aproximado: <b>$${(tot * price).toFixed(2)} USD</b> por imágenes. ${extra} · Tiempo aproximado: <b>${mins === 1 ? '1 a 2 min' : mins + ' a ' + (mins * 2) + ' min'}</b>`}
    ${warn.length ? '<br>' + warn.map(w => `<span class="warn">⚠ ${w}</span>`).join('<br>') : ''}`;
  gGo.textContent = fixed ? `Componer con fondo original · ${tot}` : `✨ Generar ${tot} diseño${tot > 1 ? 's' : ''} · ${q==='max'?'Máxima':'$'+(tot * price).toFixed(2)+(extra?' + análisis':'')}`;
}
window.genProSummary = summary;
for(const id of ['genBgs','genBgMode'])document.getElementById(id).addEventListener('change',genCostUpd);
['genN', 'genQ', 'genPhrLines', 'genPrompt'].forEach(id => { const e = document.getElementById(id); if (e) e.addEventListener('input', summary); if (e) e.addEventListener('change', summary); });
dlg.querySelectorAll('[data-gv]').forEach(b => b.addEventListener('click', () => setTimeout(summary, 30)));
{ const pl = $('#genPhrPicList'); if (pl) new MutationObserver(summary).observe(pl, { childList: true }); }

/* ---------------- preferencias por cliente ---------------- */
function prefKeys() { return { genQ: $('#genQ').value, genN: $('#genN').value, logoPos: $('#genLogoPos').value, logoSize: $('#genLogoSize').value, logoBadge: $('#genLogoBadge').checked, sty: $('#genStySel') ? $('#genStySel').value : '', sizes: [...document.querySelectorAll('#gpSizes [data-gsz]')].filter(c => c.checked).map(c => c.dataset.gsz), gvar: $('#genVar').value, pair: typeof genPairMode !== 'undefined' ? genPairMode : false, mode: (document.querySelector('input[name=genMode]:checked') || {}).value, pro: proGet() }; }
window.genProSaveClientPrefs = () => { const id = $('#genClient').value; if (!id) return; const k = prefKeys(); if (k.pro && k.pro.sel) ['tem', 'ado', 'col'].forEach(x => delete k.pro.sel[x]); lsSet('genPrefs:' + id, k); };
function setSel(id, v) { const e = document.getElementById(id); if (e && v != null && [...(e.options || [])].some(o => o.value === String(v))) { e.value = String(v); e.dispatchEvent(new Event('change')); } }
function applyClientPrefs() {
  const id = $('#genClient').value; if (!id) return; const p = lsGet('genPrefs:' + id, null); if (!p) return;
  if (!$('#daFinal').value) setSel('genQ', p.genQ); setSel('genLogoPos', p.logoPos); if (p.logoSize) { $('#genLogoSize').value = p.logoSize; $('#genLogoSize').dispatchEvent(new Event('input')); }
  $('#genLogoBadge').checked = !!p.logoBadge; if (p.sty) setSel('genStySel', p.sty);
  if (p.sizes) document.querySelectorAll('#gpSizes [data-gsz]').forEach(c => c.checked = p.sizes.includes(c.dataset.gsz));
  if (p.mode) { const r = document.querySelector(`input[name=genMode][value="${p.mode}"]`); if (r) r.checked = true; }
  if (p.pro) { const s = {}; ['tem', 'ado', 'col'].forEach(x => { if (proSel[x]) s[x] = proSel[x]; }); proSet({ f: p.pro.f, sel: Object.assign({}, p.pro.sel, s) }); }
  if (typeof genCostUpd === 'function') genCostUpd();
  T('Usé lo último que elegiste para ' + ((typeof brandById === 'function' && brandById(id) || {}).name || 'este cliente') + ' (calidad, logo, tamaños, estilo)', 3500);
}

/* ---------------- sugerir frases con IA ---------------- */
let sugCache = [];
async function suggest(more) {
  if (typeof needKey === 'function' && needKey()) return;
  const b = $('#gpSuggest'); b.disabled = true; b.textContent = '✨ Pensando…';
  try {
    const cl = $('#genClient').value && typeof brandById === 'function' ? brandById($('#genClient').value) : null;
    const desc = $('#genPrompt').value.trim();
    const have = $('#genPhrLines').value.split('\n').map(x => x.trim()).filter(Boolean);
    const sys = 'Eres un copywriter mexicano experto en publicidad para negocios locales en redes sociales. Responde SOLO con frases, una por renglón, sin numerar, sin comillas, sin emojis, sin explicaciones.';
    const user = `Escribe 12 frases cortas y vendedoras (máximo 6 palabras cada una), para títulos de flyers, en español de México, con buena ortografía y acentos.
Negocio: ${cl ? cl.name : '(no especificado)'}${cl && cl.phrases ? '\nFrases que ya usa el negocio (para captar su tono): ' + cl.phrases.replace(/\n/g, ' | ') : ''}
Idea del diseño: ${desc || '(promoción general)'}
${have.length ? 'Ya tengo estas, NO las repitas: ' + have.join(' | ') : ''}${more && sugCache.length ? '\nTampoco repitas: ' + sugCache.join(' | ') : ''}
Mezcla: antojo/beneficio, promoción, invitación a visitar, y frases con nombre del producto.`;
    const out = await aiText(sys, user);
    const list = String(out).split('\n').map(x => x.replace(/^\s*(?:[-•*]+|\d{1,2}[.)])\s+/, '').replace(/^["“”']|["“”']$/g, '').trim()).filter(x => x && x.length < 70).slice(0, 12);
    if (!list.length) throw new Error('La IA no regresó frases. Intenta otra vez.');
    sugCache = sugCache.concat(list);
    $('#gpSugList').innerHTML = list.map((x, i) => `<label><input type="checkbox" data-sug="${i}" checked> <span>${escH(x)}</span></label>`).join('');
    $('#gpSugList').dataset.list = JSON.stringify(list);
    sug.style.display = 'block';
  } catch (e) { if (typeof alertErr === 'function') alertErr(e); else T(String(e.message || e)); }
  finally { b.disabled = false; b.textContent = '✨ Sugerir frases'; }
}
$('#gpSuggest') && ($('#gpSuggest').onclick = () => suggest(false));
$('#gpSugMore').onclick = () => suggest(true);
$('#gpSugClose').onclick = () => { sug.style.display = 'none'; };
$('#gpSugUse').onclick = () => {
  const list = JSON.parse($('#gpSugList').dataset.list || '[]'); const pick = [...document.querySelectorAll('#gpSugList [data-sug]')].filter(c => c.checked).map(c => list[+c.dataset.sug]);
  if (!pick.length) return T('Marca al menos una frase');
  const ta = $('#genPhrLines'); const have = ta.value.split('\n').map(x => x.trim()).filter(Boolean); const all = have.concat(pick.filter(x => !have.includes(x))).slice(0, 12);
  ta.value = all.join('\n'); ta.dispatchEvent(new Event('input')); sug.style.display = 'none'; T(`✍️ ${all.length} frase(s) listas`);
};

/* ---------------- arrastrar fotos a las frases ---------------- */
const plist = $('#genPhrPicList');
if (plist) {
  let dragFrom = null;
  plist.addEventListener('dragstart', e => { const t = e.target.closest('[data-gpthumb]'); if (!t) return; dragFrom = +t.dataset.gpthumb; e.dataTransfer.setData('text/plain', 'gp'); e.dataTransfer.effectAllowed = 'move'; });
  plist.addEventListener('dragover', e => { const r = e.target.closest('[data-gprow]'); if (!r) return; e.preventDefault(); plist.querySelectorAll('.gpOver').forEach(x => x.classList.remove('gpOver')); r.classList.add('gpOver'); });
  plist.addEventListener('dragleave', e => { const r = e.target.closest('[data-gprow]'); if (r && !r.contains(e.relatedTarget)) r.classList.remove('gpOver'); });
  plist.addEventListener('drop', e => {
    const r = e.target.closest('[data-gprow]'); if (!r) return; e.preventDefault(); r.classList.remove('gpOver'); const to = +r.dataset.gprow;
    const files = [...(e.dataTransfer.files || [])].filter(f => /^image\//.test(f.type));
    if (files.length) { genPhrFiles.push(files[0]); genPhrMap[to] = genPhrFiles.length - 1; genPhrPicRender(); summary(); return; }
    if (dragFrom != null && dragFrom !== to) { const a = genPhrMap[dragFrom]; genPhrMap[dragFrom] = genPhrMap[to]; genPhrMap[to] = a; dragFrom = null; genPhrPicRender(); }
  });
  plist.addEventListener('dragend', () => { dragFrom = null; plist.querySelectorAll('.gpOver').forEach(x => x.classList.remove('gpOver')); });
}

/* ---------------- pedidos guardados ---------------- */
const fileToURL = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); });
async function shrink(f) { try { if (typeof fileToDataURL === 'function') return await fileToDataURL(f, 1536); } catch (e) {} return fileToURL(f); }
async function urlToFile(u, name) { const b = await (await fetch(u)).blob(); return new File([b], name || 'foto.png', { type: b.type || 'image/png' }); }
async function filesOf(id) { const e = document.getElementById(id); const out = []; for (const f of [...(e && e.files || [])]) out.push({ n: f.name, u: await shrink(f) }); return out; }
async function setFiles(id, list) { const e = document.getElementById(id); if (!e) return; const dt = new DataTransfer(); for (const x of list || []) dt.items.add(await urlToFile(x.u, x.n)); e.files = dt.files; e.dispatchEvent(new Event('change')); }
async function ordersList() { try { const l = await idb.get('genOrders'); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
async function ordersRender(sel) { const l = await ordersList(); const s = $('#gpOrderSel'); s.innerHTML = '<option value="">(elige uno para cargarlo)</option>' + l.map(o => `<option value="${o.id}">${escH(o.name)}${o.when ? ' · ' + new Date(o.when).toLocaleDateString() : ''}</option>`).join(''); if (sel) s.value = sel; }
$('#gpOrderSave').onclick = async () => {
  const cl = $('#genClient').value && typeof brandById === 'function' ? brandById($('#genClient').value) : null;
  const name = prompt('Nombre para este pedido (ej: Promos semanales Pastorcito):', (cl ? cl.name + ' · ' : '') + ($('#genPrompt').value.trim().slice(0, 30) || 'Mi pedido')); if (!name) return;
  if (typeof busy === 'function') busy('Guardando el pedido…');
  try {
    const o = { id: 'o' + Date.now(), name: name.slice(0, 60), when: Date.now(), client: $('#genClient').value, branch: $('#genBranch') ? $('#genBranch').value : '', prompt: $('#genPrompt').value, texts: $('#genTexts').value, mode: (document.querySelector('input[name=genMode]:checked') || {}).value,
      gvar: $('#genVar').value, pair: typeof genPairMode !== 'undefined' ? genPairMode : false, phrases: $('#genPhrLines').value, varLines: $('#genVarLines').value, prefs: prefKeys(),
      refs: await filesOf('genRefs'), bgs: await filesOf('genBgs'), bgMode: document.getElementById('genBgMode').value, elems: await filesOf('genElems'), style: await filesOf('genStyle'),
      pairs: typeof genPhrFiles !== 'undefined' ? await Promise.all(genPhrFiles.map(async f => ({ n: f.name, u: await shrink(f) }))) : [], pairMap: typeof genPhrMap !== 'undefined' ? genPhrMap.slice() : [] };
    const l = await ordersList(); l.unshift(o); await idb.set('genOrders', l.slice(0, 40)); await ordersRender(o.id); T('💾 Pedido guardado. Lo encuentras en el paso ① → Pedidos guardados', 5000);
  } catch (e) { if (typeof alertErr === 'function') alertErr(e); } finally { if (typeof busy === 'function') busy(); }
};
$('#gpOrderLoad').onclick = async () => {
  const id = $('#gpOrderSel').value; if (!id) return T('Elige un pedido'); const o = (await ordersList()).find(x => x.id === id); if (!o) return;
  if (typeof busy === 'function') busy('Cargando el pedido…');
  try {
    if (o.client) { $('#genClient').value = o.client; if (typeof genClientApply === 'function') await genClientApply(); }
    $('#genPrompt').value = o.prompt || ''; $('#genTexts').value = o.texts || '';
    if (o.mode) { const r = document.querySelector(`input[name=genMode][value="${o.mode}"]`); if (r) r.checked = true; }
    const card = dlg.querySelector(`[data-gv="${o.pair ? 'pairs' : o.gvar}"]`); if (card) card.click();
    $('#genPhrLines').value = o.phrases || ''; $('#genVarLines').value = o.varLines || '';
    await setFiles('genRefs', o.refs); await setFiles('genBgs', o.bgs); setSel('genBgMode', o.bgMode||'original'); await setFiles('genElems', o.elems); await setFiles('genStyle', o.style);
    if (typeof genPhrFiles !== 'undefined') { genPhrFiles.length = 0; for (const x of o.pairs || []) genPhrFiles.push(await urlToFile(x.u, x.n)); genPhrMap.length = 0; (o.pairMap || []).forEach(v => genPhrMap.push(v)); }
    $('#genPhrLines').dispatchEvent(new Event('input'));
    if (o.prefs) { const p = o.prefs; if (!$('#daFinal').value) setSel('genQ', p.genQ); setSel('genN', p.genN); setSel('genLogoPos', p.logoPos); if (p.sty) setSel('genStySel', p.sty); if (p.sizes) document.querySelectorAll('#gpSizes [data-gsz]').forEach(c => c.checked = p.sizes.includes(c.dataset.gsz)); }
    if (typeof genVarShow === 'function') genVarShow(); if (typeof genPhrPicRender === 'function') genPhrPicRender(); if (typeof genCostUpd === 'function') genCostUpd();
    go(3); T('📂 Pedido cargado: revisa y genera', 4000);
  } catch (e) { if (typeof alertErr === 'function') alertErr(e); } finally { if (typeof busy === 'function') busy(); }
};
$('#gpOrderDel').onclick = async () => { const id = $('#gpOrderSel').value; if (!id) return; if (!confirm('¿Borrar este pedido guardado?')) return; const l = (await ordersList()).filter(x => x.id !== id); await idb.set('genOrders', l); ordersRender(); };
ordersRender();

window.dcGenPro = { go, summary, sizesSel };
})();
