// Espacio libre para dirección, teléfonos y horarios: la IA dibuja solo la parte de arriba y la app agrega abajo la franja vacía.
// Así el lugar no depende de que la IA obedezca: nunca lo ve ni lo puede llenar.
(()=>{
 const SIZES={s:.18,m:.26,l:.34};
 const make=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
 // Alto del dibujo y cuánto le sobra abajo al motor que no acepta esa medida exacta.
 function plan(w,h,room){
  const ah=Math.round(h*(1-room)),model=settings.model;let ratio=w/ah;
  if(useGemini())ratio=GEM_AR.find(a=>a[0]===gemAspect(w,ah))[1];
  else if(!isG2(model)){const [a,b]=apiSize(model,w,ah).split('x');ratio=a/b}
  return {ah,calm:Math.min(.4,Math.max(0,1-ah/(w/ratio))+.07)};
 }
 async function build(url,w,h,room){
  const im=await loadImg(url),ah=Math.round(h*(1-room)),iw=im.naturalWidth,ih=im.naturalHeight;
  const full=w*ih/iw,dh=full>ah?Math.max(ah,full*.94):Math.min(ah,full*1.06);/* hasta 6% de ajuste no se nota; lo que sobre se corta abajo, donde se pidió calma */
  const c=make(w,h),x=c.getContext('2d');x.imageSmoothingQuality='high';
  const end=Math.min(ah,dh),fade=h*.05;
  // Relleno: la orilla de abajo del dibujo, promediada en un solo tono y oscurecida para que se lean letras blancas.
  const strip=ih*.12,sy=Math.max(0,ih*end/dh-strip);
  const mid=make(16,4);mid.getContext('2d').drawImage(im,0,sy,iw,strip,0,0,16,4);const d=mid.getContext('2d').getImageData(0,0,16,4).data;const sum=[0,0,0];for(let i=0;i<d.length;i++)if(i%4<3)sum[i%4]+=d[i]/64;
  const tone=k=>'rgb('+sum.map(v=>Math.round(v*k)).join(',')+')',top=end-fade,fill=x.createLinearGradient(0,top,0,h);fill.addColorStop(0,tone(.42));fill.addColorStop(1,tone(.2));
  x.fillStyle=fill;x.fillRect(0,top,w,h-top);
  // El dibujo se desvanece sobre la franja, sin raya.
  const art=make(w,end),a=art.getContext('2d');a.imageSmoothingQuality='high';a.drawImage(im,0,0,w,dh);
  const g=a.createLinearGradient(0,end-fade,0,end);g.addColorStop(0,'#000');g.addColorStop(1,'rgba(0,0,0,0)');a.globalCompositeOperation='destination-in';a.fillStyle=g;a.fillRect(0,0,w,end);
  x.drawImage(art,0,0);return c.toDataURL('image/png');
 }
 // Mismo contrato que los datos puestos por la app, pero sin poner nada: queda listo para llenarlo a mano.
 const libre=size=>({hold:true,free:true,room:async()=>SIZES[size]||SIZES.m,bake:async u=>u,add:async()=>{}});
 window.mrEspacio={plan,build,libre};
})();
