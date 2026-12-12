/* =========================================================
   Diseño Centro · Interfaz nueva (minimalista)
   - No cambia ninguna función: solo acomoda los mismos botones
     en grupos y les da un estilo limpio.
   - Se puede volver a la interfaz clásica en Archivo ▸ Interfaz.
   ========================================================= */
(function () {
  'use strict';
  var KEY = 'dc.ui2';
  function isOn() { try { return localStorage.getItem(KEY) !== '0'; } catch (e) { return true; } }
  function setOn(v) { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) {} }
  function $(s) { return document.querySelector(s); }
  function byId(id) { return document.getElementById(id); }

  var CSS = `
body.ui2{--bg:#0b0c0f;--panel:#121317;--panel2:#1a1c21;--line:#23252c;--txt:#ececef;--muted:#7f8490;--acc:#ffd23f;--vio:#a78bfa}
body.ui2:not(.mob){grid-template-rows:52px 1fr}
body.ui2 button{border-color:transparent;background:#1a1c21;border-radius:9px;transition:background .12s,border-color .12s,color .12s}
body.ui2 button:hover{background:#23262d;border-color:transparent}
body.ui2 button.pri{background:var(--acc);color:#111;border-color:var(--acc)}
body.ui2 button.ai{background:#8b5cf61f;color:#d9ccff;border:1px solid #8b5cf640}
body.ui2 button.ai:hover{background:#8b5cf633}
body.ui2 input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=color]):not([type=file]),body.ui2 select,body.ui2 textarea{background:#0e0f12;border:1px solid #ffffff12;border-radius:9px}
body.ui2 input:focus,body.ui2 select:focus,body.ui2 textarea:focus{outline:none;border-color:#ffd23f88!important;box-shadow:0 0 0 3px #ffd23f1a}
body.ui2 *{scrollbar-width:thin;scrollbar-color:#2c2f37 transparent}
body.ui2 ::-webkit-scrollbar{width:8px;height:8px}body.ui2 ::-webkit-scrollbar-thumb{background:#2c2f37;border-radius:8px}body.ui2 ::-webkit-scrollbar-track{background:transparent}

/* ---- barra superior ---- */
body.ui2:not(.mob) header{gap:4px;padding:0 10px;background:var(--panel);border-bottom:1px solid var(--line);font-size:12.5px}
body.ui2:not(.mob) header>button,body.ui2:not(.mob) header .menu>button{background:transparent;padding:7px 10px;color:#d4d6dc}
body.ui2:not(.mob) header>button:hover,body.ui2:not(.mob) header .menu>button:hover,body.ui2 header .menu.open>button{background:#ffffff0d;color:#fff}
body.ui2 header .logo{margin-right:6px!important}
body.ui2 header .logo img{height:26px!important}
body.ui2 .u2div{width:1px;height:22px;background:var(--line);margin:0 4px;flex-shrink:0}
body.ui2 header .u2ic{font-size:15px;padding:6px 9px!important}
body.ui2 header .menu.u2l .dd{left:0;right:auto}
body.ui2 .menu .dd{background:#15171b;border:1px solid #ffffff14;border-radius:12px;padding:6px;box-shadow:0 18px 50px #000c;min-width:230px}
body.ui2 .dd button{background:none!important;color:var(--txt)!important;border:0!important;font-weight:500!important;border-radius:8px;padding:8px 10px;filter:none!important}
body.ui2 .dd button:hover{background:#ffffff0d!important}
body.ui2 .dd .u2h{font-size:10px;letter-spacing:1.2px;text-transform:uppercase;color:var(--muted);padding:8px 10px 4px}
body.ui2 .dd hr{border:0;border-top:1px solid var(--line);margin:5px 4px}
body.ui2 header #bChat{background:#8b5cf61f!important;color:#d9ccff!important;border:1px solid #8b5cf640!important}
body.ui2 header #bDownload{background:var(--acc)!important;color:#111!important;border-color:var(--acc)!important;font-weight:700}
body.ui2 header #mExp>button{background:#ffd23f22!important;color:var(--acc)!important;margin-left:-3px}
body.ui2 header .badge{border:0;background:#ffffff08;color:var(--muted);font-size:10.5px}
body.ui2 header #recipeBadge{background:#c084fc1a!important}

/* ---- herramientas (izquierda) ---- */
body.ui2:not(.mob) #tools{display:grid;grid-template-columns:repeat(auto-fill,minmax(62px,1fr));align-content:start;gap:1px;padding:6px 8px 20px;background:var(--panel);border-right:1px solid var(--line)}
body.ui2:not(.mob) #tools button{background:transparent!important;border:0!important;color:#c9ccd3!important;font-weight:500!important;font-size:10.5px!important;padding:6px 2px 6px!important;gap:3px!important;border-radius:10px;line-height:1.15}
body.ui2:not(.mob) #tools button .i{font-size:19px!important;line-height:1;filter:saturate(.85)}
body.ui2:not(.mob) #tools button:hover{background:#ffffff0b!important;color:#fff!important}
body.ui2:not(.mob) #tools button.on,body.ui2:not(.mob) #tools button.active{background:#ffd23f1c!important;color:var(--acc)!important}
body.ui2:not(.mob) #tools button.ai{color:#cbbcff!important}
body.ui2:not(.mob) #tools button.ai:hover{background:#8b5cf61f!important}
body.ui2:not(.mob) #tools .sep{display:none}
body.ui2:not(.mob) #tools .u2sep{display:block!important;grid-column:1/-1;text-align:left;font-size:9.5px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:var(--muted);padding:9px 6px 3px;margin:0;border-top:1px solid var(--line)}
body.ui2:not(.mob) #tools .u2sep:first-child{border-top:0;padding-top:2px}
body.ui2:not(.mob) #tools .u2sep.ia{color:#a78bfa}

/* ---- lienzo ---- */
body.ui2 #stage{background:#0b0c0f radial-gradient(#ffffff10 1px,transparent 1.2px) 0 0/22px 22px}
body.ui2 #stage .canvas-container{box-shadow:0 0 0 1px #ffffff10,0 24px 70px #000d;border-radius:2px}
body.ui2 #zoomBar{background:#15171bdd;backdrop-filter:blur(10px);border:1px solid #ffffff12;border-radius:12px;padding:4px;box-shadow:0 8px 30px #0008}
body.ui2 #zoomBar button{background:transparent}
body.ui2 #zoomBar button:hover{background:#ffffff10}
body.ui2 #aiBar{background:#15171be6!important;border:1px solid #8b5cf650!important;box-shadow:0 18px 50px #000b!important;border-radius:16px!important}
body.ui2 #pages{background:#15171bee!important;border:1px solid #ffffff12!important;border-radius:14px!important;backdrop-filter:blur(10px)}
body.ui2 #cutBar,body.ui2 #wandBar,body.ui2 #drawBar,body.ui2 #eraseBar,body.ui2 #retBar{border-radius:14px}

/* ---- panel derecho ---- */
body.ui2 #side{background:var(--panel);border-left:1px solid var(--line)}
body.ui2 #side .winH{border-bottom:1px solid var(--line);font-size:12px;letter-spacing:.3px}
body.ui2 #props label{color:var(--muted);font-size:11.5px}
body.ui2 #props h3,body.ui2 #props h4{font-size:13px;letter-spacing:.2px}
body.ui2 #props .sep,body.ui2 #props hr{border-color:var(--line)}
body.ui2 .ltabs{border-bottom:1px solid var(--line)}
body.ui2 .ltabs button{background:transparent!important;font-size:10.5px!important;letter-spacing:.6px;color:var(--muted)!important}
body.ui2 .ltabs button.on{color:var(--txt)!important;box-shadow:inset 0 -2px 0 var(--acc)}
body.ui2 .rotBox{background:#ffffff05;border-color:#ffffff0f}

/* ---- ventanas ---- */
body.ui2 dialog{background:#121317;border:1px solid #ffffff14;border-radius:16px;box-shadow:0 30px 90px #000e}
body.ui2 dialog::backdrop{background:#0008;backdrop-filter:blur(3px)}
body.ui2 dialog .dh{border-bottom:1px solid var(--line)}
body.ui2 fieldset{border-color:#ffffff14!important;border-radius:12px!important}
body.ui2 .chips button{background:#ffffff08;border:1px solid #ffffff10;border-radius:20px}
body.ui2 .chips button:hover{background:#ffffff12}
`;

  var HEADER_MENUS = [
    { id: 'u2File', label: 'Archivo', items: [['h', 'Diseño'], 'bNew', 'bDesigns', 'bSave'], absorbFile: true },
    { id: 'u2Create', label: 'Crear', items: [['h', 'Empezar de'], 'bTpl', 'bRecipes', ['h', 'Muchos a la vez'], 'bSerie', 'bBatchFolder'] },
    { id: 'u2Sizes', label: 'Tamaños', items: ['bResize', 'bAllSizes', ['h', 'Presentar al cliente'], 'bMockup'] }
  ];
  var TOOL_GROUPS = [
    ['Agregar', '', ['tText', 'tTexts', 'tImg', 'tSlot', 'tShapes', 'tRect', 'tPill', 'tCircle']],
    ['Editar foto', '', ['tCut', 'aBg', 'tWand', 'tAdj', 'tBrush', 'tPen']],
    ['Estilo', '', ['tFx', 'tCollage', 't3d', 'tAnim', 'tBrand']],
    ['Inteligencia artificial', 'ia', ['aDesign', 'aLetters', 'aElem', 'aEdit', 'aZone', 'aErase', 'aBatch', 'aHist', 'aGpt']]
  ];

  var snap = null, created = [], styleEl = null, inlineSaved = [], priRemoved = [];

  function mk(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; created.push(e); return e; }
  function bindMenu(m) {
    var b = m.querySelector(':scope>button');
    b.onclick = function (e) { e.stopPropagation(); var was = m.classList.contains('open'); document.querySelectorAll('.menu').forEach(function (x) { x.classList.remove('open'); }); if (!was) m.classList.add('open'); };
  }
  function stripInline(el) { if (el && el.getAttribute('style')) { inlineSaved.push([el, el.getAttribute('style')]); el.removeAttribute('style'); } }

  function apply() {
    var header = $('header'), tools = byId('tools');
    if (!header || !tools || snap) return;
    snap = { header: Array.prototype.slice.call(header.children), tools: Array.prototype.slice.call(tools.children) };
    if (!styleEl) { styleEl = document.createElement('style'); styleEl.id = 'ui2css'; styleEl.textContent = CSS; }
    document.head.appendChild(styleEl);
    document.body.classList.add('ui2');

    /* ---- barra superior ---- */
    var logo = header.querySelector('.logo');
    var mFile = byId('mFile');
    var after = logo;
    function place(el) { if (after.nextSibling) header.insertBefore(el, after.nextSibling); else header.appendChild(el); after = el; }
    HEADER_MENUS.forEach(function (def) {
      var m = mk('div', 'menu u2l'); m.id = def.id;
      var trig = document.createElement('button'); trig.textContent = def.label + ' ▾'; m.appendChild(trig);
      var dd = document.createElement('div'); dd.className = 'dd'; m.appendChild(dd);
      def.items.forEach(function (it) {
        if (Array.isArray(it)) { var h = document.createElement('div'); h.className = 'u2h'; h.textContent = it[1]; dd.appendChild(h); return; }
        var el = byId(it); if (el) { if (it === 'bSerie' || it === 'bDownload') stripInline(el); if (el.classList.contains('pri')) { priRemoved.push(el); el.classList.remove('pri'); } dd.appendChild(el); }
      });
      if (def.absorbFile && mFile) {
        var fdd = mFile.querySelector('.dd');
        var hr = document.createElement('hr'); dd.appendChild(hr);
        var h2 = document.createElement('div'); h2.className = 'u2h'; h2.textContent = 'Guardar y abrir'; dd.appendChild(h2);
        Array.prototype.slice.call(fdd.children).forEach(function (c) { dd.appendChild(c); });
        var hr2 = document.createElement('hr'); dd.appendChild(hr2);
        var tg = document.createElement('button'); tg.id = 'u2Toggle'; tg.textContent = '🎛 Volver a la interfaz clásica'; tg.onclick = function () { setOn(false); revert(); toast2('Interfaz clásica. Para regresar a la nueva: Archivo ▸ 🎛 Interfaz nueva'); };
        dd.appendChild(tg);
        mFile.style.display = 'none';
      }
      bindMenu(m); place(m);
    });
    var div1 = mk('span', 'u2div'); place(div1);
    ['bSave', 'bUndo', 'bRedo'].forEach(function (id) {
      var el = byId(id); if (!el) return;
      if (id === 'bSave') { var q = mk('button', 'u2ic', '💾'); q.title = 'Guardar (Ctrl+S)'; q.onclick = function () { el.click(); }; place(q); return; }
      el.classList.add('u2ic'); place(el);
    });
    var rb = byId('recipeBadge'); if (rb) place(rb);
    var mob1 = byId('mobMenuBtn'), mob2 = byId('mobPagesBtn');
    if (mob1) header.appendChild(mob1); if (mob2) header.appendChild(mob2);
    /* derecha: chat · paneles · gasto · descargar · ajustes */
    var sp = header.querySelector('.sp');
    var right = ['bChat', null, 'spendBadge', 'aiBadge', null, 'bDownload', 'mExp', 'bSettings'];
    var pnl = header.querySelector('.pnlMenu');
    var anchor = sp;
    right.forEach(function (id) {
      var el = id ? byId(id) : mk('span', 'u2div');
      if (!el) return;
      if (id === 'bDownload') stripInline(el);
      if (anchor.nextSibling) header.insertBefore(el, anchor.nextSibling); else header.appendChild(el);
      anchor = el;
      if (id === 'bChat' && pnl) { header.insertBefore(pnl, anchor.nextSibling); anchor = pnl; }
    });

    /* ---- herramientas agrupadas ---- */
    var used = {};
    TOOL_GROUPS.forEach(function (g) {
      var s = mk('div', 'sep u2sep ' + g[1], g[0]); tools.appendChild(s);
      g[2].forEach(function (id) { var el = byId(id); if (el) { used[id] = 1; if (id === 'aBg' || id === 'aGpt' || id === 'aHist' || id === 'aBatch') stripInline(el); tools.appendChild(el); } });
    });
    /* cualquier botón que no esté en los grupos (futuros) va al final, para no perder nada */
    snap.tools.forEach(function (el) { if (el.tagName === 'BUTTON' && !used[el.id]) tools.appendChild(el); });

    /* herramientas más anchas para dos columnas */
    setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 50);
    try { if (typeof lay !== 'undefined') { if (!lay.toolsW || lay.toolsW < 140) { lay._u2prev = lay.toolsW || 0; lay.toolsW = 150; } if (typeof layApply === 'function') layApply(); } } catch (e) {}
  }

  function revert() {
    var header = $('header'), tools = byId('tools');
    if (!snap) return;
    snap.header.forEach(function (el) { header.appendChild(el); });
    var mFile = byId('mFile');
    if (mFile) { mFile.style.display = ''; var fdd = mFile.querySelector('.dd'); var u2 = byId('u2File'); if (u2) { var kids = Array.prototype.slice.call(u2.querySelector('.dd').children); var past = false; kids.forEach(function (c) { if (c.classList && c.classList.contains('u2h') && c.textContent === 'Guardar y abrir') { past = true; return; } if (past && c.id !== 'u2Toggle' && c.tagName !== 'HR') fdd.appendChild(c); }); } }
    snap.tools.forEach(function (el) { tools.appendChild(el); });
    created.forEach(function (e) { if (e.parentNode) e.parentNode.removeChild(e); }); created = [];
    inlineSaved.forEach(function (p) { p[0].setAttribute('style', p[1]); }); inlineSaved = [];
    priRemoved.forEach(function (e) { e.classList.add('pri'); }); priRemoved = [];
    ['bUndo', 'bRedo'].forEach(function (id) { var e = byId(id); if (e) e.classList.remove('u2ic'); });
    document.body.classList.remove('ui2'); if (styleEl && styleEl.parentNode) styleEl.parentNode.removeChild(styleEl);
    try { if (typeof lay !== 'undefined' && lay.toolsW === 150) { if (lay._u2prev) lay.toolsW = lay._u2prev; else delete lay.toolsW; delete lay._u2prev; if (typeof layApply === 'function') layApply(); } } catch (e) {}
    snap = null;
    setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 50);
    addClassicToggle();
  }

  function addClassicToggle() {
    var fdd = document.querySelector('#mFile .dd'); if (!fdd || byId('u2ToggleOn')) return;
    var b = document.createElement('button'); b.id = 'u2ToggleOn'; b.textContent = '🎛 Interfaz nueva (minimalista)';
    b.onclick = function () { setOn(true); b.remove(); apply(); toast2('Interfaz nueva activada'); };
    fdd.appendChild(b);
  }
  function toast2(m) { try { if (typeof toast === 'function') toast(m, 5000); } catch (e) {} }

  function start() {
    if (document.body.classList.contains('mob')) { /* en celular se queda la interfaz móvil */ }
    if (isOn()) apply(); else addClassicToggle();
  }
  window.dcUI2 = { apply: apply, revert: revert, isOn: isOn };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
