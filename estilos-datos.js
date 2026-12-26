/* =========================================================
   🎨 Estilos de los datos del negocio: fondo, orilla, marco, colores, letra e íconos.
   El acomodo (columnas, tarjetas…) lo dibuja acomodos.js; aquí está cómo se ve cada uno.
   '@acc' y '@main' son los colores del cliente; sin t o x se usan sus letras.
   ========================================================= */
window.mrEstilosDatos=(()=>{
 const G={marca:'Con tu marca',mexico:'Mexicanos',elegante:'Elegantes',moderno:'Modernos',fuerte:'Llamativos',papel:'Papel y madera'};
 const A='@acc',M='@main',W='#ffffff',K='#151515',V='#25d366';
 /* id, nombre, grupo, acomodo, aspecto, descripción para cuando los dibuja la IA */
 const L=[
  ['renglones','Alineado','marca','renglones',{},''],
  ['columnas','Columnas','marca','columnas',{},''],
  ['centrado','Centrado','marca','centrado',{},''],
  ['telefono','Teléfono grande','marca','telefono',{ic:V},''],
  ['tarjetas','Tarjetas','marca','tarjetas',{card:W,cink:'#1c1c1c',cacc:M,cic:'#14994a',filo:M},''],
  ['color','Franja de color','marca','color',{bg:['solido',M],acc:W,ic:W,pill:A,pink:K},''],
  ['elegante','Marco dorado','elegante','elegante',{acc:'#e6c477',fill:'#fbf3df',tf:'Cinzel',t:'Cinzel',tw:'700'},''],
  ['compacto','Compacto','marca','compacto',{},''],
  ['onda','Onda de color','marca','columnas',{bg:['onda',M,A],acc:A,ic:W,bd:'circ',bc:W,bi:M,in:.05},'franja del color de la marca con orilla superior ondulada y otra onda en color de acento'],
  ['diagonal','Corte diagonal','marca','telefono',{bg:['diagonal',M,A],acc:W,ic:V,in:.055},'franja del color de la marca con corte diagonal y una línea gruesa de acento'],
  ['barramarca','Barra de teléfonos','marca','barra',{pill:M,pink:W,ac2:A},'direcciones arriba y todos los teléfonos en una barra redondeada del color de la marca'],
  ['iconosmarca','Íconos grandes','marca','iconos',{bd:'circ',bc:A,bi:K},'tres bloques, cada uno con un ícono grande dentro de un círculo de color arriba'],

  ['papelpicado','Papel picado','mexico','centrado',{bg:['picado','#3a0d2e',['#e6007e','#ff9f1c','#00a99d','#ffd23f','#7b2cbf']],acc:'#ffd23f',ic:'#ff7ac0',t:'Lobster',low:1,nk:1.6,in:.085},'fondo morado oscuro con una tira de papel picado de colores en la orilla'],
  ['talavera','Talavera','mexico','columnas',{bg:['azulejo','#f7f3e8','#1b4fa0','#f2b134'],acc:'#1b4fa0',fill:'#1d2a44',ic:'#1b4fa0',t:'Yeseva One',x:'Lora',in:.06},'fondo crema con una cenefa de azulejo de talavera azul y amarillo'],
  ['sarape','Sarape','mexico','renglones',{bg:['franjas','#241018',['#d7263d','#f46036','#ffd23f','#2e9e6b','#1b7fbd','#c2185b']],acc:'#ffd23f',ic:'#f46036',t:'Rancho',nk:1.7,in:.055},'fondo oscuro con franjas finas de sarape de colores en la orilla'],
  ['loteria','Lotería','mexico','tarjetas',{bg:['solido','#0f6b63'],card:'#fdf1d3',cink:'#23201b',cacc:'#c1272d',cic:'#0f6b63',filo:null,cst:'#c1272d',r:.15,acc:'#fdf1d3',t:'Rye',nk:1.15},'tarjetas color crema con marco rojo fino, como cartas de lotería, sobre verde azulado'],
  ['toldo','Toldo de puesto','mexico','centrado',{bg:['toldo','#fff6e2','#cf1f26','#ffffff'],acc:'#b5141b',fill:'#2a1a12',ic:'#168a45',t:'Chewy',nk:1.55,in:.075},'fondo crema con un toldo de puesto a rayas rojas y blancas en la orilla'],
  ['rotulado','Rotulado a mano','mexico','telefono',{bg:['solido','#f5c518'],acc:'#c4161c',fill:'#1a1a1a',ic:'#0b7a3b',tf:'Lobster',x:'Baloo 2',ln:'#1a1a1a'},'barda amarilla pintada, teléfonos rojos en letra de rótulo'],
  ['cantina','Cantina','mexico','cabecera',{bg:['marco','#3b0f0a','#d9a441'],acc:'#f0c25b',fill:'#fbead0',ic:'#f0c25b',t:'Sancreek',nk:1.35,head:'Visítanos',pill:'#d9a441',pink:'#3b0f0a',in:.02,mx:.02},'letrero de cantina guinda con doble filete dorado y título en un listón'],
  ['nopal','Verde nopal','mexico','mitades',{bg:['onda','#1f5b34','#8cc63f'],acc:'#d8f07a',ic:'#d8f07a',t:'Galindo',in:.05},'fondo verde nopal con orilla ondulada verde claro'],
  ['bugambilia','Bugambilia','mexico','iconos',{bg:['festón','#b0126b','#ff8ac4'],acc:'#ffe066',bd:'circ',bc:'#ffe066',bi:'#b0126b',t:'Pacifico',low:1,x:'Nunito',in:.05},'fondo rosa mexicano con orilla de festón y círculos amarillos para los íconos'],

  ['lineafina','Línea fina','elegante','columnas',{bg:['filo','#111111','#c9a45c'],acc:'#c9a45c',fill:'#f2ede2',ic:'#c9a45c',t:'Marcellus',x:'Josefin Sans',in:.012},'negro liso con una línea dorada fina, letra romana delgada'],
  ['marfil','Marfil','elegante','centrado',{bg:['filo','#f6f0e4','#a98545'],acc:'#8a6a2f',fill:'#3a3128',ic:'#a98545',t:'Playfair Display',tw:'700',low:1,x:'Lora',nk:1.45,in:.012},'fondo marfil, letra serif café y detalles en oro viejo'],
  ['artdeco','Art déco','elegante','elegante',{bg:['deco','#0d1b1e','#d4af61'],acc:'#d4af61',fill:'#f3ead2',ic:'#d4af61',tf:'Limelight',t:'Limelight',x:'Josefin Sans',in:.03},'negro verdoso con marco y abanicos art déco dorados'],
  ['esmeralda','Esmeralda y oro','elegante','mitades',{bg:['brillo','#06382c','#0d5c47'],acc:'#ecc873',fill:'#f7f1de',ic:'#ecc873',t:'Cinzel',tw:'700',nk:1.15},'verde esmeralda profundo con letra romana dorada'],
  ['terciopelo','Vino y rosa','elegante','centrado',{bg:['brillo','#3d0a1e','#6e1a37'],acc:'#f3c0b4',fill:'#fff3ee',ic:'#f3c0b4',t:'Great Vibes',low:1,nk:2,x:'Josefin Sans'},'vino terciopelo con caligrafía rosa pálido'],
  ['marmol','Mármol','elegante','tarjetas',{bg:['marmol','#efece8','#b9b2aa'],card:W,cink:'#2b2b2b',cacc:'#8c6d3b',cic:'#8c6d3b',cst:'#d6c194',filo:null,r:.1,fill:'#4a3d2a',acc:'#4a3d2a',t:'Forum',nk:1.45,x:'Montserrat'},'tarjetas blancas con filo dorado sobre mármol claro'],
  ['noche','Azul noche','elegante','telefono',{bg:['brillo','#071430','#12305f'],acc:'#f2d48a',fill:'#eaf0fb',ic:'#f2d48a',tf:'Bodoni Moda',tfw:'700',t:'Bodoni Moda',x:'Raleway'},'azul noche con teléfonos grandes en serif dorada'],
  ['boutique','Boutique','elegante','iconos',{bg:['solido','#e9d8cd'],acc:'#6b3f3a',fill:'#4b2e2b',bd:'aro',bc:'#6b3f3a',bi:'#6b3f3a',t:'Tenor Sans',x:'Josefin Sans',nk:1.15},'fondo rosa arena con íconos dentro de aros finos'],

  ['blanco','Blanco limpio','moderno','columnas',{bg:['filo','#ffffff','@main'],acc:'@main',fill:'#222222',ic:'@main',t:'Outfit',tw:'700',x:'Outfit',nk:1.15,in:.012},'blanco liso, letra moderna oscura y una línea del color de la marca'],
  ['cristal','Cristal','moderno','columnas',{pn:['rgba(255,255,255,.14)','rgba(255,255,255,.45)'],in:.02,mx:.02,acc:'#ffffff',ic:'#ffffff',t:'Sora',tw:'700',x:'Sora',nk:1.05,r:1},'panel de vidrio translúcido con esquinas redondeadas'],
  ['burbujas','Botones','moderno','pildoras',{pill:V,pink:'#06371a',t:'Rubik',tw:'700',acc:W,x:'Rubik',nk:1.2},'cada teléfono dentro de un botón verde redondeado, con la dirección debajo'],
  ['degradado','Degradado','moderno','iconos',{bg:['grad','#5b2bd9','#ff4f8b'],acc:W,bd:'circ',bc:'rgba(255,255,255,.22)',bi:W,t:'Urbanist',tw:'700',x:'Urbanist'},'degradado de morado a rosa con íconos en círculos translúcidos'],
  ['minimal','Mínimo negro','moderno','mitades',{bg:['solido','#0c0c0d'],acc:'#ffffff',fill:'#c9c9ce',ic:'#ffffff',tel:'#ffffff',t:'Manrope',tw:'700',x:'Manrope',nk:1.1,ln:'#ffffff'},'negro liso, letra blanca moderna, sin adornos'],
  ['turquesa','Turquesa curvo','moderno','columnas',{bg:['curva','#0b7285','#66d9e8'],acc:'#c5f6fa',ic:'#c5f6fa',t:'Fredoka',tw:'700',x:'Nunito',low:1,nk:1.35,in:.06},'turquesa con una sola curva amplia en la orilla'],
  ['tarjetaoscura','Tarjetas oscuras','moderno','tarjetas',{bg:['solido','#e9ecef'],card:'#16181d',cink:'#f1f3f5',cacc:'#ffc93c',cic:'#ffc93c',filo:null,r:1,fill:K,acc:K,t:'Lexend',tw:'700',x:'Lexend',nk:1.05},'tarjetas negras redondeadas sobre gris claro, con detalles amarillos'],
  ['puntos','Medios tonos','moderno','telefono',{bg:['puntos','#ff5a1f','#ffd0b8'],acc:W,fill:'#fff4ee',ic:W,tf:'League Spartan',tfw:'700',t:'League Spartan',x:'Figtree',in:.05},'naranja con trama de puntos que se desvanece en la orilla'],

  ['neon','Neón','fuerte','centrado',{bg:['neon','#0b0714','#ff2e93'],acc:'#4dfff3',ic:'#ff6db3',t:'Pacifico',low:1,nk:1.5,x:'Quicksand',in:.025,mx:.02},'fondo oscuro con marco de tubo de neón rosa y nombres en cian'],
  ['precaucion','Cinta amarilla','fuerte','barra',{bg:['cinta','#141414','#ffcc00'],acc:'#ffcc00',pill:'#ffcc00',pink:'#141414',ic:'#ffcc00',t:'Black Ops One',nk:1.1,in:.05},'negro con cinta de rayas diagonales amarillas en la orilla'],
  ['comic','Cómic','fuerte','telefono',{bg:['zigzag','#ffe100','#e4002b'],acc:'#e4002b',fill:'#111111',ic:'#111111',tf:'Bangers',t:'Bangers',x:'Baloo 2',ln:'#111111',in:.055},'amarillo con orilla en picos rojos y teléfonos de cómic'],
  ['fuego','Fuego','fuerte','telefono',{bg:['llamas','#1c0500','#ff6a00','#ffc400'],acc:'#ffc400',ic:'#ff8a1f',tf:'Anton',t:'Anton',in:.075},'negro con orilla de llamas naranjas y amarillas'],
  ['brochazo','Brochazo','fuerte','columnas',{bg:['brocha','#c8102e'],acc:'#ffe45c',ic:W,t:'Knewave',low:1,nk:1.45,in:.045},'gran brochazo de pintura roja como fondo'],
  ['ofertas','Volante de ofertas','fuerte','cabecera',{bg:['solido','#ffd400'],acc:'#d6001c',fill:'#141414',ic:'#d6001c',t:'Alfa Slab One',nk:1.1,head:'¡Te esperamos!',pill:'#d6001c',pink:W,ln:'#141414'},'amarillo intenso, título en listón rojo y letra pesada'],
  ['deportivo','Deportivo','fuerte','mitades',{bg:['velocidad','#0a1f44','#e4002b'],acc:'#ffffff',fill:'#dfe8f7',ic:'#ff4d5e',t:'Racing Sans One',nk:1.4,x:'Barlow',in:.045},'azul marino con franjas rojas inclinadas de velocidad'],
  ['retro','Retro 70','fuerte','iconos',{bg:['arcos','#4a2411','#e76f2c','#f3b340','#f7e3b5'],acc:'#f7e3b5',bd:'circ',bc:'#f3b340',bi:'#4a2411',t:'Shrikhand',low:1,x:'Jost',in:.07},'café con tres ondas gruesas naranja, mostaza y crema, estilo setentero'],

  ['pizarron','Pizarrón','papel','columnas',{bg:['pizarra','#22332c','#8a5a2f'],acc:'#ffe08a',fill:'#f1f1ea',ic:'#ffe08a',t:'Amatic SC',tw:'700',nk:1.9,x:'Patrick Hand',in:.03,mx:.025},'pizarrón verde con marco de madera y letra de gis'],
  ['madera','Tablas de madera','papel','renglones',{bg:['tablas','#5a3519','#3b2110'],acc:'#ffd58a',fill:'#fff3df',ic:'#ffd58a',t:'Rye',nk:1.1,ln:'#ffd58a',in:.015},'tablas de madera oscura con letra del oeste'],
  ['papelroto','Papel roto','papel','centrado',{bg:['roto','#f3e7cf','#cdb68d'],acc:'#7a1f12',fill:'#33261a',ic:'#7a1f12',t:'Special Elite',x:'Special Elite',nk:1.25,in:.045},'papel viejo con orilla rasgada y letra de máquina de escribir'],
  ['boleto','Boleto','papel','mitades',{bg:['boleto','#fff4d9','#b3261e'],acc:'#b3261e',fill:'#33241a',ic:'#b3261e',t:'Bevan',nk:1.05,ln:'#b3261e',in:.022,mx:.035},'boleto de feria color crema con muescas y línea punteada'],
  ['libreta','Libreta','papel','renglones',{bg:['libreta','#fffdf5','#9cc3e6','#e58a8a'],acc:'#1f4e9e',fill:'#2a2f3a',ic:'#d6453d',t:'Permanent Marker',low:1,x:'Kalam',nk:1.25,ln:'#9cc3e6',in:.02},'hoja de libreta rayada escrita con plumón'],
  ['kraft','Papel kraft','papel','iconos',{bg:['kraft','#c39a6b','#8d6239'],acc:'#2b1a0e',fill:'#2b1a0e',bd:'circ',bc:'#2b1a0e',bi:'#e9cfa9',t:'Boogaloo',nk:1.5,x:'Nunito',in:.012},'papel kraft con tinta café y costura punteada'],
  ['mantel','Mantel de cuadros','papel','pildoras',{bg:['cuadros','#fffaf0','#d62828'],acc:'#b01c1c',fill:'#2c1c16',pill:'#d62828',pink:W,t:'Oleo Script',tw:'700',low:1,nk:1.6,x:'Nunito',in:.065},'crema con cenefa de mantel a cuadros rojos y blancos']
 ];
 /* cómo es cada orilla: número fijo de repeticiones según el largo para que se vea igual en cualquier tamaño */
 const azar=s=>()=>(s=s*16807%2147483647)/2147483647;
 function fondo(S,z,pos,k,w,h){
  const [zx,zy,zw,zh]=z,side=pos==='izquierda'||pos==='derecha',Lg=side?zh:zw,D=side?zw:zh,out=[],[tipo,c,c2,c3,c4]=S.bg||[],r=azar(77);
  /* u corre a lo largo de la orilla; v va del dibujo hacia afuera */
  const p=(u,v)=>pos==='abajo'?[zx+u,zy+v]:pos==='arriba'?[zx+u,zy+zh-v]:pos==='derecha'?[zx+v,zy+u]:[zx+zw-v,zy+u];
  const put=(o,name)=>{o.set({name:name||'Fondo de datos',mrPart:'dato'});out.push(o);return o};
  const poly=(pts,fill,o={},open)=>put(new fabric.Path(pts.map(([u,v],i)=>(i?'L ':'M ')+p(u,v).map(n=>n.toFixed(1)).join(' ')).join(' ')+(open?'':' Z'),{fill,strokeWidth:0,...o}));
  const box=(u,v,du,dv,fill,o={})=>{const a=p(u,v),b=p(u+du,v+dv);return put(new fabric.Rect({left:Math.min(a[0],b[0]),top:Math.min(a[1],b[1]),width:Math.abs(b[0]-a[0]),height:Math.abs(b[1]-a[1]),fill,strokeWidth:0,...o}))};
  const base=(fill,v=0)=>box(0,v,Lg,D-v,fill);
  const orilla=(fn,fill,n=90)=>poly([[0,D],...Array.from({length:n+1},(_,i)=>[Lg*i/n,fn(i/n,i)]),[Lg,D]],fill);
  const dot=(u,v,rad,fill,o={})=>{const [x,y]=p(u,v);return put(new fabric.Circle({left:x-rad,top:y-rad,radius:rad,fill,strokeWidth:0,...o}))};
  const veces=t=>Math.max(4,Math.round(Lg/(k*t)));
  const grad=(a,b,dir)=>new fabric.Gradient({type:'linear',gradientUnits:'percentage',coords:dir?{x1:0,y1:0,x2:1,y2:0}:{x1:0,y1:0,x2:0,y2:1},colorStops:[{offset:0,color:a},{offset:1,color:b}]});
  const m=k*.018,marco=(d,s,col,o={})=>box(d,d,Lg-2*d,D-2*d,'rgba(0,0,0,0)',{stroke:col,strokeWidth:s,...o});
  const F={
   solido(){base(c)},
   grad(){base(grad(c,c2,!side))},
   brillo(){base(c);const R=Math.max(Lg,D)*.6;base(new fabric.Gradient({type:'radial',gradientUnits:'pixels',coords:{x1:zw/2,y1:zh/2,r1:0,x2:zw/2,y2:zh/2,r2:R},colorStops:[{offset:0,color:c2},{offset:1,color:c}]}))},
   filo(){base(c);box(0,0,Lg,k*.006,c2)},
   onda(){orilla(t=>k*(.018-.02*Math.sin(t*Math.PI*2+.9)),c2);orilla(t=>k*(.036-.02*Math.sin(t*Math.PI*2)),c)},
   curva(){orilla(t=>k*(.052-.075*Math.sin(t*Math.PI)),c2);orilla(t=>k*(.066-.068*Math.sin(t*Math.PI)),c)},
   diagonal(){orilla(t=>k*(.045-.065*t),c2,1);orilla(t=>k*(.06-.065*t),c,1)},
   'festón'(){const n=veces(.075),q=Lg/n;base(c2,k*.018);for(let i=0;i<n;i++)dot(q*(i+.5),k*.018,q*.5,c2);base(c,k*.04);for(let i=0;i<n;i++)dot(q*(i+.5),k*.04,q*.4,c)},
   zigzag(){const n=veces(.07);const z=(a,b)=>(_,i)=>k*(i%2?a:b);orilla(z(-.022,.03),c2,n*2);orilla(z(.004,.048),c,n*2)},
   picado(){base(c);const n=veces(.13),q=Lg/n,H=k*.07;for(let i=0;i<n;i++){const u=q*i+q*.04,d=q*.92,col=c2[i%c2.length],e=8;poly([[u,0],[u+d,0],...Array.from({length:e*2+1},(_,j)=>[u+d*(1-j/(e*2)),H+(j%2?H*.17:0)])],col);dot(u+d/2,H*.45,H*.17,c);for(const s of [.2,.8])dot(u+d*s,H*.45,H*.09,c);for(const s of [.32,.5,.68])dot(u+d*s,H*.8,H*.06,c)}box(0,-k*.003,Lg,k*.006,'#ffffff')},
   azulejo(){base(c);const n=veces(.055),q=Lg/n;box(0,0,Lg,q,c2);for(let i=0;i<n;i++){const u=q*(i+.5),v=q/2;poly([[u-q*.42,v],[u,v-q*.42],[u+q*.42,v],[u,v+q*.42]],c);dot(u,v,q*.17,c3);dot(u,v,q*.07,c2)}box(0,q+k*.004,Lg,k*.004,c3)},
   franjas(){base(c);const a=[1,.5,1.3,.4,1,.6,1.2,.5],t=a.reduce((x,y)=>x+y),H=k*.045;let v=0;a.forEach((x,i)=>{box(0,v,Lg,H*x/t+.5,c2[i%c2.length]);v+=H*x/t});for(let i=0,n=veces(.012);i<n;i++)box(Lg*(i+.3)/n,v,Math.max(1,k*.002),k*.011,c2[i%c2.length])},
   toldo(){base(c);const n=veces(.075),q=Lg/n;for(let i=0;i<n;i++){const col=i%2?c3:c2;dot(q*(i+.5),k*.036,q/2,col);box(q*i,-k*.004,q+.5,k*.04,col)}box(0,-k*.012,Lg,k*.012,c2)},
   marco(){base(c);marco(m*.7,k*.006,c2);marco(m*1.35,k*.002,c2)},
   deco(){base(c);marco(0,0,c2);const n=veces(.09),q=Lg/n;for(let i=0;i<n;i++)for(const s of [.48,.33,.18]){const pts=Array.from({length:13},(_,j)=>[q*(i+.5)-Math.cos(Math.PI*j/12)*q*s,Math.sin(Math.PI*j/12)*q*s]);poly(pts,'rgba(0,0,0,0)',{stroke:c2,strokeWidth:k*.0022},1)}box(0,-k*.002,Lg,k*.004,c2)},
   marmol(){base(c);for(let i=0;i<7;i++){let u=Lg*(i/6)-Lg*.08,v=0;const pts=[];for(let j=0;j<=9;j++){pts.push([Math.max(0,Math.min(Lg,u)),D*j/9]);u+=Lg*(.028*r()-.004)*(j%3?1:2)}poly(pts,'rgba(0,0,0,0)',{stroke:c2,strokeWidth:k*(.001+.002*r()),opacity:.35},1)}},
   puntos(){orilla(()=>0,c,1);const n=veces(.022),q=Lg/n;for(let f=0;f<4;f++)for(let i=0;i<n;i++)dot(q*(i+(f%2?.5:0)+.25),q*(.55+f*.8),q*(.38-f*.085),c2,{opacity:.75})},
   neon(){base(c);const R=k*.03;for(const [s,o] of [[.02,.12],[.012,.25],[.006,1]])marco(m*1.1,k*s,c2,{opacity:o,rx:R,ry:R});marco(m*1.1,k*.002,'#ffe3f1',{rx:R,ry:R})},
   cinta(){base(c);const n=veces(.05),q=Lg/n,H=k*.036;box(0,0,Lg,H,c2);for(let i=0;i<n;i++)poly([[q*i,H],[q*(i+.5),H],[Math.min(Lg,q*(i+.95)),0],[q*(i+.45),0]],c)},
   llamas(){const l=(a,b,s)=>t=>k*(a-b*Math.pow(Math.abs(Math.sin(t*Lg/k*9+s)),.7)*(.55+.45*Math.sin(t*Lg/k*23+s*2)));orilla(l(.035,.055,0),c2,150);orilla(l(.05,.04,1),c3,150);orilla(l(.07,.028,2),c,150)},
   brocha(){orilla(t=>k*(.012+.016*Math.sin(t*5)+.012*r()),c,70);for(let i=0;i<9;i++)box(Lg*(.02+.8*r()),k*(.05+.0*i)+D*.9*r(),Lg*.16,k*.0025,'#ffffff',{opacity:.1})},
   velocidad(){base(c);const H=k*.03;for(let i=0;i<9;i++){const u=Lg*(.36+.075*i);poly([[u,H],[Math.min(Lg,u+Lg*.045),H],[Math.min(Lg,u+Lg*.075),0],[Math.min(Lg,u+Lg*.03),0]],c2,{opacity:.3+.077*i})}box(0,H*.4,Lg*.36,H*.2,c2)},
   arcos(){const g=q=>t=>k*(q-.022*Math.sin(t*Math.PI*3));orilla(g(.0),c4);orilla(g(.02),c3);orilla(g(.04),c2);orilla(g(.06),c)},
   pizarra(){base(c2);box(m,m,Lg-2*m,D-2*m,c,{rx:k*.006,ry:k*.006});marco(m,k*.003,'rgba(0,0,0,.45)');for(let i=0;i<5;i++)box(m+(Lg-3*m)*r()*.7,m*2+(D-4*m)*r(),Lg*.25,k*.012,'#ffffff',{opacity:.035})},
   tablas(){const n=side?Math.max(6,Math.round(D/(k*.07))):Math.max(3,Math.round(D/(k*.085))),q=D/n;for(let i=0;i<n;i++){box(0,q*i,Lg,q+.5,i%2?c:'#64401f');box(0,q*i,Lg,k*.003,c2);for(let j=0;j<3;j++)box(Lg*r()*.7,q*(i+.2+.6*r()),Lg*(.12+.2*r()),k*.0018,c2,{opacity:.4});for(const u of [k*.014,Lg-k*.014])dot(u,q*(i+.5),k*.0035,c2)}},
   roto(){const e=Array.from({length:81},()=>r()),fn=a=>(t,i)=>k*(a+.016*e[i]+.012*Math.sin(t*9));orilla(fn(.0),c2,80);orilla(fn(.01),c,80)},
   boleto(){const R=k*.03;box(m,m,Lg-2*m,D-2*m,c,{rx:k*.012,ry:k*.012});marco(m*1.7,k*.002,c2,{strokeDashArray:[k*.008,k*.006]});base('rgba(0,0,0,0)');for(const u of [m,Lg-m])dot(u,D/2,R*.62,S.hoyo||'#1a120d')},
   libreta(){base(c);const q=k*.034;for(let v=q*1.4;v<D;v+=q)box(0,v,Lg,k*.0016,c2,{opacity:.55});if(!side)box(k*.03,0,k*.002,D,c3);for(let i=0,n=veces(.05);i<n;i++)dot(Lg*(i+.5)/n,k*.013,k*.0065,'#2a211b')},
   kraft(){base(c);for(let i=0;i<60;i++)box(Lg*r()*.97,D*r()*.98,k*(.004+.012*r()),k*.0014,c2,{opacity:.35});box(k*.012,k*.012,Lg-k*.024,D-k*.024,'rgba(0,0,0,0)',{stroke:c2,strokeWidth:k*.003,strokeDashArray:[k*.012,k*.008]})},
   cuadros(){base(c);const n=veces(.028),q=Lg/n;for(let f=0;f<2;f++)for(let i=0;i<n;i++)box(q*i,q*f,q+.4,q+.4,(i+f)%2?'#ffffff':c2);box(0,q*2,Lg,k*.003,c2)}
  };
  if(F[tipo])F[tipo]();
  if(S.pn)box(k*.022,k*.018,Lg-k*.044,D-k*.036,S.pn[0],{stroke:S.pn[1],strokeWidth:k*.002,rx:k*.026,ry:k*.026,name:'Panel de datos'});
  return out;
 }
 const by=id=>L.find(x=>x[0]===id)||L[0];
 return {G,L,by,fondo};
})();
