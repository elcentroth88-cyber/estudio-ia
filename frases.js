/* Frases en cuadros: cada cuadro es un diseño, aunque el texto ocupe varios renglones.
   El <textarea id="genPhrLines"> queda oculto como la fuente de datos que usa el resto de la app. */
(function () {
'use strict';
const ta = document.getElementById('genPhrLines'); if (!ta) return;
const MAX = 12;
const st = document.createElement('style');
st.textContent = `#genPhrLines{display:none!important}
#frCards{display:flex;flex-direction:column;gap:8px;margin-top:6px}
#frCards .fr{display:flex;gap:8px;align-items:flex-start;border:1px solid #ffffff1f;border-radius:12px;padding:8px;background:#ffffff08}
#frCards .fr:focus-within{border-color:var(--acc)}
#frCards .n{flex:0 0 22px;height:22px;margin-top:4px;border-radius:50%;background:#ffffff14;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700}
#frCards textarea{flex:1;min-width:0;border:0;background:transparent;color:var(--txt);resize:none;overflow:hidden;min-height:30px;padding:5px 2px;font:inherit;outline:none}
#frCards .x{flex:0 0 auto;font-size:12px;padding:3px 8px}
#frCards .pic{position:relative;flex:0 0 64px;width:64px;height:64px;padding:0;border:1px dashed #ffd34399;border-radius:10px;background:#ffd3430f center/cover no-repeat;color:#ffd343;font-size:11px;line-height:1.3;display:flex;flex-direction:column;align-items:center;justify-content:center}
#frCards .pic b{font-size:19px;font-weight:400}#frCards .pic.has{border:2px solid #ffd343;background-color:#0e0f12}
#frCards .side{flex:0 0 auto;display:flex;flex-direction:column;gap:6px;align-items:stretch}#frCards .side small{display:none;font-size:11px;color:#ffb84d;max-width:64px;line-height:1.25}#frCards .fr.falta .side small{display:block}
#frCards .side .no{font-size:11px;padding:4px 0;min-height:30px}#frCards .fr.over{border-color:#ffd343;background:#ffd34314}
#frCards .add{align-self:flex-start;font-size:12.5px;padding:7px 12px}`;
document.head.appendChild(st);
const box = document.createElement('div'); box.id = 'frCards';
ta.parentNode.insertBefore(box, ta.nextSibling);
/* los cuadros están dentro de un <label>: un clic en un hueco no debe activar el botón "Sugerir frases" */
box.addEventListener('click', e => { if (!e.target.closest('textarea,button')) e.preventDefault(); });

const proto = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value');
const raw = () => proto.get.call(ta);
const clean = s => String(s).replace(/\s*[\r\n]+\s*/g, ' ');
let list = [''], pics = [null], row4 = 0;
/* cada foto (File) vive junto a su frase; al generador se le pasan solo las frases escritas */
const urls = new Map(), urlOf = f => { if (!urls.has(f)) urls.set(f, URL.createObjectURL(f)); return urls.get(f); };
function push() {
  const files = [], map = [];
  list.forEach((v, i) => { if (!v.trim()) return; const f = pics[i]; if (!f) return map.push(-1); let k = files.indexOf(f); if (k < 0) k = files.push(f) - 1; map.push(k); });
  genPhrFiles = files; genPhrMap = map; for (const [f, u] of urls) if (!pics.includes(f)) { URL.revokeObjectURL(u); urls.delete(f); }
  if (window.frFotos && window.genProSummary) window.genProSummary(); /* al arrancar aún faltan partes del formulario */
}
/* un pedido guardado trae sus fotos: se ponen en su frase */
function pull() {
  let k = 0; const next = list.map((v, i) => { if (!v.trim()) return pics[i] || null; const f = genPhrFiles[genPhrMap[k++]]; return f || null; });
  if (next.some((f, i) => f !== (pics[i] || null))) { pics = next; render(); }
}
const input = document.createElement('input'); input.type = 'file'; input.accept = 'image/*'; input.multiple = true; input.id = 'frFile'; input.hidden = true; document.body.appendChild(input);
async function put(i, files) {
  const ok = [], bad = []; for (const f of files) { const u = URL.createObjectURL(f); try { await loadImg(u); ok.push(f); } catch (e) { bad.push(f.name); } finally { URL.revokeObjectURL(u); } }
  if (bad.length) toast('No se pudo abrir: ' + bad.join(', ') + '. Guárdala como JPG o PNG y vuelve a subirla.', 9000);
  ok.forEach((f, n) => { let at = i; if (n) { at = i + 1; while (at < MAX && pics[at]) at++; } if (at >= MAX) return; while (list.length <= at) { list.push(''); pics.push(null); } pics[at] = f; });
  if (ok.length) { push(); render(); }
}
input.onchange = () => { const fs = [...input.files]; input.value = ''; if (fs.length) put(row4, fs); };
const grow = t => { t.style.height = 'auto'; if (t.scrollHeight) t.style.height = t.scrollHeight + 'px'; };
function sync() {
  proto.set.call(ta, list.map(x => x.trim()).filter(Boolean).join('\n'));
  push(); ta.dispatchEvent(new Event('input', { bubbles: true }));
}
function render(focus) {
  box.textContent = '';
  list.forEach((v, i) => {
    const row = document.createElement('div'); row.className = 'fr';
    const n = document.createElement('span'); n.className = 'n'; n.textContent = i + 1;
    const t = document.createElement('textarea'); t.rows = 1; t.value = v;
    t.placeholder = i === 0 ? 'Escribe aquí la frase completa de este diseño' : 'Frase del diseño ' + (i + 1);
    t.oninput = () => { list[i] = clean(t.value); row.classList.toggle('falta', !!pics[i] && !list[i].trim()); grow(t); sync(); };
    t.onkeydown = e => { if (e.key === 'Enter') e.preventDefault(); };
    const x = document.createElement('button'); x.type = 'button'; x.className = 'x'; x.textContent = '✕'; x.title = 'Quitar esta frase';
    x.onclick = e => { e.preventDefault(); list.splice(i, 1); pics.splice(i, 1); if (!list.length) { list = ['']; pics = [null]; } sync(); render(); };
    const side = document.createElement('div'), pic = document.createElement('button'), f = pics[i]; side.className = 'side'; pic.type = 'button'; pic.className = 'pic' + (f ? ' has' : '');
    pic.setAttribute('aria-label', (f ? 'Cambiar' : 'Agregar') + ' foto de la frase ' + (i + 1)); if (f) pic.style.backgroundImage = `url("${urlOf(f)}")`; else pic.innerHTML = '<b>📷</b>Foto';
    pic.onclick = e => { e.preventDefault(); row4 = i; input.click(); }; side.appendChild(pic);
    if (!f && window.mrDriveElegir) { const dv = document.createElement('button'); dv.type = 'button'; dv.className = 'no'; dv.textContent = '📁 Drive'; dv.setAttribute('aria-label', 'Elegir de Drive la foto de la frase ' + (i + 1)); dv.onclick = async e => { e.preventDefault(); try { const got = await mrDriveElegir({ titulo: 'Foto de la frase ' + (i + 1), cabe: MAX - i, cliente: document.getElementById('genClient').value }); if (got && got.length) await put(i, got); } catch (err) { alertErr(err); } }; side.appendChild(dv); }
    if (f) { const no = document.createElement('button'); no.type = 'button'; no.className = 'no'; no.textContent = 'Quitar'; no.setAttribute('aria-label', 'Quitar foto de la frase ' + (i + 1)); no.onclick = e => { e.preventDefault(); pics[i] = null; push(); render(); }; side.appendChild(no); }
    const need = document.createElement('small'); need.textContent = 'Falta la frase'; side.appendChild(need); row.classList.toggle('falta', !!f && !v.trim());
    row.ondragover = e => { if ([...e.dataTransfer.types].includes('Files')) { e.preventDefault(); e.stopPropagation(); row.classList.add('over'); } }; row.ondragleave = () => row.classList.remove('over');
    row.ondrop = e => { const fs = [...e.dataTransfer.files].filter(z => /^image\//.test(z.type)); if (!fs.length) return; e.preventDefault(); e.stopPropagation(); row.classList.remove('over'); put(i, fs); };
    row.append(n, t, side, x); box.appendChild(row); grow(t);
  });
  const add = document.createElement('button'); add.type = 'button'; add.className = 'add'; add.textContent = '＋ Agregar otra frase (otro diseño)';
  add.disabled = list.length >= MAX;
  add.onclick = e => { e.preventDefault(); if (list.length < MAX) { list.push(''); pics.push(null); render(list.length - 1); } };
  box.appendChild(add);
  if (focus != null) box.querySelectorAll('textarea')[focus].focus();
}
function load(text) { const old = list.map((v, i) => [v.trim(), pics[i]]); list = String(text || '').split('\n').map(x => x.trim()).filter(Boolean); if (!list.length) list = ['']; pics = list.map(v => { const k = old.findIndex(o => o[0] === v && o[1]); return k < 0 ? null : old.splice(k, 1)[0][1]; }); push(); render(); }
/* cuando la app escribe las frases (sugerencias, preferencias del cliente), se vuelven a pintar los cuadros */
Object.defineProperty(ta, 'value', { configurable: true, get: raw, set(v) { proto.set.call(ta, v); load(v); } });
ta.focus = () => { const t = box.querySelector('textarea'); if (t) t.focus(); };
new ResizeObserver(() => box.querySelectorAll('textarea').forEach(grow)).observe(box);
load(raw());
window.frFotos = { pull };
})();
