// Medidas para crear diseños: plantillas de redes e imprenta, medida personalizada y «Mis medidas».
// Una medida viaja como clave de texto: "1640x624" o "2551x3295@300" (los dpi conservan los centímetros al imprimir).
(()=>{
 const LIB='misMedidas',MIN=100,MAXLADO=8000,MAXAREA=16.7e6;/* más puntos que eso no abren en iPhone */
 const DPIS=[300,200,150,100,72,50,36,25,18,12];
 // Imprenta: [nombre, ancho cm, alto cm, dpi máximo]
 const IMP=[['Carta',21.6,27.9,300],['Carta horizontal',27.9,21.6,300],['Media carta / volante',14,21.6,300],['Cuarto de carta',10.8,14,300],['A4',21,29.7,300],['Tabloide',27.9,43.2,200],['Tarjeta de presentación',9,5,300],['Postal / invitación',10,15,300],['Tríptico abierto',27.9,21.6,300],['Póster',45,60,150],['Póster grande',60,90,150],['Lona 90 × 60 cm',90,60,100],['Lona 1 × 1 m',100,100,100],['Lona 2 × 1 m',200,100,72],['Lona 3 × 1.5 m',300,150,50],['Espectacular 12 × 7 m',1200,700,12]];
 const REDES_MAS=[['Pantallas y web',[['Horizontal HD',1920,1080],['Pantalla vertical',1080,1920],['Banner ancho',2400,800],['Menú para pantalla 4K',3840,2160]]]];
 const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
 const boton=(x,f,c)=>{const b=el('button',c,x);b.type='button';b.onclick=f;return b};
 const num=v=>parseFloat(String(v).trim().replace(',','.'))||0,bonito=v=>String(+(+v).toFixed(2));
 const clave=m=>m.w+'x'+m.h+(m.d?'@'+m.d:'');
 const lee=k=>{const m=/^(\d{2,5})x(\d{2,5})(?:@(\d{1,3}))?$/.exec(k||'');return m?[+m[1],+m[2],m[3]?+m[3]:0]:null};
 const enCm=(a,b,tope=300)=>{const d=DPIS.find(q=>q<=tope&&a/2.54*q*(b/2.54*q)<=MAXAREA&&Math.max(a,b)/2.54*q<=MAXLADO)||DPIS[DPIS.length-1];return {w:Math.round(a/2.54*d),h:Math.round(b/2.54*d),d,a,b}};
 const grupos=()=>[...SIZE_GROUPS.filter(g=>g[0]!=='Otros').map(([g,l])=>[g,l.map(([n,w,h,,guia])=>({n:g+' · '+n,corto:n,w,h,guia}))]),
  ...REDES_MAS.map(([g,l])=>[g,l.map(([n,w,h])=>({n,corto:n,w,h}))]),['Para imprimir',IMP.map(([n,a,b,d])=>({n,corto:n,...enCm(a,b,d)}))]];
 const mias=()=>{const l=store.get(LIB,[]);return Array.isArray(l)?l.filter(m=>m&&m.n&&lee(clave(m))):[]};
 const dice=m=>m.a?bonito(m.a)+' × '+bonito(m.b)+' cm':m.w+' × '+m.h+' px';
 const usadas=new Map();
 const nombre=k=>{const x=[...usadas.values(),...mias(),...grupos().flatMap(g=>g[1])].find(m=>clave(m)===k);if(x)return x.n;const m=lee(k);return m?'Personalizada '+(m[2]?bonito(m[0]/m[2]*2.54)+' × '+bonito(m[1]/m[2]*2.54)+' cm':m[0]+' × '+m[1]):''};

 // Dibujito con la proporción de la medida.
 const figura=(w,h,lado=34)=>{const i=el('i','mdFig'),k=lado/Math.max(w,h);i.style.width=Math.max(5,Math.round(w*k))+'px';i.style.height=Math.max(5,Math.round(h*k))+'px';i.setAttribute('aria-hidden','true');return i};

 const dlg=el('dialog');dlg.id='dlgMed';dlg.setAttribute('aria-labelledby','mdT');
 dlg.innerHTML=`<div class="dh"><h2 id="mdT">📐 Elige la medida</h2><button type="button" id="mdX" aria-label="Cerrar">✕</button></div>
 <div class="mdTabs" role="group" aria-label="Cómo elegir"><button type="button" data-md="plan">Plantillas</button><button type="button" data-md="pers">Medida personalizada</button></div>
 <div class="db"><div id="mdPlan"></div><div id="mdPers">
  <div class="mdU" role="group" aria-label="Unidad"><button type="button" data-u="px">Píxeles</button><button type="button" data-u="cm">Centímetros</button><button type="button" data-u="m">Metros</button><button type="button" data-u="in">Pulgadas</button></div>
  <div class="mdWH"><label>Ancho<input id="mdW" inputmode="decimal" autocomplete="off" maxlength="8"></label><button type="button" id="mdGira" aria-label="Cambiar ancho por alto" title="Cambiar ancho por alto">⇄</button><label>Alto<input id="mdH" inputmode="decimal" autocomplete="off" maxlength="8"></label></div>
  <div id="mdVe"></div><p id="mdInfo" role="status"></p>
  <label class="mdChk"><input type="checkbox" id="mdSave"> Guardar en «Mis medidas»</label><label id="mdNomBox" hidden>Nombre<input id="mdNom" maxlength="40" autocomplete="off" placeholder="Ej. Lona del Pastorcito"></label></div></div>
 <div class="df" id="mdPie"><button type="button" class="pri" id="mdOk">Usar esta medida</button></div>`;
 document.body.append(dlg);const q=s=>dlg.querySelector(s);
 let elige=null,unidad='px',ahora='';
 const CM={cm:1,m:100,in:2.54};
 function medida(){const a=num(q('#mdW').value),b=num(q('#mdH').value);if(!(a>0&&b>0))return {mal:'Escribe el ancho y el alto.'};
  let m;if(unidad==='px')m={w:Math.round(a),h:Math.round(b)};else{const x=a*CM[unidad],y=b*CM[unidad];if(Math.max(x,y)>3000)return {mal:'Es demasiado grande. El máximo es 30 metros por lado.'};m=enCm(x,y)}
  if(Math.max(a,b)/Math.min(a,b)>10)return {mal:'Es demasiado alargada. Un lado puede medir hasta 10 veces el otro.'};
  if(Math.min(m.w,m.h)<MIN)return {mal:unidad==='px'?'Cada lado debe medir al menos '+MIN+' píxeles.':'Es demasiado chica. Cada lado debe medir al menos 1 cm.'};
  if(unidad==='px'&&(Math.max(m.w,m.h)>MAXLADO||m.w*m.h>MAXAREA))return {mal:'Es demasiado grande para el celular. Prueba con menos píxeles, por ejemplo la mitad de cada lado.'};
  return m}
 function ver(){const m=medida(),v=q('#mdVe'),i=q('#mdInfo');v.replaceChildren();q('#mdOk').disabled=!!m.mal;i.classList.toggle('bad',!!m.mal);
  for(const b of dlg.querySelectorAll('[data-u]'))b.setAttribute('aria-pressed',String(b.dataset.u===unidad));q('#mdNomBox').hidden=!q('#mdSave').checked;
  if(m.mal){i.textContent=m.mal;return m}
  v.append(figura(m.w,m.h,84));const r=m.w/m.h;
  i.textContent=(r>1.05?'Horizontal':r<.95?'Vertical':'Cuadrada')+' · '+(m.d?dice(m)+' a '+m.d+' dpi ('+m.w+' × '+m.h+' px)':dice(m))+(r>3||r<1/3?'. Es muy alargada: la IA la dibuja menos alargada y se recorta.':'');return m}
 function tab(t){for(const b of dlg.querySelectorAll('[data-md]'))b.setAttribute('aria-pressed',String(b.dataset.md===t));q('#mdPlan').hidden=t!=='plan';q('#mdPers').hidden=q('#mdPie').hidden=t==='plan';q('.db').scrollTop=0;if(t==='pers')ver()}
 function usa(m){const f=elige;usadas.set(clave(m),m);dlg.close();f?.({...m,k:clave(m)})}
 function plantillas(){const out=[],carta=(m,x)=>{const d=el('div','mdCar'),b=boton('',()=>usa(m)),f=el('span');f.append(figura(m.w,m.h));b.append(f,el('b',null,m.corto||m.n),el('small',null,dice(m)));b.setAttribute('aria-pressed',String(clave(m)===ahora));d.append(b);if(x)d.append(x);return d};
  const junta=(t,l)=>{const g=el('div','mdGrid');g.append(...l);out.push(el('h3',null,t),g)};
  const m=mias();if(m.length)junta('Mis medidas',m.map(x=>{const b=boton('🗑',()=>{if(!confirm('¿Borrar la medida «'+x.n+'»?'))return;store.set(LIB,mias().filter(y=>y.id!==x.id));plantillas()},'mdDel');b.setAttribute('aria-label','Borrar '+x.n);return carta(x,b)}));
  for(const [t,l] of grupos())junta(t,l.map(x=>carta(x)));q('#mdPlan').replaceChildren(...out)}
 function abre({modo='plan',actual='',listo}){elige=listo;ahora=actual;const a=lee(actual)||[W,H,DPI>72?DPI:0];unidad=a[2]?'cm':'px';
  q('#mdW').value=a[2]?bonito(+(a[0]/a[2]*2.54).toFixed(1)):a[0];q('#mdH').value=a[2]?bonito(+(a[1]/a[2]*2.54).toFixed(1)):a[1];
  q('#mdSave').checked=false;q('#mdNom').value='';plantillas();tab(modo);if(!dlg.open)dlg.showModal()}
 q('#mdX').onclick=()=>dlg.close();
 for(const b of dlg.querySelectorAll('[data-md]'))b.onclick=()=>tab(b.dataset.md);
 for(const b of dlg.querySelectorAll('[data-u]'))b.onclick=()=>{const u=b.dataset.u;if(u===unidad)return;
  /* entre centímetros, metros y pulgadas se convierte; con píxeles se empieza de nuevo */
  const vale=['#mdW','#mdH'].map(s=>num(q(s).value));if(CM[u]&&CM[unidad])['#mdW','#mdH'].forEach((s,i)=>q(s).value=vale[i]?bonito(vale[i]*CM[unidad]/CM[u]):'');
  else{q('#mdW').value={px:1080,cm:20,m:2,in:8}[u];q('#mdH').value={px:1350,cm:30,m:1,in:10}[u]}unidad=u;ver()};
 for(const s of ['#mdW','#mdH']){q(s).oninput=ver;q(s).onfocus=e=>e.target.select()}
 q('#mdSave').onchange=()=>{ver();if(q('#mdSave').checked)q('#mdNom').focus()};
 q('#mdGira').onclick=()=>{const a=q('#mdW').value;q('#mdW').value=q('#mdH').value;q('#mdH').value=a;ver()};
 q('#mdOk').onclick=()=>{const m=ver();if(m.mal)return;m.n='Personalizada '+dice(m);
  if(q('#mdSave').checked){m.n=q('#mdNom').value.trim()||dice(m);m.id=Date.now().toString(36);store.set(LIB,[m,...mias().filter(x=>x.n!==m.n)].slice(0,40));toast('«'+m.n+'» quedó en Mis medidas.')}
  usa(m)};

 // Los dos botones que van en cada sección de medidas.
 const botones=(listo,actual=()=>'')=>[['📐 Plantillas','plan'],['✏️ Medida personalizada','pers']].map(([t,modo])=>boton(t,()=>abre({modo,actual:actual(),listo}),'mdMas'));

 // Proporción que de verdad entrega quien dibuja; lo que sobra se recorta parejo de las dos orillas.
 function real(w,h){if(useMuse()||!useGemini()){const [a,b]=(useMuse()?museSize(w,h,settings.quality):apiSize(settings.model,w,h,settings.quality)).split('x');return a/b}return GEM_AR.find(a=>a[0]===gemAspect(w,h))[1]}
 function aviso(w,h){const r=real(w,h),t=w/h,s=r>t?1-t/r:1-r/t;if(s<.03)return '';const p=Math.ceil(s*50)+1;
  return ' MUY IMPORTANTE: al final se recorta el '+p+'% '+(r>t?'de la orilla izquierda y el '+p+'% de la derecha':'de arriba y el '+p+'% de abajo')+'. En esas orillas pon solo la continuación del fondo; todos los textos, el producto y los adornos importantes van completos en la parte central.'}
 async function recorta(url,w,h){const im=await loadImg(url),iw=im.naturalWidth,ih=im.naturalHeight,t=w/h;if(Math.abs(iw/ih/t-1)<.02)return url;
  const cw=Math.min(iw,ih*t),ch=Math.min(ih,iw/t),c=el('canvas');c.width=Math.round(cw);c.height=Math.round(ch);c.getContext('2d').drawImage(im,(iw-cw)/2,(ih-ch)/2,cw,ch,0,0,c.width,c.height);return c.toDataURL('image/png')}
 window.mrMedidas={abre,botones,lee,nombre,clave,aviso,recorta,frase:k=>{const m=lee(k);return m&&(m[0]>m[1]*1.05?'horizontal':m[1]>m[0]*1.05?'vertical':'cuadrado')+' de '+nombre(k)+', proporción exacta '+m[0]+':'+m[1]}};

 /* ---- secciones que ya existían ---- */
 const get=id=>document.getElementById(id);
 // Diseño nuevo y Cambiar tamaño: llenan las casillas de siempre.
 function llena(pre,m){const s=get(pre+'Dpi'),d=m.a&&[...s.options].map(x=>+x.value).sort((a,b)=>b-a).find(x=>x<=m.d),u=d?'cm':'px';/* lo más grande no cabe en las resoluciones de la lista: va en píxeles */
  get(pre+'Unit').value=u;get(pre+'Unit').dispatchEvent(new Event('focus'));if(d)s.value=String(d);
  get(pre+'W').value=d?bonito(m.a):m.w;get(pre+'H').value=d?bonito(m.b):m.h;unitUI(pre)}
 const filaDe=(id,antes,listo)=>{const d=el('div','mdFila');d.id=id;d.append(...botones(listo));antes.before(d)};
 filaDe('mdNuevo',get('newPreset').closest('label'),m=>{const s=get('newPreset'),v='px:'+m.w+'x'+m.h,o=!m.a&&[...s.options].find(x=>x.value===v&&(x.dataset.g||'')===(m.guia||''));if(o)o.selected=true;else s.value='custom';llena('new',m)});
 filaDe('mdCambia',get('rsGrid'),m=>{for(const x of document.querySelectorAll('#rsGrid .tcard'))x.style.borderColor='';rsGuide=m.guia||null;llena('rs',m);get('rsInfo').scrollIntoView({block:'center'})});
 // Todos los tamaños: lo elegido se agrega a la lista ya marcado.
 filaDe('mdTodos',get('asList'),m=>{const k='m'+m.k.replace('@','-');const on=new Set([...document.querySelectorAll('#asList input:checked')].map(x=>x.dataset.as));on.add(k);
  if(!ALL_SIZES.some(x=>x[0]===k))ALL_SIZES.push([k,m.n.replace(/[<>&"]/g,''),m.w,m.h,true,m.d]);asRender();for(const x of document.querySelectorAll('#asList input'))x.checked=on.has(x.dataset.as);document.querySelector('[data-as="'+k+'"]').scrollIntoView({block:'nearest'})});
 // Pedido para ChatGPT.
 filaDe('mdGpt',get('gptFmt').closest('.grid2'),m=>opcion(get('gptFmt'),m.k));
 function opcion(sel,k){let o=[...sel.options].find(x=>x.value===k);if(!o){o=new Option(nombre(k)+(/\d/.test(nombre(k))?'':' · '+lee(k).slice(0,2).join(' × ')),k);sel.add(o)}sel.value=k}
 mrMedidas.opcion=opcion;
})();
