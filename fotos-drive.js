// Elegir a mano fotos de Google Drive para el pedido: principales o de fondo, una o varias, viendo las miniaturas.
(()=>{
 const get=id=>document.getElementById(id),plain=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const dlg=document.createElement('dialog');dlg.id='dlgElige';
 dlg.innerHTML=`<div class="dh"><h2 id="deTit">📁 Fotos de mi Drive</h2><button type="button" id="deX" aria-label="Cerrar">✕</button></div><div class="db">
  <div class="deTop"><label>Buscar<input id="deBusca" type="search" placeholder="Platillo, lugar…" autocomplete="off"></label><label>Carpeta<select id="deCarpeta"></select></label></div>
  <p id="deMsg" role="status"></p><div id="deLista"></div><button type="button" id="deMas" hidden>Ver más fotos</button></div>
  <div class="df"><button type="button" id="deLee">🔄 Actualizar</button><button type="button" class="pri" id="deOk" disabled>Agregar</button></div>`;
 document.body.append(dlg);
 const PASO=60;let todas=[],elegidas=[],max=12,listo=null,ver=PASO,bajando=false,turno=0,suyo='';
 const cliente=x=>x.brandId?(brandById(x.brandId)||{}).name||'':'';
 const clave=x=>x.brandId+'\n'+x.name,rotulo=x=>[x.name,cliente(x)].filter((t,i,l)=>t&&l.indexOf(t)===i).join(' · ');
 const filtro=()=>{const t=plain(get('deBusca').value).split(/\s+/).filter(Boolean),c=get('deCarpeta').value;return todas.filter(x=>(!c||clave(x)===c)&&t.every(w=>plain(x.name+' '+x.title+' '+cliente(x)).includes(w)))};
 const msg=(t,bad)=>{get('deMsg').textContent=t;get('deMsg').classList.toggle('bad',!!bad)};
 function cuenta(){const n=elegidas.length;get('deOk').disabled=!n||bajando;get('deLee').disabled=bajando;if(!bajando)get('deOk').textContent=n?'Agregar '+n+(n===1?' foto':' fotos'):'Agregar';
  for(const b of get('deLista').children){const i=elegidas.findIndex(x=>x.id===b.dataset.id);b.setAttribute('aria-pressed',String(i>=0));b.querySelector('i').textContent=i>=0?i+1:''}}
 function toca(x){if(bajando)return;const i=elegidas.findIndex(y=>y.id===x.id);if(i>=0)elegidas.splice(i,1);else if(elegidas.length>=max)return msg(max===1?'Solo cabe una foto más en este pedido.':'Solo caben '+max+' fotos más en este pedido.',true);else elegidas.push(x);msg('');cuenta()}
 function pinta(){const l=filtro();get('deLista').replaceChildren(...l.slice(0,ver).map(x=>{const b=document.createElement('button'),im=new Image(),n=document.createElement('i'),s=document.createElement('small');b.type='button';b.dataset.id=x.id;b.title=x.title;im.alt='';im.loading='lazy';im.referrerPolicy='no-referrer';im.onerror=()=>b.classList.add('sin');if(x.thumb)im.src=x.thumb.replace(/=s\d+[^=]*$/,'=s320');else b.classList.add('sin');s.textContent=x.name;b.append(im,n,s);b.onclick=()=>toca(x);return b}));
  get('deMas').hidden=l.length<=ver;get('deMas').textContent='Ver más fotos · faltan '+(l.length-ver);if(!l.length&&todas.length)msg('No hay fotos con esa búsqueda.');cuenta()}
 function carpetas(quiere){const g=new Map();for(const x of todas){const k=clave(x),v=g.get(k)||{n:0,t:rotulo(x)};v.n++;g.set(k,v)}
  const s=get('deCarpeta'),v=quiere??s.value;s.replaceChildren(new Option('Todas · '+todas.length,''),...[...g].sort((a,b)=>a[1].t.localeCompare(b[1].t,'es')).map(([k,o])=>new Option(o.t+' · '+o.n,k)));s.value=g.has(v)?v:''}
 async function lee(force,inicio){const t=++turno;msg('⏳ Buscando tus fotos…');get('deLee').disabled=true;
  try{await loadBrands();await mrDrive.load(force);if(t!==turno)return;todas=mrDrive.todas().slice().sort((a,b)=>(b.brandId===suyo)-(a.brandId===suyo));/* primero las del cliente del pedido */elegidas=elegidas.map(x=>todas.find(y=>y.id===x.id)).filter(Boolean);msg(todas.length?'':'No encontré fotos en tu carpeta de Drive.');carpetas(inicio?.());pinta();if(force)document.dispatchEvent(new Event('mr-drive'))}
  catch(e){if(t===turno)msg(e.message,true)}finally{if(t===turno)cuenta()}}
 // Regresa las fotos ya bajadas, o null si se cerró sin agregar.
 function elegir({titulo,cabe,cliente:c,fondo}){
  if(!mrDrive.on()){mrDrive.open();return Promise.resolve(null)}
  max=cabe;suyo=c||'-';elegidas=[];ver=PASO;get('deBusca').value='';get('deTit').textContent='📁 '+titulo;todas=[];get('deLista').replaceChildren();get('deMas').hidden=true;cuenta();dlg.showModal();
  /* de fondo se abre primero la carpeta Fondos, la del cliente si la tiene */
  const inicio=()=>{const f=fondo&&(todas.find(x=>x.fondo&&x.brandId===c)||todas.find(x=>x.fondo&&!x.brandId)||(!c&&new Set(todas.filter(x=>x.fondo).map(clave)).size===1&&todas.find(x=>x.fondo)));return f?clave(f):''};
  lee(false,inicio);return new Promise(r=>{listo=r})}
 const fin=v=>{const r=listo;listo=null;if(dlg.open)dlg.close();r&&r(v)};
 get('deOk').onclick=async()=>{bajando=true;const mine=elegidas.slice(),out=[],mal=[];let hechas=0,why='';cuenta();const dice=()=>{get('deOk').textContent='Bajando '+Math.min(hechas+1,mine.length)+' de '+mine.length+'…'};dice();
  /* de tres en tres, y se conserva el orden en que las tocó */
  const cola=mine.map((x,i)=>[x,i]);await Promise.all([0,1,2].map(async()=>{while(cola.length&&listo){const [x,i]=cola.shift();try{out[i]=await mrDrive.file(x)}catch(e){mal.push(x);why=e.message}hechas++;dice()}}));
  bajando=false;if(!listo)return cuenta();const ok=out.filter(Boolean);
  if(!ok.length){msg('No pude bajar las fotos. '+why,true);return cuenta()}
  if(mal.length)toast('No se pudo bajar: '+mal.map(x=>x.title).join(', ')+'. '+why,9000);fin(ok)};
 get('deX').onclick=()=>fin(null);dlg.addEventListener('close',()=>fin(null));
 get('deLee').onclick=()=>lee(true);get('deBusca').oninput=()=>{ver=PASO;msg('');pinta()};get('deCarpeta').onchange=()=>{ver=PASO;msg('');pinta()};get('deMas').onclick=()=>{ver+=PASO;pinta()};
 window.mrDriveElegir=elegir;
})();
