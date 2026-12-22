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
#frCards .add{align-self:flex-start;font-size:12.5px;padding:7px 12px}`;
document.head.appendChild(st);
const box = document.createElement('div'); box.id = 'frCards';
ta.parentNode.insertBefore(box, ta.nextSibling);
/* los cuadros están dentro de un <label>: un clic en un hueco no debe activar el botón "Sugerir frases" */
box.addEventListener('click', e => { if (!e.target.closest('textarea,button')) e.preventDefault(); });

const proto = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value');
const raw = () => proto.get.call(ta);
const clean = s => String(s).replace(/\s*[\r\n]+\s*/g, ' ');
let list = [''];
const grow = t => { t.style.height = 'auto'; if (t.scrollHeight) t.style.height = t.scrollHeight + 'px'; };
function sync() {
  proto.set.call(ta, list.map(x => x.trim()).filter(Boolean).join('\n'));
  ta.dispatchEvent(new Event('input', { bubbles: true }));
}
function render(focus) {
  box.textContent = '';
  list.forEach((v, i) => {
    const row = document.createElement('div'); row.className = 'fr';
    const n = document.createElement('span'); n.className = 'n'; n.textContent = i + 1;
    const t = document.createElement('textarea'); t.rows = 1; t.value = v;
    t.placeholder = i === 0 ? 'Escribe aquí la frase completa de este diseño' : 'Frase del diseño ' + (i + 1);
    t.oninput = () => { list[i] = clean(t.value); grow(t); sync(); };
    t.onkeydown = e => { if (e.key === 'Enter') e.preventDefault(); };
    const x = document.createElement('button'); x.type = 'button'; x.className = 'x'; x.textContent = '✕'; x.title = 'Quitar esta frase';
    x.onclick = e => { e.preventDefault(); list.splice(i, 1); if (!list.length) list = ['']; sync(); render(); };
    row.append(n, t, x); box.appendChild(row); grow(t);
  });
  const add = document.createElement('button'); add.type = 'button'; add.className = 'add'; add.textContent = '＋ Agregar otra frase (otro diseño)';
  add.disabled = list.length >= MAX;
  add.onclick = e => { e.preventDefault(); if (list.length < MAX) { list.push(''); render(list.length - 1); } };
  box.appendChild(add);
  if (focus != null) box.querySelectorAll('textarea')[focus].focus();
}
function load(text) { list = String(text || '').split('\n').map(x => x.trim()).filter(Boolean); if (!list.length) list = ['']; render(); }
/* cuando la app escribe las frases (sugerencias, preferencias del cliente), se vuelven a pintar los cuadros */
Object.defineProperty(ta, 'value', { configurable: true, get: raw, set(v) { proto.set.call(ta, v); load(v); } });
ta.focus = () => { const t = box.querySelector('textarea'); if (t) t.focus(); };
new ResizeObserver(() => box.querySelectorAll('textarea').forEach(grow)).observe(box);
load(raw());
})();
