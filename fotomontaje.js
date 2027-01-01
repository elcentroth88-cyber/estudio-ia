// Fotomontaje: una foto del lugar y otra de personas, producto u objeto, y salen varias opciones para elegir.
// «Fotos reales» recorta aquí mismo y deja cada pieza suelta en el lienzo, sin cambiar las caras. «Redibujar con IA» hace una sola foto nueva: permite otra pose, pero no conserva los rostros.
(()=>{
 const get=id=>document.getElementById(id),MAXP=4,LADO=2000;
 const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;if(t==='button')e.type='button';return e};
 const boton=(t,f,c)=>{const b=el('button',c,t);b.onclick=f;return b};
 const IDEAS=[['👋 Recibiendo en la entrada','Están de pie en la entrada del negocio, sonrientes, recibiendo a los clientes'],['📸 Posando afuera','Posan juntos frente a la fachada del negocio, mirando a la cámara'],['🍽️ Sentados a la mesa','Están sentados a la mesa disfrutando de la comida'],['🤝 Atendiendo','Están atendiendo a los clientes con amabilidad'],['🛍️ Producto en la mesa','El producto está sobre una mesa al frente, con el lugar atrás'],['🔎 Producto gigante','El producto se ve gigante junto al negocio, como anuncio divertido']];
 const TAM=[['orig','Como el lugar'],['1080x1080','Cuadrado'],['1080x1350','Vertical'],['1080x1920','Historia'],['1920x1080','Horizontal']];
 // Lo que cambia entre una propuesta y otra; la acción y el lugar se quedan.
 const VARIA=['El grupo o protagonista va al centro, de cuerpo completo, y el lugar se reconoce entero detrás','El grupo o protagonista va a la izquierda y el lugar se luce a la derecha','Encuadre más cercano, de la cintura hacia arriba, con el letrero o lo más reconocible del lugar visible detrás','El grupo o protagonista va a la derecha y el lugar se luce a la izquierda','Toma abierta: el lugar domina la foto y el grupo o protagonista se ve completo y más pequeño','Cámara un poco baja y en ángulo de tres cuartos, con profundidad natural'];
 // x: centro · h: alto de la pieza · pie: dónde pisa (todo de 0 a 1 del lienzo) · ancho: lo más que puede ocupar
 const ACOMODOS=[['Al centro',{x:.5,h:.64,pie:.96,ancho:.94}],['A la izquierda',{x:.3,h:.64,pie:.96,ancho:.58}],['A la derecha',{x:.7,h:.64,pie:.96,ancho:.58}],['Grande al frente',{x:.5,h:.88,pie:1.03,ancho:1.06}],['Más atrás',{x:.5,h:.42,pie:.9,ancho:.6}],['Lugar desenfocado',{x:.5,h:.82,pie:1.02,ancho:1,borroso:1}]];

 const dlg=document.createElement('dialog');dlg.id='dlgMonta';
 dlg.innerHTML=`<div class="dh"><h2>🧑‍🤝‍🧑 Fotomontaje</h2><button type="button" id="fmX" aria-label="Cerrar">✕</button></div>
 <div class="db"><div id="fmFotos"><section><h3>1. El lugar o fondo</h3><div class="fmCaja" id="fmLugar"></div></section><section><h3>2. Personas o producto</h3><div class="fmCaja" id="fmGente"></div></section></div>
  <button type="button" id="fmCambia" hidden>⇄ Están al revés: cambiarlas de lugar</button>
  <h3 id="fmComoT">¿Cómo lo hacemos?</h3><div class="fmDos" role="group" aria-labelledby="fmComoT"><button type="button" data-modo="libre"><b>👤 Fotos reales · gratis</b><small>Mismos rostros y mismo letrero. Recorta y acomoda; la pose no cambia</small></button><button type="button" data-modo="ia"><b>✨ Redibujar con IA</b><small>Cambia la pose, pero también cambia rostros y letreros</small></button></div>
  <div id="fmPide"><h3><label for="fmTexto">¿Qué hacen o dónde van?</label></h3><textarea id="fmTexto" rows="3" maxlength="1200" placeholder="Ej. Que las personas estén recibiendo en la entrada del negocio"></textarea><div class="fmFila" id="fmIdeas"></div></div>
  <h3 id="fmTamT">Tamaño</h3><div class="fmFila" id="fmTam" role="group" aria-labelledby="fmTamT"></div>
  <div id="fmOpc"><label>¿Cuántas opciones?<input id="fmN" type="number" value="4"></label><label>Calidad<select id="fmQ"><option value="low">Borrador</option><option value="medium" selected>Normal</option><option value="high">Alta</option></select></label></div>
  <p class="muted" id="fmNota"></p></div>
 <div class="df"><span id="fmMsg" role="status"></span><button type="button" class="pri" id="fmGo"></button></div>
 <input type="file" id="fmSube" accept="image/*" hidden>`;
 document.body.append(dlg);
 mrCuantas.pon(get('fmN'));

 /* ---------- estado ---------- */
 let lugar=null,gente=[],modo='libre',tam='orig',destino='lugar',abriendo=0;
 const msg=(t,mal)=>{get('fmMsg').textContent=t||'';get('fmMsg').classList.toggle('bad',!!mal)};
 function medida(l=lugar,t=tam){if(t!=='orig'){const m=t.split('x').map(Number);return [m[0],m[1]]}if(!l)return [1080,1080];const k=Math.min(1,LADO/Math.max(l.w,l.h));return [Math.round(l.w*k),Math.round(l.h*k)]}
 async function agrega(files,a){
  files=[...files].filter(f=>/^image\//.test(f.type)||/\.(jpe?g|png|webp|heic|heif|avif)$/i.test(f.name));if(!files.length)return;
  const cabe=a==='lugar'?1:MAXP-gente.length,sobran=files.length-cabe;let mal=0;abriendo++;msg('Abriendo…');
  for(const f of files.slice(0,cabe))try{const u=await fileToDataURL(f,LADO),im=await loadImg(u),p={u,w:im.naturalWidth,h:im.naturalHeight,cut:null};if(!p.w)throw Error();if(a==='lugar')lugar=p;else if(gente.length<MAXP)gente.push(p)}catch(e){mal++}
  abriendo--;msg(mal?'No se pudo abrir una foto en este equipo.':sobran>0?(a==='lugar'?'Solo cabe una foto del lugar.':'Caben hasta '+MAXP+' fotos aquí.'):'',mal||sobran>0);pinta()}
 const sube=a=>{destino=a;const i=get('fmSube');i.multiple=a==='gente';i.click()};
 async function drive(a){const l=await mrDriveElegir({titulo:a==='lugar'?'Foto del lugar':'Personas, producto u objeto',cabe:a==='lugar'?1:MAXP-gente.length,fondo:a==='lugar'});if(l&&l.length)await agrega(l,a)}
 function caja(a,fotos,cabe){const c=get(a==='lugar'?'fmLugar':'fmGente'),out=fotos.map((p,i)=>{const d=el('div','fmFoto'),im=new Image(),x=boton('✕',()=>{if(a==='lugar')lugar=null;else gente.splice(i,1);msg('');pinta()});im.src=p.u;im.alt=a==='lugar'?'Foto del lugar':'Foto '+(i+1);x.setAttribute('aria-label','Quitar '+im.alt);d.append(im,x);return d});
  if(cabe){const d=el('div','fmPon');d.append(boton(fotos.length?'＋ Otra foto':'＋ Subir foto',()=>sube(a),fotos.length?'':'pri'),boton('📁 De mi Drive',()=>drive(a)));out.push(d)}
  c.classList.toggle('una',fotos.length===1);c.replaceChildren(...out)}
 const costo=()=>{const [w,h]=medida();return costoImagen(get('fmQ').value,w,h,1+Math.max(1,gente.length))};
 function pie(){const n=+get('fmN').value,ia=modo==='ia';get('fmGo').disabled=!lugar||!gente.length||abriendo>0;
  get('fmGo').textContent=ia?'Crear '+n+(n===1?' montaje':' montajes')+' · aprox. $'+(n*costo()).toFixed(2):'Armar 6 opciones gratis'}
 function pinta(){const ia=modo==='ia';caja('lugar',lugar?[lugar]:[],!lugar);caja('gente',gente,gente.length<MAXP);
  get('fmCambia').hidden=!(lugar&&gente.length===1);
  for(const b of dlg.querySelectorAll('[data-modo]'))b.setAttribute('aria-pressed',String(b.dataset.modo===modo));
  get('fmPide').hidden=!ia;get('fmOpc').hidden=!ia;
  const t=get('fmTexto').value;get('fmIdeas').replaceChildren(...IDEAS.map(([n,f])=>{const on=t.includes(f),b=boton(n,()=>{const c=get('fmTexto');let v=c.value;for(const i of IDEAS)v=v.replace(i[1]+'.','').replace(i[1],'');v=v.replace(/\s{2,}/g,' ').trim();c.value=on?v:(f+'. '+v).trim();pinta()});b.setAttribute('aria-pressed',String(on));return b}));
  const otros=mrMedidas.botones(m=>{const k=Math.min(1,LADO/Math.max(m.w,m.h));tam=Math.round(m.w*k)+'x'+Math.round(m.h*k);pinta()},()=>tam==='orig'?'':tam),propia=!TAM.some(x=>x[0]===tam);
  get('fmTam').replaceChildren(...TAM.map(([k,n])=>{const b=boton(n,()=>{tam=k;pinta()});b.setAttribute('aria-pressed',String(tam===k));return b}),...(propia?[(()=>{const b=boton(tam.replace('x',' × '),()=>{});b.setAttribute('aria-pressed','true');return b})()]:[]),otros[1]);
  get('fmNota').textContent=ia?'⚠️ La IA vuelve a dibujar a las personas: los rostros no quedan iguales. Si te importa que se reconozcan, elige «Fotos reales». Usa fotos de personas que te dieron permiso.':'Salen '+ACOMODOS.length+' acomodos para elegir. Funciona mejor con fotos donde se vea completo lo que vas a recortar.';pie()}

 /* ---------- con IA: se va a la cola y se puede seguir trabajando ---------- */
 function escribe(pedido,n,i){const ult=n+1;return `FOTOMONTAJE FOTOGRÁFICO REALISTA. La imagen 1 es EL LUGAR. ${n===1?'La imagen 2 muestra':'Las imágenes 2 a '+ult+' muestran'} A LAS PERSONAS, EL PRODUCTO O EL OBJETO que debe aparecer en ese lugar.
Crea una sola fotografía nueva donde se cumpla esto: ${pedido||'aparecen en ese lugar de forma natural'}.
Reglas:
- El lugar es el mismo de la imagen 1: conserva su arquitectura, colores, puertas, muebles y letreros, con sus textos escritos exactamente igual.
- Si hay personas, aparecen todas las de ${n===1?'la imagen 2':'esas imágenes'}, ni una más ni una menos, cada una una sola vez. Conserva su rostro, edad, complexión, tono de piel, peinado y ropa; solo cambia la pose lo necesario para la acción. Manos y cuerpos naturales.
- Si es un producto u objeto, conserva su forma, colores y etiquetas.
- No traigas el fondo de ${n===1?'la imagen 2':'esas imágenes'}.
- Tamaño y perspectiva creíbles según puertas y muebles, pies apoyados en el piso, sombras de contacto, y la misma luz y color del lugar. No debe parecer recortado ni pegado.
- No agregues textos, logotipos, marcos ni adornos.
Encuadre de ESTA propuesta: ${VARIA[i%VARIA.length]}. Si contradice lo pedido arriba, manda lo pedido.`}
 function conIA(){
  const n=+get('fmN').value,q=get('fmQ').value,[w,h]=medida(),pedido=get('fmTexto').value.trim().replace(/[.\s]+$/,''),model=settings.model,cada=costo(),size=apiSize(model,w,h,q);
  const foto={lugar,gente:gente.slice(),tam,pedido:get('fmTexto').value,q,n};
  const corre=(desde,m)=>async({ses,lote})=>{
   const images=[foto.lugar,...foto.gente].map(p=>dataURLtoBlob(p.u));
   const rs=await lote(m,async k=>{await ses.ready();const u=await aiEdit({prompt:escribe(pedido,foto.gente.length,desde+k)+mrMedidas.aviso(w,h),model,images,mask:null,size,quality:q,fresh:true,sized:[w,h],ses,histLabel:'Fotomontaje',histPrompt:pedido||'Fotomontaje'});return mrMedidas.recorta(u,w,h)});
   if(ses.signal.aborted)return;
   const items=[],failed=[];rs.forEach((r,k)=>{if(r.status==='fulfilled')items.push({url:r.value,i:k,w,h});else failed.push('Opción '+(k+1)+' · '+aiErrorMsg(r.reason))});
   if(!items.length)throw rs[0].reason;
   const urls=items.map(x=>x.url),gasto='aprox. $'+ses.gasto.toFixed(2)+' USD';mrResultado.termino(urls);
   const pon=async u=>{const im=await fabricImage(u);fitCover(im,w,h);im.set({left:0,top:0,name:'Fotomontaje'});return enLienzo([im],w,h,'Fotomontaje abierto. Ya puedes ponerle textos y logo.')};
   return {urls,nota:gasto+(failed.length?' · '+failed.length+(failed.length>1?' fallaron':' falló'):''),abre:async()=>{
    if(urls.length===1&&!failed.length){if(await pon(urls[0])===false)return false;mrResultado.abierto(urls[0],'Fotomontaje');return}
    pickResult(urls,pon,{fondo:true,otra,items,failed});get('pickNote').textContent='Este pedido costó '+gasto+'. Revisa caras y letreros, y toca la que más te guste. '+get('pickNote').textContent}}};
  let hechas=n;const titulo='Fotomontaje'+(pedido?' · '+pedido.slice(0,60):'');
  const otra={cada,mas:m=>{const d=hechas;hechas+=m;mrCola.mete({titulo:'Más · '+titulo,total:m,corre:corre(d,m),otra})},corrige:async()=>{lugar=foto.lugar;gente=foto.gente.slice();tam=foto.tam;modo='ia';get('fmTexto').value=foto.pedido;get('fmQ').value=foto.q;get('fmN').value=foto.n;abrir()}};
  dlg.close();mrCola.mete({titulo,total:n,corre:corre(0,n),otra})}

 /* ---------- gratis: recortar y acomodar ---------- */
 // Recorta y quita las orillas vacías. «corta» = la persona ya venía cortada abajo, así que debe tocar la orilla del lienzo.
 async function recortada(p){if(p.cut)return p.cut;
  const c=elToCanvas(await loadImg(p.u),p.w,p.h),w=c.width,h=c.height,x=c.getContext('2d'),id=x.getImageData(0,0,w,h),d=id.data;let vacios=0;for(let i=3;i<d.length;i+=4)if(d[i]<20)vacios++;
  if(vacios<w*h*.02){const m=await autoMatte(c);for(let i=3;i<d.length;i+=4)d[i]=m[i];refineCutoutData(d,w,h);x.putImageData(id,0,0)}
  let a=w,b=h,x2=-1,y2=-1,luz=0,n=0;for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){const i=(yy*w+xx)*4;if(d[i+3]<40)continue;if(xx<a)a=xx;if(xx>x2)x2=xx;if(yy<b)b=yy;if(yy>y2)y2=yy;luz+=.3*d[i]+.59*d[i+1]+.11*d[i+2];n++}
  if(n<w*h*.003)throw Error('No encontré qué recortar en una de las fotos. Prueba con otra donde se vea más claro.');
  const r=el('canvas');r.width=x2-a+1;r.height=y2-b+1;r.getContext('2d').drawImage(c,-a,-b);
  return p.cut={u:r.toDataURL('image/png'),w:r.width,h:r.height,corta:y2>=h-Math.max(3,h*.008),luz:luz/n/255}}
 function luzDe(im){const d=elToCanvas(im,40,40).getContext('2d').getImageData(0,0,40,40).data;let s=0;for(let i=0;i<d.length;i+=4)s+=.3*d[i]+.59*d[i+1]+.11*d[i+2];return s/1600/255}
 // Dónde va cada pieza, en medidas del lienzo. Varias fotos quedan en fila, pisando la misma línea.
 function lugares(cuts,o,w,h){const junto=.94;let alto=o.h*h,ancho=cuts.reduce((s,c,i)=>s+alto*c.w/c.h*(i?junto:1),0);const k=Math.min(1,o.ancho*w/ancho);alto*=k;ancho*=k;
  let x=o.x*w-ancho/2;if(ancho<=w)x=Math.max(0,Math.min(w-ancho,x));
  return cuts.map((c,i)=>{const cw=alto*c.w/c.h;if(i)x-=cw*(1-junto);const pie=c.corta?h:o.pie*h,r={x,y:pie-alto,w:cw,h:alto,pie};x+=cw;return r})}
 async function capas(cuts,fondos,o,w,h){
  const f=await fabricImage(o.borroso?fondos.borroso:fondos.u);fitCover(f,w,h);f.set({left:0,top:0,name:'Lugar'});const out=[f],L=lugares(cuts,o,w,h);
  for(let i=0;i<cuts.length;i++){const c=cuts[i],r=L[i];if(c.corta||r.pie>h)continue;const sw=r.w*1.04,sh=Math.max(8,Math.min(r.h*.09,r.w*.16));
   out.push(new fabric.Ellipse({left:r.x+r.w/2,top:r.pie-sh*.12,originX:'center',originY:'center',rx:sw/2,ry:sh/2,strokeWidth:0,name:'Sombra '+(i+1),fill:new fabric.Gradient({type:'radial',gradientUnits:'percentage',coords:{x1:.5,y1:.5,r1:0,x2:.5,y2:.5,r2:.5},colorStops:[{offset:0,color:'rgba(0,0,0,.62)'},{offset:.55,color:'rgba(0,0,0,.34)'},{offset:1,color:'rgba(0,0,0,0)'}]})}))}
  for(let i=0;i<cuts.length;i++){const c=cuts[i],r=L[i],im=await fabricImage(c.u);im.set({left:r.x,top:r.y,scaleX:r.w/im.width,scaleY:r.h/im.height,name:'Recorte '+(i+1)});
   /* un ajuste leve de brillo hacia la luz del lugar; se puede cambiar o quitar en Ajuste */
   const b=Math.max(-.1,Math.min(.1,(fondos.luz-c.luz)*.3));if(Math.abs(b)>.02){im.filters=[new fabric.Image.filters.Brightness({brightness:b})];im.applyFilters()}
   out.push(im)}
  return out}
 async function gratis(){
  const [w,h]=medida(),L=lugar,G=gente.slice();get('fmGo').disabled=true;
  /* la ventana se cierra para que se vea el avance y se pueda cancelar; lo elegido se queda guardado */
  dlg.close();busy('Recortando…');
  try{const cuts=[];for(let i=0;i<G.length;i++){if(!G[i].cut)busy(G.length>1?'Recortando la foto '+(i+1)+' de '+G.length+'…':'Recortando… (la primera vez descarga el recortador)');cuts.push(await recortada(G[i]))}
   busy('Armando las opciones…');const im=await loadImg(L.u),k=Math.min(1,1400/Math.max(L.w,L.h)),chica=elToCanvas(im,Math.round(L.w*k),Math.round(L.h*k));
   const fondos={u:L.u,borroso:fotoBorrosa(chica,Math.max(chica.width,chica.height)*.009).toDataURL('image/jpeg',.9),luz:luzDe(im)};
   const urls=[],items=[],z=Math.min(1,900/Math.max(w,h));
   for(let i=0;i<ACOMODOS.length;i++){const s=new fabric.StaticCanvas(null,{width:Math.round(w*z),height:Math.round(h*z),enableRetinaScaling:false,renderOnAddRemove:false});s.setZoom(z);s.add(...await capas(cuts,fondos,ACOMODOS[i][1],w,h));s.renderAll();urls.push(s.toDataURL({format:'jpeg',quality:.9}));s.dispose();items.push({url:urls[i],i,w,h,phrase:ACOMODOS[i][0]})}
   busy();
   pickResult(urls,async(u,it)=>{busy('Abriendo…');try{return await enLienzo(await capas(cuts,fondos,ACOMODOS[it.i][1],w,h),w,h,'Listo. Toca cada pieza para moverla, agrandarla o borrarla.')}finally{busy()}},{fondo:true,items});
   get('pickNote').textContent='Toca el acomodo que más te guste. Después puedes mover cada pieza, su sombra y el fondo.'}
  catch(e){busy();if(e&&(e.aborted||e.message==='Cancelado')){toast('Cancelado');return abrir()}alertErr(e);abrir()}}

 /* ---------- al lienzo: nunca encima de un diseño con cambios ---------- */
 async function enLienzo(objs,w,h,aviso){const otra=await pgFresh();if(otra===null)return false;resetCanvas(w,h,'#ffffff');canvas.add(...objs);afterTpl();pgOpened();toast((otra?'Se abrió en una página nueva. ':'')+aviso,7000)}

 // Al mover o agrandar un recorte, su sombra lo sigue. Solo si la tiene a los pies: la que se acomodó aparte se queda donde está.
 let par=null;const caja2=o=>{const c=o.getCenterPoint();return {x:c.x,w:o.getScaledWidth(),h:o.getScaledHeight(),b:c.y+o.getScaledHeight()/2}};
 canvas.on('mouse:down',e=>{par=null;const o=e.target,n=/^Recorte (\d+)$/.exec(o?.name||'');if(!n)return;const s=canvas.getObjects().filter(x=>x.name==='Sombra '+n[1]),b=caja2(o),z=s.find(x=>{const c=x.getCenterPoint();return Math.abs(c.x-b.x)<b.w*.5&&Math.abs(c.y-b.b)<b.h*.15});
  if(z){const c=z.getCenterPoint();par={o,z,dx:(c.x-b.x)/b.w,dy:(c.y-b.b)/b.h,sx:z.scaleX/b.w,sy:z.scaleY/b.h}}});
 const sigue=e=>{if(!par||e.target!==par.o)return;const b=caja2(par.o),z=par.z;z.set({scaleX:par.sx*b.w,scaleY:par.sy*b.h});z.setPositionByOrigin(new fabric.Point(b.x+par.dx*b.w,b.b+par.dy*b.h),'center','center');z.setCoords()};
 canvas.on('object:moving',sigue);canvas.on('object:scaling',sigue);

 /* ---------- botones ---------- */
 get('fmSube').onchange=e=>{const l=[...e.target.files];e.target.value='';agrega(l,destino)};
 get('fmCambia').onclick=()=>{[lugar,gente]=[gente[0],[lugar]];pinta()};
 for(const b of dlg.querySelectorAll('[data-modo]'))b.onclick=()=>{modo=b.dataset.modo;msg('');pinta()};
 get('fmTexto').oninput=()=>pinta();get('fmN').onchange=pie;get('fmQ').onchange=pie;
 get('fmX').onclick=()=>dlg.close();
 get('fmGo').onclick=()=>{if(!lugar||!gente.length)return;if(modo==='libre')return gratis();if(needKey())return;conIA()};
 for(const a of ['fmLugar','fmGente'])for(const t of ['dragover','drop'])get(a).addEventListener(t,e=>{e.preventDefault();e.stopPropagation();if(t==='drop'&&e.dataTransfer?.files.length)agrega(e.dataTransfer.files,a==='fmLugar'?'lugar':'gente')});
 for(const t of ['dragover','drop'])dlg.addEventListener(t,e=>e.preventDefault());
 function abrir(){try{mobCloseAll()}catch(e){}msg('');pinta();openDialog('dlgMonta')}
 get('aMonta').onclick=abrir;window.mrMonta={abrir,agrega};
})();
