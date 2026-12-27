// Espacio libre para dirección, teléfonos y horarios: la IA dibuja solo la parte de arriba y la app agrega abajo la franja vacía.
// Así el lugar no depende de que la IA obedezca: nunca lo ve ni lo puede llenar.
(()=>{
 const SIZES={s:.18,m:.26,l:.34};
 const make=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
 const lado=p=>p==='izquierda'||p==='derecha',BORDE={abajo:'inferior',arriba:'superior',izquierda:'del lado izquierdo',derecha:'del lado derecho'};
 // Medida del dibujo sin la franja, y cuánto le sobra junto a ella al motor que no acepta esa medida exacta.
 function plan(w,h,room,pos='abajo'){
  const side=lado(pos),aw=side?Math.round(w*(1-room)):w,ah=side?h:Math.round(h*(1-room)),model=settings.model;let ratio=aw/ah;
  if(useGemini())ratio=GEM_AR.find(a=>a[0]===gemAspect(aw,ah))[1];
  else if(!isG2(model)){const [a,b]=apiSize(model,aw,ah).split('x');ratio=a/b}
  const over=side?1-aw/(ah*ratio):1-ah/(aw/ratio);
  return {aw,ah,side,calm:Math.min(.4,Math.max(0,over)+.07),borde:BORDE[pos]};
 }
 async function build(url,w,h,room,pos='abajo'){
  const im=await loadImg(url),side=lado(pos),{aw,ah}=plan(w,h,room,pos),iw=im.naturalWidth,ih=im.naturalHeight,ends=pos==='abajo'||pos==='derecha';/* la franja queda al final del eje */
  const want=side?aw:ah,full=side?h*iw/ih:w*ih/iw,dl=full>want?Math.max(want,full*.94):Math.min(want,full*1.06);/* hasta 6% de ajuste no se nota; lo que sobre se corta junto a la franja, donde se pidió calma */
  const c=make(w,h),x=c.getContext('2d'),end=Math.min(want,dl),fade=(side?w:h)*.05,L=side?w:h;
  const box=(from,len)=>{const s=ends?from:L-from-len;return side?[s,0,len,h]:[0,s,w,len]};/* "from" se mide desde el lado del dibujo */
  // Relleno: la orilla del dibujo promediada en un solo tono y oscurecida, para que se lean letras blancas.
  const src=(side?iw:ih),strip=src*.12,at=Math.max(0,src*end/dl-strip),sp=ends?at:src-at-strip,mid=make(16,16);mid.getContext('2d').drawImage(im,side?sp:0,side?0:sp,side?strip:iw,side?ih:strip,0,0,16,16);
  const d=mid.getContext('2d').getImageData(0,0,16,16).data,sum=[0,0,0];for(let i=0;i<d.length;i++)if(i%4<3)sum[i%4]+=d[i]/256;
  const tone=k=>'rgb('+sum.map(v=>Math.round(v*k)).join(',')+')',g0=(ctx,a,b)=>{const p=v=>ends?v:L-v;return side?ctx.createLinearGradient(p(a),0,p(b),0):ctx.createLinearGradient(0,p(a),0,p(b))};
  const fill=g0(x,end-fade,L);fill.addColorStop(0,tone(.42));fill.addColorStop(1,tone(.2));x.fillStyle=fill;x.fillRect(...box(end-fade,L-end+fade));
  // El dibujo se desvanece sobre la franja, sin raya.
  const art=make(w,h),a=art.getContext('2d');a.imageSmoothingQuality='high';a.drawImage(im,...box(0,dl));
  const g=g0(a,end-fade,end);g.addColorStop(0,'#000');g.addColorStop(1,'rgba(0,0,0,0)');a.globalCompositeOperation='destination-in';a.fillStyle=g;a.fillRect(0,0,w,h);
  x.drawImage(art,0,0);return c.toDataURL('image/png');
 }
 // Mismo contrato que los datos puestos por la app, pero sin poner nada: queda listo para llenarlo a mano.
 const libre=(size,pos)=>{const p=(w,h)=>mrAcomodos.lugar(pos,w,h),room=async(w,h)=>lado(p(w,h))?.36:SIZES[size]||SIZES.m;return {hold:true,free:true,pos:p,room,bake:async u=>u,add:async()=>{mrAcomodos.marca(await room(W,H),p(W,H));if(window.mrFranja)mrFranja.crea()}}};
 window.mrEspacio={plan,build,libre};
})();
