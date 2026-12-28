// Logo en fotos: pone uno o varios logos en una foto o en muchas a la vez.
// Hay un acomodo común; cada foto sale igual que las demás o lleva el suyo. Los logos y las plantillas se guardan en este equipo.
(()=>{
 const get=id=>document.getElementById(id),LOGOS='logosMr',PLANT='logoPlantillas',MAXF=150,AREA=16e6,PARTE=20;
 const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;if(t==='button')e.type='button';return e};
 const lim=(v,a,b)=>Math.max(a,Math.min(b,v)),copia=o=>JSON.parse(JSON.stringify(o)),nid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
 const TAM=[['orig','Como la foto',0,0],['cuad','Cuadrado',1080,1080],['vert','Vertical',1080,1350],['hist','Historia y Reel',1080,1920],['horiz','Horizontal',1920,1080],['mini','Miniatura YouTube',1280,720],['port','Portada Facebook',1640,624],['carta','Carta para imprimir',2550,3300],['libre','Tamaño libre',0,0]];
 const pieza=(l,ax=1,ay=1,s=.2,o=1,f='')=>({l,s,ax,ay,dx:ax===.5?0:.04,dy:ay===.5?0:.04,o,f});
 const LISTAS=[['Esquina de abajo','orig',[1,1,.2]],['Esquina de arriba','orig',[0,0,.2]],['Abajo al centro','vert',[.5,1,.24]],['Marca de agua','orig',[.5,.5,.5,.3]],['Cuadrado con etiqueta','cuad',[1,0,.2,1,'blanco']],['Historia','hist',[.5,0,.26]],['Horizontal','horiz',[0,1,.24]],['Portada','port',[1,.5,.32]]];

 const dlg=document.createElement('dialog');dlg.id='dlgLogos';
 dlg.innerHTML=`<div class="dh"><h2>🏷 Logo en mis fotos</h2><button type="button" id="lfX" aria-label="Cerrar">✕</button></div>
 <div id="lfCuerpo"><div id="lfVista">
   <div id="lfMesa"><canvas id="lfLienzo" aria-label="Foto con el logo. Arrastra el logo para moverlo."></canvas>
    <div id="lfNada"><p><b>Sube una foto o muchas</b>El logo se acomoda en una y las demás salen igual.</p><button type="button" class="pri" data-sube>＋ Subir fotos</button><button type="button" data-drive>📁 De mi Drive</button></div></div>
   <div id="lfTira" hidden></div></div>
  <div id="lfLado"><div id="lfQuien" hidden><div class="lfDos" role="group" aria-label="A qué fotos se aplica"><button type="button" id="lfIgual">🔗 Igual en todas</button><button type="button" id="lfSolo">✎ Solo esta foto</button></div><div id="lfNota"><p id="lfDice"></p><button type="button" id="lfPasa" hidden>Ponerlo en todas</button></div></div>
   <div id="lfTabs" role="tablist"><button type="button" role="tab" data-t="logos">Logos</button><button type="button" role="tab" data-t="lugar">Acomodo</button><button type="button" role="tab" data-t="tam">Tamaño</button><button type="button" role="tab" data-t="plant">Plantillas</button></div>
   <div id="lfPanel" role="tabpanel"></div></div></div>
 <div class="df"><span id="lfMsg" role="status"></span><select id="lfFmt" aria-label="Tipo de archivo"><option value="jpeg">JPG</option><option value="png">PNG</option></select><button type="button" class="pri" id="lfGuarda" disabled>Guardar</button></div>
 <input type="file" id="lfFotos" accept="image/*" multiple hidden><input type="file" id="lfSubeLogo" accept="image/*,.svg" multiple hidden>`;
 document.body.append(dlg);
 const lienzo=get('lfLienzo'),cx=lienzo.getContext('2d'),panel=get('lfPanel');

 /* ---------- estado ---------- */
 let fotos=[],cur=-1,logos=[],plant=[],tab='logos',sel=0,trabajo=null,listo=null,guia=[0,0],cargando=0;
 let comun={t:'orig',w:1080,h:1080,fit:'llenar',items:[]};
 const foto=()=>fotos[cur],cfg=()=>foto()?.suyo||comun;
 const msg=(t,mal)=>{const m=get('lfMsg');m.textContent=t||'';m.classList.toggle('bad',!!mal)};

 /* ---------- la carpeta de logos ---------- */
 const lista=()=>[...logos,...brands.filter(b=>b.logo).map(b=>({id:'b:'+b.id,name:b.name||'Cliente',src:b.logo,marca:true}))];
 const hechos=new Map();/* id -> {src,c}: ya sin orillas transparentes, para que el margen sea parejo */
 function lienzoDe(im,max){const w=im.naturalWidth||im.width||800,h=im.naturalHeight||im.height||800,k=Math.min(1,max/Math.max(w,h));return elToCanvas(im,Math.max(1,Math.round(w*k)),Math.max(1,Math.round(h*k)))}
 function recorta(c){const w=c.width,h=c.height,d=c.getContext('2d').getImageData(0,0,w,h).data;let a=w,b=h,x2=-1,y2=-1,solido=true;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=d[(y*w+x)*4+3];if(v<250)solido=false;if(v>8){if(x<a)a=x;if(x>x2)x2=x;if(y<b)b=y;if(y>y2)y2=y}}
  if(x2<0)return {c,solido:false};const r=document.createElement('canvas');r.width=x2-a+1;r.height=y2-b+1;r.getContext('2d').drawImage(c,-a,-b);return {c:r,solido}}
 async function prepara(){for(const l of lista()){const h=hechos.get(l.id);if(h&&h.src===l.src)continue;try{hechos.set(l.id,{src:l.src,...recorta(lienzoDe(await loadImg(l.src),1400))})}catch(e){hechos.set(l.id,{src:l.src,c:null})}}}
 const dibujo=id=>hechos.get(id)?.c||null;
 async function relee(){await loadBrands();try{logos=await idb.get(LOGOS)||[];plant=await idb.get(PLANT)||[]}catch(e){}await prepara()}
 async function guardaLogos(l){await idb.set(LOGOS,l);logos=l}
 async function subeLogos(files){let ultimo=null,mal=0;const nuevos=[];
  for(const f of files){try{const c=lienzoDe(await loadImg(await readFileAsDataURL(f)),1400);const id=nid('lg');nuevos.push({id,name:f.name.replace(/\.\w+$/,'').slice(0,40)||'Logo',src:c.toDataURL('image/png')});ultimo=id}catch(e){mal++}}
  if(nuevos.length)try{await guardaLogos(logos.concat(nuevos));await prepara();usaLogo(ultimo)}catch(e){msg('No se pudo guardar el logo. Puede faltar espacio en tu equipo.',true);return}
  msg(mal?'No se pudo abrir '+(mal===1?'un archivo.':mal+' archivos.'):'',!!mal)}
 function usaLogo(id){const c=cfg();if(c.items[sel])c.items[sel].l=id;else{c.items.push(pieza(id));sel=c.items.length-1}cambio()}
 // Quita el blanco que rodea al logo, desde las orillas hacia adentro. Se guarda aparte: el original no se toca.
 async function sinBlanco(l){const s=lienzoDe(await loadImg(l.src),1400),w=s.width,h=s.height,x=s.getContext('2d'),im=x.getImageData(0,0,w,h),d=im.data,v=new Uint8Array(w*h),pila=[];
  const claro=i=>Math.min(d[i*4],d[i*4+1],d[i*4+2]),mete=i=>{if(!v[i]&&(claro(i)>236||d[i*4+3]<8)){v[i]=1;pila.push(i)}};
  for(let i=0;i<w;i++){mete(i);mete((h-1)*w+i)}for(let i=0;i<h;i++){mete(i*w);mete(i*w+w-1)}
  if(!pila.length)return msg('Este logo no tiene fondo blanco en la orilla.',true);
  while(pila.length){const i=pila.pop(),a=i%w;if(a)mete(i-1);if(a<w-1)mete(i+1);if(i>=w)mete(i-w);if(i<w*(h-1))mete(i+w)}
  for(let i=0;i<w*h;i++){if(v[i]){d[i*4+3]=0;continue}const a=i%w;if((a&&v[i-1])||(a<w-1&&v[i+1])||(i>=w&&v[i-w])||(i<w*(h-1)&&v[i+w])){const m=claro(i);if(m>170)d[i*4+3]=Math.round(d[i*4+3]*(255-m)/85)}}
  x.putImageData(im,0,0);const id=nid('lg');await guardaLogos(logos.concat({id,name:(l.name+' sin fondo').slice(0,40),src:s.toDataURL('image/png')}));await prepara();usaLogo(id);msg('Listo. El original sigue en tu carpeta.')}

 /* ---------- medidas y dibujo ---------- */
 function medida(f,c){if(c.t==='orig'){const k=Math.min(1,Math.sqrt(AREA/(f.nw*f.nh)));return [Math.round(f.nw*k),Math.round(f.nh*k)]}
  if(c.t==='libre')return [lim(Math.round(c.w)||1080,100,4000),lim(Math.round(c.h)||1080,100,4000)];const t=TAM.find(x=>x[0]===c.t)||TAM[1];return [t[2],t[3]]}
 // El tamaño va por área, para que un logo ancho y uno cuadrado pesen lo mismo a la vista; la distancia se cuenta desde la orilla más cercana.
 function caja(it,W,H){const g=dibujo(it.l);if(!g)return null;const m=Math.min(W,H),r=Math.sqrt(g.width/g.height);let w=it.s*m*r,h=it.s*m/r;const con=it.f==='blanco'||it.f==='negro',q=con?.12:0;
  const k=Math.min(1,.96*W/(w+2*q*Math.sqrt(w*h)),.96*H/(h+2*q*Math.sqrt(w*h)));w*=k;h*=k;const p=q*Math.sqrt(w*h),bw=w+2*p,bh=h+2*p,en=(a,d,T,b)=>lim(a===0?d*m:a===1?T-b-d*m:(T-b)/2+d*m,0,T-b);
  return {x:en(it.ax,it.dx,W,bw),y:en(it.ay,it.dy,H,bh),w:bw,h:bh,p,g,m}}
 function ponEn(it,x,y,W,H){const b=caja(it,W,H),ej=(v,T,t)=>{v=lim(v,0,T-t);const c=(v+t/2)/T,a=c<1/3?0:c>2/3?1:.5;return [a,(a===0?v:a===1?T-t-v:v-(T-t)/2)/b.m]};[it.ax,it.dx]=ej(x,W,b.w);[it.ay,it.dy]=ej(y,H,b.h)}
 function rr(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath()}
 function base(x,W,H,im,f,c){const w=im.naturalWidth||im.width,h=im.naturalHeight||im.height;x.imageSmoothingQuality='high';x.fillStyle='#fff';x.fillRect(0,0,W,H);
  const cubre=(q,A,B)=>{const k=Math.max(A/w,B/h);q.drawImage(im,(A-w*k)*f.fx,(B-h*k)*f.fy,w*k,h*k)};
  if(c.t==='orig'||c.fit!=='completa')return cubre(x,W,H);
  const k=Math.min(1,420/Math.max(W,H)),s=document.createElement('canvas');s.width=Math.max(8,Math.round(W*k));s.height=Math.max(8,Math.round(H*k));const sx=s.getContext('2d');sx.fillStyle='#fff';sx.fillRect(0,0,s.width,s.height);cubre(sx,s.width,s.height);sx.fillStyle='#0003';sx.fillRect(0,0,s.width,s.height);x.drawImage(fotoBorrosa(s,14),0,0,W,H);
  const z=Math.min(W/w,H/h);x.drawImage(im,(W-w*z)/2,(H-h*z)/2,w*z,h*z)}
 function sellos(x,W,H,c){for(const it of c.items){const b=caja(it,W,H);if(!b)continue;x.save();x.globalAlpha=it.o;x.imageSmoothingQuality='high';
  if(b.p){x.fillStyle=it.f==='blanco'?'#fff':'#111';rr(x,b.x,b.y,b.w,b.h,Math.min(b.w,b.h)*.16);x.fill()}
  if(it.f==='sombra'){x.shadowColor='rgba(0,0,0,.75)';x.shadowBlur=b.m*.022;x.shadowOffsetY=b.m*.005}
  x.drawImage(b.g,b.x+b.p,b.y+b.p,b.w-2*b.p,b.h-2*b.p);x.restore()}}

 /* ---------- fotos ---------- */
 async function abre(file){const u=URL.createObjectURL(file);try{const im=await loadImg(u);if(!im.naturalWidth)throw Error();return im}finally{setTimeout(()=>URL.revokeObjectURL(u),4000)}}
 async function agrega(files){files=[...files].filter(f=>/^image\//.test(f.type)||/\.(jpe?g|png|webp|heic|heif|gif|bmp|avif)$/i.test(f.name));if(!files.length)return;let mal=0,n=0;const cabe=MAXF-fotos.length,sobran=Math.max(0,files.length-cabe);files=files.slice(0,cabe);cargando++;listo=null;
  for(const file of files){msg('Abriendo '+ ++n+' de '+files.length+'…');try{const im=await abre(file);const f={id:nid('f'),file,name:file.name||'foto.jpg',nw:im.naturalWidth,nh:im.naturalHeight,mini:lienzoDe(im,420),fx:.5,fy:.5,suyo:null,antes:null};fotos.push(f);if(fotos.length===1){cur=0;await vista()}else miniatura(f);pie()}catch(e){mal++}}
  cargando--;pinta();msg([mal?(mal===1?'No se pudo abrir una foto':'No se pudieron abrir '+mal+' fotos')+' en este equipo.':'',sobran?'Caben '+MAXF+' fotos por tanda; quedaron fuera '+sobran+'.':''].filter(Boolean).join(' '),mal||sobran)}
 let grande=null,fondo=null,turno=0;
 async function vista(){const f=foto(),t=++turno;grande=null;fondo=null;sel=Math.min(sel,Math.max(0,cfg().items.length-1));pinta();if(!f)return;let im=f.mini;try{im=lienzoDe(await abre(f.file),1500)}catch(e){}if(t!==turno)return;grande={id:f.id,im};fondo=null;dibuja()}
 function va(i){if(i===cur)return;cur=i;vista()}
 function quita(i){const f=fotos[i];fotos.splice(i,1);listo=null;if(cur>=fotos.length)cur=fotos.length-1;else if(i<cur)cur--;f.nodo?.remove();vista();msg('')}

 /* ---------- lienzo de la foto abierta ---------- */
 let L=[1,1];
 function dibuja(){const f=foto();lienzo.hidden=!f;if(!f)return;const c=cfg(),[W,H]=medida(f,c),mesa=get('lfMesa'),dw=mesa.clientWidth-16,dh=mesa.clientHeight-16;if(dw<40||dh<40)return;
  const k=Math.min(dw/W,dh/H),px=Math.min(2,window.devicePixelRatio||1),w=Math.max(1,Math.round(W*k*px)),h=Math.max(1,Math.round(H*k*px));
  if(lienzo.width!==w||lienzo.height!==h){lienzo.width=w;lienzo.height=h;lienzo.style.width=w/px+'px';lienzo.style.height=h/px+'px';fondo=null}L=[w,h];
  const im=grande&&grande.id===f.id?grande.im:f.mini,k2=[f.id,im===f.mini,c.t,c.fit,f.fx,f.fy,w,h].join();
  if(!fondo||fondo.k!==k2){const b=document.createElement('canvas');b.width=w;b.height=h;base(b.getContext('2d'),w,h,im,f,c);fondo={k:k2,b}}
  cx.drawImage(fondo.b,0,0);sellos(cx,w,h,c);cx.lineWidth=1.5*px;cx.strokeStyle='#ffcc00';
  if(guia[0]){cx.beginPath();cx.moveTo(w/2,0);cx.lineTo(w/2,h);cx.stroke()}if(guia[1]){cx.beginPath();cx.moveTo(0,h/2);cx.lineTo(w,h/2);cx.stroke()}
  const b=c.items[sel]&&caja(c.items[sel],w,h);if(b){cx.setLineDash([6*px,4*px]);cx.strokeRect(b.x,b.y,b.w,b.h);cx.setLineDash([]);cx.fillStyle='#ffcc00';cx.strokeStyle='#111';cx.beginPath();cx.arc(...asa(b),8*px,0,7);cx.fill();cx.stroke()}}
 // La bolita para agrandar va en la esquina que mira al centro de la foto: así nunca queda pegada a la orilla.
 const asa=b=>[b.x+b.w/2>L[0]/2?b.x:b.x+b.w,b.y+b.h/2>L[1]/2?b.y:b.y+b.h].map((v,i)=>lim(v,10,L[i]-10));
 function miniatura(f){if(!f.nodo){const n=el('div','lfFoto'),b=el('button'),x=el('button','lfFuera','✕');b.append(f.lz=document.createElement('canvas'),el('small'));n.append(b,x);x.setAttribute('aria-label','Quitar '+f.name);b.onclick=()=>va(fotos.indexOf(f));x.onclick=()=>quita(fotos.indexOf(f));f.nodo=n}
  if(!f.nodo.isConnected)get('lfTira').append(f.nodo);const c=f.suyo||comun,[W,H]=medida(f,c),k=Math.min(220/H,340/W),w=Math.max(1,Math.round(W*k)),h=Math.max(1,Math.round(H*k));f.lz.width=w;f.lz.height=h;const x=f.lz.getContext('2d');base(x,w,h,f.mini,f,c);sellos(x,w,h,c);
  const on=f===foto();f.nodo.classList.toggle('on',on);f.nodo.firstChild.setAttribute('aria-pressed',String(on));f.nodo.firstChild.setAttribute('aria-label','Foto '+(fotos.indexOf(f)+1)+(f.suyo?', con su propio acomodo':''));f.nodo.querySelector('small').textContent=f.suyo?'✎ propia':''}
 let reloj=0;const tira=()=>{clearTimeout(reloj);reloj=setTimeout(()=>fotos.forEach(miniatura),90)};
 function guardaComun(){store.set('lfComun',comun)}
 // Algo cambió: lo que ya estaba preparado para guardar deja de servir.
 function cambio(quieto){if(trabajo)trabajo.alto=true;listo=null;dibuja();if(foto()?.suyo)miniatura(foto());else tira();if(!quieto){guardaComun();pinta()}else pie()}

 /* ---------- dedos y ratón ---------- */
 const dedos=new Map();let toma=null;
 const donde=e=>{const r=lienzo.getBoundingClientRect();return [(e.clientX-r.left)*L[0]/r.width,(e.clientY-r.top)*L[1]/r.height]};
 const lejos=()=>{const [a,b]=[...dedos.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])};
 lienzo.onpointerdown=e=>{const f=foto();if(!f)return;e.preventDefault();lienzo.setPointerCapture(e.pointerId);const p=donde(e);dedos.set(e.pointerId,p);const c=cfg(),px=L[0]/lienzo.getBoundingClientRect().width;
  if(dedos.size===2&&c.items[sel]){toma={que:'pinza',d:lejos(),s:c.items[sel].s};return}if(dedos.size>1)return;
  const act=c.items[sel]&&caja(c.items[sel],...L);if(act){const a=asa(act);if(Math.hypot(p[0]-a[0],p[1]-a[1])<24*px){const ctr=[act.x+act.w/2,act.y+act.h/2];toma={que:'asa',ctr,d:Math.hypot(p[0]-ctr[0],p[1]-ctr[1]),s:c.items[sel].s};return}}
  for(let i=c.items.length-1;i>=0;i--){const b=caja(c.items[i],...L),z=8*px;if(b&&p[0]>b.x-z&&p[0]<b.x+b.w+z&&p[1]>b.y-z&&p[1]<b.y+b.h+z){const otro=i!==sel;sel=i;toma={que:'logo',dx:p[0]-b.x,dy:p[1]-b.y};dibuja();if(otro)pinta();return}}
  if(c.t!=='orig'&&c.fit!=='completa')toma={que:'foto',p,fx:f.fx,fy:f.fy}};
 lienzo.onpointermove=e=>{if(!dedos.has(e.pointerId)||!toma)return;const p=donde(e),f=foto(),c=cfg(),it=c.items[sel];dedos.set(e.pointerId,p);
  if(toma.que==='foto'){const k=Math.max(L[0]/f.nw,L[1]/f.nh),sx=L[0]-f.nw*k,sy=L[1]-f.nh*k;if(sx<-1)f.fx=lim(toma.fx+(p[0]-toma.p[0])/sx,0,1);if(sy<-1)f.fy=lim(toma.fy+(p[1]-toma.p[1])/sy,0,1);toma.movio=true;listo=null;return dibuja()}
  if(!it)return;toma.movio=true;
  if(toma.que==='logo'){const b=caja(it,...L);let x=p[0]-toma.dx,y=p[1]-toma.dy;guia=[Math.abs(x+b.w/2-L[0]/2)<L[0]*.012,Math.abs(y+b.h/2-L[1]/2)<L[1]*.012];if(guia[0])x=(L[0]-b.w)/2;if(guia[1])y=(L[1]-b.h)/2;ponEn(it,x,y,...L)}
  else{const d=toma.que==='pinza'?dedos.size>1&&lejos():Math.hypot(p[0]-toma.ctr[0],p[1]-toma.ctr[1]);if(d)crece(it,toma.s*d/Math.max(1,toma.d))}
  cambio(true)};
 // Agranda desde el centro del logo, salvo que choque con la orilla.
 function crece(it,s){const a=caja(it,...L);it.s=lim(s,.04,1.2);if(!a)return;const b=caja(it,...L);ponEn(it,a.x+(a.w-b.w)/2,a.y+(a.h-b.h)/2,...L)}
 const suelta=e=>{if(!dedos.delete(e.pointerId))return;if(dedos.size){toma=null;return}const m=toma;toma=null;guia=[0,0];if(m?.movio){if(m.que==='foto'){miniatura(foto());pie();dibuja()}else cambio()}};
 lienzo.onpointerup=suelta;lienzo.onpointercancel=suelta;

 /* ---------- paneles ---------- */
 const boton=(t,fn,c)=>{const b=el('button',c,t);b.onclick=fn;return b};
 const marca=(b,on)=>{b.setAttribute('aria-pressed',String(!!on));return b};
 function regla(t,v,a,b,fn){const l=el('label','lfRegla'),o=el('output',null,v+'%'),i=el('input');i.type='range';i.min=a;i.max=b;i.value=v;l.append(el('span',null,t),o,i);i.oninput=()=>{o.textContent=i.value+'%';fn(+i.value/100);cambio(true)};i.onchange=()=>cambio();return l}
 function ficha(l){const b=marca(el('button','lfLogo'),cfg().items[sel]?.l===l.id),d=dibujo(l.id),i=el('span');if(d){const c=lienzoDe(d,180);i.append(c)}else i.textContent='⚠';b.append(i,el('small',null,l.name));b.onclick=()=>usaLogo(l.id);return b}
 const PAN={
  logos(){const c=cfg(),out=[],todos=lista();
   if(c.items.length>1||(c.items.length&&sel>=c.items.length)){const d=el('div','lfPuestos');c.items.forEach((it,i)=>d.append(marca(boton('Logo '+(i+1),()=>{sel=i;dibuja();pinta()}),i===sel)));if(sel>=c.items.length)d.append(marca(el('button',null,'Logo nuevo'),true));out.push(d)}
   const mios=el('div','lfLogos');mios.append(boton('＋ Subir logos',()=>get('lfSubeLogo').click(),'lfMas'),...todos.filter(l=>!l.marca).map(ficha));out.push(el('h3',null,'Mi carpeta de logos'),mios);
   const m=todos.filter(l=>l.marca);if(m.length){const g=el('div','lfLogos');g.append(...m.map(ficha));out.push(el('h3',null,'Logos de mis clientes'),g)}
   const it=c.items[sel];if(!it)return out.concat(c.items.length?el('p','muted','Toca el logo que quieres agregar.'):[]);
   const f=el('div','lfFila'),l=todos.find(x=>x.id===it.l);
   if(c.items.length<4)f.append(boton('＋ Poner otro logo',()=>{sel=c.items.length;dibuja();pinta()}));
   f.append(boton('Quitar logo de la foto',()=>{c.items.splice(sel,1);sel=Math.max(0,sel-1);cambio()}));
   if(l&&hechos.get(l.id)?.solido)f.append(boton('Quitar fondo blanco',()=>sinBlanco(l).catch(()=>msg('No se pudo quitar el fondo.',true))));
   if(l&&!l.marca)f.append(boton('Cambiar nombre',()=>{const n=prompt('Nombre del logo',l.name);if(n&&n.trim())guardaLogos(logos.map(x=>x.id===l.id?{...x,name:n.trim().slice(0,40)}:x)).then(pinta).catch(()=>msg('No se pudo guardar el nombre.',true))}),
    boton('Borrar de mi carpeta',async()=>{if(!confirm('¿Borrar el logo «'+l.name+'» de tu carpeta? También se quita de las fotos y plantillas que lo usan.'))return;try{await guardaLogos(logos.filter(x=>x.id!==l.id))}catch(e){return msg('No se pudo borrar.',true)}hechos.delete(l.id);for(const k of [comun,...fotos.flatMap(x=>[x.suyo,x.antes])])if(k)k.items=k.items.filter(x=>x.l!==l.id);sel=0;fotos.forEach(miniatura);cambio()},'danger'));
   out.push(f);return out},
  lugar(){const c=cfg(),it=c.items[sel];if(!it||!dibujo(it.l))return [el('p','muted','Primero elige un logo.'),boton('Ver mis logos',()=>{tab='logos';pinta()})];
   const caso=el('div','lfCaso'),g=el('div','lfNueve'),N=['Arriba izquierda','Arriba al centro','Arriba derecha','En medio izquierda','Al centro','En medio derecha','Abajo izquierda','Abajo al centro','Abajo derecha'];
   N.forEach((n,i)=>{const ax=i%3/2,ay=Math.floor(i/3)/2,b=marca(boton('',()=>{Object.assign(it,pieza(it.l,ax,ay,it.s,it.o,it.f));cambio()}),it.ax===ax&&it.ay===ay);b.append(el('i'));b.setAttribute('aria-label',n);b.title=n;g.append(b)});
   const r=el('div');r.append(regla('Tamaño del logo',Math.round(it.s*100),4,120,v=>crece(it,v)),regla('Se ve',Math.round(it.o*100),10,100,v=>{it.o=v}));caso.append(g,r);
   const d=el('div','lfFila lfDetras');for(const [k,n] of [['','Nada'],['sombra','Sombra'],['blanco','Fondo blanco'],['negro','Fondo negro']])d.append(marca(boton(n,()=>{it.f=k;cambio()}),it.f===k));
   return [el('p','muted','También puedes arrastrar el logo en la foto y agrandarlo con la bolita o con dos dedos.'),caso,el('h3',null,'Detrás del logo'),d]},
  tam(){const c=cfg(),g=el('div','lfTams');for(const [k,n,w,h] of TAM){const b=marca(boton('',()=>{if(k==='libre'&&c.t!=='libre'&&foto()){const [a,z]=medida(foto(),c),q=Math.min(1,4000/Math.max(a,z));c.w=Math.round(a*q);c.h=Math.round(z*q)}c.t=k;cambio()}),c.t===k),r=w?w/h:k==='orig'?.8:1.25,i=el('i');i.style.cssText=r>1?'width:34px;height:'+Math.round(34/r)+'px':'height:34px;width:'+Math.round(34*r)+'px';if(!w)i.className='lfLibre';b.append(i,el('span',null,n),el('small',null,w?w+' × '+h:k==='orig'?'No se recorta':'Tú pones las medidas'));g.append(b)}
   const mas=el('div','mdFila');mas.append(...mrMedidas.botones(m=>{const q=Math.min(1,4000/Math.max(m.w,m.h));c.t='libre';c.w=lim(Math.round(m.w*q),100,4000);c.h=lim(Math.round(m.h*q),100,4000);cambio()},()=>c.t==='libre'?c.w+'x'+c.h:''));
   const out=[mas,g];
   if(c.t==='libre'){const f=el('div','lfMedidas');for(const [k,n] of [['w','Ancho en px'],['h','Alto en px']]){const l=el('label',null,n),i=el('input');i.type='number';i.inputMode='numeric';i.min=100;i.max=4000;i.value=c[k];i.onchange=()=>{c[k]=lim(Math.round(+i.value)||1080,100,4000);cambio()};l.append(i);f.append(l)}out.push(f)}
   if(c.t!=='orig'){const d=el('div','lfFila');for(const [k,n] of [['llenar','Llenar'],['completa','Foto completa']])d.append(marca(boton(n,()=>{c.fit=k;cambio()}),c.fit===k));out.push(el('h3',null,'Cómo entra la foto'),d,el('p','muted',c.fit==='completa'?'No se corta nada: lo que falta se rellena con la misma foto borrosa.':'La foto cubre todo. Arrástrala para elegir qué parte se ve; eso se ajusta en cada foto.'))}
   return out},
  plant(){const c=cfg(),out=[],f=foto(),muestra=p=>{const F=f||{nw:4,nh:5,fx:.5,fy:.5},cv=document.createElement('canvas'),[W,H]=medida(f||{nw:800,nh:1000},p),k=Math.min(200/W,200/H),w=Math.round(W*k),h=Math.round(H*k),x=cv.getContext('2d');cv.width=w;cv.height=h;if(f)base(x,w,h,f.mini,F,p);else{x.fillStyle='#4a5468';x.fillRect(0,0,w,h)}sellos(x,w,h,p);return cv};
   const pon=p=>{const d=copia(p),k=cfg();Object.assign(k,{t:d.t,w:d.w,h:d.h,fit:d.fit,items:d.items});sel=0;cambio()};
   const carta=(n,p,x)=>{const d=el('div','lfPlant'),b=el('button'),i=el('span');i.append(muestra(p));b.append(i,el('b',null,n),el('small',null,p.t==='orig'?'Como la foto':medida({nw:1,nh:1},p).join(' × ')));b.onclick=()=>pon(p);d.append(b);if(x)d.append(x);return d};
   const g=el('div','lfPlants');if(plant.length){for(const p of plant){const x=boton('🗑',async()=>{if(!confirm('¿Borrar la plantilla «'+p.name+'»?'))return;try{const l=plant.filter(y=>y.id!==p.id);await idb.set(PLANT,l);plant=l;pinta()}catch(e){msg('No se pudo borrar.',true)}},'lfFuera');x.setAttribute('aria-label','Borrar '+p.name);g.append(carta(p.name,p,x))}out.push(el('h3',null,'Mis plantillas'),g)}
   if(c.items.length)out.push(boton('⭐ Guardar este acomodo como plantilla',async()=>{const n=prompt('Nombre de la plantilla','Mi plantilla '+(plant.length+1));if(!n||!n.trim())return;try{const l=plant.concat({id:nid('lp'),name:n.trim().slice(0,40),...copia(c)});await idb.set(PLANT,l);plant=l;pinta();msg('Plantilla guardada.')}catch(e){msg('No se pudo guardar la plantilla.',true)}},'lfAncho'));
   const l=c.items[sel]?.l||c.items[0]?.l||lista()[0]?.id;if(!l){out.push(el('p','muted','Sube un logo y aquí verás acomodos listos con él.'));return out}
   const h=el('div','lfPlants');for(const [n,t,a] of LISTAS)h.append(carta(n,{t,w:c.w,h:c.h,fit:'llenar',items:[pieza(l,...a)]}));out.push(el('h3',null,'Listas para usar'),h);return out}};
 function pie(){const n=fotos.length,b=get('lfGuarda');b.disabled=!n&&!trabajo||!trabajo&&(cargando>0||!fotos.every(f=>(f.suyo||comun).items.some(i=>dibujo(i.l))));
  b.textContent=trabajo?'Preparando '+trabajo.n+' de '+n+' · Cancelar':listo?(listo.files.length>PARTE&&listo.telefono?'📤 Guardar '+(listo.va+1)+' a '+Math.min(listo.va+PARTE,listo.files.length)+' de '+listo.files.length:'📤 Ya están: guardar'):n>1?'⬇ Guardar '+n+' fotos':'⬇ Guardar foto'}
 function pinta(){const f=foto(),n=fotos.length;get('lfNada').hidden=!!f;get('lfTira').hidden=!f;get('lfQuien').hidden=n<2;
  if(f){marca(get('lfIgual'),!f.suyo);marca(get('lfSolo'),f.suyo);const p=fotos.filter(x=>x.suyo).length;get('lfDice').textContent=f.suyo?'No toca a las demás.':p?'Sale igual en '+(n-p)+(n-p===1?' foto; ':' fotos; ')+p+(p===1?' va aparte.':' van aparte.'):'Lo que cambies aquí sale igual en las '+n+' fotos.';get('lfPasa').hidden=!f.suyo}
  for(const b of get('lfTabs').children)b.setAttribute('aria-selected',String(b.dataset.t===tab));const y=panel.scrollTop;panel.replaceChildren(...PAN[tab]());panel.scrollTop=y;
  let mas=get('lfMasFotos');if(!mas){mas=el('div','lfFoto');mas.id='lfMasFotos';mas.append(boton('＋ Fotos',()=>get('lfFotos').click()),boton('📁 Drive',drive),boton('🖊 Editor',editor));mas.lastChild.title='Abrir esta foto en el editor para ponerle textos'}if(get('lfTira').firstChild!==mas)get('lfTira').prepend(mas);
  fotos.forEach(miniatura);dibuja();pie()}

 /* ---------- guardar ---------- */
 const nombre=(f,ext,ya)=>{const b=f.name.replace(/\.\w+$/,'').replace(/[\\/:*?"<>|]+/g,'_').slice(0,60)||'foto';let n=b+'-logo',i=2;while(ya.has(n.toLowerCase()))n=b+'-logo-'+i++;ya.add(n.toLowerCase());return n+ext};
 async function una(f,fmt,ya){const im=await abre(f.file),c=f.suyo||comun,[W,H]=medida(f,c),z=document.createElement('canvas');z.width=W;z.height=H;const x=z.getContext('2d');if(!x)throw Error('memoria');base(x,W,H,im,f,c);sellos(x,W,H,c);
  const b=await new Promise(r=>z.toBlob(r,'image/'+fmt,.94));z.width=z.height=1;if(!b)throw Error('memoria');return new File([b],nombre(f,fmt==='png'?'.png':'.jpg',ya),{type:b.type})}
 async function guarda(){if(trabajo){trabajo.alto=true;return}if(listo)return entrega();
  const t=trabajo={n:0,alto:false},fmt=get('lfFmt').value,files=[],mal=[],ya=new Set();msg('');
  for(const f of fotos.slice()){if(t.alto)break;t.n++;pie();try{files.push(await una(f,fmt,ya))}catch(e){mal.push(f.name)}await new Promise(r=>setTimeout(r,0))}
  trabajo=null;if(t.alto){pie();return msg('No se guardó: se canceló o cambiaste algo.')}
  if(!files.length){pie();return msg('No se pudieron preparar las fotos.',true)}
  const telefono=document.body.classList.contains('mob')&&!!navigator.canShare&&navigator.canShare({files:files.slice(0,PARTE)});
  listo={files,telefono,va:0};pie();if(mal.length)msg('No se pudo preparar: '+mal.join(', '),true);await entrega(!!mal.length)}
 async function entrega(callado){const r=listo;if(!r)return;
  if(r.telefono){const p=r.files.slice(r.va,r.va+PARTE);
   try{await navigator.share({files:p})}catch(e){if(listo!==r)return;pie();if(!callado)msg(e.name==='AbortError'?'':'Tus fotos ya están. Toca el botón para guardarlas.');return}
   if(listo!==r)return;r.va+=p.length;if(r.va<r.files.length){pie();return msg('Toca otra vez para las que faltan.')}listo=null;pie();return callado||msg('Listo.')}
  try{if(r.files.length===1)download(r.files[0],r.files[0].name);else{const z=new JSZip();for(const f of r.files)z.file(f.name,f,{compression:'STORE'});download(await z.generateAsync({type:'blob'}),'fotos-con-logo-'+stamp()+'.zip')}if(!callado)msg(r.files.length===1?'Foto descargada.':'Se descargó un ZIP con '+r.files.length+' fotos.')}catch(e){msg('No se pudo descargar.',true)}listo=null;pie()}

 /* ---------- pasar la foto al editor, con el logo como capa aparte ---------- */
 async function editor(){const f=foto();if(!f)return;const c=copia(cfg());let [W0,H0]=medida(f,c);const k=Math.min(1,2400/Math.max(W0,H0));W0=Math.round(W0*k);H0=Math.round(H0*k);
  try{const im=await abre(f.file),z=document.createElement('canvas');z.width=W0;z.height=H0;base(z.getContext('2d'),W0,H0,im,f,c);const u=z.toDataURL('image/jpeg',.93);if(await pgFresh()===null)return;
   const capas=[];const a=await fabricImage(u);a.set({left:0,top:0,name:'Foto'});capas.push(a);
   for(const it of c.items){const b=caja(it,W0,H0);if(!b)continue;if(b.p)capas.push(new fabric.Rect({left:b.x,top:b.y,width:b.w,height:b.h,rx:Math.min(b.w,b.h)*.16,ry:Math.min(b.w,b.h)*.16,fill:it.f==='blanco'?'#ffffff':'#111111',opacity:it.o,strokeWidth:0,name:'Fondo del logo'}));
    const g=await fabricImage(b.g.toDataURL('image/png'));g.set({left:b.x+b.p,top:b.y+b.p,scaleX:(b.w-2*b.p)/g.width,scaleY:(b.h-2*b.p)/g.height,opacity:it.o,name:'Logo',campo:'logo'});if(it.f==='sombra')g.set('shadow',new fabric.Shadow({color:'rgba(0,0,0,.75)',blur:b.m*.022,offsetY:b.m*.005}));capas.push(g)}
   resetCanvas(W0,H0,'#ffffff');canvas.add(...capas);afterTpl();pgOpened();dlg.close();toast('Tu foto quedó en el editor. El logo es una capa aparte.')}catch(e){console.error(e);msg('No se pudo abrir en el editor.',true)}}

 /* ---------- botones ---------- */
 async function drive(){const l=await mrDriveElegir({titulo:'Fotos para ponerles logo',cabe:Math.min(40,MAXF-fotos.length)});if(l&&l.length)await agrega(l)}
 dlg.querySelector('[data-sube]').onclick=()=>get('lfFotos').click();dlg.querySelector('[data-drive]').onclick=drive;
 get('lfFotos').onchange=e=>{const l=[...e.target.files];e.target.value='';agrega(l)};get('lfSubeLogo').onchange=e=>{const l=[...e.target.files];e.target.value='';subeLogos(l)};
 get('lfIgual').onclick=()=>{const f=foto();if(!f?.suyo)return;f.antes=f.suyo;f.suyo=null;sel=0;miniatura(f);cambio()};
 get('lfSolo').onclick=()=>{const f=foto();if(!f||f.suyo)return;f.suyo=f.antes||copia(comun);f.antes=null;sel=0;miniatura(f);cambio()};
 get('lfPasa').onclick=()=>{const f=foto(),o=fotos.filter(x=>x!==f&&x.suyo).length;if(o&&!confirm((o===1?'Hay otra foto':'Hay otras '+o+' fotos')+' con su propio acomodo. ¿Ponerles también este?'))return;comun=copia(f.suyo);for(const x of fotos){x.suyo=null;x.antes=null}cambio();msg('Todas quedaron igual que esta.')};
 get('lfTabs').onclick=e=>{const b=e.target.closest('[data-t]');if(b){tab=b.dataset.t;panel.scrollTop=0;pinta()}};
 get('lfFmt').onchange=()=>{if(trabajo)trabajo.alto=true;listo=null;pie()};get('lfGuarda').onclick=guarda;get('lfX').onclick=()=>dlg.close();
 dlg.addEventListener('close',()=>{if(trabajo)trabajo.alto=true});
 for(const t of ['dragover','drop'])dlg.addEventListener(t,e=>{e.preventDefault();e.stopPropagation();if(t==='drop'&&e.dataTransfer?.files.length)agrega(e.dataTransfer.files)});
 new ResizeObserver(()=>{if(dlg.open)dibuja()}).observe(get('lfMesa'));
 const vieja=store.get('lfComun',null);if(vieja&&Array.isArray(vieja.items))comun={...comun,...vieja};
 async function abrir(){try{mobCloseAll()}catch(e){}openDialog('dlgLogos');pinta();await relee();const hay=new Set(lista().map(l=>l.id));for(const c of [comun,...fotos.map(f=>f.suyo)])if(c)c.items=c.items.filter(i=>hay.has(i.l));if(!comun.items.length&&lista().length===1)comun.items.push(pieza(lista()[0].id));sel=0;pinta()}
 get('tLogos').onclick=abrir;window.mrLogos={abrir,agrega,subeLogos};
})();
