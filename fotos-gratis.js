/* =========================================================
   🔎 Fotos gratis: buscar y poner fotos sin salir de la app.
   · Pexels: fotos profesionales; pide una clave gratuita (se guarda solo en este equipo).
   · Wikimedia Commons: sin clave; solo se muestran las de dominio público o CC0.
   ========================================================= */
(function () {
'use strict';
const get = id => document.getElementById(id); if (typeof canvas === 'undefined') return;
if (!EXTRA.includes('stock')) EXTRA.push('stock');
const clave = () => { try { return (localStorage.getItem('pexelsKey') || '').trim(); } catch (e) { return ''; } };
const ponClave = v => { try { v ? localStorage.setItem('pexelsKey', v) : localStorage.removeItem('pexelsKey'); } catch (e) { throw Error('Este navegador no dejó guardar la clave.'); } guardadas.clear(); };
const crea = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; if (t === 'button') e.type = 'button'; return e; };
const guardadas = new Map(); /* búsquedas de esta sesión, para no pedir dos veces lo mismo */

const espera = s => new Promise(r => setTimeout(r, s * 1000));
async function pide(url, op, quien, otra = 2) {
  let r; try { r = await fetch(url, { ...op, signal: AbortSignal.timeout(20000) }); }
  catch (e) { throw Error(navigator.onLine === false ? 'Sin internet no se pueden buscar fotos.' : quien + ' no respondió. Intenta otra vez.'); }
  if (r.ok) return r;
  /* Wikimedia pide pausas de pocos segundos cuando hay mucha gente: se respeta y se intenta de nuevo */
  if (r.status === 429 && otra) { const s = +r.headers.get('retry-after') || 5; if (s <= 20) { if (dlg.open) msg(quien + ' pidió una pausa. Sigo en ' + (s + 1) + ' segundos…'); await espera(s + 1); return pide(url, op, quien, otra - 1); } }
  if (r.status === 401 || r.status === 403) throw Error('Pexels no aceptó la clave. Cópiala otra vez completa.');
  if (r.status === 429) { const s = +r.headers.get('retry-after'); throw Error(quien + ' pidió una pausa por muchas búsquedas. Intenta otra vez en ' + (s > 0 && s < 100 ? s + ' segundos.' : 'un rato.')); }
  throw Error(quien + ' no pudo responder (' + r.status + ').');
}
const limpia = h => { const d = new DOMParser().parseFromString(String(h || ''), 'text/html'); return d.body.textContent.replace(/\s+/g, ' ').trim().slice(0, 60); };
const FUENTES = {
  pexels: {
    n: 'Pexels',
    async busca(q, pag, forma, k = clave()) {
      const p = new URLSearchParams({ query: q, per_page: 30, page: pag, locale: 'es-ES' }); if (forma) p.set('orientation', forma);
      const j = await (await pide('https://api.pexels.com/v1/search?' + p, { headers: { Authorization: k } }, 'Pexels')).json();
      return { mas: !!j.next_page, l: (j.photos || []).map(f => ({ id: 'px' + f.id, w: f.width, h: f.height, mini: f.src.medium, urls: [f.src.original + '?auto=compress&cs=tinysrgb&fit=max&w=2000&h=2000', f.src.large2x], autor: f.photographer || '', pag: f.url, alt: f.alt || q, color: f.avg_color })) };
    }
  },
  commons: {
    n: 'Wikimedia Commons',
    async busca(q, pag, forma) {
      const p = new URLSearchParams({ action: 'query', format: 'json', formatversion: 2, origin: '*', generator: 'search', gsrnamespace: 6, gsrlimit: 40, gsroffset: (pag - 1) * 40, gsrsearch: q.replace(/[:"]/g, ' ') + ' filetype:bitmap haslicense:unrestricted fileres:>900', prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: 330, iiextmetadatafilter: 'License|LicenseShortName|Artist|Restrictions' });
      const lee = async () => (await pide('https://commons.wikimedia.org/w/api.php?' + p, {}, 'Wikimedia')).json();
      let j = await lee(); for (const t of [4, 8]) { if (!j.error) break; msg('Wikimedia está ocupado. Sigo intentando…'); await espera(t); j = await lee(); }
      if (j.error) throw Error('Wikimedia está ocupado. Intenta otra vez en un minuto.');
      const l = ((j.query && j.query.pages) || []).sort((a, b) => a.index - b.index).map(g => {
        const i = g.imageinfo && g.imageinfo[0], m = (i && i.extmetadata) || {}, v = k => (m[k] && m[k].value) || '';
        /* se vuelve a revisar el permiso: solo libres del todo y sin restricciones de marca o de persona */
        if (!i || !/^image\/(jpeg|png|webp)$/.test(i.mime) || !/^(pd|cc0|cc-zero|public domain)/i.test(v('License') || v('LicenseShortName')) || v('Restrictions')) return null;
        const r = i.width / i.height; if (forma === 'landscape' && r < 1.15 || forma === 'portrait' && r > .87 || forma === 'square' && (r < .87 || r > 1.15)) return null;
        /* Wikimedia solo entrega medidas fijas */
        const ancho = [1920, 1280, 960].find(w => w < i.width && (w < 1920 || r >= .8)), mini = i.thumburl || i.url;
        const grande = ancho && /\/\d+px-/.test(mini) ? mini.replace(/\/\d+px-/, '/' + ancho + 'px-') : i.url;
        return { id: 'wc' + g.pageid, w: i.width, h: i.height, mini, urls: [...new Set([grande, i.url])], autor: limpia(v('Artist')), pag: i.descriptionurl, alt: g.title.replace(/^[^:]+:|\.\w+$/g, '') };
      }).filter(Boolean);
      return { mas: !!(j.continue && j.continue.gsroffset), l };
    }
  }
};
async function baja(f) { /* se guarda dentro del diseño: no depende del sitio después */
  let error; for (const u of f.urls) try { const b = await (await pide(u, {}, 'El sitio de la foto')).blob(); if (!/^image\//.test(b.type)) throw Error('Ese archivo no es una foto.'); return await fileToDataURL(new File([b], 'foto', { type: b.type }), 2000); } catch (e) { error = e; }
  throw error;
}

/* ================= ventana ================= */
const dlg = crea('dialog', 'exDlg'); dlg.id = 'dlgStock';
dlg.innerHTML = `<div class="dh"><h2>Fotos gratis</h2><button type="button" data-close aria-label="Cerrar">✕</button></div>
<div class="db"><form id="fgForm" role="search"><input id="fgQ" type="search" enterkeyhint="search" maxlength="100" placeholder="Ej. tacos, flores, oficina" aria-label="¿Qué foto buscas?"><button class="pri">Buscar</button></form>
<div class="fgOp"><select id="fgSitio" aria-label="Dónde buscar"><option value="pexels">Pexels</option><option value="commons">Wikimedia</option></select><select id="fgForma" aria-label="Forma de la foto"><option value="">Cualquier forma</option><option value="portrait">Vertical</option><option value="landscape">Horizontal</option><option value="square">Cuadrada</option></select></div>
<div id="fgClave" hidden><b>Conecta Pexels una sola vez</b><ol><li>Abre <a href="https://www.pexels.com/api/" target="_blank" rel="noopener">pexels.com/api</a> y crea tu cuenta gratis.</li><li>Pide tu clave, cópiala y pégala aquí.</li></ol><input id="fgK" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Clave de Pexels" aria-label="Clave de Pexels"><div class="fgOp"><button type="button" id="fgSin">Buscar sin clave</button><button type="button" class="pri" id="fgPon">Conectar</button></div></div>
<div id="fgIdeas"></div><label class="exChk" id="fgCambia" hidden><input type="checkbox" checked><span></span></label>
<p class="exMsg" role="status"></p><div id="fgLista"></div><button type="button" id="fgMas" hidden>Ver más fotos</button>
<p id="fgPie"></p></div>`;
document.body.append(dlg);
const msg = (t, mal) => { const m = dlg.querySelector('.exMsg'); m.textContent = t || ''; m.classList.toggle('mal', !!mal); }, lista = get('fgLista'), sitio = get('fgSitio'), forma = get('fgForma'), caja = get('fgQ');
let destino = null, turno = 0, pag = 1, ultima = '', poniendo = false;
for (const t of ['Tacos', 'Café', 'Fiesta', 'Flores', 'Madera', 'Textura', 'Gimnasio', 'Casa']) { const b = crea('button', '', t); b.onclick = () => { caja.value = t; busca(); }; get('fgIdeas').append(b); }
function columnas() { lista.replaceChildren(crea('div'), crea('div')); if (dlg.clientWidth > 560) lista.append(crea('div')); lista._h = [...lista.children].map(() => 0); }
function pon(l) {
  for (const f of l) {
    if (lista.querySelector('[data-id="' + f.id + '"]')) continue;
    const i = lista._h.indexOf(Math.min(...lista._h)), c = crea('figure'), b = crea('button'), im = new Image(), p = crea('figcaption'), a = crea('a', '', f.autor || 'Ver origen');
    c.dataset.id = f.id; im.loading = 'lazy'; im.alt = f.alt; im.width = f.w; im.height = f.h; im.style.background = /^#[0-9a-f]{6}$/i.test(f.color || '') ? f.color : ''; im.src = f.mini; im.onerror = () => c.remove();
    b.setAttribute('aria-label', 'Usar foto: ' + f.alt); b.append(im); b.onclick = () => usa(f, c);
    if (/^https:/.test(f.pag || '')) a.href = f.pag; a.target = '_blank'; a.rel = 'noopener'; p.append(a); c.append(b, p); lista.children[i].append(c); lista._h[i] += f.h / f.w + .16;
  }
}
function pinta() {
  const falta = sitio.value === 'pexels' && !clave(); get('fgClave').hidden = !falta; get('fgIdeas').hidden = falta || !!lista.querySelector('figure'); get('fgForm').hidden = falta;
  const pie = get('fgPie'); pie.replaceChildren(); const a = crea('a', '', FUENTES[sitio.value].n); a.href = sitio.value === 'pexels' ? 'https://www.pexels.com' : 'https://commons.wikimedia.org'; a.target = '_blank'; a.rel = 'noopener';
  pie.append(sitio.value === 'pexels' ? 'Fotos de ' : 'Fotos de dominio público de ', a, '. Si sale una persona o una marca, no la uses como si recomendara tu negocio.');
}
async function busca(mas) {
  const q = caja.value.trim(), s = sitio.value; if (s === 'pexels' && !clave()) return pinta(); if (!q) { caja.focus(); return msg('Escribe qué foto buscas.'); }
  const yo = ++turno; if (mas) pag++; else { pag = 1; columnas(); dlg.querySelector('.db').scrollTop = 0; } caja.blur(); ultima = q; get('fgMas').hidden = true; get('fgIdeas').hidden = true; msg('Buscando fotos…');
  const k = [s, q.toLowerCase(), forma.value, pag].join('|');
  try {
    let r = guardadas.get(k), vueltas = 0; if (!r) { r = await FUENTES[s].busca(q, pag, forma.value); if (r.l.length) guardadas.set(k, r); }
    /* si el filtro dejó la página vacía, se prueba con la siguiente */
    while (yo === turno && !r.l.length && r.mas && vueltas++ < 2) r = await FUENTES[s].busca(q, ++pag, forma.value);
    if (yo !== turno) return; pon(r.l); store.set('fgSitio', s);
    const n = lista.querySelectorAll('figure').length; get('fgMas').hidden = !r.mas || !n;
    msg(n ? 'Toca una foto para ponerla en tu diseño.' : s === 'commons' ? 'No encontré fotos libres de “' + q + '”. Prueba con otra palabra o en inglés.' : 'No encontré fotos de “' + q + '”. Prueba con otra palabra.');
  } catch (e) { if (yo !== turno) return; if (mas) { pag--; get('fgMas').hidden = false; } msg(e.message, true); }
  pinta();
}
async function usa(f, c) {
  if (poniendo) return; poniendo = true; c.classList.add('va'); msg('Poniendo la foto…'); const en = pg.list[pg.cur];
  try {
    const url = await baja(f); if (!dlg.open || pg.list[pg.cur] !== en) return; /* se cerró la ventana: ya no se quiere */
    const o = destino && !get('fgCambia').hidden && get('fgCambia').querySelector('input').checked && canvas.getObjects().includes(destino) ? destino : null, s = sitio.value;
    let n; histLabel = 'Foto gratis';
    if (o && o.placeholder) { n = await fillSlot(o, url); canvas.setActiveObject(n); }
    else if (o) { restauraFx(o); await replaceImageSrc(o, url); n = o; }
    else { n = await addImageFromURL(url, 'Foto: ' + (f.alt || ultima).slice(0, 30), true); }
    n.stock = { s: FUENTES[s].n, a: f.autor, u: f.pag }; dlg.close(); canvas.requestRenderAll(); histLabel = 'Foto gratis'; pushHistory(); renderLayers(); renderProps(); toast('Foto puesta' + (f.autor ? '. Autor: ' + f.autor + ' · ' + FUENTES[s].n : ''), 4000);
  } catch (e) { msg(e.message || 'No se pudo poner la foto.', true); } finally { poniendo = false; c.classList.remove('va'); }
}
/* la corrección automática se calculó para la foto anterior */
function restauraFx(o) { if (o.autoFxOn) try { autoPhotoOff(o); } catch (e) {} }
function abrir(o) {
  o = o && (o.placeholder || isImg(o)) ? o : canvas.getActiveObject(); destino = o && (o.placeholder || isImg(o)) && !o.lockedLayer ? o : null;
  const c = get('fgCambia'); c.hidden = !destino; c.querySelector('input').checked = !!(destino && destino.placeholder); c.querySelector('span').textContent = destino && destino.placeholder ? 'Ponerla en el espacio elegido' : 'Cambiar la foto que tengo elegida';
  sitio.value = store.get('fgSitio', clave() ? 'pexels' : '') || 'pexels'; msg(''); try { mobCloseAll(); } catch (e) {} openDialog('dlgStock'); if (!lista._h) columnas(); pinta(); if (!document.body.classList.contains('mob') && !get('fgForm').hidden) caja.focus();
}
get('fgForm').onsubmit = e => { e.preventDefault(); busca(); }; get('fgMas').onclick = () => busca(true);
sitio.onchange = () => { turno++; columnas(); get('fgMas').hidden = true; msg(''); pinta(); if (caja.value.trim()) busca(); }; forma.onchange = () => { if (caja.value.trim()) busca(); };
get('fgSin').onclick = () => { sitio.value = 'commons'; sitio.onchange(); };
async function conecta(v) { v = String(v || '').trim(); if (!v) throw Error('Pega primero tu clave.'); if (/^(sk-|AIza|gh[po]_|github_pat_)/.test(v)) throw Error('Esa clave es de otro servicio. Copia la de Pexels.'); await FUENTES.pexels.busca('flores', 1, '', v); ponClave(v); }
get('fgPon').onclick = async () => { const b = get('fgPon'); b.disabled = true; msg('Revisando la clave…'); try { await conecta(get('fgK').value); get('fgK').value = ''; msg('Listo, Pexels quedó conectado.'); pinta(); if (caja.value.trim()) busca(); } catch (e) { msg(e.message, true); } finally { b.disabled = false; } };
dlg.querySelector('[data-close]').onclick = () => dlg.close(); dlg.addEventListener('close', () => { turno++; });
get('tStock').onclick = () => abrir();
window.mrStock = { abrir, conecta, quita: () => ponClave(''), on: () => !!clave(), FUENTES };
})();
