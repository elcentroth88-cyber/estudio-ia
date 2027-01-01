// Superficie táctil. Las acciones de edición siguen delegadas al editor.
(()=>{
 const get=id=>document.getElementById(id);
 const body=document.body;
 const paths={
  home:'M15 5l-7 7 7 7', undo:'M9 4 3 10l6 6M3 10h11a6 6 0 0 1 0 12',redo:'M15 4l6 6-6 6m6-6H10a6 6 0 0 0 0 12',
  menu:'M5 12h.1m6.9 0h.1m6.9 0h.1',pages:'M8 7h12v14H8zM4 17V3h12',
  save:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4', share:'M12 15V2M7 7l5-5 5 5M7 10H4v11h16V10h-3',
  ai:'M10 3C9 10 8 11 2 13c6 1 7 3 8 9 2-6 3-8 9-9-6-2-7-3-9-10Zm9-2v6m-3-3h6',
  tpl:'M3 4h18v16H3zM10 4v16m0-10h11', elem:'M7 2l5 9H2zM3 15h7v7H3zM20 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm-3 7 5 5-5 5-5-5z',
  text:'M4 7V4h16v3m-8-3v16m-4 0h8',img:'M3 4h18v16H3zM3 16l5-5 5 5 3-3 5 5M17 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
  data:'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21ZM14.5 9.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0',
  brand:'M3 7l5 4 4-7 4 7 5-4-2 10H5zM6 21h12',
  layers:'M12 2 2 7l10 5 10-5zM2 12l10 5 10-5M2 17l10 5 10-5',
  tools:'M3 6h18M3 12h18M3 18h18M8 3v6m8 0v6m-8 0v6',
  edit:'M4 20l4-1L21 6l-3-3L5 16zM14 7l3 3',dup:'M8 8h12v13H8zM4 16V3h12',fwd:'M12 20V5m-6 6 6-6 6 6',bwd:'M12 4v15m-6-6 6 6 6-6',
  del:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',size:'M4 10V4h6m4 16h6v-6M4 4l16 16',done:'M5 12l5 5L20 6'
 };
 const icon=k=>'<svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(k==='menu'?3.5:1.8)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>';
 function button(k,label,fn,caption=false){
   const b=document.createElement('button');b.type='button';b.title=label;b.setAttribute('aria-label',label);b.dataset.action=k;
   b.innerHTML=icon(k)+(caption?'<span>'+label+'</span>':'');b.onclick=fn;return b;
 }
 const top=document.createElement('nav');top.id='phoneTop';top.setAttribute('aria-label','Acciones del proyecto');
 const bottom=document.createElement('nav');bottom.id='phoneDock';bottom.setAttribute('aria-label','Herramientas');
 const rail=document.createElement('div');rail.id='phoneRail';
 body.append(top,bottom,rail);
 function close(){
   mobCloseAll();
   if(get('chat').classList.contains('show'))get('bChat').click();
   body.classList.remove('phoneSize','phoneZoom');
 }
 function run(id){close();get(id).click()}
 const guardar=()=>{close();if(!(window.mrPiezas&&mrPiezas.avisa('Descargar así',()=>run('bDownload'))))run('bDownload')};
 async function share(foto){
   close();if(window.mrPiezas&&mrPiezas.avisa('Compartir así',()=>share(foto)))return;if(foto!==true&&window.mrWhats&&mrWhats.pregunta(()=>share(true)))return;
   try{
     if(!navigator.share||!navigator.canShare)return run('bDownload');
     const url=withHidden(()=>canvas.toDataURL({format:'png',multiplier:1/zoom}));
     const file=new File([dataURLtoBlob(await applyWatermark(url,'png'))],'Diseño.png',{type:'image/png'});
     const data={files:[file]};
     if(!navigator.canShare(data))return run('bDownload');
     await navigator.share(data);
   }catch(err){if(err.name!=='AbortError')run('bDownload')}
 }
 for(const [k,label,id] of [['home','Mis diseños','bDesigns'],['undo','Deshacer','bUndo'],['redo','Rehacer','bRedo'],['menu','Menú','mobMenuBtn'],['pages','Páginas','mobPagesBtn'],['save','Descargar','bDownload'],['share','Compartir']]){
   const b=button(k,label,!id?share:k==='menu'?()=>get(id).click():k==='save'?guardar:()=>run(id));top.append(b);
   if(k==='undo'||k==='redo'){
     const sync=()=>b.disabled=get(id).disabled;
     new MutationObserver(sync).observe(get(id),{attributes:true,attributeFilter:['disabled']});sync();
   }
 }
 const selection=button('elem','Selección',()=>{
   mobCloseAll();body.classList.toggle('phoneSelection');
 },true);
 selection.id='phoneSelection';get('tools').append(selection);
 const nav=get('mobNav');
 for(const [k,label] of [['ai','IA'],['tpl','Plantillas'],['layers','Capas'],['elem','Elementos'],['text','Texto'],['data','Datos'],['img','Fotos'],['brand','Marca'],['tools','Más']]){
   const orig=nav.querySelector('[data-mn="'+k+'"]');
   const b=button(k,label,()=>{
     body.classList.remove('phoneZoom','phoneSize');
     if(k!=='tools')body.classList.remove('phoneSelection');
     if(k!=='ai'&&get('chat').classList.contains('show'))get('bChat').click();
     if(k==='brand')run('tBrand');else if(k==='data')run('tDatos');else orig.click();
   },true);
   bottom.append(b);
   if(orig)new MutationObserver(()=>b.classList.toggle('chosen',orig.classList.contains('on'))).observe(orig,{attributes:true,attributeFilter:['class']});
 }
 const sel=get('mobSel');
 for(const [k,l] of Object.entries({edit:'Editar',text:'Texto',ai:'IA',dup:'Duplicar',fwd:'Subir',bwd:'Bajar',del:'Borrar'})){
   const b=sel.querySelector('[data-ms="'+k+'"]');b.innerHTML=icon(k)+'<span>'+l+'</span>';b.title=l;b.setAttribute('aria-label',l);
 }
 sel.prepend(button('done','Listo',()=>{canvas.discardActiveObject();canvas.requestRenderAll()},true));
 sel.append(button('size','Tamaño',()=>{body.classList.remove('phoneZoom');body.classList.toggle('phoneSize')},true));
 // De lo más usado a lo menos usado. Borrar va al final y queda fijo a la derecha.
 for(const q of ['[data-ms=text]','[data-ms=edit]','[data-ms=dup]','[data-action=size]','[data-ms=fwd]','[data-ms=bwd]','[data-ms=ai]','[data-ms=del]'])sel.append(sel.querySelector(q));
 const pages=button('pages','Diseños abiertos',()=>run('mobPagesBtn'));
 const zoomBtn=button('size','Zoom del lienzo',()=>{body.classList.remove('phoneSize');body.classList.toggle('phoneZoom')});
 const theme=button('tpl','Cambiar fondo del espacio de trabajo',()=>{
   store.set('phoneDark',body.classList.toggle('phoneDark'));
 });
 theme.innerHTML='<svg width="17" height="17" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M10 2a8 8 0 0 1 0 16Z" fill="currentColor"/></svg>';
 body.classList.toggle('phoneDark',!!store.get('phoneDark',true));
 rail.append(theme,pages,zoomBtn);
 function update(){
   {const [n,,t]=(get('pgCount').textContent.trim()||'1 de 1').split(' ');pages.textContent='📄 '+(t==='1'?'1 diseño abierto':'Diseño '+n+' de '+t)+' ▾'}
   zoomBtn.textContent=get('zoomLbl').textContent;
   rail.hidden=get('pages').classList.contains('mShow');
   if(!sel.classList.contains('show'))body.classList.remove('phoneSize');
   bottom.querySelector('[data-action=ai]').classList.toggle('chosen',get('chat').classList.contains('show'));
 }
 window.addEventListener('resize',()=>{if(innerWidth<=800)body.classList.remove('phoneSelection')});
 const watcher=new MutationObserver(update);
 for(const id of ['pgCount','zoomLbl','pages','mobSel','chat'])watcher.observe(get(id),{attributes:true,attributeFilter:['class'],childList:true});
 update();
 get('stage').addEventListener('pointerdown',e=>{if(!e.target.closest('#zoomBar'))body.classList.remove('phoneZoom','phoneSize')});
 body.classList.add('phoneReady');
 if(isMob())requestAnimationFrame(fit);
})();

