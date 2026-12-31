/* =========================================================
   🔤 Letras que dibuja la IA: estilos de título con muestra.
   La muestra es una guía dibujada en el teléfono; la IA hace su propia versión dentro de la imagen.
   ========================================================= */
(()=>{
 /* id, nombre, letra de la muestra, dibujo, descripción para la IA */
 const L=[
  ['oro3d','Oro 3D','Lobster',{fill:['#fff6b8','#f6c02e','#a8650a'],depth:'#4b1c04',edge:'#fff3c4'},'cursiva gruesa y fluida en 3D, cara de oro pulido con bisel brillante, extrusión profunda café oscuro, filo claro y destellos'],
  ['blancooro','Blanco + oro 3D','Anton',{fill:['#ffffff','#e4e4e4'],fill2:['#fff3a8','#f5b81f','#b06c08'],font2:'Lobster',depth:'#3a1606'},'combinación 3D: las primeras palabras en sans condensada gruesa inclinada de color blanco, y la palabra clave mucho más grande en cursiva gruesa dorada con bisel y brillo; misma extrusión oscura en ambas'],
  ['rojo3d','Rojo explosivo','Bangers',{fill:['#ff6a3d','#e3101b','#a00010'],depth:'#3d0004',edge:'#ffffff'},'tipo cómic gruesa e inclinada en 3D, roja con degradado, contorno blanco grueso, extrusión oscura y energía de promoción'],
  ['cromo','Cromo','Russo One',{fill:['#ffffff','#9fb0c0','#3f4c58','#eef4f8'],depth:'#10161c'},'sans ancha deportiva en metal cromado, reflejos horizontales de cielo y horizonte, bisel nítido y extrusión oscura'],
  ['neon','Neón','Pacifico',{fill:['#ffffff'],glow:'#ff2e88'},'tubo de neón encendido en cursiva de trazo continuo, centro blanco, resplandor de color y reflejo sobre la pared; legible y sin tubos sueltos'],
  ['cartel','Cartel fuerte','Anton',{fill:['#ffd21f'],shadow:'#111111',upper:1},'sans condensada altísima y muy gruesa en MAYÚSCULAS, plana, color sólido de alto contraste, sin 3D ni brillos; una palabra clave en otro color'],
  ['bloques','Letra en bloques','Archivo Black',{fill:['#ffffff'],box:'#d4141f',upper:1},'sans muy pesada en MAYÚSCULAS, plana y blanca, cada renglón dentro de su propio bloque rectangular de color sólido, ligeramente escalonados'],
  ['elegante','Elegante dorada','Playfair Display',{fill:['#fbe9b0','#d9a842','#f7e2a0']},'serif clásica de alto contraste, trazos finos, dorado satinado mate, mucho aire alrededor; sin 3D, sin contornos'],
  ['firma','Caligrafía','Pacifico',{fill:['#fff4e2']},'caligrafía a pincel suave y ligada, color crema, plana, con un trazo fino de adorno debajo; sin 3D'],
  ['rotulo','Rótulo mexicano','Lobster',{fill:['#fff3cf'],depth:'#c4161c',flat:1},'rótulo mexicano pintado a mano con pincel, letra cursiva gruesa marfil, sombra desplazada roja en bloque plano y filetes decorativos; textura de pintura, sin brillo metálico'],
  ['gis','Gis en pizarra','Bangers',{fill:['#f4f4ee'],chalk:1},'lettering de gis blanco dibujado a mano sobre pizarrón, trazo irregular con grano, alguna palabra rellena con rayado y adornos de gis; sin 3D'],
  ['queso','Derretida','Lobster',{fill:['#fff2a0','#ffc21a','#f08a00'],depth:'#8a3b00',drip:1},'cursiva gruesa con volumen, como queso fundido brillante, con pocos goteos cortos en la parte baja que no tapan otras letras']
 ];
 const font=f=>(['Poppins','Playfair Display'].includes(f)?'700':'400')+' 40px "'+f+'"';
 const by=id=>L.find(x=>x[0]===id);
 function muestra(x,words){
  const [,,f,o]=x,c=document.createElement('canvas');c.width=300;c.height=190;const g=c.getContext('2d'),W0=c.width,H0=c.height;
  const bg=g.createRadialGradient(W0/2,H0/2,10,W0/2,H0/2,190);const dark=o.chalk?['#33433c','#1c2622']:o.glow?['#2a1030','#0c0612']:o.shadow?['#c0261d','#7e0f0c']:['#5a3a26','#1d110b'];bg.addColorStop(0,dark[0]);bg.addColorStop(1,dark[1]);g.fillStyle=bg;g.fillRect(0,0,W0,H0);
  const t=words.map(w=>o.upper?w.toLocaleUpperCase('es'):w);g.textAlign='center';g.textBaseline='alphabetic';g.lineJoin='round';
  t.forEach((w,i)=>{
   const key=i===t.length-1,ff=key&&o.font2||f,fill=key&&o.fill2||o.fill,maxW=W0*.84,maxH=(t.length>1?(key?.42:.3):.5)*H0;let z=maxH*1.1;
   const set=()=>{g.font=font(ff).replace('40px',z+'px')};set();const mw=g.measureText(w).width;if(mw>maxW){z*=maxW/mw;set()}
   const X=W0/2,Y=t.length>1?(key?H0*.84:H0*.42):H0*.5+z*.34,m=g.measureText(w),grad=g.createLinearGradient(0,Y-m.actualBoundingBoxAscent,0,Y+m.actualBoundingBoxDescent*.6);fill.forEach((k,j)=>grad.addColorStop(fill.length>1?j/(fill.length-1):0,k));
   if(o.box){g.fillStyle=key?'#111111':o.box;g.fillRect(X-m.width/2-12,Y-m.actualBoundingBoxAscent-9,m.width+24,m.actualBoundingBoxAscent+18)}
   if(o.shadow){g.fillStyle=o.shadow;g.fillText(w,X+4,Y+4)}
   if(o.depth){const n=Math.max(4,z*(o.flat?.07:.11));g.strokeStyle=g.fillStyle=o.depth;g.lineWidth=z*.05;for(let d=n;d>0;d--){g.fillText(w,X+d*.55,Y+d);if(!o.flat)g.strokeText(w,X+d*.55,Y+d)}}
   if(o.edge){g.strokeStyle=o.edge;g.lineWidth=z*.05;g.strokeText(w,X,Y)}
   if(o.glow){g.save();g.shadowColor=o.glow;g.strokeStyle=o.glow;g.lineWidth=z*.06;for(const b of [26,14,6]){g.shadowBlur=b;g.strokeText(w,X,Y)}g.restore()}
   if(o.drip){g.fillStyle=fill[1];for(const q of [-.3,-.08,.2,.33]){const h=z*(.12+.1*Math.abs(Math.sin(q*9)));g.beginPath();g.roundRect(X+m.width*q,Y-z*.05,z*.07,h+z*.05,z*.035);g.fill()}}
   g.fillStyle=grad;g.fillText(w,X,Y);
   if(o.chalk){g.save();g.globalCompositeOperation='source-atop';g.fillStyle=dark[0];let s=7+i;const r=()=>(s=s*16807%2147483647)/2147483647;for(let k=0;k<900;k++)g.fillRect(X-m.width/2+r()*m.width,Y-m.actualBoundingBoxAscent+r()*(m.actualBoundingBoxAscent+8),1.4,1.4);g.restore()}
  });return c.toDataURL('image/jpeg',.88)}
 // Letra propia: una imagen con letras que le gustaron a la persona.
 const mia=id=>String(id||'').startsWith('mio-')?mrMios.letras().find(x=>x.id===id)||null:null;
 function foto(id){const x=mia(id);if(!x)return null;const b=dataURLtoBlob(x.imgs[0]);return new File([b],'letra.'+(b.type.split('/')[1]||'png'),{type:b.type})}
 // Galería: "Automática", "Una distinta en cada propuesta" y los estilos, con el título real si es corto.
 async function fila(wrap,cur,title,pick){const t=wrap.mrTurno=(wrap.mrTurno||0)+1,w=String(title||'').replace(/[«»"“”]/g,'').trim().split(/\s+/).filter(Boolean),words=w.length&&w.length<6&&w.join('').length<26?(w.length>1?[w.slice(0,-1).join(' '),w.at(-1)]:w):['Este sabor','enamora'];
  await Promise.all([...new Set(L.flatMap(x=>[x[2],x[3].font2]).filter(Boolean))].map(f=>document.fonts.load(font(f),'Añ¡').catch(()=>{})));if(t!==wrap.mrTurno)return;
  const mias=mrMios.letras(),key=words.join('|')+'\n'+mias.map(x=>x.id+x.name).join('\n');if(String(cur).startsWith('mio-')&&!mia(cur))cur='';if(wrap.dataset.w!==key){wrap.dataset.w=key;wrap.replaceChildren(...[['','Automática','✨'],['mix','Una distinta en cada una','🎲'],...mias.map(x=>[x.id,x.name,null,x.imgs[0]]),...L].map(x=>{const b=document.createElement('button'),n=document.createElement('small');b.type='button';b.dataset.k=x[0];n.textContent=x[1];if(x.length===3){const s=document.createElement('span');s.textContent=x[2];b.append(s,n)}else{const im=new Image();im.alt='';im.src=x[2]===null?x[3]:muestra(x,words);b.append(im,n)}return b}));wrap.firstChild.after(mrMios.mas('Subir una letra que me guste',()=>mrMios.sube(true,id=>{pick(id);fila(wrap,id,title,pick)})))}
  wrap.classList.add('mrFila');wrap.mrRepinta=()=>fila(wrap,cur,title,pick);mrMios.barra(wrap,cur);
  for(const b of wrap.querySelectorAll('[data-k]')){b.setAttribute('aria-pressed',String(b.dataset.k===cur));b.onclick=()=>{cur=b.dataset.k;for(const y of wrap.children)y.setAttribute('aria-pressed',String(y===b));pick(cur);mrMios.barra(wrap,cur)}}}
 // Lo que recibe la IA en cada propuesta. null = que decida ella, como siempre.
 function pide(id,datos){const propia=mia(id);if(!id||id!=='mix'&&!by(id)&&!propia)return null;const from=id==='mix'?Math.floor(Math.random()*L.length):0;
  return i=>{const x=id==='mix'?L[(from+i*5)%L.length]:propia?[0,0,0,0,'igual a las letras de la imagen marcada como «tipografía, solo forma de letras»: misma forma, grosor, inclinación, volumen, colores, contorno y efecto. De esa imagen toma SOLO la letra; no copies sus palabras, su fondo, sus fotos ni su logotipo']:by(id);return '\nLETRAS DEL TÍTULO (obligatorio, manda sobre cualquier otra indicación de tipografía, incluso la de una referencia de estilo): dibuja el título como lettering integrado a la escena, '+x[4]+'. Acomódalo en 2 o 3 renglones con jerarquía: la palabra más importante mucho más grande. Todas las letras completas y legibles, con acentos y signos correctos. '+(datos?'Los DATOS DE CONTACTO llevan el mismo estilo de letra y colores que el título: nombres de sucursal y teléfonos con el mismo efecto, más pequeños y con el relieve más fino para que cada dígito se distinga; dirección y horario con los mismos colores pero en letra sencilla, sin efecto, muy legible y del mismo tamaño entre sí. Cualquier otro texto va':'Los demás textos van')+' en una letra plana, limpia y pequeña que combine'+(datos?'.':'; no uses este efecto en ellos.')}}
 window.mrLetras={lista:L.map(x=>x[0]),foto,fila,pide,muestra:id=>muestra(by(id),['Este sabor','enamora'])};
})();
