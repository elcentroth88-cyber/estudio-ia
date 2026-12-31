// Diseños en segundo plano: cada pedido se va a esta cola, la persona sigue trabajando y una ventana flotante avisa cuando están listos.
// Los pedidos comparten 4 lugares: son las imágenes que se piden al mismo tiempo a la IA, igual que antes con uno solo.
(()=>{
 const LUGARES=4,GUARDA=8,phone=()=>document.body.classList.contains('mob');
 const pedidos=[];let activas=0,abierta=false,reloj=null,abriendo=false;
 const titulo0=document.title;

 /* ---------- turnos: empieza el pedido que menos imágenes tenga en marcha, para que uno grande no detenga a los demás ---------- */
 function bombea(){
  while(activas<LUGARES){
   const p=pedidos.filter(x=>x.espera.length).sort((a,b)=>a.vivas-b.vivas)[0];if(!p)return;
   const tarea=p.espera.shift();activas++;p.vivas++;p.empezo=p.empezo||Date.now();
   tarea().finally(()=>{activas--;p.vivas--;bombea();pinta()});
  }
 }
 const lote=p=>(n,job)=>Promise.all(Array.from({length:n},(_,i)=>new Promise(ok=>{
  p.espera.push(async()=>{
   try{const value=await job(i);p.hechas++;ok({status:'fulfilled',value})}catch(reason){p.fallas++;ok({status:'rejected',reason})}
  });
 }))).finally(pinta);

 /* ---------- un pedido ----------
    corre({ses,lote}) hace el trabajo y regresa {urls, abre}; abre() se usa cuando la persona toca «Ver». */
 function mete({titulo,total,corre,otra}){
  const p={id:'c'+Date.now()+Math.random().toString(36).slice(2,5),titulo,total,corre,otra};
  pedidos.push(p);arranca(p);abierta=!phone();pinta();return p;
 }
 async function arranca(p){
  const ses=mrSession.fondo();
  Object.assign(p,{estado:'haciendo',espera:[],vivas:0,hechas:0,fallas:0,empezo:0,ses,error:'',visto:false,res:null});
  setTimeout(()=>{if(p.ses===ses){bombea();pinta()}});
  try{
   const tarea=p.corre({ses,lote:(n,job)=>{const r=lote(p)(n,job);bombea();pinta();return r}});
   const res=await tarea;
   if(ses.signal.aborted)return;
   if(!res?.urls?.length)throw Error('No llegó ninguna imagen.');
   p.res=res;p.estado='listo';limpia();avisa(p);
  }catch(e){
   if(ses.signal.aborted)return;
   console.error(e);p.estado='fallo';
   p.error=e instanceof TypeError&&/fetch|load|network/i.test(e.message)?'Se cortó la conexión. Revisa «Mis imágenes con IA» y tu consumo antes de repetir.':aiErrorMsg(e);
   avisa(p);
  }finally{ses.end();pinta()}
 }
 function cancela(p){
  const hechas=p.hechas;p.espera.length=0;p.ses.end();quita(p);
  toast(hechas?'Pedido cancelado. Lo que ya estaba hecho quedó en «Mis imágenes con IA».':'Pedido cancelado. Una imagen que ya se había pedido puede cobrarse.',7000);
 }
 function quita(p){const i=pedidos.indexOf(p);if(i>=0)pedidos.splice(i,1);pinta()}
 /* las imágenes pesan: solo se dejan a la mano los últimos pedidos; todo sigue en Mis imágenes con IA */
 function limpia(){
  const l=pedidos.filter(p=>p.estado==='listo');
  for(let n=l.length;n>GUARDA;n--){const p=l.find(x=>x.visto)||l[0];l.splice(l.indexOf(p),1);pedidos.splice(pedidos.indexOf(p),1)}
 }
 function avisa(p){
  const bien=p.estado==='listo',n=p.res?.urls.length;
  const m=bien?'✅ '+(n>1?n+' diseños listos':'Tu diseño está listo')+': '+p.titulo:'⚠️ No se pudo crear: '+p.titulo;
  abierta=true;
  if(document.querySelector('dialog[open]'))toast(m+(bien?'. Al cerrar esta ventana toca «Ver».':''),7000);
  if(document.hidden)document.title=(bien?'✅ ':'⚠️ ')+(bien?'Diseños listos':'Un pedido falló')+' · '+titulo0;
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)document.title=titulo0});
 addEventListener('beforeunload',e=>{if(pedidos.some(p=>p.estado==='haciendo')){e.preventDefault();e.returnValue=''}});

 async function ver(p){
  if(abriendo)return;
  if(document.getElementById('busy').classList.contains('show'))return toast('Espera a que termine lo que está abierto.');
  abriendo=true;
  try{if(await p.res.abre()!==false){p.visto=true;abierta=false}}catch(e){alertErr(e)}finally{abriendo=false;pinta()}
 }

 const precio=v=>v?'aprox. $'+v.toFixed(2):'sin imagen de IA';
 /* en «Propuestas listas»: más propuestas del mismo pedido, o corregirlo. El costo va escrito en el botón */
 function opciones(caja,otra){
  caja.hidden=!otra;caja.replaceChildren();if(!otra)return;
  const cerrar=()=>document.getElementById('dlgPick').close(),n=document.createElement('input');n.type='number';n.value=2;n.setAttribute('aria-label','Cuántas propuestas más');
  const t=document.createElement('b'),mas=boton('',()=>{const m=+n.value;cerrar();otra.mas(m)},'pri');t.textContent='¿Quieres otras?';
  const pon=()=>{mas.textContent='🔄 Hacer '+n.value+' más · '+precio(otra.cada*n.value)};
  caja.append(t,n,mas);mrCuantas.pon(n);n.onchange=pon;pon();
  if(otra.corrige)caja.append(boton('✏️ Corregir el pedido',()=>{cerrar();otra.corrige()?.catch?.(alertErr)}));
 }

 /* ---------- ventana flotante ---------- */
 const caja=document.createElement('section');caja.id='mrCola';caja.hidden=true;caja.setAttribute('aria-label','Diseños en camino');
 caja.innerHTML='<button type="button" class="mcTop"><span class="mcRes" role="status"></span><span class="mcFl" aria-hidden="true"></span></button><div class="mcLista"></div><button type="button" class="mcMas">＋ Pedir otro diseño</button>';
 document.body.append(caja);
 const top=caja.children[0],lista=caja.children[1],filas=new Map();
 top.onclick=()=>{abierta=!abierta;pinta()};
 caja.children[2].onclick=()=>{if(phone())abierta=false;pinta();document.getElementById('aDesign').click()};
 const boton=(t,f,c)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.className=c||'';b.onclick=f;return b};
 function estado(p){
  if(p.estado==='listo')return '✅ '+(p.res.urls.length>1?p.res.urls.length+' diseños listos':'Listo')+(p.res.nota?' · '+p.res.nota:'');
  if(p.estado==='fallo')return '⚠️ '+p.error;
  if(!p.vivas&&!p.hechas&&!p.fallas)return p.espera.length?'En cola: empieza en cuanto haya lugar':'Preparando…';
  if(p.hechas+p.fallas>=p.total)return 'Terminando…';
  const s=Math.floor((Date.now()-p.empezo)/1000);
  return (p.total>1?'Creando · '+p.hechas+' de '+p.total+' listos':'Creando tu diseño')+' · '+(s<60?s+' s':Math.floor(s/60)+' min '+s%60+' s');
 }
 const otras=p=>!p.otra?[]:[p.otra.corrige&&boton('✏️ Corregir',()=>{if(phone())abierta=false;pinta();p.otra.corrige()?.catch?.(alertErr)}),boton('🔄 Otro · '+(p.otra.cada?'$'+p.otra.cada.toFixed(2):'gratis'),()=>p.otra.mas(1))].filter(Boolean);
 function fila(p){
  let f=filas.get(p);
  if(!f){f=document.createElement('article');f.innerHTML='<div class="mcFotos"></div><div class="mcTxt"><b></b><p></p><i><s></s></i><div class="mcBts"></div></div>';f.querySelector('b').textContent=p.titulo;filas.set(p,f)}
  f.querySelector('p').textContent=estado(p);
  f.querySelector('s').style.width=Math.round((p.hechas+p.fallas)/p.total*100)+'%';
  if(f.dataset.e!==p.estado){/* los botones y las fotos solo cambian al cambiar de estado: así no se pierde un toque */
   f.dataset.e=p.estado;const fotos=f.querySelector('.mcFotos'),bts=f.querySelector('.mcBts');
   if(p.estado==='listo'){
    fotos.replaceChildren(...p.res.urls.slice(0,1).map(u=>{const im=new Image();im.src=u;im.alt='Ver '+p.titulo;im.onclick=()=>ver(p);return im}));
    bts.replaceChildren(boton(p.res.urls.length>1?'Ver los '+p.res.urls.length:'Ver diseño',()=>ver(p),'mcVer'),...otras(p),boton('Quitar',()=>quita(p)));
   }else if(p.estado==='fallo'){fotos.innerHTML='<span>⚠️</span>';bts.replaceChildren(boton('Intentar otra vez',()=>arranca(p)&&pinta(),'mcVer'),...(p.otra?.corrige?otras(p).slice(0,1):[]),boton('Quitar',()=>quita(p)))}
   else{fotos.innerHTML='<span class="mcGira"></span>';bts.replaceChildren(boton('Cancelar',()=>cancela(p)))}
  }
  return f;
 }
 function pinta(){
  caja.hidden=!pedidos.length;
  const van=pedidos.filter(p=>p.estado==='haciendo'),listos=pedidos.filter(p=>p.estado==='listo'&&!p.visto),mal=pedidos.some(p=>p.estado==='fallo');
  caja.classList.toggle('abierta',abierta);caja.classList.toggle('hay',!!listos.length);top.setAttribute('aria-expanded',String(abierta));
  const r=[listos.length&&'✅ '+listos.length+(listos.length>1?' pedidos listos':' pedido listo'),van.length&&'⏳ '+van.length+' en camino',mal&&'⚠️ Uno falló'].filter(Boolean).join(' · ')||'Tus diseños';
  const t=top.firstChild;if(t.textContent!==r)t.textContent=r;
  top.lastChild.textContent=abierta?'▾':'▴';
  for(const p of [...filas.keys()])if(!pedidos.includes(p)){filas.get(p).remove();filas.delete(p)}
  /* lo listo va arriba, después lo que está en camino */
  const orden=[...pedidos].sort((a,b)=>(a.estado==='haciendo')-(b.estado==='haciendo')||a.visto-b.visto);
  orden.forEach((p,i)=>{const f=fila(p);if(lista.children[i]!==f)lista.insertBefore(f,lista.children[i]||null)});
  if(van.length&&!reloj)reloj=setInterval(pinta,1000);else if(!van.length&&reloj){clearInterval(reloj);reloj=null}
 }
 window.mrCola={mete,opciones,get pedidos(){return pedidos}};
})();
