// Elegir a mano fotos de Google Drive para el pedido: principales o de fondo, una o varias, viendo las miniaturas.
(()=>{
 const get=id=>document.getElementById(id),plain=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const dlg=document.createElement('dialog');dlg.id='dlgElige';
 dlg.innerHTML=`<div class="dh"><h2 id="deTit">📁 Fotos de mi Drive</h2><button type="button" id="deX" aria-label="Cerrar">✕</button></div><div class="db">
  <div class="deTop"><label>Buscar<input id="deBusca" type="search" placeholder="Platillo, lugar…" autocomplete="off"></label><label>Carpeta<select id="deCarpeta"></select></label></div>
  <div id="deAzar"><b id="deAzT">Al azar</b><span class="cn"><button type="button" id="deMenos" aria-label="Una foto menos">−</button><input id="deN" type="number" min="1" step="1" inputmode="numeric" autocomplete="off" aria-label="Cuántas fotos al azar"><button type="button" id="deMasN" aria-label="Una foto más">+</button></span><button type="button" id="deDado">🎲 Elegir al azar</button></div><p id="deMsg" role="status"></p><div id="deLista"></div><button type="button" id="deMas" hidden>Ver más fotos</button></div>
  <div class="df"><button type="button" id="deLee">🔄 Actualizar</button><button type="button" class="pri" id="deOk" disabled>Agregar</button></div>`;
 document.body.append(dlg);
 const PASO=60;let todas=[],elegidas=[],max=12,listo=null,ver=PASO,bajando=false,turno=0,suyo='',esFondo=false,azar=[],salieron=new Set(),cuantas=Math.max(1,+localStorage.getItem('mr_drive_azar')||3);
 const cliente=x=>x.brandId?(brandById(x.brandId)||{}).name||'':'';
 const clave=x=>x.brandId+'\n'+x.name,rotulo=x=>[x.name,cliente(x)].filter((t,i,l)=>t&&l.indexOf(t)===i).join(' · ');
 const filtro=()=>{const t=plain(get('deBusca').value).split(/\s+/).filter(Boolean),c=get('deCarpeta').value;return todas.filter(x=>(!c||clave(x)===c)&&t.every(w=>plain(x.name+' '+x.title+' '+cliente(x)).includes(w)))};
 const msg=(t,bad)=>{get('deMsg').textContent=t;get('deMsg').classList.toggle('bad',!!bad)};
 function cuenta(){const n=elegidas.length;get('deOk').disabled=!n||bajando;get('deLee').disabled=bajando;pasos();if(!bajando)get('deOk').textContent=n?'Agregar '+n+(n===1?' foto':' fotos'):'Agregar';
  for(const b of get('deLista').children){const i=elegidas.findIndex(x=>x.id===b.dataset.id);b.setAttribute('aria-pressed',String(i>=0));b.querySelector('i').textContent=i>=0?i+1:''}}
 function toca(x){if(bajando)return;const i=elegidas.findIndex(y=>y.id===x.id);if(i>=0){elegidas.splice(i,1);azar=azar.filter(y=>y.id!==x.id)}else if(elegidas.length>=max)return msg(max===1?'Solo cabe una foto más en este pedido.':'Solo caben '+max+' fotos más en este pedido.',true);else elegidas.push(x);msg('');cuenta()}
 // Al azar: respeta la carpeta y la búsqueda; lo que se tocó a mano se queda y solo se cambian las que salieron por sorteo.
 const cabeN=()=>Math.max(1,max-elegidas.filter(x=>!azar.includes(x)).length),deN=()=>Math.min(cuantas,cabeN());
 function pasos(){const n=deN(),i=get('deN');if(document.activeElement!==i)i.value=n;i.max=cabeN();i.disabled=bajando;get('deMenos').disabled=bajando||n<=1;get('deMasN').disabled=bajando||n>=cabeN();get('deDado').disabled=bajando||!todas.length;get('deDado').textContent=azar.length?'🎲 Otras al azar':'🎲 Elegir al azar'}
 function ponN(v){cuantas=Math.max(1,Math.min(cabeN(),Math.round(+v)||1));localStorage.setItem('mr_drive_azar',cuantas);pasos()}
 // Sin carpeta elegida no se mezclan fotos de otros clientes ni las de Fondos.
 function bolsa(){let l=filtro();if(get('deCarpeta').value)return l;
  if(!esFondo&&l.some(x=>!x.fondo))l=l.filter(x=>!x.fondo);
  if(suyo!=='-'){const m=l.filter(x=>x.brandId===suyo),s=l.filter(x=>!x.brandId);l=m.length?m:s}return l}
 const revuelve=l=>{l=l.slice();for(let i=l.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[l[i],l[j]]=[l[j],l[i]]}return l};
 function sortea(){if(bajando||!todas.length)return;const mano=elegidas.filter(x=>!azar.includes(x)),hay=bolsa().filter(x=>!mano.includes(x)),n=Math.min(deN(),max-mano.length);
  if(n<1)return msg('Ya no caben más fotos. Quita una para sortear otra.',true);
  if(!hay.length)return msg(filtro().length&&!mano.length?'Este cliente no tiene fotos aquí. Elige una carpeta para sortear de ella.':'No hay más fotos aquí para elegir al azar.',true);
  /* primero las que no han salido; cuando ya salieron todas, se empieza otra vez */
  let l=revuelve(hay.filter(x=>!salieron.has(x.id)));if(l.length<n){const ya=azar.map(x=>x.id),resto=revuelve(hay.filter(x=>salieron.has(x.id)));hay.forEach(x=>salieron.delete(x.id));l=l.concat(resto.filter(x=>!ya.includes(x.id)),resto.filter(x=>ya.includes(x.id)))}
  azar=l.slice(0,n);azar.forEach(x=>salieron.add(x.id));elegidas=[...mano,...azar];ver=PASO;pinta();dlg.querySelector('.db').scrollTop=0;
  msg(azar.length<n?'Aquí solo hay '+azar.length+(azar.length===1?' foto':' fotos')+' para elegir.':azar.length===1?'Salió 1 foto. Tócala si no la quieres.':'Salieron '+azar.length+' fotos. Toca las que no quieras para quitarlas.')}
 function pinta(){const f=filtro(),l=[...f.filter(x=>azar.includes(x)),...f.filter(x=>!azar.includes(x))];/* las del sorteo, arriba para verlas */get('deLista').replaceChildren(...l.slice(0,ver).map(x=>{const b=document.createElement('button'),im=new Image(),n=document.createElement('i'),s=document.createElement('small');b.type='button';b.dataset.id=x.id;b.title=x.title;im.alt='';im.loading='lazy';im.referrerPolicy='no-referrer';im.onerror=()=>b.classList.add('sin');if(x.thumb)im.src=x.thumb.replace(/=s\d+[^=]*$/,'=s320');else b.classList.add('sin');s.textContent=x.name;b.append(im,n,s);b.onclick=()=>toca(x);return b}));
  get('deMas').hidden=l.length<=ver;get('deMas').textContent='Ver más fotos · faltan '+(l.length-ver);if(!l.length&&todas.length)msg('No hay fotos con esa búsqueda.');cuenta()}
 function carpetas(quiere){const g=new Map();for(const x of todas){const k=clave(x),v=g.get(k)||{n:0,t:rotulo(x)};v.n++;g.set(k,v)}
  const s=get('deCarpeta'),v=quiere??s.value;s.replaceChildren(new Option('Todas · '+todas.length,''),...[...g].sort((a,b)=>a[1].t.localeCompare(b[1].t,'es')).map(([k,o])=>new Option(o.t+' · '+o.n,k)));s.value=g.has(v)?v:''}
 async function lee(force,inicio){const t=++turno;msg('⏳ Buscando tus fotos…');get('deLee').disabled=true;
  try{await loadBrands();await mrDrive.load(force);if(t!==turno)return;todas=mrDrive.todas().slice().sort((a,b)=>(b.brandId===suyo)-(a.brandId===suyo));/* primero las del cliente del pedido */elegidas=elegidas.map(x=>todas.find(y=>y.id===x.id)).filter(Boolean);azar=elegidas.filter(x=>azar.some(y=>y.id===x.id));msg(todas.length?'':'No encontré fotos en tu carpeta de Drive.');carpetas(inicio?.());pinta();if(force)document.dispatchEvent(new Event('mr-drive'))}
  catch(e){if(t===turno)msg(e.message,true)}finally{if(t===turno)cuenta()}}
 // Regresa las fotos ya bajadas, o null si se cerró sin agregar.
 function elegir({titulo,cabe,cliente:c,fondo}){
  if(!mrDrive.on()){mrDrive.open();return Promise.resolve(null)}
  max=cabe;suyo=c||'-';esFondo=!!fondo;elegidas=[];azar=[];ver=PASO;get('deBusca').value='';get('deTit').textContent='📁 '+titulo;todas=[];get('deLista').replaceChildren();get('deMas').hidden=true;cuenta();dlg.showModal();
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
 get('deDado').onclick=()=>{get('deN').blur();sortea()};get('deMenos').onclick=()=>ponN(deN()-1);get('deMasN').onclick=()=>ponN(deN()+1);
 get('deN').oninput=e=>{const v=+e.target.value;if(v<1)return;/* sigue escribiendo */if(v>cabeN()){msg(cabeN()===1?'Solo cabe 1 foto.':'Caben hasta '+cabeN()+' fotos.',true);e.target.value=cabeN()}ponN(v)};
 get('deN').onfocus=e=>e.target.select();get('deN').onblur=e=>{e.target.value=deN()};get('deN').onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();get('deDado').click()}};
 window.mrDriveElegir=elegir;
})();
