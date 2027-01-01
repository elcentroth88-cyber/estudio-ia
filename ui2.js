/* =========================================================
   Diseño Centro · Interfaz nueva (minimalista, v2)
   No cambia ninguna función: acomoda los mismos botones,
   agrega barra contextual, pestañas, botón IA, buscador Ctrl+K.
   Se puede volver a la clásica en Archivo ▸ Interfaz clásica.
   Íconos: Lucide (licencia ISC).
   ========================================================= */
(function () {
  'use strict';
  var KEY = 'dc.ui2';
  function isOn() { try { return localStorage.getItem(KEY) !== '0'; } catch (e) { return true; } }
  function setOn(v) { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) {} }
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function $(s) { return document.querySelector(s); }
  function byId(id) { return document.getElementById(id); }
  function cv() { return (typeof canvas !== 'undefined') ? canvas : null; }
  function act(a) { try { if (typeof doAct === 'function') doAct(a); } catch (e) { console.warn(e); } }
  function toast2(m, t) { try { if (typeof toast === 'function') toast(m, t || 5000); } catch (e) {} }
  function norm(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  function clean(s) { return String(s || '').replace(/[\u{1F000}-\u{1FFFF}\u{2190}-\u{2BFF}\u{FE0F}\u{200D}]/gu, '').replace(/\s+/g, ' ').trim(); }

  var ICONS={"lasso":"<path d=\"M7 22a5 5 0 0 1-2-4\"/> <path d=\"M3.3 14A6.8 6.8 0 0 1 2 10c0-4.4 4.5-8 10-8s10 3.6 10 8-4.5 8-10 8a12 12 0 0 1-5-1\"/> <circle cx=\"5\" cy=\"16\" r=\"2\"/>","type":"<path d=\"M12 4v16\"/> <path d=\"M4 7V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2\"/> <path d=\"M9 20h6\"/>","heading":"<path d=\"M18 20V4\"/> <path d=\"M6 12h12\"/> <path d=\"M6 20V4\"/>","image":"<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" ry=\"2\"/> <circle cx=\"9\" cy=\"9\" r=\"2\"/> <path d=\"m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21\"/>","square-dashed":"<path d=\"M5 3a2 2 0 0 0-2 2\"/> <path d=\"M19 3a2 2 0 0 1 2 2\"/> <path d=\"M21 19a2 2 0 0 1-2 2\"/> <path d=\"M5 21a2 2 0 0 1-2-2\"/> <path d=\"M9 3h1\"/> <path d=\"M9 21h1\"/> <path d=\"M14 3h1\"/> <path d=\"M14 21h1\"/> <path d=\"M3 9v1\"/> <path d=\"M21 9v1\"/> <path d=\"M3 14v1\"/> <path d=\"M21 14v1\"/>","shapes":"<path d=\"M8.3 10a.7.7 0 0 1-.626-1.079L11.4 3a.7.7 0 0 1 1.198-.043L16.3 8.9a.7.7 0 0 1-.572 1.1Z\"/> <rect x=\"3\" y=\"14\" width=\"7\" height=\"7\" rx=\"1\"/> <circle cx=\"17.5\" cy=\"17.5\" r=\"3.5\"/>","square":"<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\"/>","rectangle-horizontal":"<rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/>","circle":"<circle cx=\"12\" cy=\"12\" r=\"10\"/>","scissors":"<circle cx=\"6\" cy=\"6\" r=\"3\"/> <path d=\"M8.12 8.12 12 12\"/> <path d=\"M20 4 8.12 15.88\"/> <circle cx=\"6\" cy=\"18\" r=\"3\"/> <path d=\"M14.8 14.8 20 20\"/>","eraser":"<path d=\"M21 21H8a2 2 0 0 1-1.42-.587l-3.994-3.999a2 2 0 0 1 0-2.828l10-10a2 2 0 0 1 2.829 0l5.999 6a2 2 0 0 1 0 2.828L12.834 21\"/> <path d=\"m5.082 11.09 8.828 8.828\"/>","wand":"<path d=\"M15 4V2\"/> <path d=\"M15 16v-2\"/> <path d=\"M8 9h2\"/> <path d=\"M20 9h2\"/> <path d=\"M17.8 11.8 19 13\"/> <path d=\"M15 9h.01\"/> <path d=\"M17.8 6.2 19 5\"/> <path d=\"m3 21 9-9\"/> <path d=\"M12.2 6.2 11 5\"/>","sliders-horizontal":"<path d=\"M10 5H3\"/> <path d=\"M12 19H3\"/> <path d=\"M14 3v4\"/> <path d=\"M16 17v4\"/> <path d=\"M21 12h-9\"/> <path d=\"M21 19h-5\"/> <path d=\"M21 5h-7\"/> <path d=\"M8 10v4\"/> <path d=\"M8 12H3\"/>","brush":"<path d=\"m11 10 3 3\"/> <path d=\"M6.5 21A3.5 3.5 0 1 0 3 17.5a2.62 2.62 0 0 1-.708 1.792A1 1 0 0 0 3 21z\"/> <path d=\"M9.969 17.031 21.378 5.624a1 1 0 0 0-3.002-3.002L6.967 14.031\"/>","pen-tool":"<path d=\"m18 13-.654-4.736a4 4 0 0 0-2.756-3.266l-9.163-2.9a2 2 0 0 0-2.017.493l-.82.819a2 2 0 0 0-.492 2.017l2.9 9.163a4 4 0 0 0 3.266 2.756L13 18\"/> <path d=\"M18.648 12.352a1.205 1.205 0 0 1 1.704 0l1.296 1.296a1.205 1.205 0 0 1 0 1.704l-6.296 6.296a1.205 1.205 0 0 1-1.704 0l-1.296-1.296a1.205 1.205 0 0 1 0-1.704z\"/> <path d=\"m3 3 6.586 6.586\"/> <circle cx=\"11\" cy=\"11\" r=\"2\"/>","blend":"<circle cx=\"15\" cy=\"9\" r=\"7\"/> <circle cx=\"9\" cy=\"15\" r=\"7\"/>","layout-grid":"<rect width=\"7\" height=\"7\" x=\"3\" y=\"3\" rx=\"1\"/> <rect width=\"7\" height=\"7\" x=\"14\" y=\"3\" rx=\"1\"/> <rect width=\"7\" height=\"7\" x=\"14\" y=\"14\" rx=\"1\"/> <rect width=\"7\" height=\"7\" x=\"3\" y=\"14\" rx=\"1\"/>","box":"<path d=\"M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z\"/> <path d=\"m3.3 7 8.7 5 8.7-5\"/> <path d=\"M12 22V12\"/>","clapperboard":"<path d=\"m12.296 3.464 3.02 3.956\"/> <path d=\"M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3z\"/> <path d=\"M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\"/> <path d=\"m6.18 5.276 3.1 3.899\"/>","palette":"<path d=\"M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z\"/> <circle cx=\"13.5\" cy=\"6.5\" r=\".5\" fill=\"currentColor\"/> <circle cx=\"17.5\" cy=\"10.5\" r=\".5\" fill=\"currentColor\"/> <circle cx=\"6.5\" cy=\"12.5\" r=\".5\" fill=\"currentColor\"/> <circle cx=\"8.5\" cy=\"7.5\" r=\".5\" fill=\"currentColor\"/>","sparkles":"<path d=\"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z\"/> <path d=\"M20 2v4\"/> <path d=\"M22 4h-4\"/> <circle cx=\"4\" cy=\"20\" r=\"2\"/>","wand-sparkles":"<path d=\"m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72\"/> <path d=\"m14 7 3 3\"/> <path d=\"M5 6v4\"/> <path d=\"M19 14v4\"/> <path d=\"M10 2v2\"/> <path d=\"M7 8H3\"/> <path d=\"M21 16h-4\"/> <path d=\"M11 3H9\"/>","a-large-small":"<path d=\"m15 16 2.536-7.328a1.02 1.02 1 0 1 1.928 0L22 16\"/> <path d=\"M15.697 14h5.606\"/> <path d=\"m2 16 4.039-9.69a.5.5 0 0 1 .923 0L11 16\"/> <path d=\"M3.304 13h6.392\"/>","puzzle":"<path d=\"M15.39 4.39a1 1 0 0 0 1.68-.474 2.5 2.5 0 1 1 3.014 3.015 1 1 0 0 0-.474 1.68l1.683 1.682a2.414 2.414 0 0 1 0 3.414L19.61 15.39a1 1 0 0 1-1.68-.474 2.5 2.5 0 1 0-3.014 3.015 1 1 0 0 1 .474 1.68l-1.683 1.682a2.414 2.414 0 0 1-3.414 0L8.61 19.61a1 1 0 0 0-1.68.474 2.5 2.5 0 1 1-3.014-3.015 1 1 0 0 0 .474-1.68l-1.683-1.682a2.414 2.414 0 0 1 0-3.414L4.39 8.61a1 1 0 0 1 1.68.474 2.5 2.5 0 1 0 3.014-3.015 1 1 0 0 1-.474-1.68l1.683-1.682a2.414 2.414 0 0 1 3.414 0z\"/>","image-up":"<path d=\"M10.3 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10l-3.1-3.1a2 2 0 0 0-2.814.014L6 21\"/> <path d=\"m14 19.5 3-3 3 3\"/> <path d=\"M17 22v-5.5\"/> <circle cx=\"9\" cy=\"9\" r=\"2\"/>","bandage":"<path d=\"M10 10.01h.01\"/> <path d=\"M10 14.01h.01\"/> <path d=\"M14 10.01h.01\"/> <path d=\"M14 14.01h.01\"/> <path d=\"M18 6v12\"/> <path d=\"M6 6v12\"/> <rect x=\"2\" y=\"6\" width=\"20\" height=\"12\" rx=\"2\"/>","layers":"<path d=\"M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z\"/> <path d=\"M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12\"/> <path d=\"M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17\"/>","history":"<path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\"/> <path d=\"M3 3v5h5\"/> <path d=\"M12 7v5l4 2\"/>","clipboard-list":"<rect width=\"8\" height=\"4\" x=\"8\" y=\"2\" rx=\"1\" ry=\"1\"/> <path d=\"M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2\"/> <path d=\"M12 11h4\"/> <path d=\"M12 16h4\"/> <path d=\"M8 11h.01\"/> <path d=\"M8 16h.01\"/>","undo-2":"<path d=\"M9 14 4 9l5-5\"/> <path d=\"M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11\"/>","redo-2":"<path d=\"m15 14 5-5-5-5\"/> <path d=\"M20 9H9.5A5.5 5.5 0 0 0 4 14.5 5.5 5.5 0 0 0 9.5 20H13\"/>","save":"<path d=\"M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z\"/> <path d=\"M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7\"/> <path d=\"M7 3v4a1 1 0 0 0 1 1h7\"/>","message-circle":"<path d=\"M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719\"/>","settings":"<path d=\"M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915\"/> <circle cx=\"12\" cy=\"12\" r=\"3\"/>","search":"<path d=\"m21 21-4.34-4.34\"/> <circle cx=\"11\" cy=\"11\" r=\"8\"/>","panels-top-left":"<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\"/> <path d=\"M3 9h18\"/> <path d=\"M9 21V9\"/>","download":"<path d=\"M12 15V3\"/> <path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\"/> <path d=\"m7 10 5 5 5-5\"/>","aperture":"<circle cx=\"12\" cy=\"12\" r=\"10\"/> <path d=\"m14.31 8 5.74 9.94\"/> <path d=\"M9.69 8h11.48\"/> <path d=\"m7.38 12 5.74-9.94\"/> <path d=\"M9.69 16 3.95 6.06\"/> <path d=\"M14.31 16H2.83\"/> <path d=\"m16.62 12-5.74 9.94\"/>","smile-plus":"<path d=\"M13.267 2.08a10 10 0 1 0 8.653 8.653\"/> <path d=\"M15 10V9\"/> <path d=\"M16 5h6\"/> <path d=\"M16.472 15a6 6 0 0 1-8.943 0\"/> <path d=\"M19 2v6\"/> <path d=\"M9 10V9\"/>","user-round":"<circle cx=\"12\" cy=\"8\" r=\"5\"/> <path d=\"M20 21a8 8 0 0 0-16 0\"/>","copy":"<rect width=\"14\" height=\"14\" x=\"8\" y=\"8\" rx=\"2\" ry=\"2\"/> <path d=\"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2\"/>","trash-2":"<path d=\"M10 11v6\"/> <path d=\"M14 11v6\"/> <path d=\"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6\"/> <path d=\"M3 6h18\"/> <path d=\"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2\"/>","pencil":"<path d=\"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z\"/> <path d=\"m15 5 4 4\"/>","lock":"<rect width=\"18\" height=\"11\" x=\"3\" y=\"11\" rx=\"2\" ry=\"2\"/> <path d=\"M7 11V7a5 5 0 0 1 10 0v4\"/>","lock-open":"<rect width=\"18\" height=\"11\" x=\"3\" y=\"11\" rx=\"2\" ry=\"2\"/> <path d=\"M7 11V7a5 5 0 0 1 9.9-1\"/>","chevron-down":"<path d=\"m6 9 6 6 6-6\"/>","x":"<path d=\"M18 6 6 18\"/> <path d=\"m6 6 12 12\"/>","command":"<path d=\"M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3\"/>","group":"<path d=\"M3 7V5c0-1.1.9-2 2-2h2\"/> <path d=\"M17 3h2c1.1 0 2 .9 2 2v2\"/> <path d=\"M21 17v2c0 1.1-.9 2-2 2h-2\"/> <path d=\"M7 21H5c-1.1 0-2-.9-2-2v-2\"/> <rect width=\"7\" height=\"5\" x=\"7\" y=\"7\" rx=\"1\"/> <rect width=\"7\" height=\"5\" x=\"10\" y=\"12\" rx=\"1\"/>","ungroup":"<rect x=\"11\" y=\"14\" width=\"10\" height=\"7\" rx=\"2\"/> <rect x=\"3\" y=\"3\" width=\"10\" height=\"7\" rx=\"2\"/>","crop":"<path d=\"M6 2v14a2 2 0 0 0 2 2h14\"/> <path d=\"M18 22V8a2 2 0 0 0-2-2H2\"/>"};
  function ic(n, sz) { sz = sz || 18; return '<svg class="u2svg" width="' + sz + '" height="' + sz + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[n] || ICONS.square) + '</svg>'; }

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

/* ===== v2 ===== */
body.ui2 .u2svg{display:block;flex-shrink:0}
body.ui2:not(.mob) #tools button .i{display:flex;justify-content:center;height:20px;align-items:center;filter:none!important}
body.ui2 header .u2ic .u2svg{width:17px;height:17px}
body.ui2 header .u2lbl{display:inline-flex!important;align-items:center;gap:6px}
body.ui2 #u2Search{display:flex;align-items:center;gap:8px;min-width:260px;max-width:340px;flex:0 1 340px;margin:0 auto;background:#0e0f12!important;border:1px solid #ffffff12!important;color:var(--muted)!important;padding:6px 10px!important;border-radius:10px!important;font-size:12.5px}
body.ui2 #u2Search:hover{border-color:#ffffff26!important;color:var(--txt)!important}
body.ui2 #u2Search kbd{margin-left:auto;font:600 10.5px system-ui;background:#ffffff10;border-radius:5px;padding:2px 6px;color:var(--muted)}
/* botón IA único */
body.ui2:not(.mob) #tools #u2AI{grid-column:1/-1;flex-direction:row!important;justify-content:center;gap:8px!important;font-size:12px!important;font-weight:700!important;color:#e4dbff!important;background:linear-gradient(135deg,#8b5cf633,#ec489922)!important;border:1px solid #8b5cf655!important;padding:10px 6px!important;margin-top:4px}
body.ui2:not(.mob) #tools #u2AI:hover,body.ui2:not(.mob) #tools #u2AI.on{background:linear-gradient(135deg,#8b5cf655,#ec489933)!important}
#u2AIpop{position:fixed;z-index:70;width:330px;max-height:calc(100vh - 80px);overflow:auto;background:#15171b;border:1px solid #ffffff14;border-radius:14px;box-shadow:0 24px 70px #000d;padding:8px;display:none}
#u2AIpop.show{display:block}
#u2AIpop .u2ph{font-size:10px;font-weight:700;letter-spacing:1.3px;text-transform:uppercase;color:#a78bfa;padding:6px 8px 6px}
#u2AIpop button{display:flex!important;flex-direction:row!important;align-items:center;gap:10px!important;width:100%;text-align:left;background:none!important;border:0!important;color:var(--txt)!important;padding:8px!important;border-radius:9px;font-size:12.5px!important;font-weight:500!important;white-space:normal}
#u2AIpop button:hover{background:#ffffff0b!important}
#u2AIpop button .i{display:flex;width:32px;height:32px;border-radius:9px;align-items:center;justify-content:center;background:#8b5cf61f;color:#c4b5fd;flex-shrink:0}
#u2AIpop button small{display:block;color:var(--muted);font-size:11px;line-height:1.3;margin-top:1px}
/* pestañas del panel derecho */
#u2Tabs{display:flex;gap:2px;padding:6px 8px 0;border-bottom:1px solid var(--line);flex-shrink:0}
#u2Tabs button{flex:1;background:none!important;border:0!important;border-radius:8px 8px 0 0!important;padding:9px 4px!important;font-size:11.5px;font-weight:600;color:var(--muted)!important;box-shadow:none}
#u2Tabs button:hover{color:var(--txt)!important}
#u2Tabs button.on{color:var(--txt)!important;box-shadow:inset 0 -2px 0 var(--acc)}
body.ui2:not(.mob) #side #propsSplit,body.ui2:not(.mob) #side .ltabs{display:none!important}
body.ui2:not(.mob) #side #propsWin:not(.floatWin),body.ui2:not(.mob) #side #layersWrap:not(.floatWin){flex:1 1 auto!important;height:auto!important;max-height:none!important;min-height:0!important;border-bottom:0}
body.ui2:not(.mob) #side[data-u2tab=props] #layersWrap:not(.floatWin){display:none!important}
body.ui2:not(.mob) #side:not([data-u2tab=props]) #propsWin:not(.floatWin){display:none!important}
body.ui2:not(.mob) #side #propsWin:not(.floatWin) .winH{display:none}
/* secciones que se abren y cierran */
body.ui2 #props fieldset.u2fs>legend{cursor:pointer;user-select:none;display:flex;align-items:center;gap:6px;width:100%;padding:2px 4px}
body.ui2 #props fieldset.u2fs>legend::after{content:'';margin-left:auto;width:7px;height:7px;border-right:1.6px solid var(--muted);border-bottom:1.6px solid var(--muted);transform:rotate(45deg);transition:transform .15s;margin-right:4px}
body.ui2 #props fieldset.u2fs.u2c>legend::after{transform:rotate(-45deg)}
body.ui2 #props fieldset.u2fs.u2c{padding-bottom:2px!important}
body.ui2 #props fieldset.u2fs.u2c>:not(legend){display:none!important}
/* botones sin colores fuertes dentro del panel */
body.ui2 #props button[style*="background"]{background:#1a1c21!important;color:var(--txt)!important;border:1px solid #ffffff12!important}
body.ui2 #props button[data-act="dev-open"]{border-color:#ffd23f55!important;color:#ffe48a!important}
body.ui2 #props button.pri{background:#ffd23f1a!important;color:#ffe48a!important;border:1px solid #ffd23f44!important}
body.ui2 #props button.ai{background:#8b5cf614!important;color:#d9ccff!important;border:1px solid #8b5cf633!important}
/* barra contextual */
#u2Ctx{position:fixed;z-index:55;display:none;align-items:center;gap:2px;padding:4px;background:#15171bf2;backdrop-filter:blur(12px);border:1px solid #ffffff16;border-radius:12px;box-shadow:0 12px 34px #000b;white-space:nowrap}
#u2Ctx.show{display:flex}
#u2Ctx button{display:inline-flex;align-items:center;gap:6px;background:none;border:0;color:#dfe1e6;padding:6px 9px;border-radius:8px;font-size:12px;font-weight:500}
#u2Ctx button:hover{background:#ffffff10;color:#fff}
#u2Ctx button.u2ai{color:#d4c6ff}
#u2Ctx button.u2acc{color:#ffe48a}
#u2Ctx .u2d{width:1px;height:20px;background:#ffffff18;margin:0 3px}
#u2Ctx .u2only{padding:6px 7px}
body:not(.mob) #u2Ctx button{padding-inline:7px}body:not(.mob) #u2Ctx .u2only{padding-inline:6px}
@media(max-width:1400px){body:not(.mob) #u2Ctx button.u2acc span{display:none}body:not(.mob) #u2Ctx button{padding-inline:5px;gap:4px}body:not(.mob) #u2Ctx{gap:0}}
#u2CtxMenu{position:fixed;z-index:56;display:none;flex-direction:column;min-width:200px;background:#15171b;border:1px solid #ffffff16;border-radius:12px;padding:5px;box-shadow:0 16px 40px #000c}
#u2CtxMenu.show{display:flex}
#u2CtxMenu button{display:flex;align-items:center;gap:9px;background:none;border:0;color:var(--txt);padding:8px 10px;border-radius:8px;font-size:12.5px;text-align:left}
#u2CtxMenu button:hover{background:#ffffff0d}
/* buscador Ctrl+K */
#u2Pal{position:fixed;inset:0;z-index:9000;display:none;align-items:flex-start;justify-content:center;padding-top:12vh;background:#0007;backdrop-filter:blur(3px)}
#u2Pal.show{display:flex}
#u2PalBox{width:min(620px,92vw);background:#15171b;border:1px solid #ffffff18;border-radius:16px;box-shadow:0 30px 90px #000e;overflow:hidden}
#u2PalIn{width:100%;border:0!important;background:transparent!important;color:var(--txt);font-size:16px;padding:16px 18px 14px 48px!important;outline:none;box-shadow:none!important;border-radius:0!important}
#u2PalHead{position:relative;border-bottom:1px solid #ffffff12}
#u2PalHead .u2svg{position:absolute;left:17px;top:17px;color:var(--muted)}
#u2PalList{max-height:52vh;overflow:auto;padding:6px}
#u2PalList .u2r{display:flex;align-items:center;gap:12px;padding:9px 12px;border-radius:10px;cursor:pointer}
#u2PalList .u2r.sel{background:#ffd23f17}
#u2PalList .u2r .u2rt{flex:1;min-width:0}
#u2PalList .u2r b{font-weight:600;font-size:13.5px;display:block}
#u2PalList .u2r small{color:var(--muted);font-size:11.5px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#u2PalList .u2r em{font-style:normal;font-size:10.5px;color:var(--muted);background:#ffffff0c;border-radius:6px;padding:2px 7px;flex-shrink:0}
#u2PalList .u2none{padding:22px;text-align:center;color:var(--muted)}
#u2PalFoot{display:flex;gap:14px;padding:8px 14px;border-top:1px solid #ffffff10;color:var(--muted);font-size:11px}
/* secciones del panel (como Canva) */
#props .u2colTop{display:flex;align-items:center;gap:8px;margin:0 0 8px}
#props .u2colTop h3{margin:0;flex:1;min-width:0}
#props .u2colTop button{font-size:11.5px;padding:5px 10px!important;background:none!important;color:var(--muted)!important;white-space:nowrap}
#props .u2colTop button:hover{color:var(--acc)!important}
#props .u2sec{border-top:1px solid var(--line)}
#props .u2sec:last-child{border-bottom:1px solid var(--line)}
#props .u2secBtn{display:flex!important;align-items:center;gap:10px;width:100%;min-height:42px;text-align:left;background:var(--panel)!important;border:0!important;border-radius:0!important;padding:8px 2px!important;color:var(--txt)!important;white-space:normal}
#props .u2secBtn:hover{background:var(--panel2)!important}
#props .u2sec.show>.u2secBtn{position:sticky;top:-12px;z-index:3}
#props .u2secBtn .u2si{display:flex;width:24px;align-items:center;justify-content:center;color:var(--muted);flex-shrink:0}
#props .u2sec.show>.u2secBtn .u2si{color:var(--acc)}
#props .u2secBtn.ia .u2si,#props .u2sec.show>.u2secBtn.ia .u2si{color:#c4b5fd}
#props .u2secBtn b{display:block;font-size:13px;font-weight:600}
#props .u2secBtn small{display:block;color:var(--muted);font-size:11px;margin-top:1px;line-height:1.3}
#props .u2sec.show>.u2secBtn small{display:none}
#props .u2secBtn .u2chev{display:flex;margin-left:auto;color:var(--muted);transform:rotate(-90deg);transition:transform .15s}
#props .u2sec.show>.u2secBtn .u2chev{transform:none}
#props .u2secBody{display:none;padding:4px 2px 12px}
#props .u2sec.show>.u2secBody{display:block}
body.mob #props .u2secBtn{min-height:50px}
body.mob #props .u2colTop button{min-height:44px}
/* páginas en tira delgada */
body.ui2:not(.mob) #pages{display:flex;align-items:center;border-radius:12px!important}
body.ui2:not(.mob) #pages .pgH{flex:0 0 auto;flex-direction:column;align-items:flex-start;gap:0;padding:4px 6px 4px 10px;border-right:1px solid #ffffff10}
body.ui2:not(.mob) #pages.closed .pgH{border-right:0;flex-direction:row}
body.ui2:not(.mob) #pgList{flex:1;padding:6px 10px!important;gap:8px!important;align-items:center!important}
body.ui2:not(.mob) #pgList .pgT,body.ui2:not(.mob) #pgList .pgAdd{zoom:.66}
`;

  var HEADER_MENUS = [
    { id: 'u2File', label: 'Archivo', items: [['h', 'Diseño'], 'bNew', 'bDesigns', 'bSave'], absorbFile: true },
    { id: 'u2Create', label: 'Crear', items: [['h', 'Empezar de'], 'bTpl', 'bRecipes', ['h', 'Muchos a la vez'], 'bSerie', 'bBatchFolder'] },
    { id: 'u2Sizes', label: 'Tamaños', items: ['bResize', 'bAllSizes', ['h', 'Presentar al cliente'], 'bMockup'] },
    { id: 'u2Pro', label: 'Pro', items: [['h', 'Calidad'], 'bCheck', ['h', 'Tus platillos'], 'bBank', ['h', 'Publicaciones'], 'bWeek', ['h', 'Marca y clientes'], 'bBrandG', 'bVers'] }
  ];
  var TOOL_GROUPS = [
    ['Agregar', ['tText', 'tFonts', 'tImpact', 'tTitles', 'tNews', 'tTexts', 'tImg', 'tStock', 'tSlot', 'tShapes', 'tStickers', 'tDatos', 'tWa', 'tFranja', 'tTabla', 'tForma', 'tQr', 'tRect', 'tPill', 'tCircle']],
    ['Editar foto', ['tLoteN', 'tLogos', 'tCut', 'aBg', 'tCutLet', 'tWand', 'tLasso', 'tFix', 'tAdj', 'tBrush', 'tPen']],
    ['Estilo', ['tColores', 'tCambiar', 'tFx', 'tCollage', 't3d', 'tAnim', 'tBrand']]
  ];
  var AI_IDS = [['Crear con IA', ['aDesign', 'aMonta', 'aIdeas', 'aCopyMR', 'aCopyFoto', 'aHist', 'aArmar', 'aLetters', 'aElem', 'aBatch']], ['Arreglar fotos con IA', ['aEdit', 'aZone', 'aErase']], ['Más', ['aGpt']]];
  var AI_DESC = { aIdeas: 'Elige un cliente y salen ideas para 10 días o más', aDesign: 'Flyer completo con tus datos, fotos y cliente', aMonta: 'Une dos fotos y salen opciones, como tu gente en la fachada', aArmar: 'Sube varias fotos reales y se arma la propuesta', aLetters: 'Título con letras artísticas sin fondo', aElem: 'Un elemento suelto en PNG (sin fondo)', aBatch: 'Muchos diseños a partir de una plantilla', aEdit: 'Pídele un cambio a la foto seleccionada', aZone: 'Encierra un error y la IA lo corrige', aErase: 'Pinta encima de lo que quieres quitar', aHist: 'Todas las imágenes que te ha hecho la IA', aGpt: 'Arma el pedido para pegarlo en ChatGPT' };
  var TOOL_ICON = { tText: 'type', tFonts: 'type', tLasso: 'lasso', tImpact: 'sparkles', tTitles: 'heading', tNews: 'heading', tLoteN: 'layers', tCutLet: 'scissors', tTexts: 'heading', tImg: 'image', tStock: 'search', tSlot: 'square-dashed', tLogos: 'images', tShapes: 'shapes', tForma: 'image', tQr: 'layout-grid', tFranja: 'palette', tTabla: 'clipboard-list', tColores: 'palette', tCambiar: 'search', tStickers: 'smile-plus', tRect: 'square', tPill: 'rectangle-horizontal', tCircle: 'circle', tCut: 'scissors', aBg: 'eraser', tWand: 'wand', tFix: 'sparkles', tAdj: 'sliders-horizontal', tBrush: 'brush', tPen: 'pen-tool', tFx: 'blend', tCollage: 'layout-grid', t3d: 'box', tAnim: 'clapperboard', tBrand: 'palette', aDesign: 'wand-sparkles', aIdeas: 'sparkles', aArmar: 'images', aMonta: 'images', aLetters: 'a-large-small', aElem: 'puzzle', aBatch: 'layers', aEdit: 'image-up', aZone: 'bandage', aErase: 'eraser', aHist: 'history', aGpt: 'clipboard-list' };
  var KW = {
    'ret-heal': 'manchas granos imperfecciones acne barros espinillas', 'ret-zones': 'zona zonas pincel local dientes ojos ojeras labios rubor brillos belleza parte', 'ret-skin': 'piel suavizar cara rostro', 'ret-beauty': 'embellecer belleza cara retoque maquillaje', 'ret-fix': 'corregir foto luz color mejorar',
    'dev-open': 'revelado lightroom camera raw color luz exposicion contraste curvas hsl presets maple filtro', aIdeas: 'ideas diarias calendario contenido publicaciones cliente dias mes', aDesign: 'diseño completo flyer ia cliente sucursal generar', tCut: 'recortar persona quitar fondo silueta',
    aBg: 'quitar fondo gratis png transparente', tCollage: 'collage fotos mosaico varias', bAllSizes: 'todos tamaños redes historia post reel', bMockup: 'mockup celular espectacular lona presentar', tBrand: 'marcas cliente logo colores sucursal datos',
    bSerie: 'serie excel lote muchos', 'img-eraser': 'borrador borrar goma', aErase: 'borrar objetos quitar cosas', upscale: 'resolucion calidad mejorar hd nitidez', tFx: 'degradado efectos gradiente', tTexts: 'textos plantillas titulos frases',
    aLetters: 'letras artisticas titulo 3d neon dorado', aHist: 'historial imagenes ia anteriores', bUndo: 'deshacer atras', bRedo: 'rehacer', bTpl: 'plantillas', bDownload: 'descargar exportar png jpg pdf guardar imagen', bSettings: 'ajustes clave api configuracion openai',
    tLoteN: 'noticias lote notas policiaca nacional locales titulares cabezas muchos periodico', aMonta: 'fotomontaje montaje foto montaje unir combinar juntar dos fotos personas fachada fondo recortar', tLogos: 'logo logotipo fotos lote varias marca de agua sello carpeta logos plantilla tamaño', tFranja: 'color franja degradado fondo datos direccion telefono horario gotero igualar mesa', bUpdates: 'actualizar actualizaciones version', bNew: 'nuevo diseño tamaño lienzo', bDesigns: 'mis diseños abrir guardados', bSave: 'guardar', bResize: 'tamaño cambiar medidas', tSlot: 'espacio imagen marco foto', tStock: 'fotos gratis stock banco de imagenes pexels buscar foto fondo', tTabla: 'tabla menu lista precios productos carta', tForma: 'marco forma corazon estrella arco foto figura recorte', tQr: 'codigo qr whatsapp menu enlace wifi escanear', tColores: 'colores paleta cambiar todos gotero', tCambiar: 'buscar reemplazar cambiar texto precio fecha palabra', tShapes: 'elementos formas iconos figuras',
    tWand: 'varita seleccionar color', tImpact: 'titulos alto impacto llamativos oro navidad promocion oferta', tTitles: 'titulos 3d letras grandes estilos', tNews: 'noticias titular noticiero ultima hora policiaca degradado cintillo encabezado', tCutLet: 'recortar letras objetos quitar fondo texto', tLasso: 'lazo seleccion contorno poligonal invertir borrar fondo objeto photoshop', tFonts: 'tipografias fuentes letras tipo de letra canva manuscrita cursiva elegante', tStickers: 'stickers telefono direccion ubicacion horario domicilio emojis redes sociales facebook whatsapp instagram tiktok youtube iconos caritas', tAdj: 'capa de ajuste brillo', tPen: 'pluma trazo vector recorte', tBrush: 'pincel dibujar', t3d: '3d extrusion', tAnim: 'animar animacion video gif', aEdit: 'editar imagen ia cambiar', aZone: 'corregir zona error', crop: 'recortar foto encuadre',
    'img-rmbg': 'quitar fondo ia', 'img-rmbg-free': 'quitar fondo gratis', bChat: 'chat ia pedir cambios', bBatchFolder: 'lote carpeta fotos texto'
  };

  var on = false, snap = null, created = [], styleEl = null, inlineSaved = [], priRemoved = [], htmlSaved = [], obs = null, ctxRaf = 0;

  function mk(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; created.push(e); return e; }
  function saveHTML(el) { if (el) htmlSaved.push([el, el.innerHTML]); }
  function bindMenu(m) {
    var b = m.querySelector(':scope>button');
    b.onclick = function (e) { e.stopPropagation(); var was = m.classList.contains('open'); document.querySelectorAll('.menu').forEach(function (x) { x.classList.remove('open'); }); if (!was) m.classList.add('open'); };
  }
  function stripInline(el) { if (el && el.getAttribute('style')) { inlineSaved.push([el, el.getAttribute('style')]); el.removeAttribute('style'); } }

  /* ================= aplicar ================= */
  function apply() {
    var header = $('header'), tools = byId('tools'), side = byId('side');
    if (!header || !tools || snap) return;
    on = true;
    snap = { header: Array.prototype.slice.call(header.children), tools: Array.prototype.slice.call(tools.children) };
    if (!styleEl) { styleEl = document.createElement('style'); styleEl.id = 'ui2css'; styleEl.textContent = CSS; }
    document.head.appendChild(styleEl);
    document.body.classList.add('ui2');

    /* ---- barra superior ---- */
    var logo = header.querySelector('.logo'), mFile = byId('mFile'), after = logo;
    function place(el) { if (after.nextSibling) header.insertBefore(el, after.nextSibling); else header.appendChild(el); after = el; }
    HEADER_MENUS.forEach(function (def) {
      var m = mk('div', 'menu u2l'); m.id = def.id;
      var trig = document.createElement('button'); trig.textContent = def.label + ' ▾'; m.appendChild(trig);
      var dd = document.createElement('div'); dd.className = 'dd'; m.appendChild(dd);
      def.items.forEach(function (it) {
        if (Array.isArray(it)) { var h = document.createElement('div'); h.className = 'u2h'; h.textContent = it[1]; dd.appendChild(h); return; }
        var el = byId(it); if (el) { if (it === 'bSerie') stripInline(el); if (el.classList.contains('pri')) { priRemoved.push(el); el.classList.remove('pri'); } dd.appendChild(el); }
      });
      if (def.absorbFile && mFile) {
        var fdd = mFile.querySelector('.dd');
        dd.appendChild(document.createElement('hr'));
        var h2 = document.createElement('div'); h2.className = 'u2h'; h2.textContent = 'Guardar y abrir'; dd.appendChild(h2);
        Array.prototype.slice.call(fdd.children).forEach(function (c) { dd.appendChild(c); });
        dd.appendChild(document.createElement('hr'));
        var tg = document.createElement('button'); tg.id = 'u2Toggle'; tg.textContent = '🎛 Volver a la interfaz clásica';
        tg.onclick = function () { setOn(false); revert(); toast2('Interfaz clásica. Para regresar: Archivo ▸ 🎛 Interfaz nueva'); };
        dd.appendChild(tg);
        mFile.style.display = 'none';
      }
      bindMenu(m); place(m);
    });
    place(mk('span', 'u2div'));
    var q = mk('button', 'u2ic', ic('save')); q.title = 'Guardar (Ctrl+S)'; q.onclick = function () { var s = byId('bSave'); if (s) s.click(); }; place(q);
    [['bUndo', 'undo-2'], ['bRedo', 'redo-2']].forEach(function (p) { var el = byId(p[0]); if (!el) return; saveHTML(el); el.innerHTML = ic(p[1]); el.classList.add('u2ic'); place(el); });
    var rb = byId('recipeBadge'); if (rb) place(rb);
    /* buscador al centro */
    var sp = header.querySelector('.sp');
    var srch = mk('button', '', ic('search', 16) + '<span>Buscar herramienta…</span><kbd>Ctrl K</kbd>'); srch.id = 'u2Search'; srch.title = 'Busca cualquier función (Ctrl+K)'; srch.onclick = function () { palOpen(); };
    header.insertBefore(srch, sp.nextSibling);
    var mob1 = byId('mobMenuBtn'), mob2 = byId('mobPagesBtn'); if (mob1) header.appendChild(mob1); if (mob2) header.appendChild(mob2);
    var pnl = header.querySelector('.pnlMenu'), anchor = srch;
    var spacer = mk('div', 'sp'); header.insertBefore(spacer, srch.nextSibling); anchor = spacer;
    ['bChat', null, 'spendBadge', 'aiBadge', null, 'bDownload', 'mExp', 'bSettings'].forEach(function (id) {
      var el = id ? byId(id) : mk('span', 'u2div'); if (!el) return;
      if (id === 'bDownload') { stripInline(el); saveHTML(el); el.innerHTML = '<span class="u2lbl">' + ic('download', 16) + 'Descargar</span>'; }
      if (id === 'bChat') { saveHTML(el); el.innerHTML = '<span class="u2lbl">' + ic('message-circle', 16) + 'Chat IA</span>'; }
      if (id === 'bSettings') { saveHTML(el); el.innerHTML = ic('settings'); el.classList.add('u2ic'); }
      header.insertBefore(el, anchor.nextSibling); anchor = el;
      if (id === 'bChat' && pnl) { var pb = byId('bPanels'); if (pb) { saveHTML(pb); pb.innerHTML = ic('panels-top-left'); pb.classList.add('u2ic'); } header.insertBefore(pnl, anchor.nextSibling); anchor = pnl; }
    });

    /* ---- herramientas agrupadas + íconos de línea ---- */
    var used = {};
    TOOL_GROUPS.forEach(function (g) {
      tools.appendChild(mk('div', 'sep u2sep', g[0]));
      g[1].forEach(function (id) { var el = byId(id); if (!el) return; used[id] = 1; if (id === 'aBg') stripInline(el); iconize(el, id); tools.appendChild(el); });
    });
    /* un solo botón de IA con su ventanita */
    var aiBtn = mk('button', '', ic('sparkles', 18) + '<span>Inteligencia artificial</span>'); aiBtn.id = 'u2AI'; aiBtn.title = 'Todas las herramientas de IA';
    tools.appendChild(aiBtn);
    var pop = mk('div'); pop.id = 'u2AIpop'; document.body.appendChild(pop);
    AI_IDS.forEach(function (g) {
      var h = document.createElement('div'); h.className = 'u2ph'; h.textContent = g[0]; pop.appendChild(h);
      g[1].forEach(function (id) {
        var el = byId(id); if (!el) return; used[id] = 1; stripInline(el); saveHTML(el);
        var name = clean(el.textContent);
        el.innerHTML = '<span class="i">' + ic(TOOL_ICON[id] || 'sparkles', 17) + '</span><span><span>' + name + '</span><small>' + (AI_DESC[id] || clean(el.title)) + '</small></span>';
        el.addEventListener('click', aiClose);
        pop.appendChild(el);
      });
    });
    aiBtn.onclick = function (e) { e.stopPropagation(); if (pop.classList.contains('show')) return aiClose(); var r = aiBtn.getBoundingClientRect(); pop.style.left = (r.right + 8) + 'px'; pop.classList.add('show'); aiBtn.classList.add('on'); var ph = pop.offsetHeight; pop.style.top = Math.max(60, Math.min(innerHeight - ph - 12, r.top - ph / 2)) + 'px'; };
    /* los que no entran en ningún grupo van al final para no perder nada */
    snap.tools.forEach(function (el) { if (el.tagName === 'BUTTON' && !used[el.id]) tools.appendChild(el); });

    /* ---- panel derecho con pestañas ---- */
    if (side) {
      var tabs = mk('div'); tabs.id = 'u2Tabs';
      [['props', 'Propiedades'], ['content', 'Contenido'], ['layers', 'Capas'], ['hist', 'Historial'], ['recipe', 'Receta']].forEach(function (t) {
        var b = document.createElement('button'); b.dataset.u2t = t[0]; b.textContent = t[1]; b.onclick = function () { setTab(t[0]); }; tabs.appendChild(b);
      });
      var first = side.querySelector('#propsWin'); side.insertBefore(tabs, first);
      setTab(lsGet('dc.u2tab', 'props'));
      obs = new MutationObserver(fsProcess); var pr = byId('props'); if (pr) { obs.observe(pr, { childList: true }); fsProcess(); }
    }

    /* ---- barra contextual ---- */
    var ctx = mk('div'); ctx.id = 'u2Ctx'; document.body.appendChild(ctx);
    var cmenu = mk('div'); cmenu.id = 'u2CtxMenu'; document.body.appendChild(cmenu);
    hookCanvas();

    /* herramientas más anchas para dos columnas */
    setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 50);
    try { if (typeof lay !== 'undefined') { if (!lay.toolsW || lay.toolsW < 140) { lay._u2prev = lay.toolsW || 0; lay.toolsW = 150; } if (typeof layApply === 'function') layApply(); } } catch (e) {}
  }

  function iconize(el, id) { var i = el.querySelector('.i'); if (!i || !TOOL_ICON[id]) return; htmlSaved.push([i, i.innerHTML]); i.innerHTML = ic(TOOL_ICON[id], 20); }
  function aiClose() { var p = byId('u2AIpop'), b = byId('u2AI'); if (p) p.classList.remove('show'); if (b) b.classList.remove('on'); }
  document.addEventListener('click', function (e) { if (!on) return; var p = byId('u2AIpop'); if (p && p.classList.contains('show') && !p.contains(e.target)) aiClose(); var m = byId('u2CtxMenu'); if (m && m.classList.contains('show') && !m.contains(e.target) && !e.target.closest('#u2Ctx')) m.classList.remove('show'); });

  /* ---- pestañas ---- */
  function setTab(t) {
    var side = byId('side'); if (!side) return;
    side.dataset.u2tab = t; lsSet('dc.u2tab', t);
    document.querySelectorAll('#u2Tabs button').forEach(function (b) { b.classList.toggle('on', b.dataset.u2t === t); });
    if (t !== 'props') { var lt = document.querySelector('.ltabs [data-t="' + t + '"]'); if (lt) lt.click(); }
  }
  /* ---- secciones plegables ---- */
  /* ================= secciones del panel ================= */
  var SECS = {
    edit: ['Ajustar foto', 'sliders-horizontal', 'Luz, color, Revelado y retoque'],
    text: ['Texto', 'pencil', 'Escribir y cambiar las palabras'],
    font: ['Fuente', 'type', 'Letra, tamaño, alinear, interlineado, curva'],
    styles: ['Estilos de texto', 'heading', 'Dorado 3D, blanco 3D, rojo borde…'],
    color: ['Color y contorno', 'palette', 'Relleno, degradado, borde'],
    tools: ['Herramientas', 'wand-sparkles', 'Quitar fondo, borrador, IA, vectorizar', 'ia'],
    crop: ['Recortar y encuadrar', 'crop', 'Llenar, encajar, recortar, voltear, cambiar'],
    fx: ['Efectos y sombra', 'blend', 'Efectos, sombra, fusión'],
    anim: ['Animar', 'clapperboard', 'Animación para video o GIF'],
    pos: ['Posición y capa', 'layers', 'Giro, alinear, orden, duplicar, nombre'],
    serie: ['Diseños en serie', 'layout-grid', 'Campo para llenar desde Excel'],
    more: ['Más opciones', 'sliders-horizontal', 'Otros ajustes de este elemento']
  };
  var SEC_ORDER = ['edit', 'text', 'font', 'styles', 'color', 'tools', 'crop', 'fx', 'anim', 'pos', 'serie', 'more'];
  var SEC_RULES = [
    [/nombre de la capa|^\s*↻? ?giro|alinear al lienzo|^orden$|al frente|duplicar.*eliminar|bloquear/, 'pos'],
    [/para disenos en serie/, 'serie'],
    [/color del degradado|^relleno|^borde|^contorno|^esquinas redondas/, 'color'],
    [/animacion/, 'anim'],
    [/opacidad|modo de fusion|trazo y efectos|efectos de foto|^sombra|activar sombra|efectos \(como canva\)|efectos rapidos|neon/, 'fx'],
    [/estilos rapidos|dorado 3d/, 'styles'],
    [/ajustar al lienzo|^recortar|voltear horizontal|cambiar imagen|poner imagen/, 'crop'],
    [/color y luz|ajustes pro|revelado|retoque|editar la imagen|auto mejorar/, 'edit'],
    [/separar en capas|vectorizar|editar con ia|quitar fondo|borrador|corregir zona|mejorar resolucion|solo textos editables/, 'tools'],
    [/^fuente|cursiva|^curva/, 'font'],
    [/^texto/, 'text']
  ];
  /* Todo en una sola columna: cada sección se abre ahí mismo, puede haber varias abiertas,
     y el equipo recuerda cuáles dejó abiertas para textos, fotos, grupos y formas. */
  var SEC_OPEN = { text: ['text', 'font', 'color'], img: ['edit'], group: ['more'], shape: ['color'] };
  var pendingSec = null, secBusy = false;
  function secKind(o) { return isText(o) ? 'text' : o.type === 'group' ? 'group' : isImg(o) ? 'img' : 'shape'; }
  function secOpen(kind) { var v = lsGet('dc.u2col', {})[kind]; return Array.isArray(v) ? v : SEC_OPEN[kind]; }
  function secSave(kind, k, abre) {
    var all = lsGet('dc.u2col', {}), l = secOpen(kind).filter(function (x) { return x !== k; });
    if (abre) l.push(k); all[kind] = l; lsSet('dc.u2col', all);
  }
  function secOf(el) {
    if (el.classList.contains('rotBox')) return 'pos';
    var t = norm(clean(el.textContent)).trim();
    for (var i = 0; i < SEC_RULES.length; i++) if (SEC_RULES[i][0].test(t)) return SEC_RULES[i][1];
    return null;
  }
  function secProcess() {
    var pr = byId('props'), c = cv(); if (!on || !pr || secBusy) return;
    if (pr.querySelector(':scope>.u2secRoot')) return;
    var o = c && c.getActiveObject();
    if (!o || o.type === 'activeSelection') return;
    var kids = Array.prototype.slice.call(pr.children); if (kids.length < 6) return;
    var head = kids[0].tagName === 'H3' ? kids[0] : null;
    /* la opacidad queda a la vista arriba del panel, sin entrar a Efectos */
    var opIn = pr.querySelector(':scope>label>[data-p=opacity]'), opac = opIn && opIn.parentElement;
    if (opac) { opac.className = 'opFija'; var opOut = document.createElement('output'), opVe = function () { opOut.textContent = opIn.value + '%'; }; opac.appendChild(opOut); opIn.addEventListener('input', opVe); opVe(); }
    var pieza = pr.querySelector(':scope>.pzProp'); /* botones de la pieza de datos: siempre a la vista */
    var groups = {}, prevHeading = null;
    kids.forEach(function (el) {
      if (el === head || el === opac || el === pieza) return;
      if (el.tagName === 'HR') { (groups.pos = groups.pos || []).push(el); el.style.display = 'none'; return; }
      var sc = secOf(el);
      var isHeading = el.classList.contains('muted') && el.tagName === 'DIV';
      if (!sc && prevHeading) sc = prevHeading;
      if (!sc) sc = 'more';
      prevHeading = isHeading ? sc : null;
      (groups[sc] = groups[sc] || []).push(el);
    });
    var ids = SEC_ORDER.filter(function (k) { return groups[k] && groups[k].some(function (e) { return e.style.display !== 'none'; }); });
    if (ids.length < 3) return;
    var kind = secKind(o);
    if (kind === 'group' && ids.indexOf('more') > 0) { ids.splice(ids.indexOf('more'), 1); ids.unshift('more'); }
    secBusy = true;
    var ir = pendingSec && ids.indexOf(pendingSec) >= 0 ? pendingSec : null; pendingSec = null;
    if (ir) secSave(kind, ir, true);
    var abiertas = secOpen(kind), root = document.createElement('div'); root.className = 'u2secRoot'; root.dataset.kind = kind;
    var top = document.createElement('div'); top.className = 'u2colTop';
    if (head) top.appendChild(head);
    var todo = document.createElement('button'); todo.type = 'button'; todo.className = 'u2todo'; top.appendChild(todo);
    root.appendChild(top);
    if (opac) root.appendChild(opac);
    if (pieza) root.appendChild(pieza);
    ids.forEach(function (k) {
      var m = SECS[k], sec = document.createElement('div'); sec.className = 'u2sec'; sec.dataset.sec = k;
      var b = document.createElement('button'); b.type = 'button'; b.className = 'u2secBtn' + (m[3] ? ' ' + m[3] : ''); b.id = 'u2h-' + k; b.setAttribute('aria-controls', 'u2b-' + k);
      b.innerHTML = '<span class="u2si">' + ic(m[1], 18) + '</span><span><b>' + m[0] + '</b><small>' + m[2] + '</small></span><span class="u2chev">' + ic('chevron-down', 16) + '</span>';
      var body = document.createElement('div'); body.className = 'u2secBody'; body.id = 'u2b-' + k; body.setAttribute('role', 'region'); body.setAttribute('aria-labelledby', b.id);
      groups[k].forEach(function (e) { body.appendChild(e); if (k === 'anim' && e.tagName === 'DETAILS') e.open = true; });
      b.onclick = function () {
        var abre = !sec.classList.contains('show'), fija = b.getBoundingClientRect().top - sec.getBoundingClientRect().top > 1;
        secShow(sec, abre); secSave(kind, k, abre); secTodo(root);
        if (!abre && fija) secScroll(sec); /* cerró desde el título fijo: no perder el lugar */
      };
      sec.appendChild(b); sec.appendChild(body); root.appendChild(sec);
      secShow(sec, abiertas.indexOf(k) >= 0);
    });
    todo.onclick = function () {
      var abre = !root.querySelector('.u2sec.show');
      root.querySelectorAll('.u2sec').forEach(function (x) { secShow(x, abre); secSave(kind, x.dataset.sec, abre); });
      secTodo(root); pr.scrollTop = 0;
    };
    secTodo(root);
    pr.appendChild(root);
    if (ir) secScroll(root.querySelector('.u2sec[data-sec="' + ir + '"]'));
    secBusy = false;
  }
  function secShow(sec, abre) { sec.classList.toggle('show', abre); sec.firstChild.setAttribute('aria-expanded', abre ? 'true' : 'false'); }
  function secTodo(root) { root.querySelector('.u2todo').textContent = root.querySelector('.u2sec.show') ? 'Cerrar todo' : 'Abrir todo'; }
  function secScroll(sec) { var pr = byId('props'); pr.scrollTop += sec.getBoundingClientRect().top - pr.getBoundingClientRect().top; }
  function openSec(k) {
    if(document.body.classList.contains('mob')&&typeof mobSide==='function')mobSide('props');
    setTab('props');
    var pr = byId('props'), root = pr && pr.querySelector('.u2secRoot'), sec = root && root.querySelector('.u2sec[data-sec="' + k + '"]');
    if (!sec) { pendingSec = k; return; }
    secShow(sec, true); secSave(root.dataset.kind, k, true); secTodo(root); secScroll(sec);
  }
  var FS_DEFAULT_CLOSED = /diseños en serie|sombra|trazo y efectos|efectos de foto|recortar|ajustar al lienzo/i;
  function fsProcess() {
    if (!on) return; secProcess(); var st = lsGet('dc.u2fs', {});
    document.querySelectorAll('#props fieldset').forEach(function (fs) {
      var lg = fs.querySelector(':scope>legend'); if (!lg || fs.classList.contains('u2fs') || fs.closest('.u2sec')) return;
      var key = clean(lg.textContent).slice(0, 40); if (!key) return;
      fs.classList.add('u2fs');
      var closed = (key in st) ? st[key] : FS_DEFAULT_CLOSED.test(key);
      fs.classList.toggle('u2c', !!closed);
      lg.addEventListener('click', function (e) { if (e.target.closest('input,select,button,label')) return; fs.classList.toggle('u2c'); var s = lsGet('dc.u2fs', {}); s[key] = fs.classList.contains('u2c'); lsSet('dc.u2fs', s); });
    });
  }

  /* ================= barra contextual ================= */
  var hooked = false;
  function hookCanvas() {
    var c = cv(); if (!c || hooked) return; hooked = true;
    ['selection:created', 'selection:updated'].forEach(function (ev) { c.on(ev, function (e) { if (!on) return; ctxBuild(); if (e && e.e && byId('side') && byId('side').dataset.u2tab === 'content') {} if (e && e.e) { var s = byId('side'); if (s && s.dataset.u2tab !== 'props' && s.dataset.u2tab !== 'layers') setTab('props'); } }); });
    c.on('selection:cleared', function () { if (on) ctxHide(); });
    ['object:moving', 'object:scaling', 'object:rotating'].forEach(function (ev) { c.on(ev, function () { if (on) { var x = byId('u2Ctx'); if (x) x.style.visibility = 'hidden'; } }); });
    c.on('mouse:up', function () { if (on) { var x = byId('u2Ctx'); if (x) x.style.visibility = ''; ctxPos(); } });
    c.on('object:modified', function () { if (on) ctxBuild(); });
    c.on('text:editing:entered', function () { if (on) ctxHide(); });
    c.on('text:editing:exited', function () { if (on) ctxBuild(); });
    c.on('after:render', function () { if (!on) return; if (ctxRaf) return; ctxRaf = requestAnimationFrame(function () { ctxRaf = 0; ctxPos(); }); });
    var st = byId('stage'); if (st) st.addEventListener('scroll', function () { if (on) ctxPos(); });
    window.addEventListener('resize', function () { if (on) ctxPos(); });
  }
  function B(icon, label, title, fn, cls) { return { icon: icon, label: label, title: title, fn: fn, cls: cls || '' }; }
  function ctxActions(o) {
    var c = cv(), list = [];
    /* en el teléfono, Duplicar y Borrar ya están en la barra de abajo */
    var phone = document.body.classList.contains('mob'), dup = B('copy', 'Duplicar', 'Duplicar', function () { act('dup'); }), del = B('trash-2', 'Eliminar', 'Eliminar (Supr)', function () { act('delete'); }, 'u2del');
    var lock = B(o.lockedLayer ? 'lock-open' : 'lock', o.lockedLayer ? 'Desbloquear' : phone ? 'Bloquear' : '', o.lockedLayer ? 'Desbloquear' : 'Bloquear', function () { act('lock'); }), common = phone ? [lock] : [null, dup, lock, del];
    if (!phone && isImg(o)) dup.label = ''; /* la barra de fotos es la más larga */
    var pz = window.mrSueltas ? mrSueltas.barra(o, B) : [];
    if (o.type === 'activeSelection') return pz.concat([B('group', 'Agrupar', 'Agrupar (Ctrl+G)', function () { act('group'); })]).concat(phone ? [] : [B('blend', 'Opacidad', 'Opacidad de todo lo elegido', function () { window.mrOpacidad && mrOpacidad.abrir(); }), null, dup, del]);
    /* letras o íconos que quedaron estirados de un solo lado */
    if (window.estirada && (estirada(o) || volteada(o))) list.push(B('scaling', volteada(o) ? 'Enderezar' : 'Quitar estirado', 'Regresar letras e íconos a su forma normal', function () { quitarEstirado(o); ctxBuild(); }, 'u2acc'));
    if (!isText(o)) list = list.concat(pz);
    var SEC = function (icon, label, k, title) { return B(icon, label, title || label, function () { openSec(k); }); };
    if (window.mrFranja && mrFranja.de(o) && !isText(o)) list.push(B('palette', 'Color del degradado', 'Cambiar el degradado que va detrás de los datos', function () { mrFranja.abre(); }, 'u2acc'));
    if (o.mrFranja) { list.push(SEC('blend', 'Efectos', 'fx')); }
    else if (o.type === 'group') { if (o.mrTabla) list.push(B('pencil', 'Cambiar tabla', 'Cambiar productos y precios', function () { mrTablas.abrir(o); })); if (o.mrWa) list.push(B('pencil', 'Cambiar botón', 'Cambiar número, texto o estilo', function () { mrWhats.abre(o).catch(alertErr); }, 'u2acc')); if (o.mrQr) list.push(B('pencil', 'Cambiar QR', 'Cambiar a dónde lleva este código', function () { mrExtras.qr(); })); list.push(B('ungroup', 'Desagrupar', 'Desagrupar (Ctrl+Shift+G)', function () { act('ungroup'); })); list.push(SEC('blend', 'Efectos', 'fx')); }
    else if (typeof isImg === 'function' && isImg(o)) {
      list.push(SEC('sliders-horizontal', phone ? 'Luz y color' : 'Editar', 'edit', 'Luz, color y retoque'));
      list.push(B('blend', 'Desenfocar', 'Desenfocar esta foto o la de fondo', function () { window.desenfoque && desenfoque.abrir(o); }));
      list.push(B('eraser', 'Quitar fondo', 'Quitar fondo gratis', function () { act('img-rmbg-free'); }));
      list.push(B('shapes', 'Forma', 'Poner la foto dentro de una forma', function () { window.mrExtras && mrExtras.formas(); }));
      list.push(B('scissors', 'Recortar', 'Recortar persona u objeto', function () { act('recortar'); }));
      list.push(B('wand-sparkles', 'Auto', 'Corrección automática de luz, color y tonos (otro clic la quita)', function () { if (o.autoFxOn) { autoPhotoOff(o); toast('Corrección automática quitada'); } else if (!autoPhotoFix(o, false, true)) toast('No pude analizar esta imagen'); try { renderProps(); } catch (e) {} }, 'u2acc'));
      list.push(B('smile-plus', 'Retoque ▾', 'Retoque de fotos', function (btn) { ctxMenu(btn, [
        B('smile-plus', 'Suavizar piel', 'Gratis', function () { act('ret-skin'); }),
        B('bandage', 'Quitar manchas', 'Gratis: clic en cada mancha', function () { act('ret-heal'); }),
        B('wand-sparkles', 'Corregir una zona sola', 'Pinta la parte y se corrige sola', function () { window.devZone && devZone('autozone', o); }),
        B('sparkles', 'Embellecer con IA', '', function () { act('ret-beauty'); }),
        B('aperture', 'Corregir foto con IA', '', function () { act('ret-fix'); }),
        B('smile-plus', 'Blanquear dientes', 'Pincel gratis', function () { window.devZone && devZone('teeth', o); }),
        B('aperture', 'Iluminar ojos', 'Pincel gratis', function () { window.devZone && devZone('eyes', o); }),
        B('smile-plus', 'Quitar ojeras', 'Pincel gratis', function () { window.devZone && devZone('bags', o); }),
        B('smile-plus', 'Labios / Rubor', 'Pincel gratis', function () { window.devZone && devZone('lips', o); }),
        B('sparkles', 'Quitar brillos', 'Pincel gratis', function () { window.devZone && devZone('shine', o); }),
        B('sliders-horizontal', 'Ajustes por zona…', 'Color y luz solo en una parte', function () { window.devZone && devZone(null, o); })]); }));
      list.push(SEC('blend', 'Efectos', 'fx'));
      list.push(SEC('layers', 'Posición', 'pos', 'Giro, alinear, orden'));
      list.push(SEC('crop', phone ? 'Encuadrar' : '', 'crop', 'Recortar y encuadrar'));
      list.push(B('aperture', 'Revelado', 'Revelado profesional tipo Lightroom', function () { act('dev-open'); }, 'u2acc'));
      list.push(SEC('wand-sparkles', phone ? 'Más' : '', 'tools', 'Herramientas: borrador, IA, vectorizar…'));
    } else if (typeof isText === 'function' && isText(o)) {
      list.push(B('pencil', 'Editar texto', 'Escribir en el texto', function () { try { o.enterEditing && o.enterEditing(); o.selectAll && o.selectAll(); c.requestRenderAll(); } catch (e) {} }));
      if (!phone && window.formatoTexto) list.push(B('sliders-horizontal', 'Formato', 'Alinear, interlineado y más', function () { formatoTexto.abrir(); }));
      list.push(SEC('type', 'Fuente', 'font', 'Fuente, tamaño y alineación'));
      list.push(SEC('heading', 'Estilos', 'styles', 'Estilos de texto'));
      list.push(SEC('palette', 'Color', 'color', 'Color y contorno'));
      if (window.mrFranja && mrFranja.de(o)) list.push(B('palette', 'Color del degradado', 'Cambiar el degradado que va detrás de los datos', function () { mrFranja.abre(); }, 'u2acc'));
      list.push(SEC('blend', 'Efectos', 'fx'));
      list.push(B('a-large-small', 'Letras IA', 'Título con letras artísticas', function () { var t = byId('aLetters'); if (t) t.click(); }, 'u2ai'));
    } else {
      list.push(SEC('palette', 'Color', 'color', 'Color y contorno'));
      list.push(SEC('blend', 'Efectos', 'fx'));
    }
    if (isText(o)) list = list.concat(pz);
    if (!isImg(o)) list.push(SEC('layers', 'Posición', 'pos', 'Giro, alinear, orden'));
    list.push(SEC('clapperboard', phone ? 'Animar' : '', 'anim', 'Animar'));
    return list.concat(common);
  }
  var ctxObj = null;
  function ctxBuild() {
    var c = cv(), x = byId('u2Ctx'); if (!c || !x) return;
    var o = c.getActiveObject();
    if (!o || o.isEditing || anyModeBar()) return ctxHide();
    if (ctxObj !== o) { ctxObj = o; x.scrollLeft = 0; }
    x.innerHTML = '';
    ctxActions(o).forEach(function (a) {
      if (!a) { var d = document.createElement('span'); d.className = 'u2d'; x.appendChild(d); return; }
      var b = document.createElement('button'); b.className = (a.cls || '') + (a.label ? '' : ' u2only'); b.title = a.title || a.label; b.innerHTML = ic(a.icon, 16) + (a.label ? '<span>' + a.label + '</span>' : '');
      b.onclick = function (e) { e.stopPropagation(); a.fn(b); if (!/▾/.test(a.label)) setTimeout(ctxBuild, 60); };
      x.appendChild(b);
    });
    x.classList.add('show'); x.style.visibility = ''; ctxPos();
  }
  function ctxMenu(btn, items) {
    var m = byId('u2CtxMenu'); m.innerHTML = '';
    items.forEach(function (a) { var b = document.createElement('button'); b.innerHTML = ic(a.icon, 16) + '<span>' + a.label + (a.title ? ' <small style="color:var(--muted)">· ' + a.title + '</small>' : '') + '</span>'; b.onclick = function (e) { e.stopPropagation(); m.classList.remove('show'); a.fn(); }; m.appendChild(b); });
    var r = btn.getBoundingClientRect(); m.classList.add('show'); m.style.left = Math.max(8, Math.min(r.left, innerWidth-m.offsetWidth-8)) + 'px'; m.style.top = (r.bottom + 6) + 'px';
  }
  function anyModeBar() { return ['#cutBar', '#wandBar', '#drawBar', '#eraseBar'].some(function (s) { var b = $(s); return b && b.classList.contains('show'); }) || (byId('eraseHint') && getComputedStyle(byId('eraseHint')).display !== 'none'); }
  function ctxHide() { var x = byId('u2Ctx'); if (x) x.classList.remove('show'); var m = byId('u2CtxMenu'); if (m) m.classList.remove('show'); }
  function ctxPos() {
    var c = cv(), x = byId('u2Ctx'); if (!c || !x || !x.classList.contains('show')) return;
    var o = c.getActiveObject(); if (!o) return ctxHide();
    if (anyModeBar() || o.isEditing) return ctxHide();
    /* fija arriba, como en Canva: no tapa el diseño ni estorba al arrastrar */
    var st = byId('stage').getBoundingClientRect(); x.style.maxWidth = (st.width - 12) + 'px'; x.style.overflowX = 'auto'; x.style.scrollbarWidth = 'none';
    var left = st.left + Math.max(6, (st.width - x.offsetWidth) / 2), top = st.top + 5;
    x.style.left = left + 'px'; x.style.top = top + 'px';
  }

  /* ================= buscador Ctrl+K ================= */
  var palItems = [], palSel = 0;
  function palIndex() {
    var out = [], seen = {};
    function add(el, where) {
      if (!el || el.disabled) return; if (el.closest('#u2Pal,#u2Ctx,#u2CtxMenu,#u2Tabs')) return;
      if (el.closest('[style*="display:none"],[style*="display: none"]') && !el.closest('#u2File')) return;
      if (el.id === 'u2Search' || el.id === 'u2AI' || (el.parentElement && el.parentElement.classList.contains('menu') && el.parentElement.querySelector('.dd'))) return;
      var label = clean(el.textContent) || clean(el.title); if (!label || label.length < 2) return;
      var k = el.id || el.dataset.act || label; if (seen[k + where]) return; seen[k + where] = 1;
      var keyw = KW[el.id] || KW[el.dataset.act] || '';
      out.push({ el: el, label: label.replace(/\s*▾\s*$/, ''), hint: clean(el.title) || '', where: where, kw: norm(label + ' ' + keyw + ' ' + (el.title || '')) });
    }
    document.querySelectorAll('header .dd button, header>button').forEach(function (e) { add(e, 'Menú'); });
    document.querySelectorAll('#tools button').forEach(function (e) { add(e, 'Herramienta'); });
    document.querySelectorAll('#u2AIpop button').forEach(function (e) { var lab = e.querySelector('span span'); add(e, 'IA'); if (lab && out.length && out[out.length - 1].el === e) out[out.length - 1].label = clean(lab.textContent), out[out.length - 1].hint = clean((e.querySelector('small') || {}).textContent || ''); });
    document.querySelectorAll('#props button').forEach(function (e) { add(e, 'Selección'); });
    [['Pestaña Capas', 'layers'], ['Pestaña Historial', 'hist'], ['Pestaña Contenido', 'content'], ['Pestaña Receta', 'recipe'], ['Pestaña Propiedades', 'props']].forEach(function (t) { out.push({ fn: function () { setTab(t[1]); }, label: t[0], hint: 'Panel derecho', where: 'Panel', kw: norm(t[0]) }); });
    out.push({ fn: function () { setOn(false); revert(); }, label: 'Volver a la interfaz clásica', hint: 'Puedes regresar desde Archivo', where: 'Interfaz', kw: norm('interfaz clasica vieja anterior') });
    return out;
  }
  function palOpen() {
    var p = byId('u2Pal');
    if (!p) {
      p = document.createElement('div'); p.id = 'u2Pal'; created.push(p);
      p.innerHTML = '<div id="u2PalBox"><div id="u2PalHead">' + ic('search', 18) + '<input id="u2PalIn" placeholder="¿Qué quieres hacer?  Ej: manchas, collage, quitar fondo, sucursal…" autocomplete="off"></div><div id="u2PalList"></div><div id="u2PalFoot"><span>↑↓ moverse</span><span>Enter abrir</span><span>Esc cerrar</span></div></div>';
      document.body.appendChild(p);
      p.addEventListener('mousedown', function (e) { if (e.target === p) palClose(); });
      var inp = byId('u2PalIn');
      inp.addEventListener('input', palRender);
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown') { e.preventDefault(); palSel = Math.min(palShown.length - 1, palSel + 1); palMark(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); palSel = Math.max(0, palSel - 1); palMark(); }
        else if (e.key === 'Enter') { e.preventDefault(); palRun(palShown[palSel]); }
        else if (e.key === 'Escape') { e.preventDefault(); palClose(); }
      });
    }
    palItems = palIndex(); palSel = 0;
    p.classList.add('show'); var i = byId('u2PalIn'); i.value = ''; palRender(); setTimeout(function () { i.focus(); }, 20);
  }
  var palShown = [];
  function palRender() {
    var qv = norm(byId('u2PalIn').value).trim(), words = qv.split(/\s+/).filter(Boolean);
    var res = palItems.map(function (it) {
      if (!words.length) return [it, it.where === 'Selección' ? 3 : it.where === 'IA' ? 1 : 2];
      var ln = norm(it.label), sc = 0;
      for (var i = 0; i < words.length; i++) { var w = words[i]; if (it.kw.indexOf(w) < 0) return null; sc += ln.indexOf(w) === 0 ? 6 : ln.indexOf(w) >= 0 ? 4 : 1; }
      if (it.where === 'Selección') sc += 1.5;
      return [it, sc];
    }).filter(Boolean).sort(function (a, b) { return b[1] - a[1]; });
    var seenL = {}; res = res.filter(function (r) { var k = norm(r[0].label); if (seenL[k]) return false; seenL[k] = 1; return true; }).slice(0, 40);
    palShown = res.map(function (r) { return r[0]; });
    var L = byId('u2PalList');
    L.innerHTML = palShown.length ? palShown.map(function (it, i) { return '<div class="u2r" data-i="' + i + '"><div class="u2rt"><b>' + esc2(it.label) + '</b>' + (it.hint ? '<small>' + esc2(it.hint) + '</small>' : '') + '</div><em>' + it.where + '</em></div>'; }).join('') : '<div class="u2none">No encontré esa función. Prueba con otra palabra.</div>';
    L.querySelectorAll('.u2r').forEach(function (r) { r.onmousemove = function () { palSel = +r.dataset.i; palMark(); }; r.onclick = function () { palRun(palShown[+r.dataset.i]); }; });
    if (palSel >= palShown.length) palSel = 0; palMark();
  }
  function palMark() { document.querySelectorAll('#u2PalList .u2r').forEach(function (r, i) { r.classList.toggle('sel', i === palSel); if (i === palSel) r.scrollIntoView({ block: 'nearest' }); }); }
  function palClose() { var p = byId('u2Pal'); if (p) p.classList.remove('show'); }
  function palRun(it) { if (!it) return; palClose(); setTimeout(function () { try { if (it.fn) it.fn(); else it.el.click(); } catch (e) { console.warn(e); } }, 30); }
  function esc2(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  document.addEventListener('keydown', function (e) {
    if (!on) return;
    if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); e.stopPropagation(); var p = byId('u2Pal'); if (p && p.classList.contains('show')) palClose(); else palOpen(); }
    else if (e.key === 'Escape') { aiClose(); var m = byId('u2CtxMenu'); if (m) m.classList.remove('show'); }
  }, true);

  /* ================= volver a la clásica ================= */
  function revert() {
    var header = $('header'), tools = byId('tools'), side = byId('side');
    if (!snap) return;
    on = false; ctxHide(); aiClose(); palClose();
    if (obs) { obs.disconnect(); obs = null; }
    htmlSaved.forEach(function (p) { p[0].innerHTML = p[1]; }); htmlSaved = [];
    snap.header.forEach(function (el) { header.appendChild(el); });
    var mFile = byId('mFile');
    if (mFile) { mFile.style.display = ''; var fdd = mFile.querySelector('.dd'); var u2 = byId('u2File'); if (u2) { var past = false; Array.prototype.slice.call(u2.querySelector('.dd').children).forEach(function (c) { if (c.classList && c.classList.contains('u2h') && c.textContent === 'Guardar y abrir') { past = true; return; } if (past && c.id !== 'u2Toggle' && c.tagName !== 'HR') fdd.appendChild(c); }); } }
    snap.tools.forEach(function (el) { tools.appendChild(el); });
    var pal = byId('u2Pal');
    created.forEach(function (e) { if (e.parentNode) e.parentNode.removeChild(e); }); created = [];
    inlineSaved.forEach(function (p) { p[0].setAttribute('style', p[1]); }); inlineSaved = [];
    priRemoved.forEach(function (e) { e.classList.add('pri'); }); priRemoved = [];
    ['bUndo', 'bRedo', 'bSettings', 'bPanels'].forEach(function (id) { var e = byId(id); if (e) e.classList.remove('u2ic'); });
    if (side) delete side.dataset.u2tab;
    document.querySelectorAll('#props fieldset.u2fs').forEach(function (f) { f.classList.remove('u2fs', 'u2c'); });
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
  function start() { if (isOn()) apply(); else addClassicToggle(); }
  window.dcUI2 = { apply: apply, revert: revert, isOn: function () { return on; }, palOpen: palOpen, setTab: setTab };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
