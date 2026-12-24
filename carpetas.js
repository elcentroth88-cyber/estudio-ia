// Plantillas en carpetas, una por cliente. Adentro: las que guardó la persona y un juego armado con su logo, colores, letra y datos.
(()=>{
 const get=id=>document.getElementById(id),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;if(t==='button')e.type='button';return e};
 const key=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();

 /* ---------- colores de la marca ---------- */
 const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),hex=a=>'#'+a.map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join('');
 const mix=(a,b,k)=>{const x=rgb(a),y=rgb(b);return hex(x.map((v,i)=>v+(y[i]-v)*k))},lum=h=>{const c=rgb(h).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});return .2126*c[0]+.7152*c[1]+.0722*c[2]};
 const sat=h=>{const c=rgb(h);return (Math.max(...c)-Math.min(...c))/255},gap=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
 function palette(b){
  const list=(b.colors||[]).filter(c=>/^#[0-9a-f]{6}$/i.test(c)),main=list.find(c=>sat(c)>.25)||list[0]||'#b3121d';
  const vivid=list.filter(c=>c!==main&&sat(c)>.3&&lum(c)>.2).sort((a,z)=>gap(z,main)-gap(a,main))[0],accent=vivid&&gap(vivid,main)>1.8?vivid:lum(main)>.4?'#1b1b1b':'#ffd23f';
  const dark=mix(main,'#060303',.84),light='#fff8ee',on=c=>lum(c)>.36?dark:'#ffffff';
  const glow=[accent,main,light].find(c=>gap(c,dark)>=3.4)||light;return {main,accent,glow,onGlow:on(glow),dark,light,deep:mix(main,'#000000',.45),onMain:on(main),onAccent:on(accent),ink:gap(main,light)>=3?main:dark,ft:b.fontTitle||'Anton',fx:b.fontText||'Poppins'};
 }

 /* ---------- las plantillas ----------
    c: w, h, base (donde empiezan los datos), p (colores), add, foto, texto, logo */
 const SET=[
  ['promo','Promoción','promo',1080,1350,c=>{const {w,p,base,add}=c;
   add(RC(0,0,w,c.h,makeGrad([p.main,p.deep]),{name:'Fondo'}));
   add(RC(-260,base*.5,1700,base*.36,p.accent,{angle:-7,name:'Banda'}));
   c.logo(w-270,36,230,210);
   c.texto('TU PROMOCIÓN',48,54,w-350,190,{campo:'titulo',name:'Título',maxLines:2,textAlign:'left',fill:p.onMain,fontSize:170,h:300});
   c.foto(110,372,w-220,base-372-46,'Foto del producto','foto',44,p.light);
   c.pastilla('Escribe aquí tu oferta',w/2,base-52,w*.72,p.dark,'#ffffff','detalle',p.accent)}],
  ['estrella','Producto estrella','promo',1080,1350,c=>{const {w,p,base,add}=c;
   c.foto(0,0,w,base+40,'Foto del producto','foto');
   add(RC(0,0,w,470,makeGrad(['rgba(0,0,0,.88)','rgba(0,0,0,0)']),{name:'Sombra superior'}));add(RC(0,base-330,w,372,makeGrad(['rgba(0,0,0,0)',p.dark]),{name:'Sombra inferior'}));
   add(RC(0,base+40,w,c.h-base-40,p.dark,{name:'Fondo inferior'}));
   c.logo(w-230,36,190,180);
   c.texto('NOMBRE DEL PRODUCTO',48,52,w-310,170,{campo:'producto',name:'Producto',maxLines:2,textAlign:'left',fill:'#ffffff',fontSize:150,dropShadow:true});
   add(RC(52,base-218,14,150,p.glow,{name:'Línea'}));
   c.texto('Cuenta aquí qué lo hace especial',92,base-216,w*.55,60,{campo:'detalle',name:'Detalle',maxLines:3,textAlign:'left',fill:'#ffffff',fontSize:46,texto:true,fontWeight:'600'});
   c.pastilla('$00',w-190,base-140,270,p.glow,p.onGlow,'precio',null,100)}],
  ['tres','Tres productos','promo',1080,1350,c=>{const {w,p,base,add}=c;
   add(RC(0,0,w,c.h,p.light,{name:'Fondo'}));add(RC(0,0,w,base*.46,p.main,{name:'Color superior'}));add(RC(0,base,w,c.h-base,p.dark,{name:'Fondo inferior'}));
   c.logo(48,34,190,176);
   c.texto('NUESTROS FAVORITOS',270,46,w-318,130,{campo:'titulo',name:'Título',maxLines:2,fill:p.onMain,fontSize:120,textAlign:'left',h:190});
   const top=278,g=26,cw=(w-96-g*2)/3,ch=Math.min(base-top-190,520);
   for(let i=0;i<3;i++){const x=48+i*(cw+g);c.foto(x,top,cw,ch,'Foto '+(i+1),i?'foto'+(i+1):'foto',30,'#ffffff');
    c.texto('Producto '+(i+1),x,top+ch+20,cw,50,{campo:'producto'+(i?i+1:''),name:'Producto '+(i+1),maxLines:2,fill:p.ink,fontSize:46});
    c.texto('$00',x,top+ch+110,cw,56,{campo:'precio'+(i?i+1:''),name:'Precio '+(i+1),fill:p.dark,fontSize:58})}}],
  ['collage','Collage de fotos','promo',1080,1350,c=>{const {w,p,base,add}=c;
   add(RC(0,0,w,c.h,p.dark,{name:'Fondo'}));const g=14,half=(w-g*3)/2,band=210,up=(base-band-g*3)*.52,low=base-band-g*3-up;
   c.foto(g,g,w-g*2-half*.7-g,up,'Foto principal','foto',20);c.foto(w-g-half*.7,g,half*.7,up,'Foto 2','foto2',20);
   const y=g*2+up+band;c.foto(g,y,half,low,'Foto 3','foto3',20);c.foto(g*2+half,y,half,low,'Foto 4','foto4',20);
   add(RC(0,g+up+g/2,w,band,p.main,{name:'Franja del título'}));
   c.logo(34,g+up+g/2+14,190,band-28);
   c.texto('TODO SE TE ANTOJA',250,g+up+30,w-290,130,{campo:'titulo',name:'Título',maxLines:2,fill:p.onMain,fontSize:112,h:band-40,textAlign:'left'})}],
  ['menu','Menú o lista de precios','food',1080,1350,c=>{const {w,p,base,add}=c;
   add(RC(0,0,w,c.h,p.dark,{name:'Fondo'}));add(RC(0,0,w,236,p.main,{name:'Encabezado'}));add(RC(0,236,w,10,p.accent,{name:'Línea'}));
   c.logo(44,24,200,188);c.texto('NUESTRO MENÚ',270,60,w-314,130,{campo:'titulo',name:'Título',fill:p.onMain,fontSize:130,textAlign:'left'});
   const h=base-300;[[48,'SECCIÓN 1'],[w/2+18,'SECCIÓN 2']].forEach(([x,t],i)=>{const cw=w/2-66;
    c.texto(t,x,286,cw,64,{campo:'sec'+(i+1)+'_titulo',name:t+' (título)',fill:p.glow,fontSize:64,textAlign:'left'});
    c.texto(Array.from({length:6},(_,k)=>'Producto '+(k+1)+'  $00').join('\n'),x,372,cw,38,{campo:'sec'+(i+1)+'_lista',name:t+' (lista)',fill:'#ffffff',fontSize:38,textAlign:'left',texto:true,fontWeight:'600',lineHeight:1.42,maxLines:7});
    c.foto(x,740,cw,Math.max(120,base-740-34),'Foto '+(i+1),i?'foto2':'foto',26)})}],
  ['historia','Historia','promo',1080,1920,c=>{const {w,p,base,add}=c;
   c.foto(0,0,w,base+60,'Foto','foto');add(RC(0,0,w,760,makeGrad(['rgba(0,0,0,.9)','rgba(0,0,0,0)']),{name:'Sombra superior'}));add(RC(0,base-420,w,482,makeGrad(['rgba(0,0,0,0)',p.dark]),{name:'Sombra inferior'}));add(RC(0,base+60,w,c.h-base-60,p.dark,{name:'Fondo inferior'}));
   c.logo(w/2-140,120,280,230);
   c.texto('HOY TOCA CONSENTIRSE',70,376,w-140,190,{campo:'titulo',name:'Título',maxLines:2,fill:'#ffffff',fontSize:176,dropShadow:true});
   c.pastilla('¡Haz tu pedido!',w/2,base-110,w*.7,p.glow,p.onGlow,'detalle')}],
  ['aviso','Aviso importante','other',1080,1350,c=>{const {w,p,base,add}=c;
   add(RC(0,0,w,c.h,p.main,{name:'Fondo'}));add(RC(0,base,w,c.h-base,p.dark,{name:'Fondo inferior'}));add(RC(46,46,w-92,base-92,p.light,{rx:36,ry:36,name:'Hoja'}));
   c.logo(w/2-130,82,260,200);
   c.texto('AVISO IMPORTANTE',100,310,w-200,120,{campo:'titulo',name:'Título',fill:p.ink,fontSize:118});add(RC(w/2-80,452,160,10,p.accent,{name:'Línea'}));
   c.texto('Escribe aquí tu mensaje. Por ejemplo, un cambio de horario o un día que no van a abrir.',120,500,w-240,60,{campo:'mensaje',name:'Mensaje',fill:p.dark,fontSize:56,texto:true,fontWeight:'600',lineHeight:1.28,maxLines:Math.max(3,Math.floor((base-580)/74))})}],
  ['frase','Frase de la marca','other',1080,1350,c=>{const {w,p,base,add,b}=c,say=String(b.phrases||'').split('\n').map(x=>x.trim()).filter(Boolean)[0]||'Escribe aquí una frase de tu negocio';
   add(RC(0,0,w,c.h,makeGrad([p.main,p.deep]),{name:'Fondo'}));add(RC(40,40,w-80,base-70,'rgba(0,0,0,0)',{rx:30,ry:30,stroke:p.accent,strokeWidth:6,name:'Marco'}));
   c.logo(w/2-160,90,320,250);
   c.texto(say,110,390,w-220,130,{campo:'frase',name:'Frase',fill:p.onMain,fontSize:124,maxLines:4,h:base-470,lineHeight:1.12})}],
  ['visitanos','Visítanos','other',1080,1350,c=>{const {w,p,base,add}=c;
   c.foto(0,0,w,base*.72,'Foto del local','foto');add(RC(0,base*.72-190,w,192,makeGrad(['rgba(0,0,0,0)',p.main]),{name:'Sombra'}));add(RC(0,base*.72,w,c.h-base*.72,p.main,{name:'Fondo'}));add(RC(0,base,w,c.h-base,p.dark,{name:'Fondo de datos'}));
   c.logo(44,40,220,200);
   c.texto('TE ESPERAMOS',60,base*.72-20,w-120,170,{campo:'titulo',name:'Título',fill:p.onMain,fontSize:180,h:base*.26})}]
 ];
 const dataRows=b=>{const t=dcStickers.clientTags(b);return t.filter(r=>r[0]!=='phone'||!t.some(x=>x[0]==='whatsapp')).map(([i,n,t])=>({i,n,t}))};
 async function build(b,def,cnv){
  const [id,,,w,h,draw]=def,p=palette(b),rows=dataRows(b),objs=[],datos=rows.length?await mrDatosHaz(rows,'band',w,h,id==='visitanos'?.3:.2):{list:[],room:.04};let logoBox=null;
  const c={w,h,b,p,base:Math.round(h*(1-datos.room)),add:o=>objs.push(o),
   logo:(l,t,ww,hh)=>{logoBox=PHC(l,t,ww,hh,'Logo','logo');if(b.logo)objs.push(logoBox);else{objs.push(RC(l,t+hh*.12,ww,hh*.76,p.light,{rx:24,ry:24,name:'Fondo del nombre'}));const x=newText(b.name||'Tu negocio',{left:l+14,top:t,width:ww-28,fontSize:ww*.24,fontFamily:p.ft,fill:gap(p.main,p.light)>=3?p.main:p.dark,name:'Nombre del negocio',campo:'negocio',autofit:true,maxLines:2,lineHeight:1.02});x._w=ww-28;x._max=hh*.6;x._mid=t+hh/2;objs.push(x)}},
   foto:(l,t,ww,hh,name,campo,rx,border)=>{const o=PH(l,t,ww,hh,name,campo);if(rx)o.set({rx,ry:rx});if(border){o.set('fill','rgba(20,14,10,.42)');}if(border)objs.push(RC(l-10,t-10,ww+20,hh+20,border,{rx:(rx||0)+10,ry:(rx||0)+10,name:'Marco de foto'}));objs.push(o)},
   texto:(t,l,top,ww,_,o)=>{const {texto,h:max,...r}=o;const x=newText(t,{left:l,top,width:ww,fontFamily:texto?p.fx:p.ft,autofit:true,lineHeight:1.02,...r});x._w=ww;x._max=max;objs.push(x);return x},
   pastilla:(t,cx,cy,ww,bg,fg,campo,stroke,hh=92)=>{objs.push(RC(cx-ww/2,cy-hh/2,ww,hh,bg,{rx:hh/2,ry:hh/2,stroke:stroke||null,strokeWidth:stroke?5:0,name:'Botón'}));const x=newText(t,{left:cx-ww/2+30,top:cy-hh*.32,width:ww-60,fontSize:hh*.54,fontFamily:p.fx,fontWeight:'800',fill:fg,name:'Texto del botón',campo,autofit:true,lineHeight:1});x._w=ww-60;x._mid=cy;objs.push(x)}};
  draw(c);await ensureFonts(objs);fabric.util.clearFabricFontCache();
  for(const o of objs)if(o.autofit){/* la caja crece con palabras largas mientras carga la letra: se regresa a su medida */if(o._w){o.boxW=o._w;delete o._w}runAutofit(o);let n=0;while(o._max&&o.height>o._max&&n++<40){o.baseFont=(o.baseFont||o.fontSize)*.95;runAutofit(o)}if(o._mid)o.set({top:o._mid-o.height/2});delete o._max;delete o._mid;o.setCoords()}
  for(const o of [...objs,...datos.list])cnv.add(o);
  if(b.logo&&logoBox&&objs.includes(logoBox))try{await fillSlot(logoBox,b.logo,cnv)}catch(e){}
 }
 const thumbs=new Map();/* cliente → {sig, por plantilla} */
 const soft=(ms,job)=>Promise.race([job,new Promise(r=>setTimeout(()=>r(null),ms))]);
 async function samples(b){const g=(await groups(b)).slice(0,4),out=[];for(const [,l] of g){const i=l[0];try{out.push(i.file?await (async()=>{const r=await fetch(i.thumb.replace(/=s\d+[^=]*$/,'=s600'));if(!r.ok)throw 0;return blobToURL(await r.blob())})():i.u)}catch(e){}}return out}
 const blobToURL=b=>new Promise((r,x)=>{const f=new FileReader();f.onload=()=>r(f.result);f.onerror=x;f.readAsDataURL(b)});
 function blank(s,o){const cx=o.left+o.width/2,cy=o.top+o.height/2,k=Math.min(o.width,o.height)/420,at=s.getObjects().indexOf(o);s.remove(o);
  s.insertAt(RC(o.left,o.top,o.width,o.height,makeGrad(['#8d8f98','#565963']),{rx:o.rx||0,ry:o.ry||0}),at);s.insertAt(new fabric.Path('M-70 50 L-20 -20 L15 25 L38 -4 L80 50 Z M44 -46 a14 14 0 1 0 .1 0 Z',{left:cx,top:cy,originX:'center',originY:'center',scaleX:k,scaleY:k,fill:'rgba(255,255,255,.55)',strokeWidth:0}),at+1)}
 /* en las muestras, los espacios vacíos se ven como foto y no como recuadro punteado */
 window.mrVacios=async s=>{for(const o of s.getObjects().filter(o=>o.placeholder)){if(o.campo==='logo_cn'&&cnLogoURL())try{await fillSlot(o,cnLogoURL(),s);continue}catch(e){}if(/^logo_/.test(o.campo))s.remove(o);else blank(s,o)}};
 async function thumbsFor(b,put,alive){const pics=await soft(9000,samples(b).catch(()=>[]))||[];if(!alive())return;const sig=JSON.stringify(b)+pics.length;let t=thumbs.get(b.id);if(!t||t.sig!==sig)thumbs.set(b.id,t={sig,m:{}});let turn=0;
  for(const def of SET){if(!alive())return;if(!t.m[def[0]]){const s=new fabric.StaticCanvas(null,{width:def[3],height:def[4],backgroundColor:'#111',enableRetinaScaling:false,renderOnAddRemove:false});try{await build(b,def,s);
     for(const o of s.getObjects().filter(o=>o.placeholder&&/^foto/.test(o.campo))){const u=def[0]==='visitanos'?null:pics[turn++%Math.max(1,pics.length)];if(u)try{await fillSlot(o,u,s);continue}catch(e){}blank(s,o)}
     s.renderAll();t.m[def[0]]=s.toDataURL({format:'jpeg',quality:.82,multiplier:360/def[3]})}catch(e){console.warn('miniatura',def[0],e)}finally{s.dispose()}}
   if(alive()&&t.m[def[0]])put(def[0],t.m[def[0]])}}

 /* fotos reales del cliente (banco y Drive) en los espacios vacíos */
 const PLACE=/\b(matriz|sucursal|local|fachada|logo|logos|enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre|navidad)\b/;
 async function groups(b){const list=[];try{list.push(...await bancoPlatillos.load())}catch(e){}if(window.mrDrive&&mrDrive.on())try{list.push(...await mrDrive.load())}catch(e){}
  const g=new Map();for(const i of list){if(i.brandId&&i.brandId!==b.id||!i.name||PLACE.test(key(i.name)))continue;g.has(i.name)?g.get(i.name).push(i):g.set(i.name,[i])}
  return [...g]}
 async function photosFor(b,slots){const all=await groups(b);if(!all.length)return [];const turn=store.get('tplTurn',0)||0;store.set('tplTurn',turn+slots);
  const out=[];for(let k=0;k<slots;k++){const [name,l]=all[(turn+k)%all.length],i=l[Math.floor((turn+k)/all.length)%l.length];try{out.push({name,url:i.file?await fileToDataURL(await mrDrive.file(i),1800):i.u})}catch(e){out.push(null)}}return out}
 async function openSet(b,def){
  busy('Preparando tu plantilla…');let used=0;
  try{resetCanvas(def[3],def[4],'#111111');await build(b,def,canvas);
   const slots=canvas.getObjects().filter(o=>o.placeholder&&/^foto\d?$/.test(o.campo)),pics=def[0]==='visitanos'?[]:await photosFor(b,slots.length);
   for(const [k,s] of slots.entries()){const f=pics[k];if(!f)continue;try{await fillSlot(s,f.url);used++;const t=canvas.getObjects().find(o=>o.campo===s.campo.replace('foto','producto')&&o.type!=='placeholder');if(t){t.set({text:t.fontFamily===palette(b).ft&&def[0]==='estrella'?f.name.toUpperCase():f.name});runAutofit(t)}}catch(e){}}
   afterTpl();store.set('genClient',b.id);pgOpened()}finally{busy()}
  toast(used?'Puse fotos de tus platillos. Toca una para cambiarla y escribe tus textos y precios.':'Toca los espacios de foto para poner las tuyas y escribe tus textos.',8000)}

 /* ---------- carpetas ---------- */
 let folder=null,run=0;
 window.mrCarpeta=c=>{folder=c?'c:'+key(c):'none'};mrCarpeta.ir=f=>{folder=f;openTemplatesNew()};
 async function openTemplatesNew(){try{
  await loadBrands();const token=++run,mine=(await idb.tpls()).sort((a,z)=>z.id.localeCompare(a.id)),stars=new Set(await idb.get('tplFavorites')||[]),grid=get('tplGrid'),head=get('tplHead');
  const alive=()=>token===run&&get('dlgTpl').open;
  const past=brands.find(b=>/pastorcito/.test(key(b.name))),news=t=>!!t.news,food=t=>t.id==='b-neg'||t.id==='b-menu';
  const folders=new Map();const put=(id,o)=>folders.set(id,{id,own:[],set:null,inc:[],...o});
  for(const b of brands)if(!folders.has('c:'+key(b.name)))put('c:'+key(b.name),{name:b.name||'Cliente',brand:b,set:b});
  for(const t of mine){if(!t.client)continue;const id='c:'+key(t.client);if(!folders.has(id))put(id,{name:t.client});folders.get(id).own.push(t)}
  const cn=[...folders.values()].find(f=>/centro noticias/.test(key(f.name)));if(cn)cn.inc.push(...BUILTIN.filter(news));
  if(past)folders.get('c:'+key(past.name)).inc.push(...BUILTIN.filter(food));
  const clients=[...folders.values()].sort((a,z)=>a.name.localeCompare(z.name,'es'));folders.clear();clients.forEach(f=>folders.set(f.id,f));
  const loose=mine.filter(t=>!t.client);if(loose.length)put('none',{name:'Sin cliente',ico:'📂',own:loose});
  if(!cn)put('news',{name:'Centro Noticias',ico:'📰',logo:cnLogoURL(),inc:BUILTIN.filter(news)});
  put('gen',{name:'Generales',ico:'🧩',inc:BUILTIN.filter(t=>!news(t)&&!(past&&food(t)))});
  const cards=f=>[...f.own.map(t=>({t,own:true,id:t.id,name:t.name})),...(f.set?SET.map(d=>({d,b:f.set,id:'set:'+f.set.id+':'+d[0],name:d[1]})):[]),...f.inc.map(t=>({t,id:t.id,name:t.name}))];
  const starred=[...folders.values()].flatMap(cards).filter(x=>stars.has(x.id));if(starred.length)put('stars',{name:'Favoritas',ico:'⭐',fav:true});
  put('team',{name:'Mi equipo',ico:'👥',team:true});
  if(folder&&!folders.has(folder))folder=null;
  const home=()=>{folder=null;openTemplatesNew()};

  if(!folder){head.replaceChildren(el('p','muted','Cada cliente tiene su carpeta, con plantillas hechas con su logo, colores y datos.'));get('tplSave').hidden=true;grid.className='tgrid mrFolders';
   grid.replaceChildren(...[folders.get('team'),...[...folders.values()].filter(f=>!f.team)].map(f=>{const n=f.fav?starred.length:cards(f).length,b=el('button','mrFolder'),top=el('span','mrFolderIn');
     if(f.brand){const p=palette(f.brand);b.style.setProperty('--f',p.main);b.style.setProperty('--f2',p.deep)}
     if(f.brand&&f.brand.logo||f.logo){const im=new Image();im.src=f.logo||f.brand.logo;im.alt='';top.append(im)}else top.append(el('b',f.ico?'ico':'',f.ico||(f.name.trim()[0]||'?').toUpperCase()));
     b.append(top,el('strong','',f.name),el('small','',f.team?(mrEquipo.on()?'Compartidas':'Comparte plantillas'):n+(n===1?' plantilla':' plantillas')));b.onclick=()=>{folder=f.id;openTemplatesNew()};return b}),
    (()=>{const b=el('button','mrFolder mrFolderNew'),top=el('span','mrFolderIn');top.append(el('b','','＋'));b.append(top,el('strong','','Nuevo cliente'),el('small','','Crea su carpeta'));b.onclick=async()=>{get('dlgTpl').close();await get('tBrand').onclick();get('brNew').click();get('dlgBrand').addEventListener('close',()=>openTemplatesNew(),{once:true})};return b})());
  }else{const f=folders.get(folder),back=el('button','','‹ Carpetas'),h=el('h3','',f.name);back.onclick=home;head.replaceChildren(back,h);if(f.inc.some(news)){const e=el('button','','📰 Títulos de noticias');e.onclick=()=>{get('dlgTpl').close();mrNoticias.open().catch(alertErr)};head.append(e)}
   if(f.brand){const e=el('button','','🎨 Logo, colores y datos');e.onclick=async()=>{get('dlgTpl').close();await get('tBrand').onclick();brSel=f.brand.id;renderBrList();renderBrForm();get('dlgBrand').addEventListener('close',()=>openTemplatesNew(),{once:true})};head.append(e)}
   const save=get('tplSave');if(f.team){grid.className='tgrid';mrEquipo.view(head,save,grid,alive);if(!get('dlgTpl').open)openDialog('dlgTpl');get('dlgTpl').querySelector('.db').scrollTop=0;return}
   save.hidden=!!f.fav||f.id==='news'||f.id==='gen';save.textContent='＋ Guardar mi diseño abierto en esta carpeta';save.onclick=()=>{get('dlgTpl').close();templateForm(null,f.id==='none'?'':f.name).catch(alertErr)};
   grid.className='tgrid';const list=f.fav?starred:cards(f);
   grid.replaceChildren(...list.map(x=>{const t=x.t,card=el('div','tcard'),th=el('div','th'),tn=el('div','tn',x.name),act=el('div','tplActions'),star=el('button','',stars.has(x.id)?'★':'☆');
     card.tabIndex=0;card.setAttribute('role','button');card.dataset[x.own?'u':x.d?'k':'b']=x.d?x.id:t.id;const src=x.own?t.thumb:x.d?null:tplThumbs[t.id];
     if(src){const im=new Image();im.src=src;im.alt='';th.append(im)}else th.textContent=x.d?'⏳':t.ico;
     tn.append(el('small','',x.own?'Guardada por ti':x.d?x.d[3]+' × '+x.d[4]:t.w+' × '+t.h));
     star.setAttribute('aria-pressed',String(stars.has(x.id)));star.setAttribute('aria-label',(stars.has(x.id)?'Quitar de favoritas ':'Añadir a favoritas ')+x.name);
     star.onclick=async e=>{e.stopPropagation();stars.has(x.id)?stars.delete(x.id):stars.add(x.id);await idb.set('tplFavorites',[...stars]);openTemplatesNew()};star.className='tplStar';tn.append(star);
     if(x.own){const ed=el('button','','Editar'),del=el('button','','×');ed.setAttribute('aria-label','Organizar plantilla');del.setAttribute('aria-label','Eliminar plantilla');ed.onclick=e=>{e.stopPropagation();templateForm(t).catch(alertErr)};
      del.onclick=async e=>{e.stopPropagation();if(!confirm('¿Borrar esta plantilla?'))return;await idb.delTpl(t.id);stars.delete(t.id);await idb.set('tplFavorites',[...stars]);openTemplatesNew()};act.append(ed,del)}
     card.append(th,tn);if(x.own)card.append(act);
     card.onclick=async()=>{try{const other=await pgFresh();if(other===null)return;get('dlgTpl').close();
       if(x.d)await openSet(x.b,x.d);else if(!x.own){if(t.news)await mrNoticias.ready();await loadBuiltin(t);pgOpened()}else{chatReset();loadProject(structuredClone(t.project),()=>{setCur(null);undoStack=[];pushHistory();pgOpened()})}
       if(other)toast('Plantilla en otra página. Tu diseño anterior sigue en 📄 Diseños abiertos.',6000)}catch(e){busy();alertErr(e)}};
     card.onkeydown=e=>{if(e.key==='Enter'&&e.target===card)card.click()};return card}));
   if(!list.length)grid.textContent='Esta carpeta está vacía.';
   if(list.some(x=>x.t&&!x.own))mrNoticias.ready().then(makeThumbs);
   setTimeout(async()=>{for(const b of new Set(list.filter(x=>x.d).map(x=>x.b)))await thumbsFor(b,(k,u)=>{const box=[...grid.children].find(c=>c.dataset.k==='set:'+b.id+':'+k)?.querySelector('.th');if(box&&!box.querySelector('img')){const im=new Image();im.src=u;im.alt='';box.replaceChildren(im)}},alive)},30);
  }
  if(!get('dlgTpl').open)openDialog('dlgTpl');get('dlgTpl').querySelector('.db').scrollTop=0;
 }catch(e){alertErr(e)}}
 window.openTemplates=openTemplatesNew;
 get('bTpl').onclick=()=>{folder=null;openTemplatesNew()};
})();
