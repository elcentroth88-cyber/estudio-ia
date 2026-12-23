// Pedido rápido: una frase y fotos opcionales. La lectura es local y no consume IA.
(()=>{
 const get=id=>document.getElementById(id);
 const dlg=get('dlgGen'),body=dlg.querySelector('.db'),foot=dlg.querySelector('.df');
 const NUM={un:1,una:1,uno:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10,once:11,doce:12};
 const GENERIC=/^(el|la|los|las|de|del|y|taqueria|restaurante|cafeteria|tacos|tortas|pizzeria|cocina|tienda|negocio)$/;
 const plain=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const THING='(?:diseños?|disenos?|propuestas?|flyers?|opciones|opci[oó]n|versiones|versi[oó]n|publicaciones|publicaci[oó]n|posts?|carteles|cartel|anuncios?|historias?|reels?)';
 const QTY='(\\d{1,2}|'+Object.keys(NUM).join('|')+')';

 function clientIn(text){
  const t=' '+plain(text).replace(/[^a-z0-9ñ]+/g,' ')+' ';
  return (typeof brands!=='undefined'?brands:[]).find(b=>{
   const words=plain(b.name).split(/[^a-z0-9ñ]+/).filter(w=>w&&!GENERIC.test(w));
   return words.length&&words.every(w=>t.includes(' '+w+' '));
  })||null;
 }
 function titleOf(text,client){
  let s=' '+text.replace(/\s+/g,' ').trim()+' ';
  if(client){
   const acc={a:'[aá]',e:'[eé]',i:'[ií]',o:'[oó]',u:'[uúü]',n:'[nñ]'};
   const parts=plain(client.name).split(/[^a-z0-9]+/).filter(Boolean).map(w=>{const p=w.replace(/[aeioun]/g,c=>acc[c]);return GENERIC.test(w)?'(?:'+p+'\\s+)?':p+'\\s+'});
   s=s.replace(new RegExp('\\s(?:(?:para|de|en)\\s+)?'+parts.join('').replace(/\\s\+$/,'')+'(?=[\\s.,;:!?])','i'),' ');
  }
  s=s.replace(new RegExp('\\s(?:y\\s+)?(?:que\\s+)?(?:por favor\\s+)?(?:me\\s+)?(?:quiero|necesito|hazme|haz|haga[ns]?|hagas|dame|des|de|crea|cr[eé]ame|genera|gen[eé]rame|prep[aá]rame|p[aá]same)?\\s*(?:que\\s+me\\s+hagas\\s+)?'+QTY+'\\s+'+THING+'(?:\\s+(?:distint|diferent)[a-z]+)?(?:\\s+de\\s+diseños?)?(?=[\\s.,;:!?])','gi'),' ');
  s=s.replace(/\s(?:y\s+)?(?:con|usando|usa|utiliza)?\s*(?:una|cada|las|los|estas|estos|mis)?\s*(?:siguientes?\s+)?(?:fotos?|im[aá]genes|imagen)(?:\s+de(?:l)?\s+(?:fondo|productos?|platillos?))?(?:\s+que\s+(?:te\s+)?(?:mando|sub[ií]|adjunto|env[ií]o|paso))?(?:\s+(?:por|en|para)\s+(?:cada\s+)?(?:diseño|propuesta|uno|una))?(?=[\s.,;:!?])/gi,' ');
  s=s.replace(/\s(?:en|para|de|tipo)?\s*(?:formato\s+)?(?:historias?|reels?|cuadrad[oa]s?)(?:\s+de\s+(?:instagram|facebook|whatsapp))?(?=[\s.,;:!?])/gi,' ');
  s=s.replace(/\s(?:con|en|de)\s+(?:un\s+)?(?:fondo|estilo|colores?|letras|ambiente|tonos?)\s.*$/i,' ');
  s=s.trim().split(/[.;\n]/).map(x=>x.trim()).find(Boolean)||'';
  s=s.replace(/^(?:(?:hazme|haz|dame|quiero|necesito|crea|genera|por favor|un|una|al|a|de|del|con|para|sobre|y|que|me)\s+)+/i,'').replace(/\s+(?:y|con|para|de|que|me|al)$/i,'').replace(/^[,:\s]+|[,:\s]+$/g,'');
  if(s.length<3||s.length>60||/^(?:y|con|para|de|que|me|al)$/i.test(s))return '';
  return s.toUpperCase().replace(/(\d)X(\d)/g,'$1x$2');
 }
 window.mrClienteDe=clientIn;
 function readOrder(text){
  const t=plain(text),m=new RegExp('(?:^|[^a-z0-9])'+QTY+'\\s+'+THING+'(?![a-z])').exec(t);
  const asked=m?(NUM[m[1]]||+m[1]):0,client=clientIn(text);
  return {asked,n:Math.max(1,Math.min(12,asked||3)),client,title:titleOf(text,client),
   size:/\b(historias?|reels?)\b/.test(t)?'story':/\bcuadrad[oa]s?\b/.test(t)?'sq':'',
   each:/\buna? (?:foto|imagen) (?:por|en|para) cada\b|\bcada foto\b/.test(t),
   all:/\btodas las (?:fotos|imagenes)\b|\b(?:fotos|imagenes) juntas\b/.test(t)};
 }

 // "Hazme 3 diseños de X" llega a la IA como "Un diseño de X": la cantidad la maneja la app.
 window.mrUnDiseno=text=>{
  const verb='(?:quiero|necesito|hazme|haz|haga[ns]?|hagas|dame|des|crea|cr[eé]ame|genera|gen[eé]rame|prep[aá]rame|p[aá]same)';
  const ask=new RegExp('(^|[\\s.,;:])((?:y\\s+)?(?:que\\s+)?(?:por favor\\s+)?(?:me\\s+)?'+verb+'\\s+(?:que\\s+me\\s+hagas\\s+)?|^)'+QTY+'\\s+'+THING+'(?:\\s+(?:distint|diferent)[a-z]+)?(?:\\s+de\\s+diseños?)?(?![a-záéíóúñ])','gi');
  let first=true;
  return String(text||'').replace(ask,(all,lead)=>{if(!first)return '';first=false;return lead+'Un diseño'}).replace(/\s+([.,;:])/g,'$1').trim();
 };

 const box=document.createElement('section');box.id='mrPedido';
 box.innerHTML=`<label for="pdText" class="pdHead">Escribe qué quieres</label>
  <textarea id="pdText" rows="3" maxlength="1500" placeholder="Hazme 3 diseños al 2x1 en tacos al pastor"></textarea>
  <div class="pdChips" id="pdIdeas"><button type="button">Hazme 3 diseños al 2x1 en tacos al pastor</button><button type="button">Dame 3 propuestas de diseños con las siguientes fotos</button></div>
  <div class="pdPics"><div><button type="button" id="pdAdd">＋ Fotos del producto</button><div id="pdThumbs" class="pdThumbs"></div></div>
  <div><button type="button" id="pdAddBg">＋ Fotos de fondo</button><div id="pdBgThumbs" class="pdThumbs"></div></div></div>
  <button type="button" id="pdDrive"></button>
  <div id="pdBank" hidden><p class="pdBankHead" id="pdBankMsg" role="status"></p><div id="pdBankGrid"></div>
  <div id="pdBankSave" hidden><input id="pdDish" maxlength="40" aria-label="Nombre del platillo" placeholder="Nombre del platillo, ej. Tacos al pastor"><button type="button" id="pdKeep">Guardar para otra vez</button></div></div>
  <input type="file" id="pdFiles" accept="image/*" multiple hidden><input type="file" id="pdBgFiles" accept="image/*" multiple hidden>
  <div class="pdGrid">
   <label>Propuestas<select id="pdN"></select></label>
   <label>Cliente<select id="pdClient"></select></label>
   <label class="pdWide">Título que saldrá en el diseño<input id="pdTitle" maxlength="80"></label>
   <label class="pdWide" id="pdUseBox" hidden>Cómo usar tus fotos<select id="pdUse"><option value="each">Una foto distinta en cada diseño</option><option value="all">Todas las fotos en cada diseño</option></select></label>
   <label class="pdWide" id="pdDataBox" hidden>Teléfonos, direcciones y horario<select id="pdData"><option value="app">Los pone la app · exactos y corregibles</option><option value="ai">Los dibuja la IA · pueden salir con errores</option><option value="none">No ponerlos</option></select></label>
   <label class="pdWide" id="pdLookBox" hidden>Estilo de los datos<select id="pdLook"></select></label>
   <label class="pdWide">Tamaño<select id="pdSize"><option value="cur">El de mi diseño actual</option><option value="vert">Post vertical</option><option value="sq">Post cuadrado</option><option value="story">Historia o reel</option></select></label>
  </div>
  <h4 class="pdHead" id="pdStyHead">¿Qué estilo imitar?</h4>
  <div id="pdStyles" role="group" aria-labelledby="pdStyHead"></div>
  <p id="pdInfo" role="status"></p>
  <button type="button" class="pri" id="pdGo"></button>
  <button type="button" class="pdLink" id="pdAdvanced">Opciones avanzadas</button>`;
 const back=document.createElement('button');
 back.type='button';back.id='pdBack';back.textContent='‹ Volver al pedido rápido';
 body.prepend(box,back);
 for(let i=1;i<=12;i++)get('pdN').add(new Option(i,i));

 let photos=[],backs=[],style='',base='',manual=new Set(),running=false;
 function view(advanced){dlg.classList.toggle('mrQuick',!advanced);body.scrollTop=0;if(!advanced)paint()}
 get('pdAdvanced').onclick=()=>view(true);
 back.onclick=()=>view(false);

 function phrasesOf(){
  const b=brandById(get('pdClient').value);
  return b?String(b.phrases||'').split('\n').map(x=>x.trim()).filter(Boolean):[];
 }
 function sync(){
  const o=readOrder(get('pdText').value);
  if(!manual.has('pdN'))get('pdN').value=String(o.n);
  if(!manual.has('pdClient'))get('pdClient').value=o.client?o.client.id:base;
  if(!manual.has('pdTitle'))get('pdTitle').value=o.title;
  if(!manual.has('pdSize'))get('pdSize').value=o.size||'cur';
  if(!manual.has('pdUse'))get('pdUse').value=o.all?'all':o.each||usePhotos().length===+get('pdN').value?'each':'all';
  paint(o);
 }
 function paint(o=readOrder(get('pdText').value)){
  bankPaint();const b=brandById(get('pdClient').value),hasData=!!b&&dataRows(b).length>0;get('pdDataBox').hidden=!hasData;get('pdLookBox').hidden=!hasData||get('pdData').value!=='app';
  const photos=usePhotos();const n=+get('pdN').value,each=photos.length>1&&get('pdUse').value==='each',title=get('pdTitle').value.trim(),phrases=phrasesOf();
  get('pdUseBox').hidden=photos.length<2;
  get('pdTitle').placeholder=phrases.length?'Vacío: usa las frases de tu cliente':'Ej. 2x1 EN TACOS AL PASTOR';
  const notes=[];
  if(o.asked>12)notes.push('El máximo es 12 por pedido.');
  if(each&&photos.length>n)notes.push('Solo se usarán las primeras '+n+' fotos. Aumenta las propuestas para usarlas todas.');
  if(each&&photos.length<n)notes.push('Hay menos fotos que propuestas: se repetirán en orden.');
  if(!title&&!phrases.length)notes.push(get('pdClient').value?'Sin título: solo saldrán los datos del cliente.':'Sin título ni cliente: saldrán imágenes sin texto.');
  const said=plain(get('pdText').value);
  if(/\bfotos?\b|\bimagenes\b/.test(said)&&!photos.length&&!backs.length)notes.push('Mencionaste fotos: agrégalas con los botones de arriba.');
  else if(/\b(fotos?|imagen(es)?) de fondo\b/.test(said)&&!backs.length)notes.push('Si estas fotos son para el fondo, súbelas en “Fotos de fondo”.');
  if(backs.length>n)notes.push('Solo se usarán los primeros '+n+' fondos. Aumenta las propuestas para usarlos todos.');
  if(backs.length>1&&backs.length<n)notes.push('Hay menos fondos que propuestas: se repetirán en orden.');
  if(photos.length||backs.length)notes.push('La IA integra tus fotos y crea el diseño completo.');
  get('pdInfo').textContent=said.trim()?notes.join(' '):'';
  const q=window.daQuality?.()||'medium',price=IMG_PRICE[q];
  get('pdGo').textContent='✨ Crear '+n+' diseño'+(n>1?'s':'')+' con '+(useGemini()?'Google':'OpenAI')+(price?' · $'+(n*price).toFixed(2):'')+' + análisis';
  get('pdGo').disabled=running||!get('pdText').value.trim();
 }
 // Mismos estilos de la galería: los del cliente, los guardados en este equipo y los generales.
 (window.mrPrecios=window.mrPrecios||[]).push(()=>paint());
 window.mrStyleList=()=>[...mrFlyers.filter(x=>x.flyer),...genStyles,...mrFlyers.filter(x=>!x.flyer)];
 window.mrStyleRow=(wrap,cur,pick)=>{
  const list=mrStyleList();if(!list.some(x=>x.id===cur))pick(cur='');
  wrap.replaceChildren(...[{id:'',name:'Libre'},...list].map(x=>{
   const b=document.createElement('button');b.type='button';b.setAttribute('aria-pressed',String(x.id===cur));
   if(x.id){const img=new Image();img.alt='';img.loading='lazy';img.src=x.mini||x.imgs[0];b.append(img)}else{const s=document.createElement('span');s.textContent='✨';b.append(s)}
   b.append(x.name.replace('Pastorcito · ',''));
   b.onclick=()=>{pick(x.id);for(const o of wrap.children)o.setAttribute('aria-pressed',String(o===b))};
   return b;
  }));
 };
 window.pdStyles=()=>mrStyleRow(get('pdStyles'),style,id=>{style=id});
 // Fotos ya guardadas en el Banco de platillos: se eligen solas según lo que escribes.
 let bank=[],bankPick=null;/* null = automático; Set = lo que tocó la persona */
 const files=new Map(),stem=w=>w.replace(/(?:es|s|e)$/,''),SKIP=/^(de|del|al|a|la|las|el|los|con|en|y|para|por|un|una|fotos?|platillos?|orden|ordenes)$/;
 const wordsOf=t=>plain(t).replace(/[^a-z0-9ñ ]+/g,' ').split(/\s+/).filter(w=>w.length>1&&!/^\d+$/.test(w)&&!SKIP.test(w)).map(stem);
 const bankMine=()=>{const c=get('pdClient').value;return bank.filter(i=>!i.brandId||i.brandId===c)};
 function bankAuto(){const said=new Set(wordsOf(get('pdText').value+' '+get('pdTitle').value));let best=0,out=[],near=0,alike=[];
  for(const i of bankMine()){const w=[...new Set(wordsOf(i.name))];if(!w.length)continue;const hit=w.filter(x=>said.has(x)).length;if(hit<w.length){/* parecido: "pan árabe" encuentra "taco de pan árabe" */if(hit>1&&hit>=near){if(hit>near){near=hit;alike=[]}alike.push(i)}continue}if(w.length>best){best=w.length;out=[]}if(w.length===best)out.push(i)}
  if(!out.length)out=alike;
  /* de Drive se toma una foto por diseño, y se van turnando de un pedido a otro */
  const n=+get('pdN').value||1;if(out.length>n&&out.some(i=>i.file)){const s=(store.get('driveTurn',0)||0)%out.length;out=[...out.slice(s),...out.slice(0,s)].slice(0,n)}return out}
 const bankUse=()=>photos.length?[]:bankPick?bankMine().filter(i=>bankPick.has(i.id)):bankAuto();
 const fileOf=i=>{if(i.file)return i;/* de Drive: se baja al crear */if(!files.has(i.id)){const blob=dataURLtoBlob(i.u);files.set(i.id,new File([blob],(i.name||'platillo')+'.'+(blob.type.split('/')[1]||'png'),{type:blob.type}))}return files.get(i.id)};
 const usePhotos=()=>photos.length?photos:bankUse().slice(0,12).map(fileOf);
 async function realPhotos(){const list=usePhotos(),far=list.filter(i=>!(i instanceof File));if(!far.length)return list;busy('Bajando tus fotos de Drive…');
  try{const out=[],bad=[];let why='';for(const i of list){if(i instanceof File){out.push(i);continue}try{out.push(await mrDrive.file(i))}catch(e){bad.push(i.title);why=e.message}}
   if(bad.length)toast((out.length?'No se pudo usar: '+bad.join(', ')+'. ':'No pude bajar las fotos de Drive. ')+why,9000);if(!out.length)return null;if(!bankPick)store.set('driveTurn',(store.get('driveTurn',0)||0)+out.length);return out}finally{busy()}}
 function bankPaint(){const hit=new Set(photos.length?[]:bankAuto().map(i=>i.name)),mine=bankMine().sort((a,b)=>hit.has(b.name)-hit.has(a.name)),used=new Set(bankUse().map(i=>i.id));get('pdBank').hidden=!mine.length&&!photos.length;get('pdBankSave').hidden=!photos.length;get('pdBankGrid').hidden=!!photos.length||!mine.length;
  const names=[...new Set(mine.filter(i=>used.has(i.id)).map(i=>i.name||'Platillo'))];
  get('pdBankMsg').textContent=photos.length?'¿Guardas estas fotos? La próxima vez, al escribir el nombre del platillo, se ponen solas.':names.length?(mine.some(i=>i.file&&used.has(i.id))?'📁 Uso tus fotos de Drive de: ':'🍽 Uso tus fotos guardadas de: ')+names.join(', ')+'. Toca para quitar o agregar.':'🍽 Tus fotos guardadas. Toca las que quieras usar.';
  const key=mine.map(i=>i.id).join(),grid=get('pdBankGrid');if(grid.dataset.key!==key){grid.dataset.key=key;grid.replaceChildren(...mine.map(i=>{const b=document.createElement('button'),im=new Image(),s=document.createElement('span');b.type='button';b.dataset.id=i.id;im.loading='lazy';im.referrerPolicy='no-referrer';im.src=i.thumb;im.alt='';s.textContent=i.name||'Platillo';b.append(im,s);b.onclick=()=>{const set=new Set(bankUse().map(x=>x.id));set.has(i.id)?set.delete(i.id):set.add(i.id);bankPick=set;paint()};return b}))}
  for(const b of grid.children)b.setAttribute('aria-pressed',String(used.has(b.dataset.id)))}
 let own=[];const drivePaint=t=>{get('pdDrive').textContent='📁 '+(t||(mrDrive.on()?'Drive conectado · '+mrDrive.list().length+' fotos':'Usar fotos de mi Drive'))};
 async function bankLoad(){try{own=[...await bancoPlatillos.load()]}catch(e){own=[]}files.clear();bankJoin();drivePaint();
  if(window.mrDrive&&mrDrive.on()){if(!mrDrive.list().length)drivePaint('Buscando tus fotos de Drive…');try{await mrDrive.load();drivePaint()}catch(e){drivePaint('Drive: '+e.message)}bankJoin()}}
 function bankJoin(){bank=[...own,...(window.mrDrive?mrDrive.list():[])];delete get('pdBankGrid').dataset.key;sync()}
 document.addEventListener('mr-drive',()=>{drivePaint();bankJoin()});get('pdDrive').onclick=()=>mrDrive.open();
 get('pdKeep').onclick=async()=>{const name=get('pdDish').value.trim(),b=get('pdKeep');if(!name)return get('pdDish').focus(),toast('Escribe el nombre del platillo');b.disabled=true;try{const list=photos.slice();await bancoPlatillos.add(list,name,get('pdClient').value);get('pdDish').value='';own=[...bancoPlatillos.list()];files.clear();bank=[...own,...(window.mrDrive?mrDrive.list():[])];delete get('pdBankGrid').dataset.key;photos.length=0;bankPick=new Set(bank.slice(0,list.length).map(i=>i.id));thumbs();paint();toast('Guardadas en el banco como “'+name+'”. Se usarán en este pedido.')}catch(e){alertErr(e)}finally{b.disabled=false}};
 const dataRows=b=>dcStickers.clientTags(b).filter(r=>r[0]!=='phone'||!dcStickers.clientTags(b).some(x=>x[0]==='whatsapp')).map(([i,n,t])=>({i,n,t}));
 function thumbs(){for(const [id,list] of [['pdThumbs',photos],['pdBgThumbs',backs]])draw(get(id),list,i=>{list.splice(i,1);thumbs();sync()})}
 function draw(wrap,list,remove){
  wrap.querySelectorAll('img').forEach(i=>URL.revokeObjectURL(i.src));
  wrap.replaceChildren(...list.map((f,i)=>{
   const b=document.createElement(remove?'button':'div'),img=new Image();
   if(remove){b.type='button';b.setAttribute('aria-label','Quitar foto '+(i+1));b.onclick=()=>remove(i)}
   img.alt=f.name;img.src=URL.createObjectURL(f);b.append(img);
   if(remove){const x=document.createElement('span');x.textContent='✕';b.append(x)}
   return b;
  }));
 }
 async function readable(files){
  const ok=[],bad=[];
  for(const f of files){const u=URL.createObjectURL(f);try{await loadImg(u);ok.push(f)}catch(e){bad.push(f.name)}finally{URL.revokeObjectURL(u)}}
  return {ok,bad};
 }
 const badMsg=bad=>'No se pudo abrir: '+bad.join(', ')+'. Guárdala como JPG o PNG y vuelve a subirla.';
 async function add(input,list){
  const files=[...input.files];input.value='';
  const {ok,bad}=await readable(files);
  if(bad.length)toast(badMsg(bad),9000);
  if(list.length+ok.length>12)toast('Se usan hasta 12 fotos');
  list.push(...ok.slice(0,12-list.length));thumbs();sync();
 }
 get('pdAdd').onclick=()=>get('pdFiles').click();
 get('pdAddBg').onclick=()=>get('pdBgFiles').click();
 get('pdFiles').onchange=e=>add(e.target,photos);
 get('pdBgFiles').onchange=e=>add(e.target,backs);

 // Opciones avanzadas: miniaturas de lo que se subió, para ver que la app sí tomó las fotos.
 const strips=['genRefs','genBgs','genStyle','genElems'].map(id=>{
  const input=get(id),strip=document.createElement('div');strip.className='pdThumbs gnThumbs';input.after(strip);
  strip.onclick=e=>{if(!e.target.closest('button'))e.preventDefault()};/* está dentro de la etiqueta: no reabrir el selector */
  const show=()=>draw(strip,[...input.files],i=>{setFiles(input,[...input.files].filter((_,k)=>k!==i));input.dispatchEvent(new Event('change',{bubbles:true}))});
  input.addEventListener('change',async()=>{
   const files=[...input.files],{ok,bad}=await readable(files);
   if(files.length!==input.files.length||files.some((f,i)=>f!==input.files[i]))return;
   if(bad.length){setFiles(input,ok);toast(badMsg(bad),9000);genCostUpd()}
   show();
  });
  return show;
 });
 const fillClients=id=>{const pick=get('pdClient');pick.replaceChildren(new Option('Sin cliente',''),...brands.map(b=>new Option(b.name||'Cliente',b.id)));pick.value=brands.some(b=>b.id===id)?id:''};
 const helpClient=window.clientHelp?.(box.querySelector('.pdGrid'),id=>{fillClients(id);manual.add('pdClient');paint()});
 document.addEventListener('mr-clientes',()=>{if(dlg.open&&!running){fillClients(get('pdClient').value);sync()}});
 get('pdText').oninput=()=>{bankPick=null;sync()};
 get('pdIdeas').onclick=e=>{const b=e.target.closest('button');if(b){get('pdText').value=b.textContent;manual.clear();sync();get('pdText').focus()}};
 for(const id of ['pdN','pdClient','pdTitle','pdSize','pdUse','pdData','pdLook'])get(id).addEventListener(id==='pdTitle'?'input':'change',()=>{manual.add(id);id==='pdN'?sync():paint()});

 new MutationObserver(()=>{
  if(!dlg.open||running)return;
  const pick=get('pdClient'),cur=get('genClient').value;
  pick.replaceChildren(new Option('Sin cliente',''),...brands.map(b=>new Option(b.name||'Cliente',b.id)));
  pick.value=cur;base=pick.value;manual.delete('pdClient');strips.forEach(f=>f());pdStyles();helpClient?.();view(false);bankPick=null;get('pdLook').innerHTML=mrLookOptions();get('pdLook').value=store.get('ppLook','band');if(!get('pdLook').value)get('pdLook').value='band';get('pdData').value=store.get('pdData','app')||'app';sync();bankLoad();
 }).observe(dlg,{attributes:true,attributeFilter:['open']});

 // Usa el generador completo con valores propios y devuelve después los ajustes avanzados como estaban.
 function setFiles(input,files){const dt=new DataTransfer();files.forEach(f=>dt.items.add(f));input.files=dt.files}
 get('pdGo').onclick=async()=>{
  const text=get('pdText').value.trim();
  if(running||!text)return;
  running=true;get('pdGo').disabled=true;const photos=await realPhotos().catch(()=>null);running=false;get('pdGo').disabled=false;if(!photos)return;const n=+get('pdN').value,title=get('pdTitle').value.trim(),phrases=phrasesOf(),client=get('pdClient').value;
  const b=brandById(client),dataMode=b&&dataRows(b).length?get('pdData').value:'ai';if(dataMode==='app')store.set('ppLook',get('pdLook').value);store.set('pdData',get('pdData').value);
  const each=photos.length>1&&get('pdUse').value==='each',size=get('pdSize').value;
  const saved=[...dlg.querySelectorAll('input,select,textarea')].filter(e=>!box.contains(e)).map(e=>e.type==='file'?[e,[...e.files]]:/checkbox|radio/.test(e.type)?[e,e.checked]:[e,e.value]);
  const hooks=['genProStyle','genProPalette','genProSaveClientPrefs'].map(k=>[k,window[k]]);
  const lines=genClientLines,letter=store.get('genDTipo','auto'),pairs=[genPhrFiles,genPhrMap];
  running=true;paint();
  try{
   window.genProStyle=()=>'';window.genProPalette=()=>'';window.genProSaveClientPrefs=()=>{};
   for(const id of ['genRefs','genBgs','genElems','genStyle','daLayout','daType'])setFiles(get(id),[]);
   setFiles(get('genRefs'),photos);setFiles(get('genBgs'),backs.slice(0,n));get('genBgMode').value='ambient';/* el pedido rápido siempre lo diseña la IA; "foto tal cual" queda en Opciones avanzadas */
   get('genStySel').value=style;get('daMesa').value='';get('daStructure').value='free';get('daMode').value='full';get('daFinish').selectedIndex=0;get('daFont').value='';store.set('genDTipo','auto');get('genDSty').value='auto';
   get('genN').value=String(n);
   get('genPrompt').value=text+'\nNo inventes precios, fechas, vigencias ni promociones que no estén en este pedido.';
   const heads=title?[title]:phrases;/* el título va primero, antes de los datos del cliente */
   get('genVar').value=heads.length?'phrases':'free';
   get('genPhrLines').value=heads.length?Array.from({length:n},(_,i)=>heads[i%heads.length]).join('\n'):'';
   get('genTexts').value='';
   document.querySelectorAll('#gpSizes [data-gsz]').forEach(c=>c.checked=c.dataset.gsz===size);
   get('genClient').value=client;genUbicSel=null;genLogoOwn=false;genClientLines=[];
   get(client||heads.length?'gm2':'gm1').checked=true;
   await genClientApply();
   if(dataMode!=='ai'){/* la IA solo dibuja el título; sin logo, también el nombre del negocio */
    genClientLines=[];get('genTexts').value=b.logo?'':b.name||'';
    get(heads.length||!b.logo?'gm2':'gm1').checked=true;
    if(dataMode==='app'){window.mrDatos=mrDatosDe(dataRows(b),get('pdLook').value);if(get('genLogoPos').value[0]==='b')get('genLogoPos').value='t'+get('genLogoPos').value[1]}
    else window.mrDatos={room:async()=>.04,bake:async u=>u,add:async()=>{}};
   }
   genPhrFiles=[];genPhrMap=[];window.mrPhotoEach=each;
   await get('genGo').onclick.call(get('genGo'));
  }catch(e){alertErr(e)}finally{
   window.mrPhotoEach=false;window.mrDatos=null;
   for(const [k,v] of hooks)window[k]=v;
   for(const [e,v] of saved){if(e.type==='file')setFiles(e,v);else if(/checkbox|radio/.test(e.type))e.checked=v;else e.value=v}
   store.set('genDTipo',letter);genClientLines=lines;[genPhrFiles,genPhrMap]=pairs;genLogoOwn=false;
   get('genClient').value=client;store.set('genClient',client);
   strips.forEach(f=>f());running=false;genVarShow();genCostUpd();paint();
  }
 };
 dlg.classList.add('mrQuick');
})();
