/* =========================================================
   📐 Acomodos de datos: plantillas tipográficas para dirección, teléfonos y horarios.
   Cada una funciona abajo, arriba o a un lado, y se ajusta a su zona sin salirse.
   Los textos quedan sueltos: se pueden mover, cambiar de letra o corregir.
   ========================================================= */
(()=>{
 const get=id=>document.getElementById(id);
 if(!EXTRA.includes('mrPart'))EXTRA.push('mrPart');if(!EXTRA.includes('mrZona'))EXTRA.push('mrZona');
 const EST=window.mrEstilosDatos,TIPOS=EST.L;
 // El aspecto de un estilo, ya con los colores y letras del cliente.
 function aspecto(id,b){const x=EST.by(id),P=colores(b),F=fuentes(b),v=k=>k==='@acc'?P.acc:k==='@main'?P.main:Array.isArray(k)?k.map(v):k,S={fill:'#ffffff'};for(const [k,q] of Object.entries(x[4]))S[k]=v(q);
  S.acc=S.acc||P.acc;S.ic=S.ic||S.acc;S.ln=S.ln||S.acc;S.t=S.t||F.t;S.x=S.x||F.x;S.tw=S.tw||'400';S.haz=x[3];return S}
 const familias=S=>[[S.t,S.tw],[S.tf||S.x,S.tfw||'400'],[S.x,'500'],[S.x,'700']];
 const LUGARES=[['abajo','Abajo'],['arriba','Arriba'],['izquierda','Izquierda'],['derecha','Derecha']];
 const lado=p=>p==='izquierda'||p==='derecha';
 // En una historia no cabe una columna legible: ahí los datos van abajo.
 const lugar=(p,w,h)=>lado(p)&&w/h<.7?'abajo':LUGARES.some(x=>x[0]===p)?p:'abajo';
 const zona=(p,r,w,h)=>p==='abajo'?[0,h*(1-r),w,h*r]:p==='arriba'?[0,0,w,h*r]:p==='izquierda'?[0,0,w*r,h]:[w*(1-r),0,w*r,h];

 /* ---------- datos ---------- */
 const lines=s=>String(s||'').split(/\n|\s*·\s*|\s*;\s*/).map(x=>x.trim()).filter(Boolean);
 /* dos números completos separados por un guion son dos teléfonos */
 const tels=s=>lines(String(s||'').replace(/((?:\d[\s().]*){10})[-–—]+\s*(?=(?:\d[\s().-]*){10})/g,'$1\n').replace(/\s+(?:y|o|\/)\s+(?=\+?\d)|,\s*(?=\+?\d)/g,'\n'));
 const dir=s=>{const t=String(s||'').replace(/\s+/g,' ').trim(),k=t.indexOf(',');return !t?[]:k<8?[t]:[t.slice(0,k),t.slice(k+1).trim()].filter(Boolean)};
 const horas=s=>lines(s).map(x=>{const m=/^(\D{3,}?):?\s+(\d.*)$/.exec(x);return m?[m[1],m[2]]:['',x]});
 function datos(b){
  if(!b)return null;const brs=brBranches(b),one=(o,name)=>({name,addr:dir(o.address),tel:tels(o.phone),hours:[]});
  const list=[one(b,brs.length?'Matriz':''),...brs.map(x=>one(x,x.name||'Sucursal'))].filter(x=>x.addr.length||x.tel.length);
  const hours=horas(brHours(b)),social=String(b.social||'').trim();/* un solo horario para todas */
  return list.length||hours.length||social?{list:list.slice(0,4),hours,social,more:list.length>4}:null;
 }
 const EJEMPLO={list:[{name:'',addr:['Calle y número','Colonia, Ciudad'],tel:['000 000 0000'],hours:[]}],hours:[['Lunes a viernes','0:00 a 0:00'],['Sábado y domingo','0:00 a 0:00']],social:''};

 /* ---------- colores ---------- */
 const lum=c=>/^#[0-9a-f]{6}$/i.test(c||'')?[1,3,5].reduce((s,k,i)=>s+[.2126,.7152,.0722][i]*Math.pow(parseInt(c.slice(k,k+2),16)/255,2.2),0):-1;
 const sat=c=>{const v=[1,3,5].map(k=>parseInt(c.slice(k,k+2),16));return Math.max(...v)-Math.min(...v)};
 function colores(b){const c=(b&&b.colors||[]).filter(x=>lum(x)>=0);return {acc:c.find(x=>lum(x)>.3&&sat(x)>70)||'#f6c445',main:c.find(x=>lum(x)<.2&&sat(x)>60)||'#9c1420'}}
 const fuentes=b=>({t:b&&b.fontTitle||'Anton',x:b&&b.fontText||'Poppins'});
 const listas=(b,...ids)=>Promise.all(ids.flatMap(id=>familias(aspecto(id,b))).map(([n,w])=>document.fonts.load(w+' 40px "'+n+'"','Añ8').catch(()=>{}))).then(()=>fabric.util.clearFabricFontCache());

 /* ---------- piezas ---------- */
 function mesa(D,S,f,w,narrow){
  const list=[],P={acc:S.acc},F={t:S.t,x:S.x};
  const add=o=>{list.push(o);return o};
  const text=(s,x,y,bw,o={})=>{const rows=String(s).split('\n').length,t=newText(s,{left:x,top:y,width:bw,fontSize:(o.size||1)*f,fontFamily:o.font||F.x,fontWeight:o.weight||'500',fill:o.fill||S.fill,textAlign:o.al||'left',lineHeight:o.lh||1.14,charSpacing:o.ls||0,name:o.name||'Dato'});
   t.initDimensions();let g=0;while(g++<40&&(t.width>bw+1||o.one&&t.textLines.length>rows)){t.set({fontSize:t.fontSize*.95,width:bw});t.initDimensions()}
   add(t);return y+t.height};
  const last=()=>list[list.length-1],wide=t=>Math.max(...t.textLines.map((_,i)=>t.getLineWidth(i)));
  const rect=(x,y,rw,rh,fill,o={})=>add(new fabric.Rect({left:x,top:y,width:rw,height:rh,fill,strokeWidth:0,name:'Adorno de datos',...o}));
  const rule=(x,y,rw,c=S.ln,op=.55)=>rect(x,y,rw,Math.max(1.5,f*.07),c,{opacity:op,name:'Línea'});
  const icon=(k,x,y,s,c)=>add(dcStickers.icon(k,s*f,c||S.ic,x,y));
  /* ícono dentro de un círculo o un aro */
  const insignia=(k,x,y,s)=>{const R=s*f*.95,aro=S.bd==='aro';add(new fabric.Circle({left:x-R,top:y-R,radius:R,fill:aro?'rgba(0,0,0,0)':S.bc,stroke:aro?S.bc:null,strokeWidth:aro?Math.max(1.5,f*.07):0,name:'Círculo'}));icon(k,x,y,s*1.05,S.bi)};
  const tt={font:F.t,weight:S.tw,fill:S.acc,ls:S.low?0:40},may=t=>S.low?t:t.toLocaleUpperCase('es');
  /* un renglón de texto con su ícono, alineado a la izquierda o centrado */
  const withIcon=(k,s,x,y,bw,o={})=>{const z=(o.size||1)*f,gap=z*1.55,end=text(s,x+(o.al==='center'?gap/2:gap),y,bw-gap,{...o,one:true}),t=last(),ty=y+t.fontSize*.6,q=t.fontSize/z;
   icon(k,o.al==='center'?t.left+(t.width-wide(t))/2-gap*.55*q:x+gap-gap*.6*q,ty,(o.size||1)*(o.iz||.95)*q,o.ic);return end};
  const social=(x,y,bw,o={})=>D.social?text(D.social,x,y,bw,{weight:'700',one:true,...o,name:'Redes'}):y;
  function horario(x,y,bw,o={}){/* en columnas parejas o uno debajo de otro */
   const hs=o.list||D.hours,n=hs.length;if(!n)return y;const row=!narrow&&!o.stack&&n<4,cw=row?bw/n:bw,al=o.al||(row?'center':'left');let end=y,cy=y;
   hs.forEach(([d,h],i)=>{const cx=row?x+cw*i:x,pad=row?f*.3:0;let yy=row?y:cy;if(d)yy=text(d,cx+pad,yy,cw-pad*2,{size:.95*(o.k||1),weight:'700',fill:o.acc||P.acc,al,one:true,font:o.font,name:'Días'});yy=text(h,cx+pad,yy,cw-pad*2,{size:.95*(o.k||1),fill:o.fill,al,one:true,font:o.font,name:'Horario'});end=Math.max(end,yy);cy=yy+f*.35});
   return end}
  /* sucursal completa: nombre, dirección y teléfonos */
  function bloque(q,x,y,bw,o={}){const al=o.al||'left';let yy=y;
   if(q.name)yy=text(may(q.name),x,yy,bw,{...tt,size:S.nk||1.3,fill:o.acc||S.acc,al,one:true,name:'Sucursal'})+f*.12;
   if(q.addr.length)yy=text(q.addr.join('\n'),x,yy,bw,{size:o.ak||.95,fill:o.fill,al,font:o.font,name:'Dirección'})+f*.3;
   for(const t of q.tel)yy=withIcon('whatsapp',t,x,yy,bw,{size:o.tk||1.25,weight:S.tf?S.tfw||'400':'700',fill:o.tel||o.fill||S.tel,al,font:S.tf,ic:o.ic,name:'Teléfono'})+f*.05;
   if(q.hours.length)yy=horario(x,yy+f*.2,bw,{list:q.hours,stack:true,al,acc:o.acc,fill:o.fill,font:o.font,k:.9});
   return yy}
  /* reparte en columnas (o apilado si es angosto) */
  function reparte(items,x,y,bw,gap,fn){const n=items.length;if(!n)return y;if(narrow){let yy=y;items.forEach((q,i)=>{if(i)yy+=gap*.9;yy=fn(q,x,yy,bw,i)});return yy}
   const cw=(bw-gap*(n-1))/n;let end=y;items.forEach((q,i)=>{end=Math.max(end,fn(q,x+i*(cw+gap),y,cw,i))});return end}
  return {S,D,f,w,narrow,P,F,tt,may,insignia,list,text,rect,rule,icon,withIcon,horario,bloque,reparte,social,last};
 }

 /* ---------- las plantillas: dibujan desde (0,0) con ancho w y regresan el alto ---------- */
 const HAZ={
  renglones(m){const {D,f,w,narrow}=m;let y=0;
   if(narrow){D.list.forEach((q,i)=>{if(i){m.rule(0,y+f*.5,w);y+=f}const sg=D.list.some(z=>z.addr.length)||D.hours.length?f*1.9:0;if(q.addr.length)m.icon('map-marker',f*.6,y+f*.75,1.3);y=m.bloque(q,sg,y,w-sg)});if(D.hours.length){if(D.list.length){m.rule(0,y+f*.5,w);y+=f}m.icon('clock',f*.6,y+f*.65,1.2);y=m.horario(f*1.9,y,w-f*1.9)}}
   else{const ax=f*2.2,tx=D.list.some(z=>z.tel.length)?w*.66:w+f;
    D.list.forEach((q,i)=>{if(i){m.rule(0,y+f*.45,w,m.S.bg?m.S.ln:'#ffffff',m.S.bg?.5:.28);y+=f*.95}const y0=y;let a=y0,t=y0;
     if(q.addr.length)m.icon('map-marker',f*.8,y0+f*(q.name?1.25:.95),1.7);if(q.name)a=m.text(m.may(q.name),ax,a,tx-ax-f,{...m.tt,size:(m.S.nk||1.3)*.9,one:true,name:'Sucursal'});if(q.addr.length)a=m.text(q.addr.join('\n'),ax,a,tx-ax-f,{name:'Dirección'});
     if(q.hours.length)a=m.horario(ax,a+f*.2,tx-ax-f,{list:q.hours,stack:true,k:.9});
     const from=m.list.length;for(const n of q.tel)t=m.withIcon('whatsapp',n,tx,t,w-tx,{size:1.3,weight:'700',fill:m.S.tel,name:'Teléfono'});
     y=Math.max(a,t);const d=(y-y0-(t-y0))/2;for(const o of m.list.slice(from))o.top+=d});
    if(D.hours.length){if(D.list.length){m.rule(0,y+f*.45,w,m.S.bg?m.S.ln:'#ffffff',m.S.bg?.5:.28);y+=f*.95}m.icon('clock',f*.8,y+f*1.1,1.6);y=m.horario(ax,y,w-ax,{al:'left'})}}
   return m.social(narrow?f*1.9:f*2.2,y+(D.social?f*.4:0),w-f*2.2)},
  columnas(m){const {D,f,w,narrow}=m,gap=f*1.8,items=[...D.list,...(D.hours.length?[{horas:true}]:[])];
   const end=m.reparte(items,0,0,w,gap,(q,x,y,cw)=>{if(!q.horas)return m.bloque(q,x,y,cw);const yy=m.text(m.may('Horario'),x,y,cw,{...m.tt,size:m.S.nk||1.3,one:true,name:'Título de horario'})+f*.12;return m.horario(x,yy,cw,{stack:true,k:.92})});
   if(!narrow)for(let i=1;i<items.length;i++)m.rect(i*(w-gap*(items.length-1))/items.length+(i-.5)*gap,f*.2,Math.max(1.5,f*.07),end-f*.4,m.S.ln,{opacity:.6,name:'Línea'});
   return m.social(0,end+(D.social?f*.4:0),w,{al:narrow?'left':'center'})},
  centrado(m){const {D,f,w}=m;let y=m.reparte(D.list,0,0,w,f*1.4,(q,x,yy,cw)=>m.bloque(q,x,yy,cw,{al:'center'}));
   if(D.hours.length){if(D.list.length){y+=f*.75;m.rule(0,y,w/2-f*1.1);m.rule(w/2+f*1.1,y,w/2-f*1.1);m.icon('clock',w/2,y,1.15);y+=f*.85}y=m.horario(0,y,w,{al:'center'})}
   return m.social(0,y+(D.social?f*.4:0),w,{al:'center'})},
  telefono(m){const {D,f,w,narrow}=m;let y=m.reparte(D.list,0,0,w,f*1.6,(q,x,y0,cw)=>{let yy=y0;for(const t of q.tel)yy=m.withIcon('whatsapp',t,x,yy,cw,{size:narrow?2.1:q.tel.length>1?1.9:2.5,font:m.S.tf||m.F.t,weight:m.S.tf?m.S.tfw||'400':m.S.tw,fill:m.S.acc,ic:m.S.ic,iz:.78,name:'Teléfono'});
    if(q.name)yy=m.text(q.name,x,yy+f*.3,cw,{weight:'700',one:true,name:'Sucursal'});if(q.addr.length)yy=m.text(q.addr.join('\n'),x,yy+(q.name?0:f*.15),cw,{size:.95,name:'Dirección'});if(q.hours.length)yy=m.horario(x,yy+f*.2,cw,{list:q.hours,stack:true,k:.9});return yy});
   if(D.hours.length){if(D.list.length){y+=f*.5;m.rule(0,y,w);y+=f*.5}y=m.horario(0,y,w,{al:narrow?'left':'center'})}
   return m.social(0,y+(D.social?f*.4:0),w,{al:narrow?'left':'center'})},
  tarjetas(m){const {S,D,f,w}=m,p=f*.8,card=(x,y,cw,fn)=>{const at=m.list.length,yy=fn(x+p,y+p*.75,cw-p*2)+p*.75;const r=m.rect(x,y,cw,yy-y,S.card,{rx:f*(S.r??.7),ry:f*(S.r??.7),stroke:S.cst||null,strokeWidth:S.cst?f*.09:0,name:'Tarjeta'});if(S.filo)m.rect(x+f*.7,y,cw-f*1.4,f*.22,S.filo,{name:'Filo de tarjeta'});m.list.splice(at,0,...m.list.splice(S.filo?-2:-1));cards.push([r,at]);return yy},cards=[];
   const ink={acc:S.cacc,fill:S.cink,ic:S.cic};let y=m.reparte(D.list,0,0,w,f*.8,(q,x,yy,cw)=>card(x,yy,cw,(a,b,c)=>m.bloque(q,a,b,c,ink)));
   if(!m.narrow)for(const [r] of cards)r.set({height:y-r.top});/* tarjetas parejas */
   if(D.hours.length)y=card(0,y+(D.list.length?f*.6:0),w,(a,b,c)=>m.horario(a,b,c,{...ink,al:m.narrow?'left':'center'}));
   return m.social(0,y+(D.social?f*.4:0),w,{al:'center'})},
  color(m){const {S,D,f,w}=m,o={al:'center'};let y=0;
   if(D.hours.length){const at=m.list.length,yy=m.horario(f*.4,f*.4,w-f*.8,{al:'center',acc:S.pink,fill:S.pink})+f*.4;m.rect(0,0,w,yy,S.pill,{rx:f*.5,ry:f*.5,name:'Fondo de horario'});m.list.splice(at,0,m.list.pop());y=yy+f*.7}
   y=m.reparte(D.list,0,y,w,f*1.4,(q,x,yy,cw)=>m.bloque(q,x,yy,cw,o));return m.social(0,y+(D.social?f*.4:0),w,{al:'center'})},
  elegante(m){const {D,f,w}=m,p=f*1.1,g=m.S.acc,o={al:'center',ak:1};
   let y=m.reparte(D.list,p,p,w-p*2,f*1.4,(q,x,yy,cw)=>m.bloque(q,x,yy,cw,o));
   if(D.hours.length){if(D.list.length){y+=f*.6;m.rule(w*.3,y,w*.4,g,.8);y+=f*.5}y=m.horario(p,y,w-p*2,{...o,al:'center'})}
   y=m.social(p,y+(D.social?f*.4:0),w-p*2,o)+p*.8;const b=(d,s)=>m.rect(d,d,w-d*2,y-d*2,'rgba(0,0,0,0)',{stroke:g,strokeWidth:s,name:'Marco'});b(0,f*.1);b(f*.28,f*.04);return y},
  /* tres bloques con ícono grande arriba: dónde, teléfono y horario */
  iconos(m){const {D,f,w,narrow}=m,o={al:'center'},A=D.list.filter(q=>q.addr.length),T=D.list.filter(q=>q.tel.length),own=D.list.filter(q=>q.hours.length),items=[...(A.length?[['map-marker',A,(q,x,y,cw)=>{if(q.name)y=m.text(m.may(q.name),x,y,cw,{...m.tt,size:(m.S.nk||1.3)*.9,al:'center',one:true,name:'Sucursal'});return m.text(q.addr.join('\n'),x,y,cw,{...o,size:.92,name:'Dirección'})}]]:[]),...(T.length?[['whatsapp',T,(q,x,y,cw)=>{if(q.name)y=m.text(m.may(q.name),x,y,cw,{...m.tt,size:(m.S.nk||1.3)*.9,al:'center',one:true,name:'Sucursal'});for(const t of q.tel)y=m.text(t,x,y,cw,{...o,size:1.25,weight:'700',fill:m.S.tel,one:true,name:'Teléfono'});return y}]]:[]),...(D.hours.length?[['clock',[0],(q,x,y,cw)=>m.horario(x,y,cw,{stack:true,al:'center'})]]:own.length?[['clock',own,(q,x,y,cw)=>{if(q.name)y=m.text(q.name,x,y,cw,{al:'center',weight:'700',one:true,name:'Sucursal'});return m.horario(x,y,cw,{list:q.hours,stack:true,al:'center',k:.9})}]]:[])];
   const end=m.reparte(items,0,0,w,f*1.4,([k,l,fn],x,y,cw)=>{const s=narrow?1.35:1.6;m.insignia(k,x+cw/2,y+s*f,s);let yy=y+s*f*2+f*.35;l.forEach((q,i)=>{yy=fn(q,x,yy+(i?f*.35:0),cw)});return yy});return m.social(0,end+(D.social?f*.4:0),w,o)},
  /* cada teléfono en su botón */
  pildoras(m){const {S,D,f,w,narrow}=m;let y=m.reparte(D.list,0,0,w,f*1.6,(q,x,y0,cw)=>{let yy=y0;if(q.name)yy=m.text(m.may(q.name),x,yy,cw,{...m.tt,size:m.S.nk||1.3,al:'center',one:true,name:'Sucursal'})+f*.15;
    const two=!narrow&&q.tel.length===2&&cw>f*22,bw=two?(cw-f*.6)/2:Math.min(cw,f*13);q.tel.forEach((t,i)=>{const bx=two?x+i*(bw+f*.6):x+(cw-bw)/2,at=m.list.length,e=m.withIcon('whatsapp',t,bx+f*.5,yy+f*.42,bw-f,{size:1.25,weight:'700',fill:S.pink,ic:S.pink,al:'center',name:'Teléfono'})+f*.36;m.rect(bx,yy,bw,e-yy,S.pill,{rx:(e-yy)/2,ry:(e-yy)/2,name:'Botón'});m.list.splice(at,0,m.list.pop());if(!two||i)yy=e+f*.35});
    if(q.addr.length)yy=m.text(q.addr.join('\n'),x,yy,cw,{size:.95,al:'center',name:'Dirección'});if(q.hours.length)yy=m.horario(x,yy+f*.2,cw,{list:q.hours,stack:true,al:'center',k:.9});return yy});
   if(D.hours.length){if(D.list.length){y+=f*.45;m.rule(w*.2,y,w*.6);y+=f*.45}y=m.horario(0,y,w,{al:'center'})}return m.social(0,y+(D.social?f*.4:0),w,{al:'center'})},
  /* direcciones arriba, teléfonos en una barra */
  barra(m){const {S,D,f,w,narrow}=m,T=D.list.filter(q=>q.tel.length);let y=m.reparte(D.list.filter(q=>q.addr.length||q.hours.length),0,0,w,f*1.4,(q,x,yy,cw)=>m.bloque({...q,tel:[]},x,yy,cw,{al:'center'}));
   if(D.hours.length)y=m.horario(0,y+(y?f*.35:0),w,{al:'center'});
   if(T.length){if(y)y+=f*.55;const at=m.list.length,e=m.reparte(T,f*.8,y+f*.45,w-f*1.6,f,(q,x,yy,cw)=>{if(q.name&&T.length>1)yy=m.text(q.name,x,yy,cw,{size:.85,weight:'700',fill:S.pink,al:'center',one:true,name:'Sucursal'});const two=!narrow&&q.tel.length===2&&cw>f*21,c=two?cw/2:cw;q.tel.forEach((t,i)=>{const z=m.withIcon('whatsapp',t,x+(two?i*c:0),yy,c,{size:1.3,weight:'700',fill:S.pink,ic:S.pink,al:'center',name:'Teléfono'});if(!two||i)yy=z});return yy})+f*.4;m.rect(0,y,w,e-y,S.pill,{rx:f*.8,ry:f*.8,name:'Barra'});m.list.splice(at,0,m.list.pop());y=e}
   return m.social(0,y+(D.social?f*.4:0),w,{al:'center'})},
  /* sucursales de un lado y tabla de horario del otro */
  mitades(m){const {S,D,f,w,narrow}=m;if(narrow||!D.hours.length||!D.list.length)return HAZ.columnas(m);const lw=w*.56,rx=lw+f*1.6,rw=w-rx;let y=0;
   D.list.forEach((q,i)=>{if(i)y+=f*.5;if(q.name)y=m.text(m.may(q.name),0,y,lw,{...m.tt,size:m.S.nk||1.3,one:true,name:'Sucursal'});if(q.addr.length)y=m.text(q.addr.join('\n'),0,y,lw,{size:.95,name:'Dirección'})+f*.2;
    const two=q.tel.length===2&&lw>f*18,c=two?lw/2:lw;q.tel.forEach((n,k)=>{const e=m.withIcon('whatsapp',n,two?k*c:0,y,c,{size:1.2,weight:'700',fill:S.tel,name:'Teléfono'});if(!two||k)y=e})});
   let r=m.text(m.may('Horario'),rx,0,rw,{...m.tt,size:m.S.nk||1.3,one:true,name:'Título de horario'})+f*.15;const from=m.list.length;
   for(const [d,h] of D.hours){if(d)m.text(d,rx,r,rw*.42,{size:.9,weight:'700',one:true,name:'Días'});const e=m.text(h,rx+(d?rw*.42:0),r,rw*(d?.58:1),{size:.9,al:'right',one:true,name:'Horario'});r=Math.max(e,r+f)+f*.12;m.rule(rx,r,rw,S.ln,.35);r+=f*.2}
   const tx=m.list.slice(from).filter(o=>o.text),z=Math.min(...tx.map(o=>o.fontSize));for(const o of tx){o.set({fontSize:z});o.initDimensions()}
   const end=Math.max(y,r);m.rect(lw+f*.8,f*.2,Math.max(1.5,f*.07),end-f*.4,S.ln,{opacity:.6,name:'Línea'});return m.social(0,end+(D.social?f*.4:0),w,{al:'center'})},
  /* título en un listón y columnas centradas */
  cabecera(m){const {S,D,f,w,narrow}=m,bw=Math.min(w,f*(narrow?12:15)),x=(w-bw)/2,at=m.list.length,e=m.text(S.head,x+f*1.4,f*.3,bw-f*2.8,{...m.tt,size:1.55,fill:S.pink,al:'center',one:true,name:'Título de datos'})+f*.2,n=f*.7;
   const p=new fabric.Path('M '+x+' 0 L '+(x+bw)+' 0 L '+(x+bw-n)+' '+e/2+' L '+(x+bw)+' '+e+' L '+x+' '+e+' L '+(x+n)+' '+e/2+' Z',{fill:S.pill,strokeWidth:0,name:'Listón'});m.list.splice(at,0,p);
   let y=m.reparte(D.list,0,e+f*.5,w,f*1.4,(q,a,yy,cw)=>m.bloque(q,a,yy,cw,{al:'center'}));if(D.hours.length){if(D.list.length){y+=f*.4;m.rule(w*.15,y,w*.7);y+=f*.4}y=m.horario(0,y,w,{al:'center'})}return m.social(0,y+(D.social?f*.4:0),w,{al:'center'})},
  compacto(m){const {D,f,w,narrow}=m;let y=0;
   if(narrow){D.list.forEach((q,i)=>{if(i)y+=f*.6;y=m.bloque(q,0,y,w,{nk:1,ak:.88,tk:1.05})});if(D.hours.length)y=m.horario(0,y+f*.6,w,{k:.9})}
   else{D.list.forEach((q,i)=>{if(i)y+=f*.35;const tw=q.tel.length?w*(q.tel.length>1?.36:.2):0,a=q.addr.join(', '),nw=q.name?w*.17:0;let e=y;if(nw)e=m.text(q.name.toUpperCase(),0,y,nw-f*.6,{weight:'700',fill:m.P.acc,one:true,name:'Sucursal'});if(a)e=Math.max(e,m.text(a,nw,y,w-tw-nw-f,{one:true,name:'Dirección'}));if(tw)e=Math.max(e,m.text(q.tel.join('  ·  '),w-tw,y,tw,{weight:'700',al:'right',one:true,name:'Teléfono'}));if(q.hours.length)e=m.text(q.hours.map(h=>h.join(' ').trim()).join('  ·  '),nw,e,w-nw,{size:.85,one:true,name:'Horario'});y=e});
    /* mismas medidas en todos los renglones */
    for(const k of ['Sucursal','Dirección','Teléfono']){const L=m.list.filter(o=>o.name===k),z=Math.min(...L.map(o=>o.fontSize));for(const o of L){o.set({fontSize:z});o.initDimensions()}}
    if(D.hours.length){if(D.list.length){m.rule(0,y+f*.35,w);y+=f*.7}y=m.text(D.hours.map(h=>h.join(' ').trim()).join('  ·  '),0,y,w,{size:.9,al:'center',one:true,name:'Horario'})}}
   return m.social(0,y+(D.social?f*.3:0),w,{al:narrow?'left':'center'})}
 };

 /* Mide y acomoda en su zona. Sin room, regresa el espacio que necesita; con room, la letra se achica hasta caber. */
 function arma({D,b,tipo,pos,w,h,room,fondo,haz,grad}){
  pos=lugar(pos,w,h);const S=aspecto(tipo,b),liso=!S.bg&&!S.pn,tn=tono(S);if(grad){S.bg=S.pn=null;S.in=S.mx=0;fondo=false}const side=lado(pos),k=Math.min(w,h),MAX=.38,r0=side?room||.36:room||MAX,mx=k*(S.mx||0)*(side?.7:1),px=side?w*r0*.08:w*.05,py=h*.022,pin=k*(S.in||0),pout=S.mx||S.pn?k*.014:0;
  const iw=side?w*r0-px*2-pin-pout:w-px*2-mx*2,top=side?h-py*4-mx*2:h*r0-py*2.6-pin-pout;let f=k*.0255,m,tall;
  for(let g=0;g<30;g++,f*=.95){m=mesa(D,S,f,iw,side);tall=HAZ[haz||S.haz](m);if(tall<=top||f<k*.011)break}
  /* con muchas sucursales estos acomodos saldrían diminutos: se conserva el aspecto y los datos van en columnas */
  if(!haz&&!side&&f<k*(room?.0135:.0175)&&['renglones','iconos','pildoras','mitades','barra'].includes(S.haz))return arma({D,b,tipo,pos,w,h,room,fondo,grad,haz:'columnas'});
  const need=side?r0:Math.min(MAX,Math.max(.12,(tall+py*2.6+pin+pout)/h)),r=room||need,[zx,zy,zw,zh]=zona(pos,r,w,h);
  /* pegado a la orilla de fuera; a los lados, centrado */
  const dy=side?(h-tall)/2:zy+(zh-tall)/2+(pos==='abajo'?1:-1)*(py*.3+(pin-pout)/2),dx=side?px+(pos==='derecha'?pin:pout):px+mx;
  for(const o of m.list){o.set({left:o.left+zx+dx,top:o.top+dy,mrPart:'dato'});o.setCoords()}
  const back=[];
  const tapa=S.bg&&!['boleto'].includes(S.bg[0]);
  if(fondo&&!tapa){const e=side?w*.05:h*.05,x=pos==='derecha'?zx-e:zx,y=pos==='abajo'?zy-e:zy,ww=zw+(side?e:0),hh=zh+(side?0:e),L=side?ww:hh,cut=e/L*1.6,rev=pos==='arriba'||pos==='izquierda',st=[[0,0],[cut,.86],[1,.94]];
   back.push(new fabric.Rect({left:x,top:y,width:ww,height:hh,strokeWidth:0,name:'Franja de datos',mrPart:'dato',fill:new fabric.Gradient({type:'linear',gradientUnits:'pixels',coords:{x1:0,y1:0,x2:side?ww:0,y2:side?0:hh},colorStops:(rev?st.map(([o,a])=>[1-o,a]).reverse():st).map(([offset,a])=>({offset,color:'rgba(12,8,6,'+a+')'}))})}))}
  back.push(...EST.fondo(S,[zx,zy,zw,zh],pos,k,w,h));
  return {list:[...back,...m.list],room:r,pos,tono:tn,liso};
 }
 /* ---------- franja degradada: el color del estilo se funde con la foto, sin orilla ---------- */
 const DIF=.12,OSCURO=['#1d130d','#120b07'],funde=()=>cfg().franja==='degradada';
 function tono(S){const [t,c,c2]=S.bg||[];if(!/^#[0-9a-f]{6}$/i.test(c||''))return null;return t==='grad'?[c,c2]:t==='brillo'?[c2,c]:[c,mrFranja.mezcla(c,'#000000',lum(c)>.35?.06:.22)]}
 /* la capa del diseño toma el color y la medida; sin color propio conserva el que ya tenía el diseño */
 const viste=(t,pos,room)=>{if(window.mrFranja)mrFranja.viste({pos,room,dif:DIF},t,OSCURO)};
 const marca=(room,p)=>{const o=canvas.getObjects().slice().reverse().find(x=>x.name==='Ambiente IA'||x.name==='Fondo original');if(o)o.mrZona={pos:p,room}};
 // Contrato del generador: la IA deja libre justo el tamaño que mide la plantilla elegida.
 const de=(b,tipo,pos)=>{const grad=funde(),D=datos(b),mem=new Map(),need=async(w,h)=>{await listas(b,tipo);const k=w/h;if(!mem.has(k))mem.set(k,arma({D,b,tipo,pos,w,h,grad}).room);return mem.get(k)};
  /* la vista previa puede medir unos pixeles distinto: la zona se toma por proporción */
  const near=async(w,h)=>{for(const [k,r] of mem)if(Math.abs(k-w/h)<.02)return r;return need(w,h)};
  const o={hold:true,foto:false,pos:(w,h)=>lugar(pos,w,h),room:need,/* foto: la foto original sigue debajo y hace falta oscurecer la zona */
   bake:async url=>{const im=await loadImg(url),w=im.naturalWidth,h=im.naturalHeight,c=new fabric.StaticCanvas(null,{width:w,height:h,renderOnAddRemove:false,enableRetinaScaling:false});try{const x=arma({D,b,tipo,pos,w,h,room:await near(w,h),fondo:o.foto,grad});c.add(new fabric.Image(im,{left:0,top:0}),...(grad&&(x.tono||o.foto)?[mrFranja.trazo({pos:x.pos,room:x.room,dif:DIF},x.tono||OSCURO,w,h)]:[]),...x.list);c.renderAll();return c.toDataURL({format:'png'})}finally{c.dispose()}},
   add:async()=>{const r=await near(W,H),x=arma({D,b,tipo,pos,w:W,h:H,room:r,fondo:o.foto,grad});canvas.remove(...canvas.getObjects().filter(o=>o.mrPart==='dato'));marca(r,x.pos);canvas.add(...x.list);if(grad&&(x.tono||o.foto))viste(x.tono,x.pos,r);else if(window.mrFranja)mrFranja.crea();canvas.requestRenderAll()}};return o};

 /* ---------- galería con los datos reales ---------- */
 let turno=0;
 function mini(D,b,tipo,pos,w,h,room){const K=220/w,c=new fabric.StaticCanvas(null,{width:220,height:Math.round(h*K),renderOnAddRemove:false,enableRetinaScaling:false});c.setZoom(K);
  const grad=funde(),x=arma({D,b,tipo,pos,w,h,room,grad}),[a,y,ww,hh]=zona(x.pos,x.room,w,h),cx=x.pos==='izquierda'?(ww+w)/2:x.pos==='derecha'?a/2:w/2,cy=x.pos==='abajo'?y/2:x.pos==='arriba'?(hh+h)/2:h/2,R=Math.min(lado(x.pos)?w-ww:w,lado(x.pos)?h:h-hh)*.32;
  c.add(new fabric.Rect({left:0,top:0,width:w,height:h,fill:'#6d4a2c',strokeWidth:0}),new fabric.Circle({radius:R,left:cx,top:cy,originX:'center',originY:'center',fill:'#a9764a'}),new fabric.Circle({radius:R*.7,left:cx,top:cy,originX:'center',originY:'center',fill:'#c99763'}),grad||x.liso?mrFranja.trazo({pos:x.pos,room:x.room,dif:grad?DIF:.05},grad&&x.tono||OSCURO,w,h):new fabric.Rect({left:a,top:y,width:ww,height:hh,fill:'#150e0a',strokeWidth:0}),...x.list);
  c.renderAll();const u=c.toDataURL({format:'jpeg',quality:.86});c.dispose();return u}
 // Cada muestra se dibuja (y baja su letra) hasta que se asoma en pantalla.
 const ojo=new WeakMap();
 async function galeria(wrap,op){const {b,tipo,pos,w=W,h=H,room,pick,dibuja}=op,t=++turno;wrap.dataset.t=t;const D=datos(b)||EJEMPLO,grid=wrap.querySelector('.acLista')||(()=>{const c=document.createElement('div'),g=document.createElement('div');c.className='acFiltro';g.className='acLista';g.setAttribute('role','group');wrap.replaceChildren(c,g);return g})(),chips=wrap.querySelector('.acFiltro');
  if(!dibuja){let f=wrap.querySelector('.acFranja');if(!f){f=document.createElement('div');f.className='acFranja';f.setAttribute('role','group');f.setAttribute('aria-label','Fondo de los datos');f.innerHTML='<button type="button" data-f=""><i></i>Con su borde</button><button type="button" data-f="degradada"><i></i>Degradada</button>';wrap.prepend(f)}
   for(const x of f.children){x.setAttribute('aria-pressed',String((x.dataset.f==='degradada')===funde()));x.onclick=()=>{guarda({franja:x.dataset.f});galeria(wrap,{...op,tipo:grid.querySelector('[aria-pressed=true]')?.dataset.k||tipo}).catch(e=>console.error(e))}}}
  if(!grid.children.length){grid.append(...TIPOS.map(([k,n,g])=>{const x=document.createElement('button'),im=new Image(),s=document.createElement('small');x.type='button';x.dataset.k=k;x.dataset.g=g;im.alt='';s.textContent=n;x.append(im,s);return x}));
   chips.append(...[['','Todos · '+TIPOS.length],...Object.entries(EST.G)].map(([g,n])=>{const x=document.createElement('button');x.type='button';x.dataset.g=g;x.textContent=n;x.setAttribute('aria-pressed',String(!g));x.onclick=()=>{for(const y of chips.children)y.setAttribute('aria-pressed',String(y===x));for(const y of grid.children)y.hidden=!!g&&y.dataset.g!==g;grid.scrollLeft=0};return x}))}
  ojo.get(wrap)?.disconnect();const cola=[];let busy=false;
  const sigue=async()=>{if(busy)return;busy=true;while(cola.length&&wrap.dataset.t==t){const x=cola.shift();try{await listas(b,x.dataset.k);x.firstChild.src=dibuja?dibuja(x.dataset.k):mini(D,b,x.dataset.k,pos,w,h,room)}catch(e){console.error('acomodo',x.dataset.k,e)}await new Promise(r=>setTimeout(r))}busy=false};
  const eye=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){eye.unobserve(e.target);cola.push(e.target)}sigue()},{rootMargin:'250px'});ojo.set(wrap,eye);
  for(const x of grid.children){x.firstChild.style.aspectRatio=w+'/'+h;x.setAttribute('aria-pressed',String(x.dataset.k===tipo));x.onclick=()=>{for(const y of grid.children)y.setAttribute('aria-pressed',String(y===x));pick(x.dataset.k)};eye.observe(x)}
  const cur=grid.querySelector('[aria-pressed=true]');if(cur&&grid.scrollWidth>grid.clientWidth)grid.scrollLeft=Math.max(0,cur.offsetLeft-grid.offsetLeft-60)}

 /* ---------- ventana para el diseño abierto ---------- */
 const dlg=document.createElement('dialog');dlg.id='dlgAcomodo';
 dlg.innerHTML=`<div class="dh"><h2>📐 Datos del negocio</h2><button type="button" id="acX" aria-label="Cerrar">✕</button></div><div class="db">
  <label>Cliente<select id="acCli"></select></label>
  <div class="acHead">¿Dónde van?</div><div id="acPos" class="acPos" role="group" aria-label="Dónde van los datos"></div>
  <div class="acHead">Elige el estilo</div><div id="acTipos" class="acTipos acAlto" aria-label="Estilo de los datos"></div>
  <p id="acNote" class="muted" role="status"></p></div><div class="df"><button type="button" id="acDel">Quitar datos</button><button type="button" class="pri" id="acGo">Poner en mi diseño · gratis</button></div>`;
 document.body.append(dlg);
 const cfg=()=>({tipo:'renglones',pos:'abajo',...(store.get('acomodo',{})||{})}),guarda=x=>store.set('acomodo',{...cfg(),...x});
 function botones(wrap,cur,pick){wrap.replaceChildren(...LUGARES.map(([k,n])=>{const x=document.createElement('button');x.type='button';x.dataset.k=k;x.innerHTML='<i class="ac-'+k+'"></i>'+n;x.setAttribute('aria-pressed',String(k===cur));x.onclick=()=>{for(const y of wrap.children)y.setAttribute('aria-pressed',String(y===x));pick(k)};return x}))}
 let tipo,pos,libre=null;
 const suyos=()=>canvas.getObjects().filter(o=>o.mrPart==='dato');
 function pinta(){const b=brandById(get('acCli').value),D=datos(b);
  get('acNote').textContent=(!b?'Sin cliente se ponen datos de ejemplo: toca cada texto para cambiarlo antes de publicar.':!D?'Este cliente no tiene datos guardados. Se ponen de ejemplo; agrégalos en Marca o cámbialos en tu diseño.':D.more?'Se muestran las primeras 4 sucursales.':'')+(lado(pos)&&lugar(pos,W,H)==='abajo'?' En historias los datos van abajo, porque a un lado la letra quedaría muy chica.':'')+(libre&&libre.pos===lugar(pos,W,H)?' Tu diseño ya tiene ese espacio libre.':'');
  get('acDel').hidden=!suyos().length;galeria(get('acTipos'),{b,tipo,pos,room:libre&&libre.pos===lugar(pos,W,H)?libre.room:undefined,pick:k=>{tipo=k}}).catch(e=>console.error(e))}
 async function abre(){await loadBrands();const s=get('acCli'),want=s.value||store.get('genClient','')||'';s.replaceChildren(new Option('Sin cliente · datos de ejemplo',''),...brands.map(b=>new Option(b.name||'Cliente',b.id)));s.value=brands.some(b=>b.id===want)?want:brands.length===1?brands[0].id:'';
  libre=canvas.getObjects().map(o=>o.mrZona).filter(Boolean).pop()||null;({tipo,pos}=cfg());if(libre)pos=libre.pos;botones(get('acPos'),pos,k=>{pos=k;pinta()});if(!dlg.open)dlg.showModal();pinta()}
 get('acX').onclick=()=>dlg.close();get('acCli').onchange=pinta;
 get('acDel').onclick=()=>{canvas.discardActiveObject();canvas.remove(...suyos());canvas.requestRenderAll();histLabel='Quitar datos';pushHistory();renderLayers();dlg.close()};
 get('acGo').onclick=async()=>{try{const b=brandById(get('acCli').value)||null;await listas(b,tipo);guarda({tipo,pos});const p=lugar(pos,W,H),same=libre&&libre.pos===p,grad=funde()&&!!window.mrFranja,vieja=window.mrFranja&&mrFranja.hay();
  /* un degradado puesto antes no debe asomarse detrás de una franja con borde */
  if(!grad&&vieja&&!libre&&(vieja.mrFranja.pos!==p||!!EST.by(tipo)[4].bg))canvas.remove(vieja);
  const x=arma({D:datos(b)||EJEMPLO,b,tipo,pos,w:W,h:H,room:same?libre.room:undefined,grad,fondo:!same&&!(window.mrFranja&&mrFranja.hay())});
  canvas.discardActiveObject();canvas.remove(...suyos());if(grad)viste(x.tono,x.pos,x.room);canvas.add(...x.list);canvas.requestRenderAll();histLabel='Datos del negocio';pushHistory();renderLayers();dlg.close();toast('Datos listos. Toca cualquiera para moverlo o cambiarlo. Con Deshacer regresas.',6000)}catch(e){alertErr(e)}};
 const tool=get('tStickers');if(tool){const x=document.createElement('button');x.id='tDatos';x.title='Dirección, teléfonos y horarios ya acomodados';x.innerHTML='<span class="i">📐</span>Datos del negocio';x.onclick=()=>abre().catch(alertErr);tool.after(x)}
 /* para cuando los datos los dibuja la IA: el mismo acomodo, descrito en palabras */
 const DICE={renglones:'un renglón por sucursal, con todo alineado a la izquierda en dos columnas exactas: nombre y dirección en una, teléfonos en la otra; el horario debajo; líneas finas entre renglones',columnas:'una columna por sucursal y otra para el horario, de igual ancho, alineadas arriba y separadas por líneas verticales finas',centrado:'cada sucursal en su columna con el texto centrado, y el horario centrado debajo de una línea fina',telefono:'los teléfonos muy grandes y gruesos como protagonistas, con la dirección pequeña debajo y el horario al final',tarjetas:'cada sucursal dentro de una tarjeta blanca de esquinas redondeadas y mismo tamaño, con texto oscuro, y el horario en otra tarjeta',color:'una franja sólida con el color de la marca, el horario en una pastilla de color contrastante y las sucursales en columnas con texto blanco',elegante:'dentro de un marco dorado fino, nombres en letra serif con mayúsculas y todo centrado con mucho aire',iconos:'tres bloques en columnas (ubicación, teléfonos y horario), cada uno con su ícono dentro de un círculo arriba y el texto centrado',pildoras:'una columna por sucursal con cada teléfono dentro de un botón redondeado y la dirección debajo; el horario al final',barra:'direcciones y horario arriba, y todos los teléfonos en una barra de color redondeada',mitades:'las sucursales a la izquierda y una tabla de horario a la derecha, separadas por una línea vertical',cabecera:'un listón corto con un título breve arriba y las sucursales en columnas centradas debajo; el horario al final',compacto:'un solo renglón pequeño por sucursal y el horario en otro renglón'};
 const dice=(tipo,p)=>'\nDATOS DE CONTACTO: agrúpalos todos en una zona limpia y oscura o de color sólido '+({abajo:'en la parte inferior, a todo el ancho',arriba:'en la parte superior, a todo el ancho',izquierda:'en una columna al lado izquierdo, de arriba a abajo',derecha:'en una columna al lado derecho, de arriba a abajo'})[p]+'. Acomodo: '+(DICE[EST.by(tipo)[3]]||DICE.renglones)+(funde()?'. Fondo de esa zona: '+(t=>t?'color '+t[0]:'oscuro')(tono(aspecto(tipo,null)))+' que se funde poco a poco con la foto, sin orilla, línea ni corte':EST.by(tipo)[5]?'. Diseño de esa zona: '+EST.by(tipo)[5]:'')+(lado(p)?'; como la columna es angosta, apila los bloques uno debajo de otro':'')+'. Ni el protagonista ni el título invaden esa zona, y ningún dato queda fuera de ella. Copia teléfonos, números y direcciones carácter por carácter, sin repetirlos.';
 // Los datos correctos en un renglón, para compararlos con lo que dibujó la IA.
 const repaso=b=>{const D=datos(b);if(!D)return '';const hs=h=>h.map(q=>q.join(' ').trim());return [...D.list.flatMap(x=>[...x.tel,x.addr.join(', '),...hs(x.hours)]),...hs(D.hours),D.social].filter(Boolean).join(' · ').replace(/\.$/,'')};
 window.mrAcomodos={pinta,taller:{mesa,HAZ,aspecto,colores,lum,EJEMPLO},repaso,listas,dice,datos,arma,de,galeria,botones,cfg,guarda,abre,lugar,lado,marca};
})();
