// Collage con todas las fotos: la IA dibuja solo el título y el fondo, y la app funde las fotos reales entre sí y con el fondo, con degradados.
// Así salen todas y sin cambios: la IA nunca las ve ni decide cuáles usar.
(()=>{
 const ACOMODOS=['lado','corrido','centro','final'],lim=(v,a,b)=>Math.max(a,Math.min(b,v));
 // Dirección para cada propuesta; el acomodo de las fotos también cambia.
 const VARIA=['título inclinado hacia arriba con mucha fuerza, y franjas y trazos diagonales de color que cruzan el fondo','título en arco o en curva, con ondas, círculos y destellos en movimiento','título tipo pincel en varios tamaños, con pinceladas, salpicaduras y papel rasgado','título en escalera sobre formas geométricas de color encimadas'];
 /* logo: posición del logo o '' · extra(i): foto propia de esa propuesta, si la tiene */
 function crear({files,logo='',cada=false,extra=()=>null}){
  const cargadas=new Map(),carga=f=>{if(!cargadas.has(f))cargadas.set(f,(async()=>{const u=await fileToDataURL(f,1800),im=await loadImg(u),d={u,ar:im.naturalWidth/im.naturalHeight};forma.set(f,d.ar);return d})());return cargadas.get(f)},forma=new Map();
  const suyas=i=>{const e=extra(i);return e?cada?[e]:[e,...files.filter(f=>f!==e)]:cada?[files[i%files.length]]:files};
  const listo=()=>Promise.all(files.map(carga));
  // Reparte el lienzo: textos, fotos y, si se pidió, la franja de datos. "letras" = cuántas letras lleva, para darles lugar.
  function plan(w,h,{room=0,pos='abajo',letras=0,i=0}={}){
   const lat=mrAcomodos.lado(pos),fw=lat?w*(1-room):w,fh=lat?h:h*(1-room),fx=pos==='izquierda'?w-fw:0,fy=pos==='arriba'?h-fh:0;
   const parte=p=>p?lim(.3+letras/1600,.32,.6):lim(.4+letras/3000,.42,.54);
   let pila=fw/fh<=1.2;const sola=suyas(i);
   /* con una sola foto se elige el acomodo que menos la recorta, para no dejar gente fuera */
   if(sola.length===1&&pila&&fw/fh>=.65&&forma.has(sola[0])){const a=forma.get(sola[0]),pierde=p=>{const r=p?fw/(fh*(1-parte(1))):fw*(1-parte(0))/fh;return 1-Math.min(a/r,r/a)};if(pierde(0)+.1<pierde(1))pila=false}
   const t=parte(pila);
   const lugar=pila?(room&&!lat?pos:logo[0]==='b'?'arriba':'abajo'):logo[1]==='r'?'izquierda':'derecha';
   const largo=(pila?fh:fw)*(1-t),rect=pila?[fx,lugar==='abajo'?fy+fh-largo:fy,fw,largo]:[lugar==='derecha'?fx+fw-largo:fx,fy,largo,fh];
   const junto=!room||lugar===pos,W1=Math.round(junto?w:fw),H1=Math.round(junto?h:fh),r1=junto?1-(1-room)*t:1-t;
   return {...mrEspacio.plan(W1,H1,r1,lugar),rect,lugar,W1,H1,r1,junto,room,pos};
  }
  async function build(url,w,h,p){const u=await mrEspacio.build(url,p.W1,p.H1,p.r1,p.lugar);return p.junto?u:mrEspacio.build(u,w,h,p.room,p.pos)}
  // Reparte n en filas parejas: las que dejen cada hueco lo más cerca de una foto apaisada.
  const filas=(n,w,h)=>{let mejor=null;for(let r=1;r<=n;r++){const d=Math.abs(Math.log(w/Math.ceil(n/r)/(h/r)/1.3));if(!mejor||d<mejor.d)mejor={d,r}}const r=mejor.r;return Array.from({length:r},(_,q)=>Math.floor(n/r)+(q<n%r?1:0))};
  // Divide la zona en huecos [u0,v0,u1,v1,bloque] de 0 a 1. La primera foto es la grande, menos en "corrido".
  function huecos(n,a,w,h){
   const out=[],bloque=(cuantos,u0,v0,u1,v1)=>{if(!cuantos)return;const F=filas(cuantos,(u1-u0)*w,(v1-v0)*h);F.forEach((q,r)=>{const peso=Array.from({length:q},(_,c)=>q<2?1:(c+r)%2?.86:1.16),s=peso.reduce((x,y)=>x+y,0);let u=u0;peso.forEach(p=>{const d=(u1-u0)*p/s;out.push([u,v0+(v1-v0)*r/F.length,u+d,v0+(v1-v0)*(r+1)/F.length,w>=h?u0:v0]);u+=d})})};
   if(n<3||a==='corrido'){bloque(n,0,0,1,1);return out}
   const r=n-1,uno=Math.ceil(r/2),g=a==='centro'?.44:.5,ini=a==='lado'?0:a==='centro'?(1-g)/2:1-g,pon=(k,p,q)=>w>=h?bloque(k,p,0,q,1):bloque(k,0,p,1,q);
   pon(1,ini,ini+g);if(a==='centro'){pon(uno,0,ini);pon(r-uno,ini+g,1)}else pon(r,a==='lado'?g:0,a==='lado'?1:1-g);return out;
  }
  /* Cada foto se dibuja sobre la anterior y su orilla izquierda y la de arriba se desvanecen: no quedan rayas ni huecos.
     Las divisiones van inclinadas; las orillas que tocan el borde del lienzo quedan enteras. */
  async function objetos(i,w,h,p){
   const base=await Promise.all(suyas(i).map(carga)),n=base.length,k=Math.min(w,h),a=ACOMODOS[i%ACOMODOS.length],fs=base.map((_,j)=>base[(j+i)%n]);/* en cada propuesta la foto grande es otra */
   let [x0,y0,rw,rh]=p.rect,x1=x0+rw,y1=y0+rh;const mete=k*.055;/* entra un poco en el fondo de los textos para fundirse con él */
   if(p.lugar==='abajo')y0-=mete;else if(p.lugar==='arriba')y1+=mete;else if(p.lugar==='derecha')x0-=mete;else x1+=mete;
   const L=(i%2?-1:1)*(rw>=rh?.34:.2),M=i%2?-.07:.07,X=(x0+x1)/2,Y=(y0+y1)/2,E=1-M*L,libre={l:x0<=1,t:y0<=1,r:x1>=w-1,b:y1>=h-1};
   const punto=(u,v)=>({x:X+(u-X-(v-Y)*L)/E,y:Y+(v-Y-(u-X)*M)/E}),enY=(u,y)=>u+(Y-y)*L,enX=(v,x)=>v+(X-x)*M;
   const dentro=k*.065,fuera=k*.12,lejos=w+h,H=huecos(n,a,x1-x0,y1-y0).map((c,j)=>({c,j})).sort((p,q)=>p.c[4]-q.c[4]),list=[];
   /* las orillas de afuera entran lo que se inclinan, para no invadir textos ni datos */
   const giroX=Math.abs(L)*(y1-y0)/2,giroY=Math.abs(M)*(x1-x0)/2,U0=libre.l?x0:x0+giroX*.6,U1=libre.r?x1:x1-giroX*.6,V0=libre.t?y0:y0+giroY,V1=libre.b?y1:y1-giroY;
   for(const {c,j} of H){
    const e={l:c[0]<.001,t:c[1]<.001,r:c[2]>.999,b:c[3]>.999},u=q=>U0+(U1-U0)*q,v=q=>V0+(V1-V0)*q;
    /* línea donde empieza a verse (transparente) cada lado; null = llega al borde del lienzo */
    const l=e.l?(libre.l?null:u(0)):u(c[0])-dentro/2,t=e.t?(libre.t?null:v(0)):v(c[1])-dentro/2,r=e.r?(libre.r?null:u(1)):u(c[2])+dentro*1.3,b=e.b?(libre.b?null:v(1)):v(c[3])+dentro*1.3;
    const P=[];for(const uu of [l??x0-lejos,r??x1+lejos])for(const vv of [t??y0-lejos,b??y1+lejos])P.push(punto(uu,vv));
    const ax=lim(Math.min(...P.map(q=>q.x)),0,w),bx=lim(Math.max(...P.map(q=>q.x)),0,w),ay=lim(Math.min(...P.map(q=>q.y)),0,h),by=lim(Math.max(...P.map(q=>q.y)),0,h),bw=bx-ax,bh=by-ay;
    const pc=(q,o,d)=>((q-o)/d*100).toFixed(1),lineaV=(uu,f)=>uu==null?'':[pc(enY(uu,ay),ax,bw),pc(enY(uu,by),ax,bw),(f/bw*100).toFixed(1)].join(),lineaH=(vv,f)=>vv==null?'':[pc(enX(vv,ax),ay,bh),pc(enX(vv,bx),ay,bh),(f/bh*100).toFixed(1)].join();
    /* a la derecha y abajo termina donde la foto vecina ya la tapa por completo */
    const forma='funde:'+[lineaV(l,e.l?fuera:dentro),lineaH(t,e.t?fuera:dentro),lineaV(r,e.r?fuera:dentro*.7),lineaH(b,e.b?fuera:dentro*.7)].join(';');
    const img=await fabricImage(fs[j].u);fitCover(img,Math.max(4,bw),Math.max(4,bh));
    img.set({originX:'center',originY:'center',left:(ax+bx)/2,top:(ay+by)/2,name:'Foto '+(j+1)});Object.assign(img,{radius:0,shape:forma,borderP:0,borderW:0,dirty:true});list.push(img)}
   return list;
  }
  async function bake(url,i,p){const im=await loadImg(url),w=im.naturalWidth,h=im.naturalHeight,c=new fabric.StaticCanvas(null,{width:w,height:h,renderOnAddRemove:false,enableRetinaScaling:false});
   try{c.add(new fabric.Image(im,{left:0,top:0}),...await objetos(i,w,h,p));c.renderAll();return c.toDataURL({format:'png'})}finally{c.dispose()}}
  const add=async(i,p)=>{canvas.add(...await objetos(i,W,H,p));canvas.requestRenderAll()};
  const dice=lugar=>' Esta imagen es solo la parte de los textos de un collage: un fondo decorativo acorde al tema y composición dinámica, con energía y movimiento: nada de bloques rectos ni acomodo de plantilla. Lleva el título y todos los textos, grandes, completos, legibles y con margen de 7% en las cuatro orillas. Hacia la orilla '+({abajo:'inferior',arriba:'superior',izquierda:'izquierda',derecha:'derecha'})[lugar]+' el fondo se va fundiendo en un degradado suave y oscuro, sin raya ni corte, porque ahí continúan las fotos. Las fotos reales del cliente se colocan después, fuera de esta imagen: aunque la descripción o la dirección de arte las mencionen, no dibujes fotografías, marcos, recuadros vacíos, collages, comida ni personas.';
  return {plan,build,bake,add,dice,listo,varia:i=>VARIA[i%VARIA.length],cuantas:cada?1:files.length};
 }
 // Lista de «cómo usar tus fotos»: deja claro cuándo la IA vuelve a dibujar la foto y cuándo sale la real.
 function opciones(sel,n){const k=n>1?'varias':'una';if(sel.dataset.n===k)return;sel.dataset.n=k;const v=sel.value,g=(t,l)=>{const o=document.createElement('optgroup');o.label=t;o.append(...l.map(([a,b])=>new Option(b,a)));return o};
  sel.replaceChildren(g('La IA las redibuja: puede cambiar rostros',n>1?[['all','Todas las fotos en cada diseño'],['each','Una foto distinta en cada diseño']]:[['all','La IA integra mi foto a la escena']]),
   g('Foto real: rostros iguales',n>1?[['collage','Collage con todas las fotos, sin cambiarlas'],['cada','Una foto distinta en cada diseño, sin cambiarla']]:[['collage','Poner mi foto tal cual, sin cambiarla']]));
  sel.value=n<2?(v==='collage'||v==='cada'?'collage':'all'):v||'all'}
 const real=v=>v==='collage'||v==='cada';
 window.mrCollageFotos={crear,opciones,real};
})();
