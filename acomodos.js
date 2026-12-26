/* =========================================================
   📐 Acomodos de datos: plantillas tipográficas para dirección, teléfonos y horarios.
   Cada una funciona abajo, arriba o a un lado, y se ajusta a su zona sin salirse.
   Los textos quedan sueltos: se pueden mover, cambiar de letra o corregir.
   ========================================================= */
(()=>{
 const get=id=>document.getElementById(id);
 if(!EXTRA.includes('mrPart'))EXTRA.push('mrPart');if(!EXTRA.includes('mrZona'))EXTRA.push('mrZona');
 const TIPOS=[['renglones','Alineado'],['columnas','Columnas'],['centrado','Centrado'],['telefono','Teléfono grande'],['tarjetas','Tarjetas'],['color','Franja de color'],['elegante','Elegante'],['compacto','Compacto']];
 const LUGARES=[['abajo','Abajo'],['arriba','Arriba'],['izquierda','Izquierda'],['derecha','Derecha']];
 const lado=p=>p==='izquierda'||p==='derecha';
 // En una historia no cabe una columna legible: ahí los datos van abajo.
 const lugar=(p,w,h)=>lado(p)&&w/h<.7?'abajo':LUGARES.some(x=>x[0]===p)?p:'abajo';
 const zona=(p,r,w,h)=>p==='abajo'?[0,h*(1-r),w,h*r]:p==='arriba'?[0,0,w,h*r]:p==='izquierda'?[0,0,w*r,h]:[w*(1-r),0,w*r,h];

 /* ---------- datos ---------- */
 const lines=s=>String(s||'').split(/\n|\s*·\s*|\s*;\s*/).map(x=>x.trim()).filter(Boolean);
 const tels=s=>lines(String(s||'').replace(/\s+(?:y|o|\/)\s+(?=\+?\d)|,\s*(?=\+?\d)/g,'\n'));
 const dir=s=>{const t=String(s||'').replace(/\s+/g,' ').trim(),k=t.indexOf(',');return !t?[]:k<8?[t]:[t.slice(0,k),t.slice(k+1).trim()].filter(Boolean)};
 const horas=s=>lines(s).map(x=>{const m=/^(\D{3,}?):?\s+(\d.*)$/.exec(x);return m?[m[1],m[2]]:['',x]});
 function datos(b){
  if(!b)return null;const brs=brBranches(b),one=(o,name)=>({name,addr:dir(o.address),tel:tels(o.phone),hours:horas(o.hours)});
  const list=[one(b,brs.length?'Matriz':''),...brs.map(x=>one(x,x.name||'Sucursal'))].filter(x=>x.addr.length||x.tel.length||x.hours.length);
  const hs=[...new Set(list.filter(x=>x.hours.length).map(x=>JSON.stringify(x.hours)))],shared=hs.length===1&&(list.length===1||list.every(x=>x.hours.length)||!list.slice(1).some(x=>x.hours.length));
  const hours=shared?JSON.parse(hs[0]):[];if(shared)for(const x of list)x.hours=[];
  const L=list.filter(x=>x.addr.length||x.tel.length||x.hours.length),social=String(b.social||'').trim();
  return L.length||hours.length||social?{list:L.slice(0,4),hours,social,more:L.length>4}:null;
 }
 const EJEMPLO={list:[{name:'',addr:['Calle y número','Colonia, Ciudad'],tel:['000 000 0000'],hours:[]}],hours:[['Lunes a viernes','0:00 a 0:00'],['Sábado y domingo','0:00 a 0:00']],social:''};

 /* ---------- colores ---------- */
 const lum=c=>/^#[0-9a-f]{6}$/i.test(c||'')?[1,3,5].reduce((s,k,i)=>s+[.2126,.7152,.0722][i]*Math.pow(parseInt(c.slice(k,k+2),16)/255,2.2),0):-1;
 const sat=c=>{const v=[1,3,5].map(k=>parseInt(c.slice(k,k+2),16));return Math.max(...v)-Math.min(...v)};
 function colores(b){const c=(b&&b.colors||[]).filter(x=>lum(x)>=0);return {acc:c.find(x=>lum(x)>.3&&sat(x)>70)||'#f6c445',main:c.find(x=>lum(x)<.2&&sat(x)>60)||'#9c1420'}}
 const fuentes=b=>({t:b&&b.fontTitle||'Anton',x:b&&b.fontText||'Poppins'});
 const listas=b=>{const f=fuentes(b);return Promise.all([[f.t,400],[f.t,700],[f.x,500],[f.x,700],['Cinzel',700]].map(([n,w])=>document.fonts.load(w+' 40px "'+n+'"','Añ8').catch(()=>{}))).then(()=>fabric.util.clearFabricFontCache())};

 /* ---------- piezas ---------- */
 function mesa(D,b,f,w,narrow){
  const list=[],P=colores(b),F=fuentes(b);
  const add=o=>{list.push(o);return o};
  const text=(s,x,y,bw,o={})=>{const rows=String(s).split('\n').length,t=newText(s,{left:x,top:y,width:bw,fontSize:(o.size||1)*f,fontFamily:o.font||F.x,fontWeight:o.weight||'500',fill:o.fill||'#ffffff',textAlign:o.al||'left',lineHeight:o.lh||1.14,charSpacing:o.ls||0,name:o.name||'Dato'});
   t.initDimensions();let g=0;while(g++<40&&(t.width>bw+1||o.one&&t.textLines.length>rows)){t.set({fontSize:t.fontSize*.95,width:bw});t.initDimensions()}
   add(t);return y+t.height};
  const last=()=>list[list.length-1],wide=t=>Math.max(...t.textLines.map((_,i)=>t.getLineWidth(i)));
  const rect=(x,y,rw,rh,fill,o={})=>add(new fabric.Rect({left:x,top:y,width:rw,height:rh,fill,strokeWidth:0,name:'Adorno de datos',...o}));
  const rule=(x,y,rw,c=P.acc,op=.55)=>rect(x,y,rw,Math.max(1.5,f*.07),c,{opacity:op,name:'Línea'});
  const icon=(k,x,y,s,c)=>add(dcStickers.icon(k,s*f,c||P.acc,x,y));
  /* un renglón de texto con su ícono, alineado a la izquierda o centrado */
  const withIcon=(k,s,x,y,bw,o={})=>{const z=(o.size||1)*f,gap=z*1.55,end=text(s,x+(o.al==='center'?gap/2:gap),y,bw-gap,{...o,one:true}),t=last(),ty=y+t.fontSize*.6;
   icon(k,o.al==='center'?t.left+(t.width-wide(t))/2-gap*.55:x+z*.55,ty,(o.size||1)*(o.iz||.95),o.ic);return end};
  const social=(x,y,bw,o={})=>D.social?text(D.social,x,y,bw,{weight:'700',one:true,...o,name:'Redes'}):y;
  function horario(x,y,bw,o={}){/* en columnas parejas o uno debajo de otro */
   const hs=o.list||D.hours,n=hs.length;if(!n)return y;const row=!narrow&&!o.stack&&n<4,cw=row?bw/n:bw,al=o.al||(row?'center':'left');let end=y,cy=y;
   hs.forEach(([d,h],i)=>{const cx=row?x+cw*i:x,pad=row?f*.3:0;let yy=row?y:cy;if(d)yy=text(d,cx+pad,yy,cw-pad*2,{size:.95*(o.k||1),weight:'700',fill:o.acc||P.acc,al,one:true,font:o.font,name:'Días'});yy=text(h,cx+pad,yy,cw-pad*2,{size:.95*(o.k||1),fill:o.fill,al,one:true,font:o.font,name:'Horario'});end=Math.max(end,yy);cy=yy+f*.35});
   return end}
  /* sucursal completa: nombre, dirección y teléfonos */
  function bloque(q,x,y,bw,o={}){const al=o.al||'left';let yy=y;
   if(q.name)yy=text(q.name.toUpperCase(),x,yy,bw,{size:o.nk||1.3,font:o.nf||F.t,weight:o.nw||'400',fill:o.acc||P.acc,al,one:true,ls:40,name:'Sucursal'})+f*.12;
   if(q.addr.length)yy=text(q.addr.join('\n'),x,yy,bw,{size:o.ak||.95,fill:o.fill,al,font:o.font,name:'Dirección'})+f*.3;
   for(const t of q.tel)yy=withIcon('whatsapp',t,x,yy,bw,{size:o.tk||1.25,weight:'700',fill:o.tel||o.fill,al,font:o.tf||o.font,ic:o.ic,name:'Teléfono'})+f*.05;
   if(q.hours.length)yy=horario(x,yy+f*.2,bw,{list:q.hours,stack:true,al,acc:o.acc,fill:o.fill,font:o.font,k:.9});
   return yy}
  /* reparte en columnas (o apilado si es angosto) */
  function reparte(items,x,y,bw,gap,fn){const n=items.length;if(!n)return y;if(narrow){let yy=y;items.forEach((q,i)=>{if(i)yy+=gap*.9;yy=fn(q,x,yy,bw,i)});return yy}
   const cw=(bw-gap*(n-1))/n;let end=y;items.forEach((q,i)=>{end=Math.max(end,fn(q,x+i*(cw+gap),y,cw,i))});return end}
  return {D,f,w,narrow,P,F,list,text,rect,rule,icon,withIcon,horario,bloque,reparte,social,last};
 }

 /* ---------- las plantillas: dibujan desde (0,0) con ancho w y regresan el alto ---------- */
 const HAZ={
  renglones(m){const {D,f,w,narrow}=m;let y=0;
   if(narrow){D.list.forEach((q,i)=>{if(i){m.rule(0,y+f*.5,w);y+=f}m.icon('map-marker',f*.6,y+f*.75,1.3);y=m.bloque(q,f*1.9,y,w-f*1.9)});if(D.hours.length){m.rule(0,y+f*.5,w);y+=f;m.icon('clock',f*.6,y+f*.65,1.2);y=m.horario(f*1.9,y,w-f*1.9)}}
   else{const ax=f*2.2,tx=w*.66;
    D.list.forEach((q,i)=>{if(i){m.rule(0,y+f*.45,w,'#ffffff',.28);y+=f*.95}const y0=y;let a=y0,t=y0;
     if(q.addr.length)m.icon('map-marker',f*.8,y0+f*(q.name?1.25:.95),1.7);if(q.name)a=m.text(q.name.toUpperCase(),ax,a,tx-ax-f,{size:1.15,font:m.F.t,weight:'400',fill:m.P.acc,ls:40,one:true,name:'Sucursal'});if(q.addr.length)a=m.text(q.addr.join('\n'),ax,a,tx-ax-f,{name:'Dirección'});
     if(q.hours.length)a=m.horario(ax,a+f*.2,tx-ax-f,{list:q.hours,stack:true,k:.9});
     const from=m.list.length;for(const n of q.tel)t=m.withIcon('whatsapp',n,tx,t,w-tx,{size:1.3,weight:'700',name:'Teléfono'});
     y=Math.max(a,t);const d=(y-y0-(t-y0))/2;for(const o of m.list.slice(from))o.top+=d});
    if(D.hours.length){if(D.list.length){m.rule(0,y+f*.45,w,'#ffffff',.28);y+=f*.95}m.icon('clock',f*.8,y+f*1.1,1.6);y=m.horario(ax,y,w-ax,{al:'left'})}}
   return m.social(narrow?f*1.9:f*2.2,y+(D.social?f*.4:0),w-f*2.2)},
  columnas(m){const {D,f,w,narrow}=m,gap=f*1.8,items=[...D.list,...(D.hours.length?[{horas:true}]:[])];
   const end=m.reparte(items,0,0,w,gap,(q,x,y,cw)=>{if(!q.horas)return m.bloque(q,x,y,cw);const yy=m.text('HORARIO',x,y,cw,{size:1.3,font:m.F.t,weight:'400',fill:m.P.acc,ls:40,one:true,name:'Título de horario'})+f*.12;return m.horario(x,yy,cw,{stack:true,k:.92})});
   if(!narrow)for(let i=1;i<items.length;i++)m.rect(i*(w-gap*(items.length-1))/items.length+(i-.5)*gap,f*.2,Math.max(1.5,f*.07),end-f*.4,m.P.acc,{opacity:.6,name:'Línea'});
   return m.social(0,end+(D.social?f*.4:0),w,{al:narrow?'left':'center'})},
  centrado(m){const {D,f,w}=m;let y=m.reparte(D.list,0,0,w,f*1.4,(q,x,yy,cw)=>m.bloque(q,x,yy,cw,{al:'center'}));
   if(D.hours.length){if(D.list.length){y+=f*.75;m.rule(0,y,w/2-f*1.1);m.rule(w/2+f*1.1,y,w/2-f*1.1);m.icon('clock',w/2,y,1.15);y+=f*.85}y=m.horario(0,y,w,{al:'center'})}
   return m.social(0,y+(D.social?f*.4:0),w,{al:'center'})},
  telefono(m){const {D,f,w,narrow}=m;let y=m.reparte(D.list,0,0,w,f*1.6,(q,x,y0,cw)=>{let yy=y0;for(const t of q.tel)yy=m.withIcon('whatsapp',t,x,yy,cw,{size:narrow?2.1:q.tel.length>1?1.9:2.5,font:m.F.t,weight:'400',fill:m.P.acc,ic:'#25d366',iz:.78,name:'Teléfono'});
    if(q.name)yy=m.text(q.name,x,yy+f*.3,cw,{weight:'700',one:true,name:'Sucursal'});if(q.addr.length)yy=m.text(q.addr.join('\n'),x,yy+(q.name?0:f*.15),cw,{size:.95,name:'Dirección'});if(q.hours.length)yy=m.horario(x,yy+f*.2,cw,{list:q.hours,stack:true,k:.9});return yy});
   if(D.hours.length){if(D.list.length){y+=f*.5;m.rule(0,y,w);y+=f*.5}y=m.horario(0,y,w,{al:narrow?'left':'center'})}
   return m.social(0,y+(D.social?f*.4:0),w,{al:narrow?'left':'center'})},
  tarjetas(m){const {D,f,w}=m,p=f*.8,card=(x,y,cw,fn)=>{const at=m.list.length,yy=fn(x+p,y+p*.75,cw-p*2)+p*.75;const r=m.rect(x,y,cw,yy-y,'#ffffff',{rx:f*.7,ry:f*.7,name:'Tarjeta'}),s=m.rect(x+f*.7,y,cw-f*1.4,f*.22,m.P.main,{name:'Filo de tarjeta'});m.list.splice(at,0,...m.list.splice(-2));cards.push([r,at]);return yy},cards=[];
   const ink={acc:m.P.main,fill:'#1c1c1c',ic:'#14994a'};let y=m.reparte(D.list,0,0,w,f*.8,(q,x,yy,cw)=>card(x,yy,cw,(a,b,c)=>m.bloque(q,a,b,c,ink)));
   if(!m.narrow)for(const [r] of cards)r.set({height:y-r.top});/* tarjetas parejas */
   if(D.hours.length)y=card(0,y+(D.list.length?f*.6:0),w,(a,b,c)=>m.horario(a,b,c,{...ink,al:m.narrow?'left':'center'}));
   return m.social(0,y+(D.social?f*.4:0),w,{al:'center'})},
  color(m){const {D,f,w}=m,o={al:'center',acc:'#ffffff',fill:'#ffffff',ic:'#ffffff'};let y=0;
   if(D.hours.length){const at=m.list.length,yy=m.horario(f*.4,f*.4,w-f*.8,{al:'center',acc:'#151515',fill:'#151515'})+f*.4;m.rect(0,0,w,yy,m.P.acc,{rx:f*.5,ry:f*.5,name:'Fondo de horario'});m.list.splice(at,0,m.list.pop());y=yy+f*.7}
   y=m.reparte(D.list,0,y,w,f*1.4,(q,x,yy,cw)=>m.bloque(q,x,yy,cw,o));return m.social(0,y+(D.social?f*.4:0),w,{al:'center'})},
  elegante(m){const {D,f,w}=m,p=f*1.1,g='#e6c477',o={al:'center',acc:g,fill:'#fbf3df',ic:g,tf:'Cinzel',nf:'Cinzel',nw:'700',nk:1.15,ak:1,tk:1.25};
   let y=m.reparte(D.list,p,p,w-p*2,f*1.4,(q,x,yy,cw)=>m.bloque(q,x,yy,cw,o));
   if(D.hours.length){if(D.list.length){y+=f*.6;m.rule(w*.3,y,w*.4,g,.8);y+=f*.5}y=m.horario(p,y,w-p*2,{...o,al:'center'})}
   y=m.social(p,y+(D.social?f*.4:0),w-p*2,o)+p*.8;const b=(d,s)=>m.rect(d,d,w-d*2,y-d*2,'rgba(0,0,0,0)',{stroke:g,strokeWidth:s,name:'Marco'});b(0,f*.1);b(f*.28,f*.04);return y},
  compacto(m){const {D,f,w,narrow}=m;let y=0;
   if(narrow){D.list.forEach((q,i)=>{if(i)y+=f*.6;y=m.bloque(q,0,y,w,{nk:1,ak:.88,tk:1.05})});if(D.hours.length)y=m.horario(0,y+f*.6,w,{k:.9})}
   else{D.list.forEach((q,i)=>{if(i)y+=f*.35;const tw=q.tel.length?w*(q.tel.length>1?.36:.2):0,a=q.addr.join(', '),nw=q.name?w*.17:0;let e=y;if(nw)e=m.text(q.name.toUpperCase(),0,y,nw-f*.6,{weight:'700',fill:m.P.acc,one:true,name:'Sucursal'});if(a)e=Math.max(e,m.text(a,nw,y,w-tw-nw-f,{one:true,name:'Dirección'}));if(tw)e=Math.max(e,m.text(q.tel.join('  ·  '),w-tw,y,tw,{weight:'700',al:'right',one:true,name:'Teléfono'}));if(q.hours.length)e=m.text(q.hours.map(h=>h.join(' ').trim()).join('  ·  '),nw,e,w-nw,{size:.85,one:true,name:'Horario'});y=e});
    /* mismas medidas en todos los renglones */
    for(const k of ['Sucursal','Dirección','Teléfono']){const L=m.list.filter(o=>o.name===k),z=Math.min(...L.map(o=>o.fontSize));for(const o of L){o.set({fontSize:z});o.initDimensions()}}
    if(D.hours.length){if(D.list.length){m.rule(0,y+f*.35,w);y+=f*.7}y=m.text(D.hours.map(h=>h.join(' ').trim()).join('  ·  '),0,y,w,{size:.9,al:'center',one:true,name:'Horario'})}}
   return m.social(0,y+(D.social?f*.3:0),w,{al:narrow?'left':'center'})}
 };

 /* Mide y acomoda en su zona. Sin room, regresa el espacio que necesita; con room, la letra se achica hasta caber. */
 function arma({D,b,tipo,pos,w,h,room,fondo}){
  pos=lugar(pos,w,h);const side=lado(pos),k=Math.min(w,h),r0=side?room||.36:room||.36,px=side?w*r0*.08:w*.05,py=h*.022;
  const iw=side?w*r0-px*2:w-px*2,top=side?h-py*4:h*r0-py*2.6;let f=k*.0255,m,tall;
  for(let g=0;g<30;g++,f*=.95){m=mesa(D,b,f,iw,side);tall=(HAZ[tipo]||HAZ.renglones)(m);if(tall<=top||f<k*.011)break}
  /* muchas sucursales con horario propio: en renglones saldría diminuto, mejor en columnas */
  if(tipo==='renglones'&&!side&&D.list.length>2&&f<k*.017)return arma({D,b,tipo:'columnas',pos,w,h,room,fondo});
  const need=side?r0:Math.min(.36,Math.max(.12,(tall+py*2.6)/h)),r=room||need,[zx,zy,zw,zh]=zona(pos,r,w,h);
  /* pegado a la orilla de fuera; a los lados, centrado */
  const dy=side?(h-tall)/2:pos==='abajo'?zy+(zh-tall)/2+py*.3:zy+(zh-tall)/2-py*.3;
  for(const o of m.list){o.set({left:o.left+zx+px,top:o.top+dy,mrPart:'dato'});o.setCoords()}
  const back=[];
  if(tipo==='color')back.push(new fabric.Rect({left:zx,top:zy,width:zw,height:zh,fill:m.P.main,strokeWidth:0,name:'Franja de datos',mrPart:'dato'}));
  else if(fondo){const e=side?w*.05:h*.05,x=pos==='derecha'?zx-e:zx,y=pos==='abajo'?zy-e:zy,ww=zw+(side?e:0),hh=zh+(side?0:e),L=side?ww:hh,cut=e/L*1.6,rev=pos==='arriba'||pos==='izquierda',st=[[0,0],[cut,.86],[1,.94]];
   back.push(new fabric.Rect({left:x,top:y,width:ww,height:hh,strokeWidth:0,name:'Franja de datos',mrPart:'dato',fill:new fabric.Gradient({type:'linear',gradientUnits:'pixels',coords:{x1:0,y1:0,x2:side?ww:0,y2:side?0:hh},colorStops:(rev?st.map(([o,a])=>[1-o,a]).reverse():st).map(([offset,a])=>({offset,color:'rgba(12,8,6,'+a+')'}))})}))}
  return {list:[...back,...m.list],room:r,pos};
 }
 const marca=(room,p)=>{const o=canvas.getObjects().slice().reverse().find(x=>x.name==='Ambiente IA');if(o)o.mrZona={pos:p,room}};
 // Contrato del generador: la IA deja libre justo el tamaño que mide la plantilla elegida.
 const de=(b,tipo,pos)=>{const D=datos(b),mem=new Map(),need=async(w,h)=>{await listas(b);const k=w/h;if(!mem.has(k))mem.set(k,arma({D,b,tipo,pos,w,h}).room);return mem.get(k)};
  /* la vista previa puede medir unos pixeles distinto: la zona se toma por proporción */
  const near=async(w,h)=>{for(const [k,r] of mem)if(Math.abs(k-w/h)<.02)return r;return need(w,h)};
  return {hold:true,pos:(w,h)=>lugar(pos,w,h),room:need,
   bake:async url=>{const im=await loadImg(url),w=im.naturalWidth,h=im.naturalHeight,c=new fabric.StaticCanvas(null,{width:w,height:h,renderOnAddRemove:false,enableRetinaScaling:false});try{c.add(new fabric.Image(im,{left:0,top:0}),...arma({D,b,tipo,pos,w,h,room:await near(w,h)}).list);c.renderAll();return c.toDataURL({format:'png'})}finally{c.dispose()}},
   add:async()=>{const r=await near(W,H),x=arma({D,b,tipo,pos,w:W,h:H,room:r});canvas.remove(...canvas.getObjects().filter(o=>o.mrPart==='dato'));marca(r,x.pos);canvas.add(...x.list);canvas.requestRenderAll()}}};

 /* ---------- galería con los datos reales ---------- */
 let turno=0;
 function mini(D,b,tipo,pos,w,h){const K=220/w,c=new fabric.StaticCanvas(null,{width:220,height:Math.round(h*K),renderOnAddRemove:false,enableRetinaScaling:false});c.setZoom(K);
  const x=arma({D,b,tipo,pos,w,h}),[a,y,ww,hh]=zona(x.pos,x.room,w,h),cx=x.pos==='izquierda'?(ww+w)/2:x.pos==='derecha'?a/2:w/2,cy=x.pos==='abajo'?y/2:x.pos==='arriba'?(hh+h)/2:h/2,R=Math.min(lado(x.pos)?w-ww:w,lado(x.pos)?h:h-hh)*.32;
  c.add(new fabric.Rect({left:0,top:0,width:w,height:h,fill:'#6d4a2c',strokeWidth:0}),new fabric.Circle({radius:R,left:cx,top:cy,originX:'center',originY:'center',fill:'#a9764a'}),new fabric.Circle({radius:R*.7,left:cx,top:cy,originX:'center',originY:'center',fill:'#c99763'}),new fabric.Rect({left:a,top:y,width:ww,height:hh,fill:'#150e0a',strokeWidth:0}),...x.list);
  c.renderAll();const u=c.toDataURL({format:'jpeg',quality:.86});c.dispose();return u}
 async function galeria(wrap,{b,tipo,pos,w=W,h=H,pick}){const t=++turno;wrap.dataset.t=t;const D=datos(b)||EJEMPLO;await listas(b);if(wrap.dataset.t!=t)return;
  if(wrap.children.length!==TIPOS.length)wrap.replaceChildren(...TIPOS.map(([k,n])=>{const x=document.createElement('button'),im=new Image(),s=document.createElement('small');x.type='button';x.dataset.k=k;im.alt='';s.textContent=n;x.append(im,s);return x}));
  for(const x of wrap.children){x.setAttribute('aria-pressed',String(x.dataset.k===tipo));x.onclick=()=>{for(const y of wrap.children)y.setAttribute('aria-pressed',String(y===x));pick(x.dataset.k)}}
  for(const x of [...wrap.children]){if(wrap.dataset.t!=t)return;try{x.firstChild.src=mini(D,b,x.dataset.k,pos,w,h)}catch(e){console.error('acomodo',x.dataset.k,e)}await new Promise(r=>setTimeout(r))}}

 /* ---------- ventana para el diseño abierto ---------- */
 const dlg=document.createElement('dialog');dlg.id='dlgAcomodo';
 dlg.innerHTML=`<div class="dh"><h2>📐 Datos del negocio</h2><button type="button" id="acX" aria-label="Cerrar">✕</button></div><div class="db">
  <label>Cliente<select id="acCli"></select></label>
  <div class="acHead">¿Dónde van?</div><div id="acPos" class="acPos" role="group" aria-label="Dónde van los datos"></div>
  <div class="acHead">Elige el acomodo</div><div id="acTipos" class="acTipos" role="group" aria-label="Acomodo de los datos"></div>
  <p id="acNote" class="muted" role="status"></p></div><div class="df"><button type="button" id="acDel">Quitar datos</button><button type="button" class="pri" id="acGo">Poner en mi diseño · gratis</button></div>`;
 document.body.append(dlg);
 const cfg=()=>({tipo:'renglones',pos:'abajo',...(store.get('acomodo',{})||{})}),guarda=x=>store.set('acomodo',{...cfg(),...x});
 function botones(wrap,cur,pick){wrap.replaceChildren(...LUGARES.map(([k,n])=>{const x=document.createElement('button');x.type='button';x.dataset.k=k;x.innerHTML='<i class="ac-'+k+'"></i>'+n;x.setAttribute('aria-pressed',String(k===cur));x.onclick=()=>{for(const y of wrap.children)y.setAttribute('aria-pressed',String(y===x));pick(k)};return x}))}
 let tipo,pos,libre=null;
 const suyos=()=>canvas.getObjects().filter(o=>o.mrPart==='dato');
 function pinta(){const b=brandById(get('acCli').value),D=datos(b);
  get('acNote').textContent=(!b?'Sin cliente se ponen datos de ejemplo: toca cada texto para cambiarlo antes de publicar.':!D?'Este cliente no tiene datos guardados. Se ponen de ejemplo; agrégalos en Marca o cámbialos en tu diseño.':D.more?'Se muestran las primeras 4 sucursales.':'')+(lado(pos)&&lugar(pos,W,H)==='abajo'?' En historias los datos van abajo, porque a un lado la letra quedaría muy chica.':'')+(libre&&libre.pos===lugar(pos,W,H)?' Tu diseño ya tiene ese espacio libre.':'');
  get('acDel').hidden=!suyos().length;galeria(get('acTipos'),{b,tipo,pos,pick:k=>{tipo=k}}).catch(e=>console.error(e))}
 async function abre(){await loadBrands();const s=get('acCli'),want=s.value||store.get('genClient','')||'';s.replaceChildren(new Option('Sin cliente · datos de ejemplo',''),...brands.map(b=>new Option(b.name||'Cliente',b.id)));s.value=brands.some(b=>b.id===want)?want:brands.length===1?brands[0].id:'';
  libre=canvas.getObjects().map(o=>o.mrZona).filter(Boolean).pop()||null;({tipo,pos}=cfg());if(libre)pos=libre.pos;botones(get('acPos'),pos,k=>{pos=k;pinta()});if(!dlg.open)dlg.showModal();pinta()}
 get('acX').onclick=()=>dlg.close();get('acCli').onchange=pinta;
 get('acDel').onclick=()=>{canvas.discardActiveObject();canvas.remove(...suyos());canvas.requestRenderAll();histLabel='Quitar datos';pushHistory();renderLayers();dlg.close()};
 get('acGo').onclick=async()=>{try{const b=brandById(get('acCli').value)||null;await listas(b);guarda({tipo,pos});const p=lugar(pos,W,H),same=libre&&libre.pos===p,x=arma({D:datos(b)||EJEMPLO,b,tipo,pos,w:W,h:H,room:same?libre.room:undefined,fondo:!same});
  canvas.discardActiveObject();canvas.remove(...suyos());canvas.add(...x.list);canvas.requestRenderAll();histLabel='Datos del negocio';pushHistory();renderLayers();dlg.close();toast('Datos listos. Toca cualquiera para moverlo o cambiarlo. Con Deshacer regresas.',6000)}catch(e){alertErr(e)}};
 const tool=get('tStickers');if(tool){const x=document.createElement('button');x.id='tDatos';x.title='Dirección, teléfonos y horarios ya acomodados';x.innerHTML='<span class="i">📐</span>Datos del negocio';x.onclick=()=>abre().catch(alertErr);tool.after(x)}
 /* para cuando los datos los dibuja la IA: el mismo acomodo, descrito en palabras */
 const DICE={renglones:'un renglón por sucursal, con todo alineado a la izquierda en dos columnas exactas: nombre y dirección en una, teléfonos en la otra; el horario debajo; líneas finas entre renglones',columnas:'una columna por sucursal y otra para el horario, de igual ancho, alineadas arriba y separadas por líneas verticales finas',centrado:'cada sucursal en su columna con el texto centrado, y el horario centrado debajo de una línea fina',telefono:'los teléfonos muy grandes y gruesos como protagonistas, con la dirección pequeña debajo y el horario al final',tarjetas:'cada sucursal dentro de una tarjeta blanca de esquinas redondeadas y mismo tamaño, con texto oscuro, y el horario en otra tarjeta',color:'una franja sólida con el color de la marca, el horario en una pastilla de color contrastante y las sucursales en columnas con texto blanco',elegante:'dentro de un marco dorado fino, nombres en letra serif con mayúsculas y todo centrado con mucho aire',compacto:'un solo renglón pequeño por sucursal y el horario en otro renglón'};
 const dice=(tipo,p)=>'\nDATOS DE CONTACTO: agrúpalos todos en una zona limpia y oscura o de color sólido '+({abajo:'en la parte inferior, a todo el ancho',arriba:'en la parte superior, a todo el ancho',izquierda:'en una columna al lado izquierdo, de arriba a abajo',derecha:'en una columna al lado derecho, de arriba a abajo'})[p]+'. Acomodo: '+(DICE[tipo]||DICE.renglones)+(lado(p)?'; como la columna es angosta, apila los bloques uno debajo de otro':'')+'. Ni el protagonista ni el título invaden esa zona, y ningún dato queda fuera de ella. Copia teléfonos, números y direcciones carácter por carácter, sin repetirlos.';
 window.mrAcomodos={dice,datos,arma,de,galeria,botones,cfg,guarda,abre,lugar,lado,marca};
})();
