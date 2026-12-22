/* Lee el nombre del archivo de una foto y saca: cliente, platillo, precio, día y si es la principal.
   Ej.: "Pastorcito - Torta cubana 85 lunes PRINCIPAL.jpg" */
(function () {
'use strict';
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const DAYS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
const GENERIC = new Set(['taqueria', 'restaurante', 'restaurant', 'cocina', 'antojitos', 'tacos', 'tortas', 'pizzeria', 'cafe', 'cafeteria', 'sucursal', 'matriz', 'centro', 'noticias']);
function findBrand(base) {
  let best = null, score = 0; const nb = ' ' + norm(base).replace(/[^a-z0-9]+/g, ' ') + ' ';
  (typeof brands !== 'undefined' && brands ? brands : (window.brands || [])).forEach(b => {
    const words = norm(b.name).replace(/[^a-z0-9]+/g, ' ').split(' ').filter(w => w.length >= 4 && !GENERIC.has(w));
    const full = ' ' + norm(b.name).replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
    let s = 0, hit = [];
    if (nb.includes(full)) { s = 10; hit = full.trim().split(' '); }
    else words.forEach(w => { if (nb.includes(' ' + w + ' ')) { s = Math.max(s, w.length); hit.push(w); } });
    if (s > score) { score = s; best = { b, hit }; }
  });
  return best;
}
window.parseFileName = function (file) {
  const raw = String(file || '').replace(/\.[^.\\/]+$/, '');
  let s = raw.replace(/_+/g, ' ').replace(/\s+-\s+|\s*\|\s*/g, ' | ').replace(/\s+/g, ' ').trim();
  const out = { name: '', price: '', day: '', main: false, brandId: '', generic: false };
  s = s.replace(/(\d),(\d{3})(?!\d)/g, '$1$2'); /* 1,200 = 1200 */
  if (/^(whatsapp (image|video|imagen)|captura de pantalla|screen ?shot|chatgpt image|gemini generated|imagen de whatsapp|image|imagen|foto|photo|sin titulo|untitled)\b[^a-z]*(\b(at|a las|de|el|copia|copy|pm|am|p m|a m)\b|[^a-z])*$/i.test(norm(s)) || /^(whatsapp|chatgpt|gemini|(imagen|foto|video) de whatsapp)\b/i.test(s)) { out.generic = true; return out; }
  if (/^(img|dsc|dscn|dscf|pxl|photo|foto|image|imagen|whatsapp|screenshot|captura|wa|mvimg|pic)[\s\-]*[\d]/i.test(s) || /^[\d\s\-.]+$/.test(s)) { out.generic = true; return out; }
  if (/\b(principal|estrella|portada|main)\b/i.test(norm(s))) { out.main = true; s = s.replace(/\b(principal|estrella|portada|main)\b/ig, ' '); }
  const nd = norm(s);
  for (const d of DAYS) { const m = new RegExp('\\b' + d + '\\b', 'i').exec(nd); if (m) { out.day = d; s = s.slice(0, m.index) + ' ' + s.slice(m.index + d.length); break; } }
  const br = findBrand(s);
  if (br) { out.brandId = br.b.id; br.hit.forEach(w => { s = s.split(/\s+/).filter(t => norm(t).replace(/[^a-z0-9]/g, '') !== w).join(' '); }); }
  let m = /\$\s?(\d+(?:[.,]\d{1,2})?)/.exec(s);
  if (m) { out.price = '$' + m[1].replace(',', '.'); s = s.replace(m[0], ' '); }
  else { const toks = s.split(/[\s|]+/); for (let i = toks.length - 1; i >= 0; i--) { if (i === 0 && toks.length > 1 && !/^(pesos|mxn)$/i.test(toks[1])) break; /* "3 leches" no es un precio */ if (/^\d{1,4}(?:\.\d{1,2})?$/.test(toks[i]) && !/^\d+\s*x\s*\d+$/i.test(toks[i + 1] || '') && !/^(x|por)$/i.test(toks[i - 1] || '') && !/^(x|por)$/i.test(toks[i + 1] || '')) { out.price = '$' + toks[i]; toks.splice(i, 1); s = toks.join(' '); break; } } }
  s = s.replace(/\|/g, ' ').replace(/\b(pesos|mxn)\b/ig, ' ').replace(/[\s\-–]+/g, ' ').trim();
  s = s.replace(/^[\s\-]+|[\s\-]+$/g, '');
  out.name = s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
  return out;
};
})();
