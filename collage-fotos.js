// Collage con todas las fotos: la IA dibuja solo el título y el fondo, y la app acomoda las fotos reales, cada una en su espacio.
// Así salen todas y sin cambios: la IA nunca las ve ni decide cuáles usar.
(()=>{
 const ACOMODOS=['big','grid','mosaic'],lim=(v,a,b)=>Math.max(a,Math.min(b,v));
 // Dirección para cada propuesta; el acomodo de las fotos también cambia.
 const VARIA=['fondo de color liso con textura fina y título muy grande','fondo con degradado suave y luces desenfocadas del tema','fondo con pinceladas o papel con textura y adornos pequeños en las orillas'];
 /* logo: posición del logo o '' · extra(i): foto propia de esa propuesta, si la tiene */
 function crear({files,logo='',extra=()=>null}){
  const cargadas=new Map(),carga=f=>{if(!cargadas.has(f))cargadas.set(f,(async()=>{const u=await fileToDataURL(f,1800),im=await loadImg(u);return {u,ar:im.naturalWidth/im.naturalHeight}})());return cargadas.get(f)};
  const suyas=i=>{const e=extra(i);return e?[e,...files.filter(f=>f!==e)]:files};
  // Reparte el lienzo: textos, fotos y, si se pidió, la franja de datos. "letras" = cuántas letras lleva, para darles lugar.
  function plan(w,h,{room=0,pos='abajo',letras=0}={}){
   const lat=mrAcomodos.lado(pos),fw=lat?w*(1-room):w,fh=lat?h:h*(1-room),fx=pos==='izquierda'?w-fw:0,fy=pos==='arriba'?h-fh:0;
   const pila=fw/fh<=1.2,t=pila?lim(.3+letras/1600,.32,.6):lim(.4+letras/3000,.42,.54);
   const lugar=pila?(room&&!lat?pos:logo[0]==='b'?'arriba':'abajo'):logo[1]==='r'?'izquierda':'derecha';
   const largo=(pila?fh:fw)*(1-t),rect=pila?[fx,lugar==='abajo'?fy+fh-largo:fy,fw,largo]:[lugar==='derecha'?fx+fw-largo:fx,fy,largo,fh];
   const junto=!room||lugar===pos,W1=Math.round(junto?w:fw),H1=Math.round(junto?h:fh),r1=junto?1-(1-room)*t:1-t;
   return {...mrEspacio.plan(W1,H1,r1,lugar),rect,lugar,W1,H1,r1,junto,room,pos};
  }
  async function build(url,w,h,p){const u=await mrEspacio.build(url,p.W1,p.H1,p.r1,p.lugar);return p.junto?u:mrEspacio.build(u,w,h,p.room,p.pos)}
  async function objetos(i,w,h,p){
   const fs=await Promise.all(suyas(i).map(carga)),a=ACOMODOS[i%ACOMODOS.length],k=Math.min(w,h),m=k*.035,g=k*.014,[x,y,rw,rh]=p.rect;
   /* en cada propuesta la foto grande es otra */
   const orden=a==='big'?fs.map((_,j)=>fs[(j+i)%fs.length]):fs,poco=m*.4,aire={l:p.lugar==='derecha'?poco:m,r:p.lugar==='izquierda'?poco:m,t:p.lugar==='abajo'?poco:m,b:p.lugar==='arriba'?poco:m};
   const cel=colCells(a,orden.map(f=>f.ar),x+aire.l,y+aire.t,rw-aire.l-aire.r,rh-aire.t-aire.b,g),out=[];
   for(const [j,c] of cel.entries()){const img=await fabricImage(orden[j].u);fitCover(img,Math.max(4,c.w),Math.max(4,c.h));
    img.set({originX:'center',originY:'center',left:c.x+c.w/2,top:c.y+c.h/2,name:'Foto '+(j+1)});Object.assign(img,{radius:2.5,shape:'rect',borderP:1.6,borderC:'#ffffff',borderW:0,dirty:true});setShadow(img,true,'#000000',k*.014,k*.005);out.push(img)}
   return out;
  }
  async function bake(url,i,p){const im=await loadImg(url),w=im.naturalWidth,h=im.naturalHeight,c=new fabric.StaticCanvas(null,{width:w,height:h,renderOnAddRemove:false,enableRetinaScaling:false});
   try{c.add(new fabric.Image(im,{left:0,top:0}),...await objetos(i,w,h,p));c.renderAll();return c.toDataURL({format:'png'})}finally{c.dispose()}}
  const add=async(i,p)=>{canvas.add(...await objetos(i,W,H,p));canvas.requestRenderAll()};
  const dice=' Esta imagen es solo la parte de los textos de un collage: un fondo decorativo acorde al tema con el título y todos los textos, grandes, completos, legibles y con margen de 7% en las cuatro orillas. Las fotos reales del cliente se colocan después, fuera de esta imagen: aunque la descripción o la dirección de arte las mencionen, no dibujes fotografías, marcos, recuadros vacíos, collages, comida ni personas.';
  return {plan,build,bake,add,dice,varia:i=>VARIA[i%VARIA.length],cuantas:files.length};
 }
 window.mrCollageFotos={crear};
})();
