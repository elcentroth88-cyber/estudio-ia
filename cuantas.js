// Cuántas propuestas hacer: el número se escribe o se cambia con − y +. Sirve igual en todos los paneles.
(()=>{
 const MAX=30,nativo=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value');
 const st=document.createElement('style');
 st.textContent=`.cn{display:flex;align-items:stretch;width:100%;max-width:210px;border:1px solid var(--line);border-radius:10px;overflow:hidden;background:var(--bg)}
.cn button{flex:0 0 44px;color:var(--txt);min-width:0;min-height:44px;margin:0;padding:0;border:0;border-radius:0;font-size:22px;line-height:1}
.cn button:disabled{opacity:.35}
.cn input[type=number]{flex:1;width:0!important;min-width:44px;min-height:44px;margin:0!important;padding:0!important;border:0!important;border-radius:0;outline:0;box-shadow:none!important;background:none!important;color:var(--txt);text-align:center;font-size:18px;font-weight:700}
.cn input,.cnChico{-moz-appearance:textfield;appearance:textfield}.cn input::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}
.cn:focus-within{border-color:#ffd343}
#pdCuantas{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;margin:14px 0 10px}#pdCuantas[hidden]{display:none}
#pdCuantas b{font-size:15px}#pdCuantas .cn{flex:0 0 190px}#pdCuantas small{font-size:13px;color:var(--muted)}
#aiBar .cnChico,#chat .cnChico{box-sizing:border-box;width:54px;flex:none;background:var(--bg);border:1px solid var(--line);border-radius:7px;padding:6px 4px;color:var(--txt);text-align:center}
#chat .ch-b{flex-wrap:wrap}#chat .ch-b #chatQ{flex:none}
.cnCosto{font-size:11.5px;color:var(--muted);white-space:nowrap}`;
 document.head.append(st);
 const entre=v=>Math.max(1,Math.min(MAX,Math.round(+v)||1));
 // El valor que leen los paneles siempre es un número válido, aunque el cuadro esté a medio escribir.
 function pon(el,chico){
  let ult=String(entre(nativo.get.call(el)));
  Object.assign(el,{type:'number',min:1,max:MAX,step:1,inputMode:'numeric',autocomplete:'off'});
  const marca=()=>{if(menos){menos.disabled=+ult<=1;mas.disabled=+ult>=MAX}};
  const avisa=()=>el.dispatchEvent(new Event('change',{bubbles:true}));
  let menos,mas;
  Object.defineProperty(el,'value',{configurable:true,get:()=>ult,set(v){ult=String(entre(v));nativo.set.call(el,ult);marca()}});
  el.addEventListener('input',()=>{const v=nativo.get.call(el);if(!v||+v<1)return;/* sigue escribiendo */
   if(+v>MAX&&typeof toast==='function')toast('El máximo es '+MAX+' por pedido.');
   const n=String(entre(v));if(n!==v)nativo.set.call(el,n);if(n===ult)return;ult=n;marca();avisa()});
  el.addEventListener('blur',()=>nativo.set.call(el,ult));
  el.addEventListener('focus',()=>el.select());
  el.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();el.blur()}});/* escribir aquí no mueve nada del lienzo */
  if(chico)el.classList.add('cnChico');else{
   const caja=document.createElement('span'),b=(t,d,l)=>{const x=document.createElement('button');x.type='button';x.textContent=t;x.setAttribute('aria-label',l);x.onclick=e=>{e.preventDefault();el.value=+ult+d;avisa()};return x};
   caja.className='cn';menos=b('−',-1,'Una propuesta menos');mas=b('+',1,'Una propuesta más');
   const l=el.closest('label');if(l)l.htmlFor=el.id;/* tocar el letrero no debe apretar el «−» */
   el.replaceWith(caja);caja.append(menos,el,mas);
  }
  nativo.set.call(el,ult);marca();return el;
 }
 // Costo a la vista en las barras chicas, y permiso antes de un pedido grande.
 const costo=(n,q,w=W,h=H,fotos=1)=>n*costoImagen(q,w,h,fotos);
 const permiso=(n,q,w,h,fotos)=>n<=4||confirm('Vas a crear '+n+' propuestas con '+engineName()+'. Costo aproximado: $'+costo(n,q,w,h,fotos).toFixed(2)+' USD. ¿Seguimos?');
 function barra(n,q){
  const N=document.getElementById(n),Q=document.getElementById(q),s=document.createElement('small');s.className='cnCosto';Q.after(s);
  const pinta=()=>{s.hidden=N.style.display==='none'||getComputedStyle(N).display==='none'&&N.offsetParent===null&&!!Q.offsetParent;try{s.textContent='≈ $'+costo(+N.value,Q.value).toFixed(2)}catch(e){s.textContent=''}};
  N.addEventListener('change',pinta);Q.addEventListener('change',pinta);(window.mrPrecios=window.mrPrecios||[]).push(pinta);return pinta;
 }
 window.mrCuantas={MAX,pon,permiso,barra};
 for(const id of ['genN','btN'])pon(document.getElementById(id));
 for(const id of ['aibN','chatN'])pon(document.getElementById(id),true);
 addEventListener('load',()=>{for(const [n,q] of [['aibN','aibQ'],['chatN','chatQ']]){const p=barra(n,q);p();new MutationObserver(p).observe(document.getElementById(n),{attributes:true,attributeFilter:['style']});new MutationObserver(p).observe(document.getElementById('aiBar'),{attributes:true,attributeFilter:['class']});new ResizeObserver(p).observe(document.getElementById('chat'))}});
})();
