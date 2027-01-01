// Al terminar cualquier trabajo de IA: crear el copy, descargar la imagen o las dos cosas. También ordena el historial de imágenes.
(()=>{
 const get=id=>document.getElementById(id),ios=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),phone=()=>document.body.classList.contains('mob');
 const FULL=/^Diseño/;
 let pending=null,active=0;
 const mark=label=>{pending={label:label||'Imagen IA',full:FULL.test(label||'')||!!(pending&&pending.full)}};

 /* guardar siempre, y avisar si no se pudo */
 const idOf=new Map(),keyOf=u=>u.length+':'+u.slice(-120);
 const add0=histAdd,guardando=new Map();let ultimo=null;
 /* una sola tarjeta por diseño: la versión sin logo ni datos se conserva, pero aparte */
 const tapa=async p=>{const id=await p;if(!id)return;const x=(await idb.gal()).find(g=>g.id===id);if(x&&!x.star){x.base=true;x.dl=true;await idb.putGal(x)}};
 histAdd=async(url,meta={})=>{if(!meta.fondo)mark(meta.label);/* lo que se crea en segundo plano no es del lienzo abierto */const p=add0(url,{...meta,label:String(meta.label||'Imagen IA').replace(/^Diseño · .*/,'Diseño completo')});if(!guardando.has(keyOf(url)))guardando.set(keyOf(url),p);if(!meta.fondo&&(FULL.test(meta.label||'')||/^Collage/.test(meta.label||'')))ultimo=p;const id=await p;if(id)idOf.set(keyOf(url),id);if(id&&meta.de)await tapa(guardando.get(keyOf(meta.de)));else if(id===false)toast('⚠ No se pudo guardar esta imagen en Mis imágenes. Descárgala antes de cerrar: puede faltar espacio en tu equipo.',15000);return id};
 for(const n of ['aiGenerate','aiEdit']){const f=window[n];window[n]=async a=>{if(a?.ses)return f(a);active++;try{const u=await f(a);mark(a&&a.histLabel);return u}finally{active--}}}
 const mask0=aiMaskEdit;aiMaskEdit=async(...a)=>{const u=await mask0(...a);histAdd(u,{label:'Zona corregida',prompt:a[3]});return u};

 /* entregar archivos: en el teléfono se comparten (para guardarlos en Fotos) y en la PC se descargan */
 const save=(blob,name)=>download(blob,name),ext=b=>/jpe?g/.test(b.type)?'.jpg':/webp/.test(b.type)?'.webp':'.png';
 async function give(files,text){
  if(phone()&&navigator.canShare&&navigator.canShare({files})){
   if(text)try{await navigator.clipboard.writeText(text);toast('Copy copiado. Pégalo en tu publicación.',7000)}catch(e){}
   try{await navigator.share({files});return true}catch(e){if(e.name==='AbortError')return false}}
  files.forEach((f,i)=>setTimeout(()=>save(f,f.name),i*400));
  if(text)setTimeout(()=>save(new Blob(['\ufeff'+text],{type:'text/plain;charset=utf-8'}),(files[0]?.name||'diseno').replace(/\.\w+$/,'')+'-copy.txt'),files.length*400);
  return true}
 /* iPhone: abre Compartir, donde «Guardar imagen» manda directo a Fotos */
 const aFotos=ios?async(urls,name)=>{try{const files=await Promise.all(urls.map(async(u,i)=>{const f=await urlFile(u);return new File([f],name+(urls.length>1?'_'+(i+1):'')+ext(f),{type:f.type})}));const ok=await give(files);if(ok)toast('Listo. Si tocaste «Guardar», ya está'+(urls.length>1?'n':'')+' en Fotos.',6000);return ok}catch(e){alertErr(e)}}:null;
 async function canvasFile(){const url=withHidden(()=>canvas.toDataURL({format:'png',multiplier:1/zoom}));const b=dataURLtoBlob(await applyWatermark(url,'png'));return new File([b],'diseno_'+stamp()+'.png',{type:'image/png'})}
 async function urlFile(u){const b=u.startsWith('data:')?dataURLtoBlob(u):await(await fetch(u)).blob();return new File([b],'diseno_'+stamp()+ext(b),{type:b.type})}
 async function keepCopy(id,copy){const x=(await idb.gal()).find(g=>g.id===id);if(x){x.copy=copy;await idb.putGal(x)}}
 const copyOf=new Map();let last=null;
 /* pedido en segundo plano: al terminar se descarga si así lo pidió, y al abrirlo sale la barra de resultado */
 const termino=urls=>{if(autoDown())urls.forEach((u,i)=>setTimeout(()=>download(u,`${urls.length>1?'propuesta':'diseno'}_${stamp()}_${i+1}.png`),i*400))};
 const abierto=(u,label)=>{const id=idOf.get(keyOf(u));if(id)last={id,page:pg.list[pg.cur]};pending={label,full:true,shown:true}};
 window.mrResultado={termino,abierto,photo:async(u,c,id)=>{id=id||await add0(u,{label:'Foto con copy',prompt:'Copy para redes'});if(id)await keepCopy(id,c);else toast('No se pudo guardar el copy en Mis imágenes. Cópialo antes de cerrar.',9000);return id},give,aFotos,canvasFile,urlFile,keep:(u,c)=>{copyOf.set(u,c);const id=idOf.get(keyOf(u));return id?keepCopy(id,c):null},copyFor:u=>copyOf.get(u),page:c=>last&&last.page===pg.list[pg.cur]?keepCopy(last.id,c):null};

 /* qué hacer solo al terminar */
 const opt=k=>!!store.get(k,false),boxes=[];
 function options(where){const el=document.querySelector(where);if(!el)return;const d=document.createElement('div');d.className='mrAuto';
  d.innerHTML='<span>Al terminar, hacer solo:</span><label><input type="checkbox" data-k="autoCopy"> ✍ Escribir el copy <small>cobro pequeño aparte</small></label>'+(ios?'':'<label><input type="checkbox" data-k="autoDown"> ⬇ Descargar las imágenes</label>');
  d.onchange=e=>{store.set(e.target.dataset.k,e.target.checked);sync()};el.before(d);boxes.push(d)}
 const sync=()=>boxes.forEach(d=>d.querySelectorAll('input').forEach(i=>i.checked=opt(i.dataset.k)));
 options('#pdGo');options('#mjGo');options('#gpSteps');sync();
 const autoDown=()=>!ios&&opt('autoDown');

 /* barra de resultado */
 const bar=document.createElement('div');bar.id='mrDone';bar.hidden=true;bar.setAttribute('role','status');
 bar.innerHTML='<b>✅ Listo</b><button type="button" data-a="copy">✍ Crear copy</button><button type="button" data-a="dis" hidden>✨ Hacer diseño</button><button type="button" data-a="img">⬇ Descargar</button><button type="button" data-a="all">⬇ Todo</button><button type="button" data-a="x" aria-label="Cerrar">✕</button>';
 document.body.append(bar);let cur=null;
 const hasCopy=()=>!!(pageCopy&&pageCopy.texts&&pageCopy.texts.some(Boolean));
 function label(){bar.querySelector('[data-a=copy]').textContent=hasCopy()?'✍ Ver copy':'✍ Crear copy';bar.querySelector('[data-a=all]').hidden=!hasCopy();const m=canvas.getObjects().some(o=>/^(Fotomontaje|Recorte \d+)$/.test(o.name||''));bar.querySelector('[data-a=dis]').hidden=!m;bar.querySelector('[data-a=img]').hidden=m&&phone();/* en el teléfono no caben todos; descargar también está arriba */}
 const client=()=>cur&&/mejorado/.test(cur.label)?((window.mrClienteDe&&mrClienteDe(get('mjTexts')?.value||''))||{}).id||'':cur&&cur.full?store.get('genClient',''):undefined;
 const copy=run=>mrCopiar({run:run&&!hasCopy(),client:client()});
 bar.onclick=async e=>{const a=e.target.closest('button')?.dataset.a;if(!a)return;try{
   if(a==='x'){bar.hidden=true;return}
   if(a==='copy')return copy(true);
   if(a==='dis'){bar.hidden=true;return await mrDisenoConFoto(await canvasFile())}
   await give([await canvasFile()],a==='all'&&hasCopy()?pageCopy.texts.find(Boolean):'')}catch(err){alertErr(err)}};
 const parts=()=>{const b=get('ppBar');return b&&!b.hidden};
 setInterval(()=>{
  if(!bar.hidden){label();bar.style.visibility=document.querySelector('dialog[open]')||phone()&&canvas.getActiveObject()||parts()?'hidden':''}
  if(!pending||active||document.querySelector('dialog[open]')||get('busy').classList.contains('show')||restoring)return;
  cur=pending;pending=null;
  if(parts())return;
  if(phone()){canvas.discardActiveObject();canvas.requestRenderAll()}/* ahí van las herramientas de la foto */
  if(cur.full&&!cur.shown)pageCopy=null;/* el copy anterior era de otro diseño */
  bar.hidden=false;label();
  if(cur.full&&!cur.shown){const page=pg.list[pg.cur];
   if(autoDown())canvasFile().then(f=>save(f,f.name)).catch(()=>{});
   /* el diseño ya con logo y datos también queda guardado */
   const previo=ultimo;ultimo=null;
   try{add0(withHidden(()=>canvas.toDataURL({format:'png',multiplier:1/zoom})),{label:'Diseño terminado',prompt:'Con logo y datos'}).then(id=>{if(id){last={id,page};tapa(previo)}if(id&&pageCopy&&pg.list[pg.cur]===page)keepCopy(id,pageCopy)})}catch(e){}}
  if(cur.full&&opt('autoCopy'))copy(true);
 },500);

 /* propuestas: copy en cada una, y lo que ya escribiste se va con la que elijas */
 const pick0=pickResult;
 pickResult=(urls,cb,meta={})=>{const was=pending||{label:'Diseño completo',full:true};pending=null;
  const m={...meta};if(meta.toPages)m.toPages=async()=>{await meta.toPages();pending=null};
  pick0(urls,async(u,it)=>{await cb(u,it);const c=copyOf.get(u);pageCopy=c||null;if(c){histLabel='Copy para redes';pushHistory()}pending={...was,shown:true}},m);
  [...get('pickGrid').children].filter(b=>!b.classList.contains('mjBefore')).forEach((box,i)=>{const b=document.createElement('button');b.type='button';b.className='mrPickCopy';b.textContent='✍ Copy';b.onclick=e=>{e.stopPropagation();mrCopiar({image:urls[i],saved:copyOf.get(urls[i]),client:/mejorado/.test(was.label)?((window.mrClienteDe&&mrClienteDe(get('mjTexts')?.value||''))||{}).id||'':store.get('genClient','')})};box.append(b)});
  if(aFotos){const all=get('pickAll');all.textContent='📲 Guardar todas en Fotos';all.onclick=()=>aFotos(urls,'propuesta_'+stamp());
   [...get('pickGrid').children].filter(b=>!b.classList.contains('mjBefore')).forEach((box,i)=>{const b=[...box.querySelectorAll('button')].find(x=>x.textContent==='⬇');if(b){b.title='Guardar en Fotos';b.setAttribute('aria-label','Guardar en Fotos');b.onclick=e=>{e.stopPropagation();aFotos([urls[i]],'propuesta_'+stamp()+'_'+(i+1))}}})}
  if(autoDown()&&!meta.fondo)urls.forEach((u,i)=>setTimeout(()=>download(u,`propuesta_${stamp()}_${i+1}.png`),i*400))};
 const pp=get('ppBar');if(pp){const b=document.createElement('button');b.type='button';b.textContent='✍ Copy';b.onclick=e=>{e.stopPropagation();cur=null;mrCopiar({client:get('ppCli')?.value||undefined})};pp.insertBefore(b,pp.querySelector('.x'))}

 /* historial */
 const grid=get('histGrid'),foot=get('dlgHist').querySelector('.df'),picked=new Set();let many=false,shown=[];
 get('dlgHist').querySelector('h2').textContent='🗂 Mis imágenes con IA';
 get('dlgHist').querySelector('.db>p').innerHTML='Aquí se guarda sola cada imagen que hace la IA en este equipo. Bajarla otra vez <b>no cuesta</b>. La app solo borra las más viejas <b>si ya las descargaste</b> y hay más de '+HIST_MAX+'; las ⭐ nunca.';
 const sel=document.createElement('button'),dl=document.createElement('button');allB=document.createElement('button');sel.type=dl.type=allB.type='button';allB.className='pri';allB.textContent='⬇ Descargar todo';sel.textContent='☑ Elegir varias';dl.className='pri';dl.hidden=true;foot.prepend(allB,sel,dl);
 const upd=()=>{allB.hidden=many;dl.hidden=!many;dl.disabled=!picked.size;dl.textContent='⬇ Descargar ('+picked.size+')';sel.textContent=many?'Cancelar':'☑ Elegir varias';grid.classList.toggle('mrMany',many);[...grid.querySelectorAll('.hcard')].forEach(c=>c.classList.toggle('mrOn',picked.has(c.dataset.id)))};
 sel.onclick=()=>{many=!many;picked.clear();upd()};
 const nameOf=x=>`IA_${(norm(x.label)||'imagen').replace(/[^a-z0-9]+/gi,'-')}_${new Date(x.t).toISOString().slice(0,19).replace(/[-:T]/g,'')}_${x.id.slice(-3)}`;
 const done=async l=>{for(const x of l){x.dl=true;await idb.putGal(x)}};
 const fileOf=x=>new File([x.blob],nameOf(x)+ext(x.blob),{type:x.blob.type||'image/png'});
 async function zip(l,part=''){busy('Armando el ZIP…');try{const z=new JSZip();for(const x of l){z.file(fileOf(x).name,x.blob);const t=x.copy?.texts?.filter(Boolean);if(t?.length)z.file(nameOf(x)+'-copy.txt','\ufeff'+t.join('\n\n— — —\n\n'))}download(await z.generateAsync({type:'blob'}),'mis-imagenes-'+stamp()+part+'.zip')}finally{busy()}}
 /* todo: por partes, para no llenar la memoria; cada toque sigue con lo que falta */
 allB.onclick=async()=>{try{let left=shown.filter(x=>!x.dl);if(!shown.length)return toast('Todavía no hay imágenes.');if(!left.length){if(!confirm('Ya descargaste todas. ¿Descargarlas otra vez?'))return;left=shown}
   const max=phone()?6e7:25e7;let size=0;const l=[];for(const x of left){if(l.length&&size+x.blob.size>max)break;size+=x.blob.size;l.push(x)}
   await zip(l);await done(l);await histRender();const rest=left.length-l.length;toast(rest?`Descargadas ${l.length}. Faltan ${rest}: toca Descargar todo otra vez.`:`Descargadas ${l.length} imágenes en un ZIP.`,9000)}catch(e){alertErr(e)}};
 dl.onclick=async()=>{const l=shown.filter(x=>picked.has(x.id));if(!l.length)return;try{const files=l.map(fileOf);let ok;
   if(l.length===1||phone()&&navigator.canShare&&navigator.canShare({files}))ok=await give(files);
   else{await zip(l);ok=true}
   if(ok){await done(l);many=false;picked.clear();await histRender()}}catch(e){busy();alertErr(e)}};
 /* miniaturas que se guardaron vacías: se rehacen una sola vez, a partir de la imagen completa */
 let reparando=false;const repara=async all=>{if(reparando)return;reparando=true;let n=0;try{for(const x of all){if(x.rep||!x.thumb||x.thumb.length>4000||!x.blob||x.blob.size<150000)continue;const u=URL.createObjectURL(x.blob);try{const y=(await idb.gal()).find(g=>g.id===x.id);if(y){y.thumb=(await histThumb(u)).thumb;y.rep=true;await idb.putGal(y);n++;const im=grid.querySelector('.hcard[data-id="'+x.id+'"] img');if(im)im.src=y.thumb}}catch(e){}finally{URL.revokeObjectURL(u)}}}finally{reparando=false}return n};
 const render0=histRender;
 histRender=async()=>{await render0();const all=await idb.gal().catch(()=>[]),by=new Map(all.map(x=>[x.id,x]));shown=all.filter(x=>!x.base);repara(all);
  for(const c of grid.querySelectorAll('.hcard')){const x=by.get(c.dataset.id);if(!x)continue;if(x.dl||x.copy){const s=document.createElement('span');s.className='mrTag';s.textContent=(x.dl?'⬇':'')+(x.copy?'✍':'');c.append(s)}
   const one=document.createElement('button');one.type='button';one.className='mrOne';one.textContent='⬇';one.setAttribute('aria-label','Descargar esta imagen');one.onclick=async e=>{e.stopPropagation();try{if(await give([fileOf(x)])){await done([x]);await histRender()}}catch(err){alertErr(err)}};c.append(one);
   const open=c.onclick;c.onclick=()=>{if(!many)return open();picked.has(x.id)?picked.delete(x.id):picked.add(x.id);upd()}}
  const wait=all.filter(x=>!x.dl&&!x.star).length;if(all.length>HIST_MAX&&wait)get('histInfo').textContent+=' · Ya son muchas: descarga las que quieras y borra el resto.';upd()};
 get('dlgHist').addEventListener('close',()=>{many=false;picked.clear();upd()});
 const cp=document.createElement('button');cp.type='button';cp.textContent='✍ Copy';get('hiDl').before(cp);
 cp.onclick=async()=>{if(!histCur)return;const x=histCur;try{mrCopiar({image:await histURL(x),saved:x.copy,onKeep:c=>{x.copy=c;return keepCopy(x.id,c)}})}catch(e){alertErr(e)}};
 get('hiDl').onclick=async()=>{const x=histCur;if(!x)return;try{if(await give([fileOf(x)]))await done([x])}catch(e){alertErr(e)}};
 for(const id of ['bHist'])get(id).onclick=()=>get('aHist').click();
})();
