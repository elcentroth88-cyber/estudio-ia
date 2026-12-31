// Diseño completo → "Por partes": un solo diseño armado por capas.
// La IA hace el fondo, mejora las fotos y dibuja el título; los datos los pone la app, sin costo y sin errores.
(()=>{
 const get=id=>document.getElementById(id),box=get('mrPedido'),dlg=get('dlgGen'),tabs=get('pdTabs');
 if(!box||!tabs)return;
 if(!EXTRA.includes('mrPart'))EXTRA.push('mrPart');
 const tabBtn=document.createElement('button');tabBtn.type='button';tabBtn.textContent='🧱 Por partes';tabBtn.setAttribute('aria-pressed','false');tabs.append(tabBtn);
 const STEPS=[['fondo','Fondo'],['foto','Fotos'],['titulo','Título'],['dato','Datos']];
 const pane=document.createElement('div');pane.id='ppPane';
 const card=(k,i,body)=>`<section class="ppStep" id="pp-${k}"><h3><span>${i+1}</span>${STEPS[i][1]}<i></i></h3>${body}</section>`;
 pane.innerHTML=`<p class="mjTip" id="ppNow"></p>
  <label>Calidad de la IA<select id="ppQ"><option value="medium">Media · recomendada</option><option value="high">Alta · cuesta más</option></select></label>`
 +card('fondo',0,`<label>¿Qué imagen quieres de fondo?<textarea id="ppScene" rows="3" maxlength="900" placeholder="Ej. tacos al pastor en una mesa de madera, trompo con fuego atrás"></textarea></label>
  <label>Dejar espacio libre<select id="ppRoom"><option value="both">Arriba y abajo (título y datos)</option><option value="top">Solo arriba</option><option value="bottom">Solo abajo</option><option value="center">Al centro, para mis fotos</option></select></label>
  <p class="pdHead">¿Qué estilo imitar?</p><div id="ppStyles" role="group" aria-label="Qué estilo imitar en el fondo"></div>
  <div class="ppRow"><button type="button" class="pri" id="ppBgAi"></button><button type="button" id="ppBgOwn">Usar mi foto · gratis</button></div><input type="file" id="ppBgFile" accept="image/*" hidden>`)
 +card('foto',1,`<p class="mjTip">Agrega tus fotos reales. Mejorar con IA sirve para comida y productos; si salen personas, usa Arreglar luz, porque la IA puede cambiarles la cara. Quita el fondo al final.</p><div id="ppPhotos"></div>
  <div class="ppRow"><button type="button" id="ppAdd">＋ Agregar fotos</button></div><input type="file" id="ppFiles" accept="image/*" multiple hidden>`)
 +card('titulo',2,`<label>Texto del título<input id="ppTitle" maxlength="60" placeholder="Ej. 2x1 en tacos"></label>
  <label>Estilo<select id="ppLet"></select></label><button type="button" id="ppLetMio">＋ Subir una letra que me guste</button>
  <div class="ppRow"><button type="button" class="pri" id="ppTitleAi"></button><button type="button" id="ppTitleFree">Con tipografía · gratis</button></div>`)
 +card('dato',3,`<label id="ppCliRow">Cliente<select id="ppCli"></select></label><div id="ppData"></div>
  <label id="ppLookRow">Estilo<select id="ppLook"></select></label>
  <div class="ppRow"><button type="button" class="pri" id="ppDataGo">Poner datos · gratis</button><button type="button" id="ppAcom">📐 Elegir acomodo</button><button type="button" id="ppMore">Más stickers</button></div>`);
 tabs.after(pane);
 const bar=document.createElement('nav');bar.id='ppBar';bar.hidden=true;bar.setAttribute('aria-label','Armar por partes');
 bar.innerHTML=STEPS.map(([k,n],i)=>`<button type="button" data-k="${k}"><b>${i+1}</b>${n}</button>`).join('')+'<button type="button" class="x" aria-label="Terminar por partes">✕</button>';document.body.append(bar);

 let on=false,running=false;const parts=k=>canvas.getObjects().filter(o=>o.mrPart===k&&!o.temp);
 const photosOf=()=>canvas.getObjects().filter(o=>isImg(o)&&!o.temp&&!o.placeholder&&!['fondo','titulo','logo'].includes(o.mrPart)&&!/^(Diseño IA|Letras IA)/.test(o.name||''));
 const price=m=>IMG_PRICE[get('ppQ').value];
 let sty='';const styOf=()=>sty&&mrStyleList().find(x=>x.id===sty)||null;
 const has=k=>k==='foto'?photosOf().length>0:parts(k).length>0;
 function paint(){
  get('ppBgAi').textContent='✨ '+(parts('fondo').length?'Cambiar fondo':'Crear fondo')+' con '+engineName()+' · $'+(styOf()?costoImagen(get('ppQ').value,W,H,Math.min(2,styOf().imgs.length)):price(settings.model)).toFixed(2);
  get('ppTitleAi').textContent='✨ '+(parts('titulo').length?'Cambiar título':'Crear título')+' con '+engineName()+' · $'+(mrMios.por(get('ppLet').value)?costoImagen(get('ppQ').value,1024,1024,1):price(transpModel())).toFixed(2);
  get('ppBgAi').disabled=running||!get('ppScene').value.trim();get('ppTitleAi').disabled=get('ppTitleFree').disabled=running||!get('ppTitle').value.trim();
  for(const [k] of STEPS){const ok=has(k);pane.querySelector('#pp-'+k+' h3 i').textContent=ok?'✓ Listo':'';bar.querySelector('[data-k='+k+']').classList.toggle('ok',ok)}
  get('ppNow').textContent='Todo se agrega al diseño que tienes abierto ('+W+' × '+H+'). Puedes hacer los pasos en el orden que quieras y repetir solo uno. Precios aproximados.';
 }
 (window.mrPrecios=window.mrPrecios||[]).push(paint);
 const barShow=()=>{bar.hidden=!on||!!canvas.getActiveObject()||!!document.querySelector('dialog[open]')||running;if(!bar.hidden)paint()};
 for(const e of ['selection:created','selection:updated','selection:cleared','object:removed'])canvas.on(e,()=>setTimeout(barShow,0));
 document.addEventListener('close',()=>setTimeout(barShow,0),true);
 new MutationObserver(()=>{if(dlg.open&&on){pdTab(2);safe(fill())}setTimeout(barShow,0)}).observe(dlg,{attributes:true,attributeFilter:['open']});
 const safe=p=>Promise.resolve(p).catch(alertErr);
 tabBtn.onclick=()=>{on=true;pdTab(2);safe(fill())};
 tabs.children[0].addEventListener('click',()=>on=false);tabs.children[1].addEventListener('click',()=>on=false);
 bar.onclick=async e=>{const b=e.target.closest('button');if(!b)return;if(b.className==='x'){on=false;return barShow()}
  await genClientFill();openDialog('dlgGen');pdTab(2);await fill();get('pp-'+b.dataset.k).scrollIntoView({block:'start'})};

 /* mete una capa en su lugar y reemplaza la anterior de esa parte */
 function put(o,k,at){const old=parts(k);let i=at;if(old.length){i=canvas.getObjects().indexOf(old[0]);canvas.remove(...old)}o.set({mrPart:k});if(!canvas.getObjects().includes(o))canvas.add(o);if(i!=null)o.moveTo(i);return o}
 function done(k,label,msg){canvas.discardActiveObject();canvas.requestRenderAll();histLabel=label;pushHistory();renderLayers();renderProps();const next=STEPS.find(([z])=>!has(z));toast('✅ '+msg+(next?' Sigue: '+next[1]+'.':' Ya tienes todas las partes. Acomódalas y descarga.'),7000);barShow()}
 async function work(msg,fn){if(running)return;running=true;const page=pg.list[pg.cur],session=sesionIA.start();paint();dlg.close();busy(msg);
  try{await fn(()=>{if(session.signal.aborted)return false;if(pg.list[pg.cur]!==page)throw Error('Cambiaste de diseño mientras trabajaba la IA. La imagen quedó en Mis imágenes con IA.');return true})}
  catch(e){if(!session.signal.aborted)alertErr(e)}finally{busy();running=false;session.end();paint();barShow()}}

 /* 1 · fondo */
 async function setBg(url){const img=await fabricImage(url);fitCover(img,W,H);img.set({left:0,top:0,name:'Fondo'});put(img,'fondo',0);img.moveTo(0)}
 get('ppBgAi').onclick=()=>{if(needKey())return;const scene=mrUnDiseno(get('ppScene').value.trim());if(!scene)return;
  const room={both:'Deja el 28% superior y el 24% inferior del encuadre tranquilos, con poco detalle y tono parejo, para poner después un título y datos encima. El sujeto principal va en la franja central.',top:'Deja el 32% superior tranquilo, con poco detalle, para poner después un título.',bottom:'Deja el 32% inferior tranquilo, con poco detalle, para poner después datos.',center:'Deja la zona central despejada y bien iluminada, como una superficie o escenario vacío, para poner después fotos de productos. Los detalles van en las orillas.'}[get('ppRoom').value];
  const b=brandById(get('ppCli').value),cols=(b&&b.colors||[]).filter(c=>/^#[0-9a-f]{6}$/i.test(c)).slice(0,3);
  const prompt=`Imagen profesional a lienzo completo para usarse como FONDO de un diseño, formato ${W>H*1.1?'horizontal':H>W*1.1?'vertical':'cuadrado'}. Escena: ${scene}.\n${room}\nLuz natural cuidada, texturas reales, profundidad y acabado de agencia, sin aspecto artificial.${cols.length?' Si la escena no pide otros colores, usa como acentos: '+cols.join(', ')+'.':''}\nREGLA FINAL: es solo la imagen. No dibujes palabras, letras, números, logotipos, precios, botones, marcos ni recuadros vacíos, aunque la escena los mencione.`;
  const q=get('ppQ').value,model=settings.model,ref=styOf();
  const conRef=ref?prompt+'\nLas imágenes adjuntas son solo REFERENCIA DE ESTILO: imita su paleta de colores, materiales, texturas, luz y ambiente. No copies sus letras, logotipos, datos, personas, comida ni productos.':prompt;
  safe(work('Creando el fondo con IA… (30 s a 2 min)',async ok=>{const url=await pideFondo({prompt:conRef,model,size:apiSize(model,W,H,q),quality:q,histLabel:'Fondo por partes',histPrompt:scene},ref);if(!ok())return;await setBg(url);done('fondo','Fondo IA','Fondo listo.')}))};
 async function pideFondo(a,ref){if(!ref)return aiGenerate(a);const images=await Promise.all(ref.imgs.slice(0,2).map(async u=>(await fetch(u)).blob()));return aiEdit({...a,images,mask:null,fresh:true,sized:[W,H]})}
 get('ppBgOwn').onclick=()=>get('ppBgFile').click();
 const read=async f=>{try{const u=await fileToDataURL(f,2400);await loadImg(u);return u}catch{toast('No se pudo abrir '+f.name+'. Guárdala como JPG o PNG y vuelve a subirla.',9000);return null}};
 get('ppBgFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const u=await read(f);if(!u)return;try{await setBg(u);dlg.close();done('fondo','Fondo','Tu foto quedó de fondo.')}catch(x){alertErr(x)}};

 /* 2 · fotos */
 get('ppAdd').onclick=()=>get('ppFiles').click();
 get('ppFiles').onchange=async e=>{const fs=[...e.target.files].slice(0,8);e.target.value='';let n=0;
  for(const f of fs){const u=await read(f);if(!u)continue;const img=await fabricImage(u),s=Math.min(W*.6/img.width,H*.42/img.height),k=photosOf().length;img.set({scaleX:s,scaleY:s,name:f.name.replace(/\.[^.]+$/,'')||'Foto',mrPart:'foto'});img.setPositionByOrigin(new fabric.Point(W/2+(k%3-1)*W*.12*(k?1:0),H*.5),'center','center');
   const top=canvas.getObjects().findIndex(o=>['titulo','dato','logo'].includes(o.mrPart));canvas.add(img);if(top>=0)img.moveTo(top);img.setCoords();n++}
  if(n){canvas.discardActiveObject();canvas.requestRenderAll();histLabel='Fotos';pushHistory();renderLayers();photos();paint();toast(n+(n>1?' fotos agregadas':' foto agregada')+' a tu diseño.')}};
 function photos(){const wrap=get('ppPhotos');wrap.replaceChildren();
  for(const o of photosOf()){const row=document.createElement('div'),im=new Image(),name=document.createElement('span'),a=document.createElement('button'),b=document.createElement('button'),f=document.createElement('button');row.className='ppPhoto';
   const el=o.getElement(),w=el.naturalWidth||el.width,h=el.naturalHeight||el.height,k=Math.min(1,120/Math.max(w,h));im.src=elToCanvas(el,Math.max(1,Math.round(w*k)),Math.max(1,Math.round(h*k))).toDataURL();im.alt='';name.textContent=o.name||'Foto';
   a.type=b.type=f.type='button';f.textContent='☀ Arreglar luz · gratis';f.onclick=()=>{const ok=autoPhotoFix(o,true,true);dlg.close();canvas.requestRenderAll();if(ok===false)return toast('Esta foto ya tiene buena luz.');done('foto','Arreglar luz','Luz corregida. Con Deshacer regresa.')};a.textContent='✨ Mejorar · $'+price(settings.model).toFixed(2);b.textContent='✂ Quitar fondo · gratis';a.onclick=()=>improve(o);b.onclick=()=>{dlg.close();canvas.setActiveObject(o);canvas.requestRenderAll();safe(freeRemoveBg())};
   row.append(im,name,a,f,b);wrap.append(row)}}
 function seeThrough(o){const c=elToCanvas(o._originalElement||o.getElement(),40,40),d=c.getContext('2d').getImageData(0,0,40,40).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]<40)n++;return n>80}
 function improve(o){if(needKey())return;if(seeThrough(o))return toast('Esta foto ya no tiene fondo. Para mejorarla, sube la original, mejórala y después quítale el fondo.',8000);
  const el=o._originalElement||o.getElement(),iw=el.naturalWidth||el.width,ih=el.naturalHeight||el.height,q=get('ppQ').value,model=settings.model;
  const prompt='Retoca esta fotografía real como un fotógrafo publicitario. Mejora luz, nitidez, balance de color, contraste y limpieza. Conserva EXACTAMENTE el mismo encuadre, los mismos alimentos o productos, cantidades, ingredientes, personas, rostros, manos, empaques, letreros y logotipos. No agregues, quites ni cambies nada. Aspecto natural, sin saturar.';
  safe(work('Mejorando tu foto con IA… (30 s a 2 min)',async ok=>{const url=await aiEdit({prompt,model,images:[await canvasToBlob(elToCanvas(el,iw,ih))],mask:null,size:apiSize(model,iw,ih,q),quality:q,histLabel:'Foto mejorada',histPrompt:o.name||'Foto'});if(!ok())return;
   if(!canvas.getObjects().includes(o))throw Error('La foto ya no está en el diseño. La versión mejorada quedó en Mis imágenes con IA.');await replaceImageSrc(o,url,'cover');done('foto','Foto mejorada','Foto mejorada. Compárala con la original: con Deshacer regresa.')}))}

 /* 3 · título */
 const letras=v=>{const s=get('ppLet'),was=v||s.value;s.replaceChildren(...mrMios.letras().map(x=>new Option('💾 '+x.name,x.id)),...LETTER_STYLES.map(x=>new Option(x[1],x[0])));s.value=was;if(!s.value)s.value='oro';paint()};
 get('ppLet').onchange=()=>paint();get('ppLetMio').onclick=()=>mrMios.sube(true,letras);
 const place=(o,max)=>{const s=Math.min(W*.86/o.width,H*max/o.height);o.set({scaleX:s,scaleY:s});o.setPositionByOrigin(new fabric.Point(W/2,H*.045+o.height*s/2),'center','center');o.setCoords()};
 /* el título deja su lugar al logo, sin importar cuál se puso primero */
 function clearLogo(){const t=parts('titulo')[0],g=parts('logo')[0];if(!t||!g)return;const a=t.getBoundingRect(true,true),b=g.getBoundingRect(true,true);if(a.left+a.width<b.left||a.left>b.left+b.width||a.top+a.height<b.top||a.top>b.top+b.height)return;
  const room=b.left-W*.055,f=Math.min(1,room/a.width);t.set({scaleX:t.scaleX*f,scaleY:t.scaleY*f});t.setPositionByOrigin(new fabric.Point(W*.03+room/2,a.top+a.height*f/2),'center','center');t.setCoords()}
 get('ppTitleAi').onclick=()=>{if(needKey())return;const text=get('ppTitle').value.trim();if(!text)return;const page=pg.list[pg.cur],before=new Set(canvas.getObjects()),keep=letStyle;
  letStyle=get('ppLet').value;get('letText').value=text;get('letExtra').value='';get('letReplace').checked=false;get('letQ').value=get('ppQ').value;get('letShape').value=text.length>14&&text.includes(' ')?'1024x1024':'1536x1024';
  running=true;paint();dlg.close();
  /* usa el mismo generador de Letras IA, que ya quita el fondo */
  safe((async()=>{try{await get('letGo').onclick();const o=canvas.getObjects().find(z=>!before.has(z)&&/^Letras IA/.test(z.name||''));if(!o||pg.list[pg.cur]!==page)return;const old=parts('titulo');if(old.length)canvas.remove(...old);o.set({mrPart:'titulo'});o.bringToFront();place(o,.27);clearLogo();running=false;done('titulo','Título IA','Título listo. Revisa que esté bien escrito.')}finally{letStyle=keep;running=false;paint();barShow()}})())};
 get('ppTitleFree').onclick=async()=>{const text=get('ppTitle').value.trim();if(!text)return;dlg.close();try{const t=newText(text,{style:'blanco3d',fontFamily:'Anton',width:W*.86,left:W*.07,fontSize:Math.round(W*.15),name:'Título'});await ensureFonts([t]);fabric.util.clearFabricFontCache();t.initDimensions();while((t.height>H*.27||t.width>W*.87)&&t.fontSize>20){t.set({fontSize:t.fontSize*.93,width:W*.86});t.initDimensions()}t.set({top:H*.045,left:W*.07});
   put(t,'titulo');t.bringToFront();clearLogo();done('titulo','Título','Título listo. Tócalo y abre Tipografías para cambiar la letra.')}catch(e){alertErr(e)}};

 /* 4 · datos */
 /* Crea los datos del negocio acomodados en renglones desde abajo; si no caben, se hacen más chicos. */
 async function mrDatosHaz(rows,look,w,h,free){
  const band=look==='band',real=band?'free':look;await dcStickers.fontReady(real);fabric.util.clearFabricFontCache();
  /* cada dirección junto a su teléfono, un renglón por sucursal; el horario al final */
  const blocks=[];let cur=null;for(const r of rows){if(r.i==='clock'||r.i==='calendar')continue;const place=r.i==='map-marker';if(!cur||(cur.pin&&(place||['whatsapp','phone'].includes(r.i)))){cur={pin:false,l:[]};blocks.push(cur)}cur.l.push(r);if(place)cur.pin=true}
  const order=blocks.flatMap(b=>b.l.sort((x,y)=>(y.i==='map-marker')-(x.i==='map-marker')).map((r,i)=>({...r,nl:!i&&blocks.length>1}))).concat(rows.filter(r=>r.i==='clock'||r.i==='calendar').map(r=>({...r,nl:true})));
  const tags=order.map(r=>Object.assign(dcStickers.buildTag({i:r.i,t:r.t,s:real,...(band&&(r.i==='clock'||r.i==='calendar')?{c:'#d98a00'}:{})}),{_nl:r.nl})),gap=w*.018,max=w*.92;let s=Math.min(w,h)*.072/100,lines,tall;
  for(;;s*=.94){lines=[];for(const g of tags){const gw=g.width*s,l=lines[lines.length-1];if(l&&!g._nl&&l.w+gap+gw<=max){l.w+=gap+gw;l.g.push(g)}else lines.push({w:gw,g:[g]})}
   tall=lines.reduce((a,l)=>a+Math.max(...l.g.map(g=>g.height*s))+gap,0)-gap;if(s<.12||tall<=h*free&&lines.every(l=>l.w<=max))break}
  let y=h*.97-tall;const top=y,list=[];
  if(band){const t=Math.max(0,top-h*.05);list.push(new fabric.Rect({left:0,top:t,width:w,height:h-t,strokeWidth:0,name:'Franja de datos',mrPart:'dato',fill:new fabric.Gradient({type:'linear',gradientUnits:'pixels',coords:{x1:0,y1:0,x2:0,y2:h-t},colorStops:[{offset:0,color:'rgba(12,6,4,0)'},{offset:.26,color:'rgba(12,6,4,.78)'},{offset:1,color:'rgba(12,6,4,.94)'}]})}))}
  for(const l of lines){const hh=Math.max(...l.g.map(g=>g.height*s));let x=(w-l.w)/2;for(const g of l.g){g.set({scaleX:s,scaleY:s,mrPart:'dato'});g.setPositionByOrigin(new fabric.Point(x+g.width*s/2,y+hh/2),'center','center');g.setCoords();list.push(g);x+=g.width*s+gap}y+=hh+gap}
  return {list,room:Math.min(.45,(h-top)/h+.03)}}
 window.mrDatosHaz=mrDatosHaz;
 /* Para el pedido rápido: medir el espacio, ponerlos en la vista previa y en el lienzo. */
 window.mrDatosDe=(rows,look)=>({
  hold:true,
  room:async(w,h)=>(await mrDatosHaz(rows,look,w,h,.25)).room,
  bake:async url=>{const im=await loadImg(url),w=im.naturalWidth,h=im.naturalHeight,c=new fabric.StaticCanvas(null,{width:w,height:h,renderOnAddRemove:false,enableRetinaScaling:false});try{c.add(new fabric.Image(im,{left:0,top:0}),...(await mrDatosHaz(rows,look,w,h,.25)).list);c.renderAll();return c.toDataURL({format:'png'})}finally{c.dispose()}},
  add:async()=>{const {list}=await mrDatosHaz(rows,look,W,H,.25);canvas.remove(...parts('dato'));for(const o of list)canvas.add(o);canvas.requestRenderAll()}
 });
 const BAND='<option value="band">Franja elegante</option>';window.mrLookOptions=()=>get('ppLook').innerHTML;
 get('ppLook').innerHTML=BAND+Object.entries(dcStickers.looks).map(([g,l])=>`<optgroup label="${g}">${l.filter(x=>!['seal','script','card'].includes(x[0])).map(x=>`<option value="${x[0]}">${x[1]}</option>`).join('')}</optgroup>`).join('');
 get('ppLook').value=store.get('ppLook','band')||'band';if(!get('ppLook').value)get('ppLook').value='band';
 let help=null;
 async function fill(){const sel=get('ppCli'),want=sel.value||store.get('genClient','');sel.replaceChildren(new Option('Elige un cliente',''),...brands.map(b=>new Option(b.name||'Cliente',b.id)));sel.value=brands.some(b=>b.id===want)?want:brands.length===1?brands[0].id:'';
  help=help||window.clientHelp?.(get('ppCliRow'),id=>{safe(fill()).then(()=>{get('ppCli').value=id;data();paint()})});help?.();data();photos();letras();mrStyleRow(get('ppStyles'),sty,id=>{sty=id;paint()})}
 function data(){const b=brandById(get('ppCli').value),wrap=get('ppData');wrap.replaceChildren();get('ppDataGo').disabled=!b;get('ppLookRow').hidden=!b;if(!b)return;
  const rows=dcStickers.clientTags(b).map(([i,n,t])=>({i,n,t,on:i!=='phone'}));if(b.logo)rows.unshift({logo:true,n:'Logo',t:'Logo de '+b.name,on:true});
  if(!rows.length){wrap.textContent='Este cliente no tiene datos guardados. Agrégalos en Marca.';get('ppDataGo').disabled=true;return}
  for(const r of rows){const l=document.createElement('label'),c=document.createElement('input'),s=document.createElement('span');l.className='ppCheck';c.type='checkbox';c.checked=r.on;c.row=r;s.textContent=(r.logo?'':r.n+': ')+r.t.replace(/\n/g,' · ');l.append(c,s);wrap.append(l)}}
 get('ppCli').onchange=()=>{data();paint()};
 get('ppAcom').onclick=()=>{dlg.close();safe(mrAcomodos.abre())};
 get('ppMore').onclick=()=>{dlg.close();dcStickers.open()};
 get('ppDataGo').onclick=async()=>{const b=brandById(get('ppCli').value),rows=[...get('ppData').querySelectorAll('input:checked')].map(c=>c.row);if(!b)return;if(!rows.length)return toast('Marca al menos un dato');const look=get('ppLook').value;store.set('ppLook',look);
  try{
   canvas.remove(...parts('dato'),...parts('logo'));
   for(const o of (await mrDatosHaz(rows.filter(r=>!r.logo),look,W,H,.34)).list)canvas.add(o);
   if(rows.some(r=>r.logo)){const img=await fabricImage(b.logo),k=Math.min(W*.2/img.width,H*.15/img.height);img.set({scaleX:k,scaleY:k,left:W*.96-img.width*k,top:H*.03,name:'Logo',mrPart:'logo'});
    canvas.add(img);clearLogo()}
   dlg.close();done('dato','Datos del negocio','Datos listos. Selecciona uno para moverlo o cambiarlo.')}catch(e){alertErr(e)}};

 for(const id of ['ppScene','ppTitle'])get(id).oninput=paint;get('ppQ').onchange=()=>{photos();paint()};
 canvas.on('selection:cleared',paint);paint();
})();
