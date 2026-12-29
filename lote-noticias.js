// Noticias en lote: una fila por nota (cabeza + foto + sección) sobre una plantilla fija. No usa IA.
// Lo capturado vive en su propia base, para que las fotos del día no engorden el respaldo ni la sincronización.
(()=>{
 const get=id=>document.getElementById(id),MAX=50,PARTE=20,LADO=2000;
 const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;if(t==='button')e.type='button';return e};
 const lim=(v,a,b)=>Math.max(a,Math.min(b,v)),nid=()=>'n'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
 const BASE=[{id:'pol',n:'POLICIACA',p:'b:n-pol'},{id:'nac',n:'NACIONAL',p:'b:n-nac'},{id:'loc',n:'LOCALES',p:'b:n-loc'}];
 // Estas parten la cabeza en cajas medidas, llevan dos fotos o piden el nombre de quien declara: aquí no aplican.
 const FUERA=['n-pol2','n-g-cajas','n-g-dos','n-g-cita'];

 /* ---------- guardado en este equipo ---------- */
 let abierta;const db=()=>abierta=abierta||new Promise((ok,no)=>{const r=indexedDB.open('mr-lote-noticias',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>{abierta=null;no(r.error)}});
 const tx=async(modo,fn)=>{const d=await db();return new Promise((ok,no)=>{const t=d.transaction('kv',modo),r=fn(t.objectStore('kv'));t.oncomplete=()=>ok(r&&r.result);t.onerror=t.onabort=()=>no(t.error)})};
 let secs=BASE.map(s=>({...s})),notas=[],reloj=0,leido=false;
 const estado=()=>({secs,notas:notas.map(({id,t,s,fx,fy,z,c,foto})=>({id,t,s,fx,fy,z,c:!!c,foto:!!foto}))});
 const noGuarda=()=>msg('No se pudo guardar en este equipo. Descarga antes de cerrar.',true);
 const guarda=()=>{listo=null;clearTimeout(reloj);reloj=setTimeout(()=>tx('readwrite',s=>s.put(estado(),'estado')).catch(noGuarda),250)};
 async function lee(){if(leido)return;const e=await tx('readonly',s=>s.get('estado'));if(e){secs=e.secs?.length?e.secs:secs;notas=[];for(const n of e.notas||[]){const foto=n.foto?await tx('readonly',s=>s.get('f_'+n.id)).catch(()=>null):null;notas.push({...n,foto:foto||null})}}leido=true}

 /* ---------- plantillas ---------- */
 let opciones=[],letras=false;const armadas=new Map();
 async function plantillas(){const mias=await idb.tpls().catch(()=>[])||[],rec=await idb.get('recipes').catch(()=>null)||[];
  opciones=[...mias.map(t=>({k:'t:'+t.id,n:(t.client?t.client+' · ':'')+t.name,g:'Mis plantillas',v:()=>structuredClone(t.project)})),
   ...rec.map(r=>({k:'r:'+r.id,n:r.name,g:'Mis recetas',v:()=>JSON.parse(r.proj)})),
   ...BUILTIN.filter(t=>t.news&&!FUERA.includes(t.id)).map(t=>({k:'b:'+t.id,n:t.name,g:'De la app',v:()=>builtinProject(t)}))];armadas.clear()}
 const flat=l=>(l||[]).flatMap(o=>o.type==='group'?flat(o.objects):[o]),esLogo=o=>/logo|escudo/i.test((o.campo||'')+' '+(o.name||''));
 // Busca en la plantilla dónde van la foto, la cabeza y la sección. Se guarda el lugar por número: el dibujo se rehace de cero en cada nota.
 async function plantilla(k){if(armadas.has(k))return armadas.get(k);const o=opciones.find(x=>x.k===k);if(!o)throw Error('La plantilla de esta sección ya no existe. Elige otra.');
  const job=(async()=>{const pj=o.v(),L=pj.canvas.objects||[],i=f=>L.findIndex(f),txt=x=>isText(x),area=x=>(x.width||0)*(x.scaleX||1)*(x.height||0)*(x.scaleY||1);
   const fotos=L.filter(x=>(x.placeholder||x.type==='placeholder'||x.type==='image')&&!esLogo(x)&&x.visible!==false);
   let f=i(x=>fotos.includes(x)&&norm(x.campo)==='foto');if(f<0){const b=fotos.filter(x=>x.placeholder||x.type==='placeholder').sort((a,b)=>area(b)-area(a))[0]||fotos.sort((a,b)=>area(b)-area(a))[0];f=L.indexOf(b)}
   const campo=(...c)=>{for(const g of ['campo','name'])for(const n of c){const j=i(x=>txt(x)&&norm(x[g])===n);if(j>=0)return j}return -1};
   const h=campo('titular','titulo','encabezado','cabeza');if(f<0)throw Error('A esta plantilla le falta un espacio para la foto.');if(h<0)throw Error('A esta plantilla le falta un texto con el campo «titular».');
   const s=campo('seccion','categoria');
   for(const x of L)if(x.type==='placeholder'&&NEWS_LOGOS.includes(x.campo))x.__url=await idb.get('newsLogo_'+x.campo).catch(()=>null)||(x.campo==='logo_cn'?cnLogoURL():null);
   return {pj,f,h,s:s<0?campo('etiqueta'):s,logos:L.map(x=>{const u=x.__url;delete x.__url;return u})}})();
  armadas.set(k,job);job.catch(()=>armadas.delete(k));return job}
 const sec=n=>secs.find(s=>s.id===n.s)||secs[0],limpia=t=>String(t||'').replace(/\s+/g,' ').trim();
 const mayus=(antes,v)=>/\p{L}/u.test(antes)&&antes===antes.toUpperCase()?v.toUpperCase():v;
 // Hasta dónde puede crecer la cabeza: el texto de abajo, la caja que la encierra o la orilla.
 function espacio(o,O,H){const izq=o.left,der=o.left+(o.boxW||o.width)*o.scaleX,y=o.top,fs=o.fontSize*o.scaleY;let fin=H*.975;
  for(const x of O){if(x===o||x.visible===false)continue;const w=x.width*x.scaleX,h=x.height*x.scaleY;if(isText(x)){if(x.top>y+fs*.8&&x.left<der&&x.left+w>izq)fin=Math.min(fin,x.top-8)}
   else if(['rect','path','polygon'].includes(x.type)&&x.left<=izq+2&&x.left+w>=der-2&&x.top<=y&&x.top+h>y+fs)fin=Math.min(fin,x.top+h-Math.min(24,y-x.top))}
  return Math.max(fs,fin-y)/o.scaleY}
 // La letra más grande que cabe. Una cabeza larga puede usar dos renglones más antes de hacerse chica.
 function ajusta(o,alto){const bw=o.boxW||o.width,tope=(o.maxLines||3)+2;for(let fs=o.baseFont||o.fontSize;;fs*=.96){o.set({fontSize:fs,width:bw});o.initDimensions();if(fs<10||o.textLines.length<=tope&&o.width<=bw+1&&o.height<=alto){Object.assign(o,{baseFont:fs,maxLines:Math.max(o.maxLines||1,o.textLines.length)});o.setCoords();return}}}
 // Foto completa: nada se corta y lo que falta se rellena con la misma foto borrosa. `antes` trae el fondo ya hecho, para arrastrar sin demora.
 function compone(im,w,h,fx,fy,antes){const iw=im.naturalWidth||im.width,ih=im.naturalHeight||im.height,q=Math.min(1,2400/Math.max(w,h)),W0=Math.max(1,Math.round(w*q)),H0=Math.max(1,Math.round(h*q)),c=document.createElement('canvas'),x=c.getContext('2d');c.width=W0;c.height=H0;let f=antes;
  if(!f){const k=Math.min(1,420/Math.max(W0,H0)),s=document.createElement('canvas'),y=s.getContext('2d');s.width=Math.max(8,Math.round(W0*k));s.height=Math.max(8,Math.round(H0*k));const z=Math.max(s.width/iw,s.height/ih);y.drawImage(im,(s.width-iw*z)/2,(s.height-ih*z)/2,iw*z,ih*z);y.fillStyle='#0004';y.fillRect(0,0,s.width,s.height);f=fotoBorrosa(s,14)}
  const z=Math.min(W0/iw,H0/ih);x.imageSmoothingQuality='high';x.drawImage(f,0,0,W0,H0);x.drawImage(im,(W0-iw*z)*fx,(H0-ih*z)*fy,iw*z,ih*z);return {c,f}}
 // Arma el diseño de una nota. Quien lo pide debe llamar a dispose().
 async function arma(n,url){const p=await plantilla(sec(n).p),sc=new fabric.StaticCanvas(document.createElement('canvas'),{width:p.pj.W,height:p.pj.H,enableRetinaScaling:false,renderOnAddRemove:false});
  await new Promise(r=>sc.loadFromJSON(p.pj.canvas,r));const O=sc.getObjects().slice(),pon=(o,v)=>o.set('text',mayus(String(o.text||''),v)),alto=espacio(O[p.h],O,p.pj.H);
  pon(O[p.h],limpia(n.t)||'Aquí va la cabeza');if(p.s>=0)pon(O[p.s],sec(n).n);await ensureFonts(O);if(!letras){letras=true;fabric.util.clearFabricFontCache()}
  ajusta(O[p.h],alto);if(p.s>=0){if(O[p.s].autofit)runAutofit(O[p.s]);else O[p.s].initDimensions?.()}
  if(url){const t=O[p.f],w=t.width*t.scaleX,h=t.height*t.scaleY;let completa=null;if(n.c){const o=await loadImg(url),a=compone(o,w,h,n.fx,n.fy);completa={o,f:a.f,w,h};url=a.c.toDataURL('image/jpeg',.94)}const im=await fillSlot(t,url,sc);sc.__im=im;sc.__completa=completa;if(!completa){const e=im._originalElement||im.getElement(),iw=e.naturalWidth||e.width,ih=e.naturalHeight||e.height,k=Math.max(w/iw,h/ih)*(n.z||1),cw=w/k,ch=h/k;im.set({cropX:(iw-cw)*n.fx,cropY:(ih-ch)*n.fy,width:cw,height:ch,scaleX:k,scaleY:k,fit:undefined});im.setCoords()}}
  for(const [j,u] of p.logos.entries())if(u)await fillSlot(O[j],u,sc);
  sc.__caja=O[p.f];return sc}
 const tapa=(sc,fn,deja)=>{const h=sc.getObjects().filter(o=>o.placeholder&&o.visible&&o!==deja);h.forEach(o=>o.visible=false);sc.renderAll();const r=fn();h.forEach(o=>o.visible=true);return r};

 /* ---------- fotos ---------- */
 const aURL=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>no(r.error);r.readAsDataURL(b)});
 async function reduce(file){const u=URL.createObjectURL(file);try{const im=await loadImg(u),W0=im.naturalWidth,H0=im.naturalHeight;if(!W0)throw Error();const k=Math.min(1,LADO/Math.max(W0,H0)),c=document.createElement('canvas');c.width=Math.round(W0*k);c.height=Math.round(H0*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality='high';x.drawImage(im,0,0,c.width,c.height);const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.92));c.width=c.height=1;if(!b)throw Error();return b}finally{URL.revokeObjectURL(u)}}
 // Copia chica solo para las muestras: 50 fotos grandes a la vez tumban al iPhone.
 async function mini(n){if(n.mini)return n.mini;if(!n.foto)return null;const u=URL.createObjectURL(n.foto);try{const im=await loadImg(u),k=Math.min(1,640/Math.max(im.naturalWidth,im.naturalHeight));return n.mini=elToCanvas(im,Math.round(im.naturalWidth*k),Math.round(im.naturalHeight*k)).toDataURL('image/jpeg',.8)}finally{URL.revokeObjectURL(u)}}
 async function ponFoto(n,file){const b=await reduce(file);if(!notas.includes(n))return;Object.assign(n,{foto:b,mini:null,fx:.5,fy:.5,z:1,c:false});try{await tx('readwrite',s=>s.put(b,'f_'+n.id))}catch(e){noGuarda()}guarda()}
 const nueva=(s,t='')=>({id:nid(),t,s:s||notas.at(-1)?.s||secs[0].id,fx:.5,fy:.5,z:1,foto:null});
 async function fotos(files){files=[...files].filter(f=>/^image\//.test(f.type)||/\.(jpe?g|png|webp|heic|heif|gif|bmp|avif)$/i.test(f.name));if(!files.length)return;let mal=0,sobran=0,i=0;
  // Primero llenan las notas que no tienen foto, en orden; las demás abren nota nueva.
  for(const f of files){msg('Abriendo foto '+ ++i+' de '+files.length+'…');let n=notas.find(x=>!x.foto),nva=false;if(!n){if(notas.length>=MAX){sobran++;continue}n=nueva();nva=true;notas.push(n)}
   try{await ponFoto(n,f);if(nva)get('lnLista').append(fila(n));refresca(n)}catch(e){mal++;if(nva)notas.splice(notas.indexOf(n),1)}}
  pinta();guarda();msg([mal?(mal===1?'No se pudo abrir una foto.':'No se pudieron abrir '+mal+' fotos.'):'',sobran?'Caben '+MAX+' notas; quedaron fuera '+sobran+' fotos.':''].filter(Boolean).join(' ')||'Revisa que cada foto vaya con su cabeza.',mal||sobran)}

 /* ---------- ventana ---------- */
 const dlg=document.createElement('dialog');dlg.id='dlgLoteN';
 dlg.innerHTML=`<div class="dh"><h2>📰 Noticias en lote</h2><button type="button" id="lnX" aria-label="Cerrar">✕</button></div>
 <div id="lnCuerpo"><div id="lnBarra"><button type="button" id="lnFotos" class="pri">📷 Subir fotos</button><button type="button" id="lnPega">📋 Pegar cabezas</button><button type="button" id="lnDrive">📁 De mi Drive</button><button type="button" id="lnSecs">🎨 Plantillas</button></div>
  <div id="lnCaja" hidden><label>Una cabeza por renglón<textarea id="lnTexto" rows="7" placeholder="Choque en la carretera deja dos lesionados&#10;Detienen a presunto asaltante&#10;Rescatan a perro atrapado"></textarea></label><div class="lnFila"><label>Sección<select id="lnPegaSec"></select></label><button type="button" id="lnPegaOk" class="pri">Poner en las notas</button></div></div>
  <div id="lnPlants" hidden></div>
  <div id="lnLista"></div><button type="button" id="lnMas">＋ Agregar nota</button></div>
 <div class="df"><span id="lnMsg" role="status"></span><button type="button" id="lnVacia">Vaciar todo</button><button type="button" class="pri" id="lnBaja" disabled>Descargar</button></div>
 <input type="file" id="lnSube" accept="image/*" multiple hidden><input type="file" id="lnUna" accept="image/*" hidden>`;
 const ver=document.createElement('dialog');ver.id='dlgLoteVer';
 ver.innerHTML=`<div class="dh"><h2 id="lvTit"></h2><button type="button" id="lvX" aria-label="Cerrar">✕</button></div><div id="lvMesa"><canvas id="lvLienzo" aria-label="Nota. Arrastra la foto para acomodarla."></canvas></div>
 <div id="lvPie"><div class="lnFila" id="lvModo" role="group" aria-label="Cómo entra la foto"><button type="button" id="lvLlena">Llenar</button><button type="button" id="lvToda">Foto completa</button></div><p id="lvDice">Arrastra la foto para acomodarla.</p><label id="lvZoom">Acercar<input type="range" id="lvZ" min="100" max="300" value="100"></label><div class="lnFila"><button type="button" id="lvAnt">‹ Anterior</button><button type="button" id="lvEd">🖊 Editor</button><button type="button" id="lvSig">Siguiente ›</button></div></div>`;
 document.body.append(dlg,ver);
 const msg=(t,mal)=>{const m=get('lnMsg');m.textContent=t||'';m.classList.toggle('bad',!!mal)};
 let trabajo=null,listo=null,para=null;
 const completas=()=>notas.filter(n=>n.foto&&limpia(n.t));
 function pie(){const c=completas().length,b=get('lnBaja');get('lnVacia').hidden=!notas.length;b.disabled=!trabajo&&!c;
  b.textContent=trabajo?'Preparando '+trabajo.n+' de '+trabajo.de+' · Cancelar':listo?(listo.files.length>PARTE&&listo.telefono?'📤 Guardar '+(listo.va+1)+' a '+Math.min(listo.va+PARTE,listo.files.length)+' de '+listo.files.length:'📤 Ya están: guardar'):c?'⬇ Descargar '+c+(c===1?' diseño':' diseños'):'⬇ Descargar';
  get('lnMas').hidden=notas.length>=MAX}
 const falta=n=>!limpia(n.t)&&!n.foto?'Falta cabeza y foto':!limpia(n.t)?'Falta la cabeza':!n.foto?'Falta la foto':'';
 const nodos=new Map(),opcSec=(s,v)=>{s.replaceChildren(...secs.map(x=>new Option(x.n,x.id)));s.value=v};
 function fila(n){const d=el('div','lnNota'),v=el('button','lnVe'),c=document.createElement('canvas'),num=el('b','lnNum'),der=el('div','lnDer'),t=el('textarea'),s=el('select'),f=el('button',null),x=el('button','lnFuera','✕'),av=el('small','lnFalta'),b=el('div','lnFila');
  c.width=216;c.height=270;v.append(c,num);v.setAttribute('aria-label','Ver la nota en grande');v.onclick=()=>n.foto?abreVer(n):elige(n);t.rows=3;t.placeholder='Pega aquí la cabeza';t.maxLength=220;t.value=n.t;t.setAttribute('aria-label','Cabeza');
  t.oninput=()=>{n.t=t.value;guarda();marca(n);pie();clearTimeout(n.r);n.r=setTimeout(()=>refresca(n),350)};opcSec(s,n.s);s.setAttribute('aria-label','Sección');s.onchange=()=>{n.s=s.value;guarda();pie();refresca(n)};
  f.onclick=()=>elige(n);x.setAttribute('aria-label','Quitar nota');x.onclick=()=>{if((n.foto||limpia(n.t))&&!confirm('¿Quitar esta nota?'))return;notas.splice(notas.indexOf(n),1);nodos.get(n.id)?.d.remove();nodos.delete(n.id);tx('readwrite',s=>s.delete('f_'+n.id)).catch(()=>{});guarda();pinta()};
  b.append(s,f);der.append(t,b,av);d.append(v,der,x);
  d.ondragover=e=>{e.preventDefault();e.stopPropagation();d.classList.add('drop')};d.ondragleave=()=>d.classList.remove('drop');d.ondrop=e=>{e.preventDefault();e.stopPropagation();d.classList.remove('drop');const l=[...e.dataTransfer.files];if(l.length===1)cambia(n,l[0]);else fotos(l)};
  nodos.set(n.id,{d,c,num,f,av,s,t});marca(n);return d}
 function marca(n){const o=nodos.get(n.id);if(!o)return;o.num.textContent=notas.indexOf(n)+1;o.f.textContent=n.foto?'📷 Cambiar':'📷 Foto';o.f.setAttribute('aria-label',n.foto?'Cambiar foto':'Poner foto');const q=falta(n);if(o.av.dataset.mal!=='1')o.av.textContent=q;o.d.classList.toggle('lista',!q)}
 function elige(n){para=n;get('lnUna').click()}
 async function cambia(n,f){if(!f)return;try{await ponFoto(n,f);marca(n);pie();refresca(n);msg('')}catch(e){msg('No se pudo abrir esa foto.',true)}}
 // Las muestras se dibujan de una en una, y solo la última versión de cada nota.
 const cola=new Set();let pintando=false;
 async function refresca(n){cola.add(n);if(pintando)return;pintando=true;while(cola.size){const m=cola.values().next().value;cola.delete(m);const o=nodos.get(m.id);if(!o)continue;let sc;
   try{sc=await arma(m,await mini(m));tapa(sc,()=>{const k=216/sc.width,h=Math.round(sc.height*k);if(o.c.height!==h)o.c.height=h;o.c.getContext('2d').drawImage(sc.lowerCanvasEl,0,0,216,h)},sc.__caja);o.av.dataset.mal='';marca(m)}
   catch(e){console.warn(e);o.av.dataset.mal='1';o.av.textContent=e?.message||'No se pudo dibujar.'}finally{sc?.dispose()}await new Promise(r=>setTimeout(r,0))}pintando=false}
 function pinta(){const l=get('lnLista');l.replaceChildren(...notas.map(n=>nodos.get(n.id)?.d||fila(n)));if(!notas.length)l.append(el('p','lnNada','Sube tus fotos o pega tus cabezas: sale una nota por cada una, hasta '+MAX+'. No usa IA y no gasta saldo.'));notas.forEach(marca);opcSec(get('lnPegaSec'),get('lnPegaSec').value||secs[0].id);if(!get('lnPegaSec').value)get('lnPegaSec').value=secs[0].id;pie()}

 /* ---------- secciones y su plantilla ---------- */
 function pintaPlants(){const c=get('lnPlants'),g=['Mis plantillas','Mis recetas','De la app'];
  const F=secs.map(s=>{const d=el('div','lnSec'),i=el('input'),p=el('select'),x=el('button',null,'✕');i.value=s.n;i.maxLength=24;i.setAttribute('aria-label','Nombre de la sección');p.setAttribute('aria-label','Plantilla');x.setAttribute('aria-label','Quitar sección');
   for(const k of g){const l=opciones.filter(o=>o.g===k);if(!l.length)continue;const og=document.createElement('optgroup');og.label=k;og.append(...l.map(o=>new Option(o.n,o.k)));p.append(og)}
   if(!opciones.some(o=>o.k===s.p))p.prepend(new Option('Elige una plantilla',s.p));p.value=s.p;const todo=()=>{guarda();pie();for(const n of notas)if(n.s===s.id){opcSec(nodos.get(n.id).s,n.s);refresca(n)}};
   i.onchange=()=>{s.n=limpia(i.value).toUpperCase()||s.n;i.value=s.n;for(const n of notas)opcSec(nodos.get(n.id).s,n.s);opcSec(get('lnPegaSec'),get('lnPegaSec').value);todo()};p.onchange=()=>{s.p=p.value;todo()};
   x.disabled=secs.length<2;x.onclick=()=>{if(notas.some(n=>n.s===s.id))return msg('Hay notas en '+s.n+'. Cámbialas de sección primero.',true);secs.splice(secs.indexOf(s),1);guarda();for(const n of notas)opcSec(nodos.get(n.id).s,n.s);pintaPlants();pinta()};
   d.append(i,p,x);return d});
  const m=el('button',null,'＋ Otra sección');m.onclick=()=>{secs.push({id:nid(),n:'SECCIÓN '+(secs.length+1),p:'b:n-ult'});guarda();for(const n of notas)opcSec(nodos.get(n.id).s,n.s);pintaPlants();pinta();c.querySelectorAll('.lnSec input')[secs.length-1].select()};
  c.replaceChildren(...F,m,el('p','muted','Para usar un diseño tuyo, ábrelo, guárdalo con «Guardar como plantilla» y elígelo aquí.'))}
 const alterna=(a,b)=>{get(b).hidden=true;get(a).hidden=!get(a).hidden;get('lnSecs').setAttribute('aria-expanded',String(!get('lnPlants').hidden));get('lnPega').setAttribute('aria-expanded',String(!get('lnCaja').hidden))};
 get('lnSecs').onclick=()=>{pintaPlants();alterna('lnPlants','lnCaja')};get('lnPega').onclick=()=>{alterna('lnCaja','lnPlants');if(!get('lnCaja').hidden)get('lnTexto').focus()};
 get('lnPegaOk').onclick=()=>{const l=get('lnTexto').value.split(/\r?\n/).map(limpia).filter(Boolean),s=get('lnPegaSec').value;if(!l.length)return msg('Pega al menos una cabeza.',true);let sobran=0;
  for(const t of l){let n=notas.find(x=>!limpia(x.t));if(!n){if(notas.length>=MAX){sobran++;continue}n=nueva(s);notas.push(n)}n.t=t.slice(0,220);n.s=s;nodos.delete(n.id)}
  get('lnTexto').value='';alterna('lnCaja','lnPlants');guarda();pinta();notas.forEach(refresca);msg(sobran?'Caben '+MAX+' notas; quedaron fuera '+sobran+' cabezas.':'Revisa que cada foto vaya con su cabeza.',sobran)};

 /* ---------- ver en grande y acomodar la foto ---------- */
 let act=null,escena=null,turno=0,toma=null;const lz=get('lvLienzo');
 const suelta=()=>{escena?.dispose();escena=null};
 async function abreVer(n){act=n;const t=++turno;if(!ver.open)ver.showModal();const i=notas.indexOf(n);get('lvTit').textContent='Nota '+(i+1)+' de '+notas.length;get('lvZ').value=Math.round((n.z||1)*100);get('lvAnt').disabled=i<=0;get('lvSig').disabled=i>=notas.length-1;get('lvZoom').hidden=!n.foto||!!n.c;get('lvModo').hidden=!n.foto;get('lvLlena').setAttribute('aria-pressed',String(!n.c));get('lvToda').setAttribute('aria-pressed',String(!!n.c));get('lvDice').textContent=falta(n)||(n.c?'No se corta nada. Arrástrala para moverla en el espacio libre.':'Arrastra la foto para acomodarla.');
  try{const sc=await arma(n,n.foto?await aURL(n.foto):null);if(t!==turno)return sc.dispose();suelta();escena=sc;dibujaVer()}catch(e){if(t===turno){suelta();lz.width=lz.height=1;get('lvDice').textContent=e?.message||'No se pudo abrir.'}}}
 function dibujaVer(){if(!escena)return;tapa(escena,()=>{lz.width=escena.width;lz.height=escena.height;lz.getContext('2d').drawImage(escena.lowerCanvasEl,0,0)})}
 const luego=()=>{if(!dibujaVer.q)dibujaVer.q=requestAnimationFrame(()=>{dibujaVer.q=0;dibujaVer()})};
 function recorta(){const im=escena?.__im,q=escena?.__completa;if(!im)return;if(q){const {c}=compone(q.o,q.w,q.h,act.fx,act.fy,q.f);im.setElement(c);im.set({cropX:0,cropY:0,width:c.width,height:c.height,scaleX:q.w/c.width,scaleY:q.h/c.height,dirty:true});return luego()}const e=im._originalElement||im.getElement(),iw=e.naturalWidth||e.width,ih=e.naturalHeight||e.height,w=im.width*im.scaleX,h=im.height*im.scaleY,k=Math.max(w/iw,h/ih)*act.z,cw=w/k,ch=h/k;im.set({cropX:(iw-cw)*act.fx,cropY:(ih-ch)*act.fy,width:cw,height:ch,scaleX:k,scaleY:k,dirty:true});luego()}
 lz.onpointerdown=e=>{if(!escena?.__im)return;e.preventDefault();lz.setPointerCapture(e.pointerId);toma={x:e.clientX,y:e.clientY,fx:act.fx,fy:act.fy}};
 lz.onpointermove=e=>{const im=escena?.__im;if(!toma||!im)return;const r=escena.width/lz.getBoundingClientRect().width,q=escena.__completa;if(q){const iw=q.o.naturalWidth,ih=q.o.naturalHeight,z=Math.min(q.w/iw,q.h/ih),lx=q.w-iw*z,ly=q.h-ih*z;if(lx>1)act.fx=lim(toma.fx+(e.clientX-toma.x)*r/lx,0,1);if(ly>1)act.fy=lim(toma.fy+(e.clientY-toma.y)*r/ly,0,1);return recorta()}const o=im._originalElement||im.getElement(),iw=o.naturalWidth||o.width,ih=o.naturalHeight||o.height,sx=iw-im.width,sy=ih-im.height;if(sx>1)act.fx=lim(toma.fx-(e.clientX-toma.x)*r/im.scaleX/sx,0,1);if(sy>1)act.fy=lim(toma.fy-(e.clientY-toma.y)*r/im.scaleY/sy,0,1);recorta()};
 lz.onpointerup=lz.onpointercancel=()=>{if(!toma)return;toma=null;guarda();pie();refresca(act)};
 const modo=c=>{if(!act||!!act.c===c)return;Object.assign(act,{c,fx:.5,fy:.5,z:1});guarda();pie();refresca(act);abreVer(act)};get('lvLlena').onclick=()=>modo(false);get('lvToda').onclick=()=>modo(true);
 get('lvZ').oninput=()=>{act.z=get('lvZ').value/100;recorta()};get('lvZ').onchange=()=>{guarda();pie();refresca(act)};
 const pasa=d=>{const n=notas[notas.indexOf(act)+d];if(n)abreVer(n)};get('lvAnt').onclick=()=>pasa(-1);get('lvSig').onclick=()=>pasa(1);get('lvX').onclick=()=>ver.close();ver.addEventListener('close',()=>{turno++;suelta()});
 get('lvEd').onclick=async()=>{if(!escena)return;const pj=JSON.parse(JSON.stringify({app:'estudio-ia',v:1,W:escena.width,H:escena.height,canvas:escena.toJSON(EXTRA)}));if(await pgFresh()===null)return;ver.close();dlg.close();loadProject(pj,()=>{setCur(null);pgOpened();toast('La nota quedó en el editor. Lo que cambies ahí se descarga desde el editor, no desde el lote.',7000)})};

 /* ---------- descargar ---------- */
 async function una(n,i,ya){const sc=await arma(n,await aURL(n.foto));let u;try{u=tapa(sc,()=>sc.toDataURL({format:'jpeg',quality:.93}))}finally{sc.dispose()}u=await applyWatermark(u,'jpeg');const b=await(await fetch(u)).blob();
  return new File([b],String(i+1).padStart(2,'0')+'-'+norm(sec(n).n)+'-'+norm(limpia(n.t)).slice(0,50).replace(/_/g,'-').replace(/-+$/,'')+'.jpg',{type:'image/jpeg'})}
 async function baja(){if(trabajo){trabajo.alto=true;return}if(listo)return entrega();const L=completas(),t=trabajo={n:0,de:L.length,alto:false},files=[],mal=[];msg('');
  for(const n of L){if(t.alto)break;t.n++;pie();try{files.push(await una(n,notas.indexOf(n)))}catch(e){console.warn(e);mal.push(notas.indexOf(n)+1)}await new Promise(r=>setTimeout(r,0))}
  trabajo=null;if(t.alto){pie();return msg('No se descargó: se canceló.')}if(!files.length){pie();return msg('No se pudieron preparar los diseños.',true)}
  const telefono=document.body.classList.contains('mob')&&!!navigator.canShare&&navigator.canShare({files:files.slice(0,PARTE)});listo={files,telefono,va:0};const f=notas.length-L.length;
  const aviso=mal.length?'No salieron las notas '+mal.join(', ')+'.':f?(f===1?'Una nota sin terminar no se incluyó.':f+' notas sin terminar no se incluyeron.'):'';pie();await entrega(aviso,!!mal.length)}
 async function entrega(aviso='',mal){const r=listo;if(!r)return;
  if(r.telefono){const p=r.files.slice(r.va,r.va+PARTE);try{await navigator.share({files:p})}catch(e){if(listo===r){pie();msg(aviso||(e.name==='AbortError'?'':'Tus diseños ya están. Toca el botón para guardarlos.'),mal)}return}
   if(listo!==r)return;r.va+=p.length;if(r.va<r.files.length){pie();return msg('Toca otra vez para los que faltan.')}listo=null;pie();return msg(aviso||'Listo.',mal)}
  try{if(r.files.length===1)download(r.files[0],r.files[0].name);else{const z=new JSZip();for(const f of r.files)z.file(f.name,f,{compression:'STORE'});download(await z.generateAsync({type:'blob'}),'noticias-'+stamp()+'.zip')}msg((r.files.length===1?'Diseño descargado.':'Se descargó un ZIP con '+r.files.length+' diseños.')+(aviso?' '+aviso:''),mal)}catch(e){msg('No se pudo descargar.',true)}listo=null;pie()}

 /* ---------- botones ---------- */
 // Mientras se prepara la descarga no se puede tocar nada: así lo que baja es lo que se revisó.
 const cuerpo=get('lnCuerpo'),bajar=async()=>{if(!trabajo&&!listo){cuerpo.inert=true;get('lnVacia').disabled=true}try{await baja()}finally{if(!trabajo){cuerpo.inert=false;get('lnVacia').disabled=false}}};
 get('lnBaja').onclick=bajar;get('lnX').onclick=()=>dlg.close();dlg.addEventListener('close',()=>{if(trabajo)trabajo.alto=true});
 get('lnFotos').onclick=()=>get('lnSube').click();get('lnSube').onchange=e=>{const l=[...e.target.files];e.target.value='';fotos(l)};get('lnUna').onchange=e=>{const f=e.target.files[0];e.target.value='';if(para)cambia(para,f)};
 get('lnDrive').onclick=async()=>{const l=await mrDriveElegir({titulo:'Fotos de tus notas',cabe:Math.min(40,MAX-completas().length||1)});if(l?.length)await fotos(l)};
 get('lnMas').onclick=()=>{if(notas.length>=MAX)return;const n=nueva();notas.push(n);guarda();pinta();refresca(n);nodos.get(n.id).t.focus()};
 get('lnVacia').onclick=async()=>{if(!confirm('¿Quitar todas las notas y sus fotos de este panel? Tus plantillas se quedan.'))return;clearTimeout(reloj);notas=[];nodos.clear();listo=null;await tx('readwrite',s=>{s.clear();return s.put(estado(),'estado')}).catch(noGuarda);pinta();msg('')};
 for(const t of ['dragover','drop'])dlg.addEventListener(t,e=>{e.preventDefault();e.stopPropagation();if(t==='drop'&&e.dataTransfer?.files.length)fotos(e.dataTransfer.files)});
 async function abrir(){try{mobCloseAll()}catch(e){}openDialog('dlgLoteN');try{await lee()}catch(e){noGuarda();leido=true}await plantillas();pinta();if(!get('lnPlants').hidden)pintaPlants();notas.forEach(refresca)}
 get('tLoteN').onclick=abrir;window.mrLoteNoticias={abrir};
})();