// El selector de clientes y los archivos de transferencia usan el mismo almacén que Marcas.
(()=>{
 const get=id=>document.getElementById(id);
 const dlg=document.createElement('dialog');
 dlg.id='clientAI';
 dlg.innerHTML=`<div class="dh"><h2>DISEÑO MR</h2><button aria-label="Cerrar" type="button">✕</button></div>
 <div class="db"><label>Cliente del diseño<select id="clientPick"></select></label>
 <div class="clientActions"><button id="clientManage">Mis clientes</button><button id="clientImport">Importar clientes</button></div>
 <p id="clientNote" role="status"></p><div id="clientTools"></div></div>`;
 document.body.append(dlg);
 const select=get('clientPick'),note=get('clientNote');
 dlg.querySelector('.dh button').onclick=()=>dlg.close();
 const transfer=document.createElement('div');
 transfer.id='brandTransfer';
 transfer.innerHTML='<button type="button">Importar clientes</button><button type="button">Exportar clientes</button><small role="status"></small>';
 get('dlgBrand').querySelector('.db').prepend(transfer);
 const status=transfer.querySelector('small');
 const input=document.createElement('input');
 input.type='file';input.accept='.json,application/json';input.hidden=true;
 document.body.append(input);
 const read=async()=>{const data=await idb.get('brands');if(data!=null&&!Array.isArray(data))throw Error('No se pudo leer la lista local.');return data||[]};
 const str=v=>typeof v==='string'||typeof v==='number'?String(v).trim():'';
 function clean(b){
   if(!b||!str(b.name))throw Error('Falta el nombre de un cliente. Revisa el archivo.');
   const fields=(o,keys)=>Object.fromEntries(keys.map(k=>[k,str(o[k])]));
   const c=fields(b,['name','phone','address','hours','extra','social','phrases']);
   c.id=/^[a-zA-Z0-9_-]{1,100}$/.test(str(b.id))?str(b.id):'m'+crypto.randomUUID();
   c.logo=str(b.logo);
   if(c.logo&&!/^data:image\/(png|jpe?g|webp|gif);base64,[a-zA-Z0-9+/]+=*$/i.test(c.logo))throw Error('Logo no compatible en '+c.name+'. Usa PNG o JPEG.');
   const defaults=['#e10600','#111111','#ffcc00','#ffffff','#1d2b64'];
   c.colors=defaults.map((v,i)=>/^#[a-f0-9]{6}$/i.test(b.colors?.[i])?b.colors[i]:v);
   c.fontTitle=fontKnown(b.fontTitle)?b.fontTitle:'Anton';
   c.fontText=fontKnown(b.fontText)?b.fontText:'Poppins';
   c.branches=brBranches(b).map(x=>fields(x,['name','address','phone','hours']));
   c.guide={lock:b.guide?.lock===true};
   return c;
 }
 async function fill(preferred){
   const list=await read();
   select.replaceChildren(new Option('Sin cliente',''));
   for(const b of list)select.add(new Option(b.name,b.id));
   select.value=list.some(b=>b.id===preferred)?preferred:'';
   note.textContent=list.length?list.length+' clientes en este dispositivo. Elige uno para Diseño completo.':'Importa un respaldo JSON de DISEÑO MR o crea tu primer cliente.';
 }
 function apply(){
   const target=get('genClient');
   const id=select.value;
   if(target.value!==id){
     if(id&&![...target.options].some(o=>o.value===id))target.add(new Option(select.selectedOptions[0].text,id));
     target.value=id;
     target.dispatchEvent(new Event('change',{bubbles:true}));
   }
   store.set('genClient',id);
 }
 select.onchange=async()=>{await loadBrands();apply()};
 const message=t=>{(dlg.open?note:status).textContent=t;if(!dlg.open&&!get('dlgBrand').open)toast(t,6000)};
 const changed=async()=>{await loadBrands();await genClientFill();document.dispatchEvent(new Event('mr-clientes'))};
 // El Pastorcito viene con la app: sirve para tenerlo en cualquier equipo sin volver a escribir sus datos.
 const starter=async()=>{const r=await fetch('clientes/pastorcito.json');if(!r.ok)throw Error('No se pudo cargar. Revisa tu internet.');return clean((await r.json()).clientes[0])};
 const hasPas=list=>list.some(b=>/pastorcito/i.test(b.name||''));
 async function addPas(){
   const b=await starter();
   await idb.tx('kv','readwrite',store=>{const req=store.get('brands');req.onsuccess=()=>{const list=Array.isArray(req.result)?req.result:[];if(!hasPas(list))store.put(list.concat(b),'brands')};return req});
   await changed();return brands.find(x=>/pastorcito/i.test(x.name))?.id;
 }
 // Fila de ayuda donde se elige cliente: solo sale mientras falte.
 function helper(after,pick){
   const row=document.createElement('div');row.className='clientHelp';
   row.innerHTML='<button type="button" class="pri">＋ Cargar El Pastorcito</button><button type="button">Importar mis clientes</button><small>Tus clientes se guardan en cada equipo. Para traer los de tu PC: ahí abre Marcas → Exportar clientes, pásate el archivo y aquí toca Importar.</small>';
   row.children[0].onclick=async()=>{try{const id=await addPas();if(id)pick(id);toast('✅ El Pastorcito cargado con logo, sucursales, teléfonos y horario',6000)}catch(e){toast(e.message,6000)}};
   row.children[1].onclick=()=>{input.value='';input.click()};
   const show=()=>{row.hidden=hasPas(brands);row.children[1].hidden=row.children[2].hidden=brands.length>0};
   document.addEventListener('mr-clientes',show);after.after(row);show();return show;
 }
 const showGen=helper(get('genClientInfo'),id=>{get('genClient').value=id;get('genClient').dispatchEvent(new Event('change',{bubbles:true}))});
 const showBrand=helper(transfer,id=>{brSel=id;renderBrList();renderBrForm()});
 window.clientHelp=(after,pick)=>helper(after,pick);
 for(const [id,fn] of [['dlgGen',showGen],['dlgBrand',showBrand]])new MutationObserver(async()=>{if(get(id).open){await loadBrands();fn()}}).observe(get(id),{attributes:true,attributeFilter:['open']});
 transfer.children[1].onclick=async()=>{
   try{
     const list=await read();
     if(!list.length)return message('No hay clientes para exportar.');
     download(new Blob([JSON.stringify({app:'estudio-ia-clientes',version:1,clientes:list.map(clean)})],{type:'application/json'}),'Clientes-Estudio-IA.json');
   }catch(e){message(e.message)}
 };
 get('clientImport').onclick=transfer.children[0].onclick=()=>{input.value='';input.click()};
 input.onchange=async()=>{
   const file=input.files[0];if(!file)return;
   try{
     const data=JSON.parse(await file.text());
     const source=data.app==='diseno-centro'?data.idb?.kv?.find(x=>x.k==='brands')?.v:
       data.app==='estudio-ia-clientes'?data.clientes:null;
     if(!Array.isArray(source)||!source.length)throw Error('Selecciona un respaldo de DISEÑO MR con clientes o un archivo de clientes JSON.');
     const incoming=source.map(clean);
     // El Pastorcito de fábrica, sin cambios, cede su lugar al que traes de otro equipo.
     if(hasPas(incoming)){const own=await read(),b=own.find(x=>x.id==='mr-pastorcito');
       if(b&&JSON.stringify(clean(b))===JSON.stringify(await starter())&&!incoming.some(x=>x.id===b.id))await idb.set('brands',own.filter(x=>x!==b))}
     const collect=list=>{
       const ids=new Set(list.map(x=>x.id)),names=new Set(list.map(x=>str(x.name).toLowerCase()));
       return incoming.filter(b=>{
         const name=b.name.toLowerCase();
         if(ids.has(b.id)||names.has(name))return false;
         ids.add(b.id);names.add(name);return true;
       });
     };
     const additions=collect(await read());
     if(!additions.length)return message('Todos los clientes ya existen por nombre o identificador. No se hicieron cambios.');
     if(!confirm('¿Agregar '+additions.length+' clientes? Se omitirán '+(incoming.length-additions.length)+' coincidencias por nombre o identificador. Se conservarán tus diseños, ajustes y clientes locales.'))return;
     let added=[];
     await idb.tx('kv','readwrite',store=>{
       const req=store.get('brands');
       req.onsuccess=()=>{
         const list=req.result??[];
         if(!Array.isArray(list)){store.transaction.abort();return}
         added=collect(list).filter(b=>additions.includes(b));
         if(added.length)store.put(list.concat(added),'brands');
       };
       return req;
     });
     brands=await read();await changed();
     if(dlg.open)await fill(select.value);
     else{brSel=brSel||brands[0]?.id;renderBrList();renderBrForm()}
     message('Agregados: '+added.length+' · Omitidos: '+(incoming.length-added.length)+'.');
   }catch(e){message(e instanceof SyntaxError?'Archivo JSON inválido.':e.message)}
 };
 const groups=[
 ['Crear con IA',[['aDesign','Diseño completo'],['aMonta','Fotomontaje'],['aIdeas','Ideas diarias'],['aCopyMR','Generar copy con IA'],['aCopyFoto','Copy de una foto'],['aHist','Mis imágenes con IA'],['aArmar','Armar con fotos'],['aLetters','Letras artísticas'],['aElem','Crear elemento'],['aBatch','Diseños en lote'],['bChat','Chat de IA']]],
 ['Editar fotos',[['aEdit','Editar foto'],['aZone','Corregir zona'],['aErase','Borrador IA'],['aBg','Quitar fondo']]],
 ['Recursos',[['aGpt','Preparar pedido'],['bBrandG','Guía de marca'],['bSettings','Ajustes de IA']]]];
 for(const [title,actions] of groups){
   const h=document.createElement('h3');h.textContent=title;get('clientTools').append(h);
   for(const [id,label] of actions){
     const b=document.createElement('button');b.textContent=label;b.dataset.launch=id;
     b.onclick=async()=>{
       if(!get(id))return message('Herramienta no disponible en esta versión.');
       if(id==='aDesign'){await loadBrands();apply()}
       dlg.close();get(id).click();
     };
     get('clientTools').append(b);
   }
 }
 get('clientManage').onclick=()=>{
   const id=select.value;dlg.close();
   get('dlgBrand').addEventListener('close',()=>openPanel(brSel||id),{once:true});
   get('tBrand').click();
 };
 async function openPanel(id){
   mobCloseAll();
   if(get('chat').classList.contains('show'))get('bChat').click();
   dlg.showModal();dlg.querySelector('.db').scrollTop=0;
   try{await fill(id)}catch(e){message(e.message)}
 }
 const launch=()=>openPanel(store.get('genClient',''));
 get('phoneDock').querySelector('[data-action=ai]').onclick=launch;
 get('mobSel').querySelector('[data-ms=ai]').onclick=e=>{e.stopPropagation();launch()};
})();

// Capas táctiles. La lista original sigue disponible desde Más opciones.
(()=>{
 const dock=document.querySelector('#phoneDock [data-action=layers]');
 const sel=document.getElementById('mobSel');
 const cover=document.createElement('button');
 cover.id='mrCover';cover.title='Cubrir lienzo';cover.setAttribute('aria-label','Cubrir lienzo');
 cover.innerHTML='<svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5M8 8h8v8H8z"/></svg><span>Cubrir</span>';cover.onclick=()=>window.sizeBar.coverPhoto();
 sel.querySelector('[data-ms=ai]').before(cover);
 function showCover(){
   const o=canvas.getActiveObject();
   cover.hidden=!(isImg(o)&&o.selectable&&!o.lockedLayer);
   sel.scrollLeft=0;
 }
 for(const event of ['selection:created','selection:updated','selection:cleared'])canvas.on(event,showCover);
 showCover();
 const sheet=document.createElement('section');
 sheet.id='mrLayers';sheet.setAttribute('aria-label','Capas');
 sheet.innerHTML=`<div class="mrHead"><button title="Contenido, historial y controles de capas">Más opciones</button><strong>Capas</strong><button aria-label="Cerrar capas">✕</button></div>
 <div class="mrTabs"><button>Todas</button><button>Superposición</button></div>
 <p class="mrHint">Mantén presionada una capa y arrástrala. La de arriba queda al frente. El candado la deja fija.</p>
 <div class="mrList"></div>`;
 document.body.append(sheet);
 const list=sheet.lastElementChild,tabs=sheet.querySelectorAll('.mrTabs button');
 let active=false,overlap=false;
 const drag=sortRows(list,'.mrRow','.mrGrip','.mrVis,.mrStep,.mrLock',r=>canvas.getObjects()[+r.dataset.index]);
 drag.done=()=>draw();
 const body=document.body;
 function close(){
   active=false;
   body.classList.remove('mrOpen');dock.classList.remove('chosen');
   list.replaceChildren();fit();
 }
 sheet.querySelector('.mrHead button').onclick=()=>{close();mobSide('layers','layers')};
 sheet.querySelector('.mrHead button:last-child').onclick=close;
 const candado=on=>'<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"'+(on?' fill="currentColor"':'')+'/><path d="'+(on?'M8 11V7a4 4 0 0 1 8 0v4':'M8 11V7a4 4 0 0 1 7.6-1.7')+'"/></svg>';
 function preview(o){
   const el=document.createElement('canvas');
   el.width=340;el.height=104;
   const ctx=el.getContext('2d'),r=o.getBoundingRect(true,true);
   const z=Math.min(328/Math.max(1,r.width),96/Math.max(1,r.height));
   ctx.translate(170,52);ctx.scale(z,z);ctx.translate(-r.left-r.width/2,-r.top-r.height/2);
   const visible=o.visible;
   try{o.visible=true;o.render(ctx)}catch{}finally{o.visible=visible}
   return el;
 }
 function draw(){
   if(!active||drag.on)return;
   const selected=canvas.getActiveObjects(),items=canvas.getObjects();
   if(!selected.length)overlap=false;
   tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(!!i===overlap)));
   const scroll=list.scrollTop,rows=document.createDocumentFragment();
   for(const o of items.slice().reverse()){
     if(o.temp)continue;
     const chosen=selected.includes(o);
     if(overlap&&!chosen&&!selected.some(s=>s.intersectsWithObject(o,true,true)||s.isContainedWithinObject(o,true,true)||o.isContainedWithinObject(s,true,true)))continue;
     const row=document.createElement('div');
     row.className='mrRow'+(chosen?' current':'');
     row.dataset.index=items.indexOf(o);
     row.innerHTML='<button class="mrGrip" aria-label="Arrastrar para ordenar">⠿</button><button class="mrPick"></button><button class="mrLock"></button><button class="mrVis"></button>';
     const pick=row.children[1],lock=row.children[2],vis=row.lastElementChild;
     const name=o.name||typeName(o);
     pick.append(preview(o));pick.setAttribute('aria-label',name);
     pick.onclick=()=>{
       if(o.lockedLayer)return toast('🔒 Capa bloqueada. Toca su candado para desbloquearla.');
       if(!o.visible)return toast('Muestra la capa para seleccionarla.');
       canvas.setActiveObject(o);canvas.requestRenderAll();renderLayers();renderProps();
     };
     lock.innerHTML=candado(o.lockedLayer);lock.classList.toggle('on',!!o.lockedLayer);
     lock.setAttribute('aria-label',(o.lockedLayer?'Desbloquear ':'Bloquear ')+name);
     lock.onclick=()=>{
       bloquear([o],!o.lockedLayer);
       canvas.requestRenderAll();pushHistory();renderLayers();renderProps();
     };
     vis.textContent=o.visible?'◉':'○';
     vis.setAttribute('aria-label',(o.visible?'Ocultar ':'Mostrar ')+name);
     vis.onclick=()=>{
       if(chosen)canvas.discardActiveObject();
       o.visible=!o.visible;histLabel='Visibilidad';canvas.requestRenderAll();pushHistory();renderLayers();
     };
     if(!o.visible)row.classList.add('mutedLayer');
     if(chosen&&selected.length===1)for(const [text,label,side] of [['▲','Subir ','previousElementSibling'],['▼','Bajar ','nextElementSibling']]){
       const b=document.createElement('button');b.className='mrStep';b.textContent=text;b.setAttribute('aria-label',label+name);
       b.onclick=()=>{const near=row[side];if(!near)return;moveLayer(o,+near.dataset.index);draw();list.querySelector('.current')?.scrollIntoView({block:'nearest'})};
       lock.before(b);
     }
     rows.append(row);
   }
   list.replaceChildren(rows);list.scrollTop=scroll;
   if(!list.children.length)list.textContent='Todavía no hay capas.';
 }
 tabs.forEach((b,i)=>b.onclick=()=>{
   if(i&&!canvas.getActiveObject())return toast('Selecciona una capa para ver cuáles se superponen.');
   overlap=!!i;draw();list.scrollTop=0;
 });
 new MutationObserver(()=>{if(active&&!drag.on)draw()}).observe(document.getElementById('layers'),{childList:true});
 dock.onclick=()=>{
   if(active)return close();
   mobCloseAll();body.classList.remove('phoneZoom','phoneSize');
   if(document.getElementById('chat').classList.contains('show'))document.getElementById('bChat').click();
   active=true;overlap=false;body.classList.add('mrOpen');dock.classList.add('chosen');
   fit();draw();list.querySelector('.current')?.scrollIntoView({block:'nearest'});
 };
 document.addEventListener('click',e=>{if(active&&e.target.closest('#phoneTop button'))close()},true);
 window.addEventListener('resize',()=>{if(active&&!isMob())close()});
})();
