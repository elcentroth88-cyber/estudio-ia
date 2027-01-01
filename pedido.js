// Pedido rápido: una frase y fotos opcionales. La lectura es local y no consume IA.
(()=>{
 const get=id=>document.getElementById(id);
 const dlg=get('dlgGen'),body=dlg.querySelector('.db'),foot=dlg.querySelector('.df');
 const NUM={un:1,una:1,uno:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10,once:11,doce:12,quince:15,veinte:20,treinta:30};
 const GENERIC=/^(el|la|los|las|de|del|y|taqueria|restaurante|cafeteria|tacos|tortas|pizzeria|cocina|tienda|negocio)$/;
 const plain=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const THING='(?:diseños?|disenos?|propuestas?|flyers?|opciones|opci[oó]n|versiones|versi[oó]n|publicaciones|publicaci[oó]n|posts?|carteles|cartel|anuncios?|historias?|reels?|collages?)';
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
  const asked=m?(NUM[m[1]]||+m[1]):0,client=clientIn(text),solo=mrOpciones.sinPieza(mrOpciones.limpio(text));
  return {asked,n:Math.max(1,Math.min(mrCuantas.MAX,asked||3)),client,title:titleOf(solo,client),
   size:/\b(historias?|reels?)\b/.test(t)?'story':/\bcuadrad[oa]s?\b/.test(t)?'sq':'',
   each:/\buna? (?:foto|imagen) (?:por|en|para) cada\b|\bcada foto\b/.test(t),
   collage:/\bcollages?\b/.test(t),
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
 box.innerHTML=`<div id="pdRefBox" role="group" aria-labelledby="pdRefHead"><b id="pdRefHead">🖼️ Diseños de referencia</b>
   <p class="pdBankHead">¿Viste un diseño que te gustó? Sube uno o varios y te hago propuestas nuevas parecidas.</p>
   <div class="pdRefBtns"><button type="button" id="pdAddRef">＋ Subir</button><button type="button" id="pdAddRefDv">📁 De mi Drive</button></div>
   <div id="pdRefThumbs" class="pdThumbs"></div>
   <div id="pdRefOps" hidden><label>¿Qué tanto se deben parecer?<select id="pdRefLike"><option value="style">Mismo estilo, acomodo nuevo</option><option value="layout">Muy parecidos, mismo acomodo</option></select></label>
   <label id="pdRefUseBox">Cómo usar tus referencias<select id="pdRefUse"><option value="each">Una distinta en cada propuesta</option><option value="mix">Mezclar todas en cada propuesta</option></select></label><button type="button" id="pdRefSave">💾 Guardar para otra vez</button></div></div>
  <button type="button" id="pdListo" aria-expanded="false" aria-controls="pdListoBox">📋 Ya tengo el texto, solo pegarlo</button>
  <div id="pdListoBox" hidden><label>Pega aquí todo tu texto<textarea id="pdListoT" rows="6" maxlength="2000" placeholder="El primer renglón será el título. Lo demás sale tal como lo pegues."></textarea></label><button type="button" class="pri" id="pdListoGo">Acomodar mi texto en el diseño</button></div>
  <label for="pdText" class="pdHead">Escribe qué quieres</label>
  <textarea id="pdText" rows="3" maxlength="1500" placeholder="Ej. Flyer de choriqueso para antojar. O toca las opciones de abajo."></textarea>
  <div id="pdListoAviso" hidden><p>Parece un texto ya listo. ¿Lo pongo tal cual en el diseño?</p><button type="button" class="pri" id="pdListoSi">✅ Sí, usar este texto tal cual</button></div>
  <button type="button" id="pdDiarias">💡 Ideas diarias para un cliente</button>
  <details id="pdEjemplos"><summary>Ver ejemplos de pedidos</summary><div class="pdChips" id="pdIdeas"><button type="button">Hazme 3 diseños al 2x1 en tacos al pastor</button><button type="button">Hazme un mensaje navideño con mi foto de fondo y quítale las marcas de agua</button><button type="button">Hazme una invitación de XV años elegante con flores</button><button type="button">Hazme 10 flyers con títulos virales y las fotos de mi Drive</button><button type="button">Dame 3 propuestas de diseños con las siguientes fotos</button></div></details>
  <div class="pdPics"><div role="group" aria-labelledby="pdPicA"><b id="pdPicA">Fotos principales</b><button type="button" id="pdAdd">＋ Subir</button><button type="button" id="pdAddDv">📁 De mi Drive</button><div id="pdThumbs" class="pdThumbs"></div></div>
  <div role="group" aria-labelledby="pdPicB"><b id="pdPicB">Fotos de fondo</b><button type="button" id="pdAddBg">＋ Subir</button><button type="button" id="pdAddBgDv">📁 De mi Drive</button><div id="pdBgThumbs" class="pdThumbs"></div></div></div>
  <button type="button" id="pdDrive"></button>
  <div id="pdBank" hidden><p class="pdBankHead" id="pdBankMsg" role="status"></p><div id="pdBankGrid"></div>
  <div id="pdBankSave" hidden><input id="pdDish" maxlength="40" aria-label="Nombre de la foto" placeholder="Nombre, ej. Parque Juárez o Tacos al pastor"><button type="button" id="pdKeep">Guardar para otra vez</button></div></div>
  <input type="file" id="pdFiles" accept="image/*" multiple hidden><input type="file" id="pdBgFiles" accept="image/*" multiple hidden><input type="file" id="pdRefFiles" accept="image/*" multiple hidden>
  <div class="pdGrid">
   <label class="pdWide">Cliente<select id="pdClient"></select></label>
   <label class="pdWide">Título que saldrá en el diseño<input id="pdTitle" maxlength="80"></label>
   <label class="pdWide" id="pdLinesBox">Otros textos, uno por renglón<textarea id="pdLines" rows="2" maxlength="2000" placeholder="Opcional. Solo sale lo que escribas aquí"></textarea></label>
   <button type="button" class="pdWide" id="pdPropose">✍️ Que la IA me proponga textos</button>
   <label class="pdWide" id="pdUseBox" hidden>Cómo usar tus fotos<select id="pdUse"><option value="each">Una foto distinta en cada diseño</option><option value="all">Todas las fotos en cada diseño</option><option value="collage">Collage con todas las fotos</option></select></label>
   <label class="pdWide" id="pdDataBox">Teléfonos, direcciones y horario<select id="pdData"></select></label>
   <label class="pdWide" id="pdRoomBox" hidden>Tamaño del espacio libre<select id="pdRoom"><option value="s">Chico · 1 o 2 renglones</option><option value="m">Mediano · una sucursal con horario</option><option value="l">Grande · varias sucursales</option></select></label>
   <div class="pdWide" id="pdPosBox" hidden><div class="acHead">¿Dónde van los datos?</div><div id="pdPos" class="acPos" role="group" aria-label="Dónde van los datos"></div></div>
   <div class="pdWide" id="pdLookBox" hidden><div class="acHead">Estilo de los datos</div><div id="pdLook" class="acTipos" aria-label="Estilo de los datos"></div></div>
   <label class="pdWide">Tamaño<select id="pdSize"><option value="cur">El de mi diseño actual</option><option value="vert">Post vertical</option><option value="sq">Post cuadrado</option><option value="story">Historia o reel</option><option value="hor">Horizontal</option></select></label>
  </div>
  <h4 class="pdHead" id="pdStyHead">¿Qué estilo imitar?</h4>
  <div id="pdStyles" role="group" aria-labelledby="pdStyHead"></div>
  <h4 class="pdHead" id="pdLetHead">Letra del título · la dibuja la IA</h4>
  <div id="pdLetras" class="mrLetras" role="group" aria-labelledby="pdLetHead"></div>
  <div id="pdPlan" hidden><h4 class="pdHead">Ideas de la IA</h4><p class="pdBankHead">Corrige los textos, cambia la foto o quita las que no te gusten. Todavía no se crea ninguna imagen.</p><div id="pdIdeaList"></div>
  <div class="pdPlanBtns"><button type="button" id="pdMore">🔄 Otras ideas</button><button type="button" id="pdNoPlan">Quitar ideas</button></div></div>
  <div id="pdTxt" hidden><h4 class="pdHead">Textos de tus diseños</h4><p class="pdBankHead">Esto es lo que saldrá escrito, tal cual. Corrige, borra o agrega. Todavía no se crea ninguna imagen.</p><div id="pdTxtList"></div>
  <div class="pdPlanBtns"><button type="button" id="pdTxtMore">🔄 Otros textos</button><button type="button" id="pdTxtNone">Sin letras</button><button type="button" id="pdTxtOff">Quitar esta lista</button></div></div>
  <div id="pdCuantas" role="group" aria-label="Cuántas propuestas"><b>¿Cuántas propuestas quieres?</b><input type="number" id="pdN" value="3" aria-label="Cuántas propuestas"><small id="pdCuesta" role="status"></small></div>
  <div class="mrSaldo" id="pdCalidad" role="group" aria-label="Calidad"><span>Calidad</span><button type="button" data-q="low"><b>Baja</b><small></small></button><button type="button" data-q="medium"><b>Media</b><small></small></button><button type="button" data-q="high"><b>Alta</b><small></small></button></div>
  <p class="pdBankHead" id="pdAhorro" hidden></p>
  <p id="pdInfo" role="status"></p>
  <button type="button" class="pri" id="pdGo"></button>
  <button type="button" id="pdThink">💡 Que la IA proponga títulos y fotos</button>
  <button type="button" class="pdLink" id="pdAdvanced">Opciones avanzadas</button>`;
 const back=document.createElement('button');
 back.type='button';back.id='pdBack';back.textContent='‹ Volver al pedido rápido';
 body.prepend(box,back);
 mrCuantas.pon(get('pdN'));

 let filaMedidas=null;/* repinta la fila «¿De qué medida?» */
 let opciones=null;/* botones para armar el pedido */
 let txts=null,txtMine=false;/* textos que revisa la persona, uno por diseño; txtMine = ya les movió */
 let plan=null;/* ideas propuestas por la IA: título, frase, platillo, foto y escena */
 let photos=[],backs=[],refs=[],/* diseños que se imitan */style='',base='',manual=new Set(),running=false;
 function view(advanced){dlg.classList.toggle('mrQuick',!advanced);body.scrollTop=0;if(!advanced)paint()}
 get('pdAdvanced').onclick=()=>view(true);
 get('pdCalidad').onclick=e=>{const b=e.target.closest('button');if(!b)return;get('daFinal').value=b.dataset.q;get('daFinal').onchange();paint()};
 back.onclick=()=>{dataHas=null;lookKey='';get('pdRoom').value=store.get('pdRoom','m')||'m';view(false)};

 // Con referencias se puede pedir sin escribir nada: la IA lee en ellas qué tipo de pieza es.
 const orden=()=>get('pdText').value.trim()||(refs.length?'Un diseño nuevo del mismo tipo y tema que el diseño de referencia':'');
 const refCada=()=>refs.length>1&&get('pdRefUse').value==='each';
 const COMO=/\b(?:referencias?|ejemplos?|muestras?|parecid[oa]s?|similar(?:es)?|igual(?:es)?|como (?:est[aeo]s?|es[aeo]s?|la|las|el|los))\b/;
 function phrasesOf(){
  const b=brandById(get('pdClient').value);
  return b?String(b.phrases||'').split('\n').map(x=>x.trim()).filter(Boolean):[];
 }
 // El título leído del texto solo sirve en promociones o con fotos guardadas de ese platillo; lo demás lo redacta la IA.
 const PROMO=/\d+\s*x\s*\d+|%|\$|\b(?:promo\w*|descuentos?|ofertas?|gratis)\b/;
 const OTHER=/\b(?:felicita\w*|invita\w*|noticia\w*|avisos?|mensajes?|esquelas?|portadas?|eventos?|cumplea\w*|bodas?|navid\w*|marcas? de agua|logo\w*)\b/;
 function ownTitle(o){const t=get('pdText').value,p=plain(t);if(!o.title||/["“]/.test(t)||OTHER.test(p)||refs.length&&COMO.test(p)||mrOpciones.conMotivo(t))return '';/* con motivo elegido, la IA propone el título y la persona lo revisa */
  const said=wordsOf(o.title);return PROMO.test(p)||bankMine().some(i=>{const w=wordsOf(i.name);return w.length&&w.every(x=>said.includes(x))})?o.title:''}
 // Lo que escribió la persona: título y renglones. Si no hay nada, la IA propone y ella revisa antes de crear.
 const split=v=>String(v||'').split('\n').map(x=>x.replace(/\s+/g,' ').trim()).filter(Boolean);
 const typed=()=>[get('pdTitle').value.trim(),...split(get('pdLines').value)].filter(Boolean);
 const rowTexts=x=>{const l=[x.title.trim(),...split(x.lines)].filter(Boolean);return l.filter((t,i)=>l.indexOf(t)===i)};
 const writes=()=>!plan&&!txts&&!typed().length;
 // "Dejar el espacio libre" sirve con o sin cliente; las demás opciones necesitan datos guardados.
 const dataKey=has=>has?'pdDataCli':'pdDataSin';let dataHas=null;
 function dataOpts(has){if(has===dataHas)return;dataHas=has;const l=[['space','Dejar el espacio libre · los pongo yo'],...(has?[['app','Los pone la app · exactos y corregibles'],['ai','Los dibuja la IA con la letra elegida · revísalos']]:[]),['none',has?'No ponerlos':'Sin espacio para datos']];
  get('pdData').replaceChildren(...l.map(([v,t])=>new Option(t,v)));const v=store.get(dataKey(has),has?'app':'none');get('pdData').value=l.some(x=>x[0]===v)?v:has?'app':'none'}
 // Lugar y acomodo con los datos reales del cliente; se vuelve a dibujar solo si algo cambió.
 const SIZE={vert:[1080,1350],sq:[1080,1080],story:[1080,1920],hor:[1920,1080]};let lookKey='';
 const medida=k=>SIZE[k]||mrMedidas.lee(k)||[W,H];
 function lookPaint(b){const d=get('pdData').value,c=mrAcomodos.cfg(),app=d==='app'||d==='ai',size=medida(get('pdSize').value);get('pdPosBox').hidden=!app&&d!=='space';get('pdLookBox').hidden=!app;
  if(app||d==='space')mrAcomodos.botones(get('pdPos'),c.pos,pos=>{mrAcomodos.guarda({pos});paint()});
  const key=app?JSON.stringify([b?.id,b?.phone,b?.address,b?.hours,b?.branches,b?.colors,c.pos,c.franja,size]):'';if(key===lookKey)return;lookKey=key;if(app)mrAcomodos.galeria(get('pdLook'),{b,...c,w:size[0],h:size[1],pick:tipo=>mrAcomodos.guarda({tipo})}).catch(e=>console.error(e))}
 get('pdData').onchange=()=>store.set(dataKey(dataHas),get('pdData').value);get('pdRoom').onchange=()=>store.set('pdRoom',get('pdRoom').value);
 // Si el pedido habla de su gente, la foto sale real desde el principio: la IA no conserva los rostros.
 const GENTE=/\b(rostros?|mi familia|(la|nuestra) familia de|(mi|nuestro|el) equipo|empleados|trabajadores|nuestro personal)\b/;
 function sync(){
  const o=readOrder(get('pdText').value);
  if(!manual.has('pdN'))get('pdN').value=String(o.asked||!refs.length?o.n:Math.max(3,refs.length));
  if(!manual.has('pdClient'))get('pdClient').value=o.client?o.client.id:base;
  if(!manual.has('pdTitle'))get('pdTitle').value=ownTitle(o);
  if(!manual.has('pdSize'))get('pdSize').value=o.size||'cur';
  if(txts){const n=+get('pdN').value;if(txts.length!==n){/* lo que se quita se guarda: al volver a subir el número regresa con sus correcciones */const resto=txts.resto||(txts.resto=[]);if(txts.length>n)resto.unshift(...txts.splice(n));while(txts.length<n)txts.push(resto.shift()||{...txts[txts.length-1]});txtPaint()}}
  const nf=usePhotos().length||backs.length,gente=GENTE.test(plain(['pdText','pdTitle','pdLines'].map(id=>get(id).value).join(' ')));mrCollageFotos.opciones(get('pdUse'),nf);
  if(!manual.has('pdUse'))get('pdUse').value=nf<2?(gente?'collage':'all'):gente?(o.each?'cada':'collage'):o.collage?'collage':o.all?'all':o.each||usePhotos().length===+get('pdN').value?'each':'all';
  paint(o);
 }
 function paint(o=readOrder(get('pdText').value)){get('pdListoAviso').hidden=split(get('pdText').value).length<4;
  opciones?.pinta();filaMedidas?.();grow(get('pdText'));bankPaint();const b=brandById(get('pdClient').value),hasData=!!b&&dataRows(b).length>0;dataOpts(hasData);get('pdRoomBox').hidden=get('pdData').value!=='space'||mrAcomodos.lado(mrAcomodos.cfg().pos);lookPaint(b);
  const photos=usePhotos();const n=+get('pdN').value,each=photos.length>1&&get('pdUse').value==='each',said0=typed();
  const ideas=freeOrder(o);get('pdTxt').hidden=!txts;get('pdPlan').hidden=!plan;mrCollageFotos.opciones(get('pdUse'),photos.length||backs.length);get('pdUseBox').hidden=!(photos.length||backs.length)||!!plan||ideas;
  get('pdCuantas').hidden=!!plan;get('pdTitle').closest('label').hidden=!!plan||ideas||!!txts;get('pdLinesBox').hidden=!!plan||ideas||!!txts;get('pdPropose').hidden=!!plan||ideas||!!txts||!orden();get('pdPropose').disabled=get('pdTxtMore').disabled=running;if(plan||ideas)get('pdBank').hidden=true;
  get('pdThink').hidden=!!plan||!!txts||ideas||!get('pdText').value.trim();get('pdThink').disabled=running;
  get('pdTitle').placeholder=writes()?'Vacío: la IA propone y tú revisas':'Opcional';
  get('pdRefOps').hidden=!refs.length;get('pdRefUseBox').hidden=refs.length<2;get('pdStyHead').hidden=get('pdStyles').hidden=refs.length>0;/* la referencia manda sobre la galería de estilos */
  const notes=[],wash=mrEntender.wantsClean(get('pdText').value)?mrEntender.pending([...photos.filter(f=>f instanceof File),...backs.slice(0,n)]):0;
  if(o.asked>mrCuantas.MAX)notes.push('El máximo es '+mrCuantas.MAX+' por pedido.');
  if(each&&photos.length>n)notes.push('Solo se usarán las primeras '+n+' fotos. Aumenta las propuestas para usarlas todas.');
  if(each&&photos.length<n)notes.push('Hay menos fotos que propuestas: se repetirán en orden.');
  if(plan||ideas)notes.splice(0);
  else if(txts)notes.push(txts.some(x=>rowTexts(x).length)?'En la imagen saldrán solo los textos de la lista.':'La imagen saldrá sin letras.');
  else if(writes())notes.push('Primero verás los textos y los corriges. La imagen se crea después, con lo que tú apruebes.');
  else{notes.push('En la imagen saldrá solo: '+said0.map(t=>'“'+t+'”').join(' · ')+'.');
   const put=plain(said0.join(' ')),lost=[...new Set((plain(mrUnDiseno(get('pdText').value)).match(/\d[\d.,:x/]*\d|\d/g)||[]))].filter(d=>!put.includes(d));
   if(lost.length)notes.push('Tu pedido trae '+lost.map(d=>'“'+d+'”').join(', ')+' y no está en tus textos: agrégalo si debe salir.')}
  const datos=get('pdData').value;if(b&&!b.logo&&!writes()&&!ideas){if(plan)notes.push('También saldrá el nombre “'+b.name+'”, porque este cliente no tiene logo.');else if(!(txts?txts.every(x=>plain(rowTexts(x).join(' ')).includes(plain(b.name))):plain(said0.join(' ')).includes(plain(b.name))))notes.push('Este cliente no tiene logo: si quieres que salga su nombre, agrégalo a los textos.')}
  if(refCada()&&refs.length>n)notes.push('Solo se usarán las primeras '+n+' referencias. Aumenta las propuestas para usarlas todas.');
  if(datos==='app'&&!writes())notes.push('Aparte van los datos del negocio.');
  if(get('pdData').value==='ai')notes.push('La IA dibujará dirección, teléfonos y horario con la letra que elijas. Puede cambiar un número: revísalos antes de publicar.');
  const said=plain(get('pdText').value);
  if(/\bfotos?\b|\bimagenes\b/.test(said)&&!photos.length&&!backs.length&&!refs.length)notes.push('Mencionaste fotos: agrégalas con los botones de arriba.');
  else if(/\b(fotos?|imagen(es)?) de fondo\b/.test(said)&&!backs.length)notes.push('Si estas fotos son para el fondo, súbelas en “Fotos de fondo”.');
  if(backs.length>n)notes.push('Solo se usarán los primeros '+n+' fondos. Aumenta las propuestas para usarlos todos.');
  if(backs.length>1&&backs.length<n)notes.push('Hay menos fondos que propuestas: se repetirán en orden.');
  if((photos.length||backs.length)&&!plan&&mrCollageFotos.real(get('pdUse').value))notes.push('Sale tu foto real, fundida con el diseño: los rostros no cambian. La IA solo hace el título y el fondo.');
  else if(photos.length||backs.length)notes.push('La IA vuelve a dibujar tus fotos dentro del diseño. Si salen personas, elige «'+(photos.length+backs.length>1?'Collage con todas las fotos, sin cambiarlas':'Poner mi foto tal cual, sin cambiarla')+'» para que no cambien los rostros.');
  if(wash)notes.push('Primero quitará la marca de agua de '+(wash>1?wash+' fotos':'tu foto')+', con un cobro de imagen por foto. Úsalo solo con fotos tuyas.');
  if(ideas&&!plan){notes.splice(0);notes.push('La IA propondrá '+n+' idea'+(n>1?'s':'')+' con título y foto'+(bankMine().length?' de tus platillos':'')+'. Las revisas antes de crear.');if(!bankMine().length&&!usePhotos().length)notes.push('Este cliente no tiene fotos en Drive ni guardadas: saldrían sin foto real.')}
  get('pdInfo').textContent=orden()?notes.join(' '):'';
  if(get('daFinal').value==='max'){get('daFinal').value='high';get('daFinal').onchange()}
  const q=window.daQuality?.()||'medium',cuesta=c=>porDiseno(c,photos);
  for(const x of get('pdCalidad').querySelectorAll('button')){x.setAttribute('aria-pressed',String(x.dataset.q===q));x.querySelector('small').textContent='$'+cuesta(x.dataset.q).toFixed(2)+' c/u'}
  get('pdCuesta').textContent=(n>1?'Todas: ':'')+'aprox. $'+(n*cuesta(q)).toFixed(2)+' · incluye el análisis con IA'+(get('daReview').checked?'. La revisión automática se cobra aparte':'');
  const juntas=!ideas&&!plan&&photos.length>2&&get('pdUse').value==='all'&&!altImg();get('pdAhorro').hidden=!juntas;
  if(juntas)get('pdAhorro').textContent='💡 Mandar '+photos.length+' fotos a la IA sube el costo. Con «Collage con todas las fotos» cada diseño baja a unos $'+porDiseno(q,photos,'collage').toFixed(2)+', porque la app acomoda las fotos.';
  const nn=plan?plan.length:n;get('pdGo').textContent=ideas&&!plan?'💡 Proponer '+n+' idea'+(n>1?'s':'')+' · cobro mínimo':'✨ Crear '+nn+' diseño'+(nn>1?'s':'')+' con '+engineName()+' · aprox. $'+(nn*cuesta(q)+(ideas&&!plan?0:wash)*costoImagen('medium',W,H,1)).toFixed(2);
  if(writes()&&!ideas)get('pdGo').textContent='✍️ Ver los textos antes de crear · cobro mínimo';
  get('pdGo').disabled=running||!orden();
 }
 // Costo aproximado de un diseño: la imagen, las fotos que viajan a la IA y el análisis.
 function porDiseno(q,fotos,uso=get('pdUse').value){
  const m=medida(get('pdSize').value),sty=refs.length?(refCada()?1:refs.length):(mrStyleList().find(x=>x.id===style)?.imgs?.length||0);
  const f=plan?plan.reduce((s,x)=>s+x.pics.length,0)/plan.length:mrCollageFotos.real(uso)?0:fotos.length>1&&uso==='each'?1:fotos.length;
  return costoImagen(q,m[0],m[1],f+sty+(backs.length&&!(mrCollageFotos.real(uso)&&!fotos.length&&!plan)?1:0)+(mrLetras.foto(store.get('pdLetra',''))?1:0))+COSTO_ANALISIS}
 // Textos propuestos por la IA: quedan en una lista que la persona corrige; no se crea nada todavía.
 async function propose(){
  const text=orden();if(running||!text||needKey())return;
  if(txts&&txtMine&&!confirm('Se cambian los textos que ya corregiste por otros nuevos. ¿Seguimos?'))return;
  const b=brandById(get('pdClient').value),n=+get('pdN').value,mine=typed(),old=(txts||[]).map(x=>x.title).filter(Boolean);
  running=true;paint();busy(refs.length?'Viendo tus referencias y escribiendo los textos…':'Escribiendo los textos…');
  try{
   const muestras=await Promise.all(refs.map(f=>fileToDataURL(f,1024)));
   const got=await mrEntender.textos({text,n,muestras,cada:refCada(),client:b?.name,title:get('pdTitle').value.trim(),avoid:old}),extra=mine.slice(get('pdTitle').value.trim()?1:0);
   txts=Array.from({length:n},(_,i)=>{const r=got[i]||[];return {title:r[0]||'',lines:[...new Set([...extra,...r.slice(1)])].join('\n')}});
   if(b&&!b.logo&&got.length)for(const x of txts)if(!plain(rowTexts(x).join(' ')).includes(plain(b.name)))x.lines=[...split(x.lines),b.name].join('\n');/* sin logo, el nombre va a la vista y se puede borrar */
   txtMine=false;plan=null;txtPaint();
  }catch(e){alertErr(e)}finally{busy();running=false;paint()}
  if(txts)get('pdTxt').scrollIntoView({block:'start',behavior:'smooth'});
 }
 function txtPaint(){
  const el=t=>document.createElement(t),say=phrasesOf().slice(0,8);
  get('pdTxtList').replaceChildren(...(txts||[]).map((x,i)=>{
   const row=el('div'),head=el('b'),lt=el('label'),t=el('textarea'),ll=el('label'),l=el('textarea');row.className='pdTxtRow';head.textContent='Diseño '+(i+1);
   t.rows=1;t.maxLength=90;t.value=x.title;t.className='pdTxtT';lt.append('Título',t);t.oninput=()=>{x.title=line(t);txtMine=true;paint()};
   l.rows=1;l.maxLength=2000;l.value=x.lines;l.placeholder='Sin más textos';ll.append('Otros textos, uno por renglón',l);l.oninput=()=>{x.lines=l.value;grow(l);txtMine=true;chips();paint()};
   const ch=el('div');ch.className='pdTxtSay';
   const chips=()=>{const left=say.filter(p=>!rowTexts(x).includes(p));ch.replaceChildren(...left.map(p=>{const c=el('button');c.type='button';c.textContent='＋ '+p;c.setAttribute('aria-label','Agregar al diseño '+(i+1)+': '+p);c.onclick=()=>{x.lines=[...split(x.lines),p].join('\n');l.value=x.lines;grow(l);txtMine=true;chips();paint()};return c}));if(left.length)ch.prepend(Object.assign(el('small'),{textContent:'Frases de tu cliente. Toca para agregar:'}))};
   chips();row.append(head,lt,ll,ch);return row}));
  requestAnimationFrame(growAll);
 }
 const txtDrop=()=>{if(!txtMine)txts=null};/* lo que ya corrigió la persona no se pierde */
 get('pdPropose').onclick=get('pdTxtMore').onclick=propose;
 get('pdTxtOff').onclick=()=>{if(txtMine&&!confirm('Se borran los textos que corregiste. ¿Seguimos?'))return;txts=null;txtMine=false;paint()};
 get('pdTxtNone').onclick=()=>{for(const x of txts)x.title=x.lines='';txtMine=true;txtPaint();paint()};
 // Mismos estilos de la galería: los del cliente, los guardados en este equipo y los generales.
 (window.mrPrecios=window.mrPrecios||[]).push(()=>paint());
 window.mrStyleList=()=>[...mrMios.estilos(),...mrFlyers.filter(x=>x.flyer),...mrFlyers.filter(x=>!x.flyer)];
 window.mrStyleRow=(wrap,cur,pick)=>{
  const list=mrStyleList();if(!list.some(x=>x.id===cur))pick(cur='');
  const elige=id=>{pick(id);mrStyleRow(wrap,id,pick)};wrap.classList.add('mrFila');wrap.mrRepinta=()=>mrStyleRow(wrap,cur,pick);
  wrap.replaceChildren(...[{id:'',name:'Libre'},...list].map(x=>{
   const b=document.createElement('button');b.type='button';b.setAttribute('aria-pressed',String(x.id===cur));
   if(x.id){const img=new Image();img.alt='';img.loading='lazy';img.src=x.mini||x.imgs[0];b.append(img)}else{const s=document.createElement('span');s.textContent='✨';b.append(s)}
   b.append(x.name.replace('Pastorcito · ',''));
   b.onclick=()=>{cur=x.id;pick(x.id);for(const o of wrap.children)o.setAttribute('aria-pressed',String(o===b));mrMios.barra(wrap,cur)};
   return b;
  }));
  wrap.firstChild.after(mrMios.mas('Subir una que me guste',()=>mrMios.sube(false,elige)));mrMios.barra(wrap,cur);
 };
 const letras=()=>mrLetras.fila(get('pdLetras'),store.get('pdLetra','')||'',get('pdTitle')?.value||'',id=>{store.set('pdLetra',id);paint()}).catch(e=>console.error(e));
 window.pdStyles=()=>mrStyleRow(get('pdStyles'),style,id=>{style=id;if(dlg.open)paint()});
 // Fotos ya guardadas en el Banco de platillos: se eligen solas según lo que escribes.
 let bank=[],bankPick=null;/* null = automático; Set = lo que tocó la persona */
 const files=new Map(),stem=w=>w.replace(/(?:es|s|e)$/,''),SKIP=/^(de|del|al|a|la|las|el|los|con|en|y|para|por|un|una|fotos?|platillos?|orden|ordenes)$/;
 const wordsOf=t=>plain(t).replace(/[^a-z0-9ñ ]+/g,' ').split(/\s+/).filter(w=>w.length>1&&!/^\d+$/.test(w)&&!SKIP.test(w)).map(stem);
 const bankMine=()=>{const c=get('pdClient').value;return bank.filter(i=>!i.brandId||i.brandId===c)};
 function bankAuto(){const said=new Set(wordsOf(mrOpciones.limpio(get('pdText').value)+' '+get('pdTitle').value));let best=0,out=[],near=0,alike=[];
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
 function bankPaint(){const hit=new Set(photos.length?[]:bankAuto().map(i=>i.name)),mine=bankMine().sort((a,b)=>hit.has(b.name)-hit.has(a.name)),used=new Set(bankUse().map(i=>i.id));const nuevas=photos.some(f=>!deDrive.has(f));/* las de Drive ya están guardadas allá */get('pdBank').hidden=photos.length?!nuevas:!mine.length;get('pdBankSave').hidden=!nuevas;get('pdBankGrid').hidden=!!photos.length||!mine.length;
  const names=[...new Set(mine.filter(i=>used.has(i.id)).map(i=>i.name||'Platillo'))];
  get('pdBankMsg').textContent=photos.length?'¿Guardas estas fotos? La próxima vez, al escribir su nombre, se ponen solas.':names.length?(mine.some(i=>i.file&&used.has(i.id))?'📁 Uso tus fotos de Drive de: ':'🍽 Uso tus fotos guardadas de: ')+names.join(', ')+'. Toca para quitar o agregar.':'🍽 Tus fotos guardadas. Toca las que quieras usar.';
  const key=mine.map(i=>i.id).join(),grid=get('pdBankGrid');if(grid.dataset.key!==key){grid.dataset.key=key;grid.replaceChildren(...mine.map(i=>{const b=document.createElement('button'),im=new Image(),s=document.createElement('span');b.type='button';b.dataset.id=i.id;im.loading='lazy';im.referrerPolicy='no-referrer';im.src=i.thumb;im.alt='';s.textContent=i.name||'Platillo';b.append(im,s);b.onclick=()=>{const set=new Set(bankUse().map(x=>x.id));set.has(i.id)?set.delete(i.id):set.add(i.id);bankPick=set;paint()};return b}))}
  for(const b of grid.children)b.setAttribute('aria-pressed',String(used.has(b.dataset.id)))}
 let own=[];const drivePaint=t=>{get('pdDrive').textContent='📁 '+(t||(mrDrive.on()?'Drive conectado · '+mrDrive.list().length+' fotos':'Usar fotos de mi Drive'))};
 async function bankLoad(){try{own=[...await bancoPlatillos.load()]}catch(e){own=[]}files.clear();bankJoin();drivePaint();
  if(window.mrDrive&&mrDrive.on()){if(!mrDrive.list().length)drivePaint('Buscando tus fotos de Drive…');try{await mrDrive.load();drivePaint()}catch(e){drivePaint('Drive: '+e.message)}bankJoin()}}
 function bankJoin(){bank=[...own,...(window.mrDrive?mrDrive.list():[])];delete get('pdBankGrid').dataset.key;sync()}
 document.addEventListener('mr-drive',()=>{drivePaint();bankJoin()});get('pdDrive').onclick=()=>mrDrive.open();
 get('pdKeep').onclick=async()=>{const name=get('pdDish').value.trim(),b=get('pdKeep');if(!name)return get('pdDish').focus(),toast('Escribe un nombre para la foto');b.disabled=true;try{const list=photos.slice();await bancoPlatillos.add(list,name,get('pdClient').value);get('pdDish').value='';own=[...bancoPlatillos.list()];files.clear();bank=[...own,...(window.mrDrive?mrDrive.list():[])];delete get('pdBankGrid').dataset.key;photos.length=0;bankPick=new Set(bank.slice(0,list.length).map(i=>i.id));thumbs();paint();toast('Guardadas en el banco como “'+name+'”. Se usarán en este pedido.')}catch(e){alertErr(e)}finally{b.disabled=false}};
 // "Hazme 10 flyers": sin tema ni título, o si se le pide que proponga, la IA hace primero una lista de ideas.
 const ASK=/\b(propon(?:ga|gas|me|er|gan)?|propongas?|sorprende(?:me)?|a tu criterio|como tu quieras|tu (?:decide|decides|elige|escoge|pon)|decide tu|elige tu|libertad|virale?s?|tendencias?|collages?|(?:varios|diferentes|distintos) platillos)\b/;
 const EMPTY=/^(?:|un[oa]?s?|de|para|con|variad[oa]s?|diferentes?|distint[oa]s?|nuev[oa]s?|por favor|\s|[.,!¡])*$/;
 function freeOrder(o){const t=get('pdText').value;if(!t.trim()||txts||refs.length||manual.has('pdTitle')&&get('pdTitle').value.trim()||split(get('pdLines').value).length)return false;if(ASK.test(photos.length>1?plain(t).replace(/\bcollages?\b/g,' '):plain(t)))return true;/* con sus fotos ya subidas, "collage" es la opción de abajo, no un pedido de ideas */return o.asked>0&&!photos.length&&!/\b(siguientes|estas|adjunt[oa]s?) (fotos|imagenes)\b/.test(plain(t))&&!manual.has('pdTitle')&&EMPTY.test(plain(o.title))&&bankMine().length>0}
 function dishes(){const g=new Map();if(photos.length)g.set('Fotos que subí',photos.slice());else for(const i of bankMine()){const k=i.name||'Platillo';g.has(k)?g.get(k).push(i):g.set(k,[i])}return [...g].map(([name,list])=>({name,list}))}
 const PLAN_SYS='Eres director creativo en México. Propones ideas de diseños para redes sociales de cualquier tema (noticias, felicitaciones, eventos, avisos, negocios, comida), variadas entre sí, con el tono que pide cada tema y listas para diseñar. No supongas que se trata de comida. Tus títulos detienen el dedo: usas ganchos que se comparten, como una pregunta que divide opiniones, humor cotidiano, un reto, etiquetar a alguien, una imagen muy visual o una frase que cualquiera diría. Evitas frases gastadas como "Los mejores" o "Ven y disfruta", y no usas groserías, marcas ajenas ni letras de canciones. Escribes en español de México, con acentos y signos ¡! ¿? correctos. NUNCA inventes precios, descuentos, promociones, fechas, vigencias, servicios, premios ni ingredientes: úsalos solo si vienen en el pedido. Responde solo JSON.';
 window.mrPlanSys=PLAN_SYS;
 async function think(){
  const text=get('pdText').value.trim();if(running||!text||needKey())return;
  const n=plan?Math.max(plan.length,+get('pdN').value):+get('pdN').value,b=brandById(get('pdClient').value),list=dishes(),past=store.get('pdPast',[])||[],known=phrasesOf();
  running=true;get('pdGo').disabled=get('pdThink').disabled=true;busy('Pensando '+n+' idea'+(n>1?'s':'')+'…');
  try{
   const ask='Pedido: "'+text+'"\nCliente o página: '+(b?b.name:'sin nombre')+'\nHoy es '+new Date().toLocaleDateString('es-MX',{weekday:'long',day:'numeric',month:'long',year:'numeric'})+'.\n'
    +(list.length?'Carpetas con fotos reales (número. nombre):\n'+list.map((d,i)=>(i+1)+'. '+d.name).join('\n')+'\nUsa solo esas carpetas. Si alguna es una sucursal, un local, una fecha o un mes y no un producto, no la uses como platillo.\n':'No hay fotos: propón según el pedido y el cliente.\n')
    +(known.length?'Frases que ya usa el negocio, como guía de tono: '+known.slice(0,12).join(' / ')+'\n':'')
    +(past.length?'Títulos ya usados, no los repitas: '+past.slice(-40).join(' / ')+'\n':'')
    +'Propón exactamente '+n+' ideas distintas. Si el pedido limita el tema, respétalo; si no, reparte las carpetas sin repetir hasta usarlas todas y cambia el enfoque de cada idea. Solo si el tema es comida usa enfoques como antojo, sabor, compartir en familia o tradición. Si pide varios platillos o fotos, usa de 2 a 4 carpetas en cada idea; si pide collage, además pon formato "collage"; si no pide nada de eso, usa una carpeta por idea. Usa una temporada solo si está muy cerca de hoy o viene en el pedido.\n'
    +'JSON: {"ideas":[{"titulo":"título principal, de 2 a 8 palabras, fácil de leer","frase":"frase corta de apoyo, máximo 9 palabras, o vacío","carpetas":'+(list.length?'[números de carpeta, de 1 a 4]':'[]')+',"formato":"escena o collage","escena":"dirección visual en una oración: ambiente, encuadre, luz y colores, incluyendo lo que pida el pedido; sin textos, precios ni platillos distintos al de la foto"}]}';
   const j=parseJsonLoose(await aiText(PLAN_SYS,ask),'{','}'),clean=(v,m)=>String(v||'').replace(/\s+/g,' ').replace(/["“”]/g,'').trim().slice(0,m);
   const got=(j.ideas||[]).map(x=>({title:clean(x.titulo,80),sub:clean(x.frase,90),scene:clean(x.escena,400),form:/collage/i.test(x.formato)?'collage':'scene',pics:[...new Set([].concat(x.carpetas??[]).map(k=>list[Number(k)-1]).filter(Boolean))].slice(0,4).map(dish=>({dish,at:0}))})).filter(x=>x.title).slice(0,n);
   if(!got.length)throw new Error('La IA no devolvió ideas. Intenta otra vez.');
   /* fotos distintas de cada platillo, siguiendo donde se quedó el pedido anterior */
   const turn=store.get('driveTurn',0)||0,used=new Map();for(const x of got)for(const p of x.pics){const k=used.get(p.dish)||0;p.at=(turn+k)%p.dish.list.length;used.set(p.dish,k+1)}
   store.set('driveTurn',turn+Math.max(0,...used.values()));store.set('pdPast',past.concat(got.map(x=>x.title)).slice(-60));
   plan=got;txts=null;txtMine=false;if(got.length<n)toast('La IA propuso '+got.length+' de '+n+' ideas. Puedes pedir otras.',7000);planPaint();
  }catch(e){alertErr(e)}finally{busy();running=false;paint()}
  if(plan)get('pdPlan').scrollIntoView({block:'start',behavior:'smooth'});
 }
 // Los cuadros crecen con el texto: nada queda cortado.
 const grow=t=>{t.style.height='auto';if(t.scrollHeight)t.style.height=t.scrollHeight+2+'px'},growAll=()=>dlg.querySelectorAll('#pdIdeaList textarea,#pdTxtList textarea,#pdLines').forEach(grow);
 const line=t=>{if(/[\r\n]/.test(t.value))t.value=t.value.replace(/\s*[\r\n]+\s*/g,' ');grow(t);return t.value.trim()};
 window.addEventListener('resize',()=>{if((plan||txts)&&dlg.open)growAll()});
 function planPaint(){
  const wrap=get('pdIdeaList');wrap.querySelectorAll('img[data-u]').forEach(i=>URL.revokeObjectURL(i.src));
  wrap.replaceChildren(...(plan||[]).map((x,i)=>{
   const el=t=>document.createElement(t),row=el('div'),t=el('textarea'),f=el('textarea'),sc=el('textarea'),strip=el('div'),d=el('select'),form=el('select'),del=el('button'),all=dishes();
   row.className='pdIdea';strip.className='pdIdeaPics';
   const show=()=>{strip.querySelectorAll('img[data-u]').forEach(m=>URL.revokeObjectURL(m.src));
    strip.replaceChildren(...x.pics.map((q,k)=>{const p=q.dish.list[q.at],box=el('div'),b=el('button'),im=new Image(),no=el('button'),cap=el('small');b.type=no.type='button';b.className='pdIdeaPic';b.disabled=q.dish.list.length<2;b.setAttribute('aria-label','Cambiar la foto de '+q.dish.name);
     im.alt='';im.referrerPolicy='no-referrer';if(p instanceof File){im.dataset.u=1;im.src=URL.createObjectURL(p)}else im.src=p.thumb;b.append(im);if(!b.disabled){const s=el('span');s.textContent='🔄';b.append(s)}b.onclick=()=>{q.at=(q.at+1)%q.dish.list.length;show()};
     no.className='pdIdeaNo';no.textContent='✕';no.setAttribute('aria-label','Quitar '+q.dish.name);no.onclick=()=>{x.pics.splice(k,1);show()};cap.textContent=q.dish.name;box.append(b,no,cap);return box}));
    d.hidden=x.pics.length>3||!all.length;form.hidden=x.pics.length<2;if(!x.pics.length){const s=el('small');s.textContent='Sin foto real';strip.prepend(s)}};
   d.append(new Option('＋ Agregar platillo',''),...all.map((g,k)=>new Option(g.name,k)));d.setAttribute('aria-label','Agregar platillo a la idea '+(i+1));d.onchange=()=>{const g=all[+d.value];d.value='';if(g){const same=x.pics.filter(q=>q.dish.name===g.name).length;x.pics.push({dish:g,at:same%g.list.length});show()}};
   form.append(new Option('Todos en una escena','scene'),new Option('Collage de fotos','collage'));form.value=x.form;form.setAttribute('aria-label','Formato de la idea '+(i+1));form.onchange=()=>{x.form=form.value};
   t.value=x.title;t.maxLength=80;t.setAttribute('aria-label','Título '+(i+1));t.oninput=()=>{x.title=line(t)};
   f.value=x.sub;f.maxLength=90;f.placeholder='Frase de apoyo (opcional)';f.setAttribute('aria-label','Frase '+(i+1));f.oninput=()=>{x.sub=line(f)};
   sc.value=x.scene;sc.maxLength=400;sc.placeholder='Cómo se verá (opcional)';sc.setAttribute('aria-label','Cómo se verá '+(i+1));sc.oninput=()=>{x.scene=line(sc)};t.rows=f.rows=sc.rows=1;
   del.type='button';del.className='pdIdeaDel';del.textContent='✕';del.setAttribute('aria-label','Quitar la idea '+(i+1));del.onclick=()=>{plan.splice(i,1);if(!plan.length)plan=null;planPaint();paint()};
   t.className='pdIdeaT';row.append(t,del,f,sc,strip,d,form);show();return row}));
  requestAnimationFrame(growAll);
 }
 async function planFiles(){const out=[],bad=[];let why='';const got=new Map();busy('Preparando las fotos…');try{for(const x of plan){const mine=[];for(const q of x.pics){const p=q.dish.list[q.at];
   if(!got.has(p))try{const f=p instanceof File?p:fileOf(p);got.set(p,f instanceof File?f:await mrDrive.file(p))}catch(e){got.set(p,null);bad.push(q.dish.name);why=e.message}
   if(got.get(p))mine.push(got.get(p))}out.push(mine)}}finally{busy()}
  if(bad.length&&!confirm('No pude abrir la foto de: '+[...new Set(bad)].join(', ')+'. '+why+'\n\n¿Crear esos diseños sin tu foto real?'))return null;return out}
 get('pdThink').onclick=get('pdMore').onclick=think;get('pdNoPlan').onclick=()=>{plan=null;paint()};
 const dataRows=b=>dcStickers.clientTags(b).filter(r=>r[0]!=='phone'||!dcStickers.clientTags(b).some(x=>x[0]==='whatsapp')).map(([i,n,t])=>({i,n,t}));
 function thumbs(){for(const [id,list] of [['pdThumbs',photos],['pdBgThumbs',backs],['pdRefThumbs',refs]])draw(get(id),list,i=>{list.splice(i,1);if(list===refs)txtDrop();thumbs();sync()})}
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
 async function add(input,list){const files=[...input.files];input.value='';return suma(files,list)}
 const deDrive=new WeakSet(),tope=list=>list===refs?MAXG:12;
 async function traeDrive(list,titulo,fondo){
  const max=tope(list);if(list.length>=max)return toast('Ya tienes '+max+' fotos. Quita una para agregar otra.');
  const got=await mrDriveElegir({titulo,cabe:max-list.length,cliente:get('pdClient').value,fondo});if(!got)return;
  got.forEach(f=>deDrive.add(f));await suma(got,list);
 }
 async function suma(files,list){
  const {ok,bad}=await readable(files);
  if(bad.length)toast(badMsg(bad),9000);
  const max=tope(list);if(list.length+ok.length>max)toast('Se usan hasta '+max+(list===refs?' referencias':' fotos'));
  list.push(...ok.slice(0,max-list.length));if(list===refs&&ok.length)txtDrop();thumbs();sync();
 }
 get('pdAdd').onclick=()=>get('pdFiles').click();
 get('pdAddBg').onclick=()=>get('pdBgFiles').click();
 get('pdAddDv').onclick=()=>traeDrive(photos,'Fotos principales').catch(alertErr);
 get('pdAddBgDv').onclick=()=>traeDrive(backs,'Fotos de fondo',true).catch(alertErr);
 get('pdRefSave').onclick=()=>mrMios.agrega(refs.slice()).then(()=>toast('Guardada. La encuentras en «¿Qué estilo imitar?».',6000)).catch(alertErr);
 get('pdAddRef').onclick=()=>get('pdRefFiles').click();
 get('pdAddRefDv').onclick=()=>traeDrive(refs,'Diseños de referencia').catch(alertErr);
 get('pdRefFiles').onchange=e=>add(e.target,refs);
 for(const [id,k] of [['pdRefLike','pdRefLike'],['pdRefUse','pdRefUse']]){const s=get(id),v=store.get(k,'');if([...s.options].some(o=>o.value===v))s.value=v;s.onchange=()=>{store.set(k,s.value);if(id==='pdRefUse'){txtDrop();sync()}}}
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
 get('pdText').oninput=e=>{if(!e?.mrOpcion)bankPick=null;/* una opción no quita las fotos ya elegidas */plan=null;txtDrop();sync()};
 get('pdDiarias').onclick=()=>{dlg.close();get('aIdeas').click()};
 get('pdIdeas').onclick=e=>{const b=e.target.closest('button');if(b){get('pdText').value=b.textContent;manual.clear();get('pdLines').value='';plan=txts=null;txtMine=false;sync();get('pdText').focus()}};
 for(const id of ['pdN','pdClient','pdTitle','pdSize','pdUse','pdData','pdLines'])get(id).addEventListener(id==='pdTitle'||id==='pdLines'?'input':'change',()=>{manual.add(id);if(id==='pdLines')grow(get(id));if(id==='pdClient'){plan=null;txtDrop();if(txts)txtPaint()}id==='pdN'?sync():paint()});

 new MutationObserver(()=>{
  if(!dlg.open||running)return;
  const pick=get('pdClient'),cur=get('genClient').value;
  pick.replaceChildren(new Option('Sin cliente',''),...brands.map(b=>new Option(b.name||'Cliente',b.id)));
  pick.value=cur;base=pick.value;manual.delete('pdClient');strips.forEach(f=>f());pdStyles();letras();helpClient?.();view(false);bankPick=null;dataHas=null;lookKey='';get('pdRoom').value=store.get('pdRoom','m')||'m';sync();bankLoad();
 }).observe(dlg,{attributes:true,attributeFilter:['open']});

 const nombresDe=c=>bank.filter(i=>!i.brandId||i.brandId===c).map(i=>i.name);
 opciones=mrOpciones.monta(get('pdText'),get('pdText'),()=>nombresDe(get('pdClient').value),(fila,titulo)=>{
  // La fila y el menú «Tamaño» de abajo son la misma elección.
  const sel=get('pdSize'),pon=k=>{if(mrMedidas.lee(k))mrMedidas.opcion(sel,k);else sel.value=k;sel.dispatchEvent(new Event('change',{bubbles:true}))};
  const mas=mrMedidas.botones(m=>{const b=Object.keys(SIZE).find(k=>SIZE[k][0]===m.w&&SIZE[k][1]===m.h&&!m.d);pon(b||m.k)},()=>sel.value==='cur'?'':medida(sel.value).filter(Boolean).slice(0,2).join('x')+(medida(sel.value)[2]?'@'+medida(sel.value)[2]:''));
  const base=[['cur','🎨 La de mi diseño'],['vert','Vertical 4:5'],['sq','Cuadrada'],['story','Historia o reel'],['hor','Horizontal']].map(([k,t])=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.dataset.k=k;b.onclick=()=>pon(k);return b});
  const propia=document.createElement('button');propia.type='button';propia.onclick=()=>mas[1].click();
  fila.append(...mas,propia,...base);
  filaMedidas=()=>{const k=sel.value,m=medida(k),otra=!!mrMedidas.lee(k);propia.hidden=!otra;if(otra)propia.textContent='📏 '+mrMedidas.nombre(k);propia.setAttribute('aria-pressed',String(otra));for(const b of base)b.setAttribute('aria-pressed',String(b.dataset.k===k));
   const d=m[2],cm=v=>+(v/d*2.54).toFixed(1);titulo.textContent='¿De qué medida? · '+(d?cm(m[0])+' × '+cm(m[1])+' cm':m[0]+' × '+m[1]+' px')}});
 const avanzado=mrOpciones.monta(get('genPrompt'),get('genPrompt').closest('label'),()=>nombresDe(get('genClient').value));
 get('genClient').addEventListener('change',()=>avanzado.pinta());get('pdAdvanced').addEventListener('click',()=>avanzado.pinta());

 // Ideas diarias: entran como ideas ya revisables; todavía no se crea ninguna imagen.
 window.mrPlanear=async({client,ideas,conFotos})=>{
  if(running){toast('Espera a que termine el pedido anterior.');return false}if(needKey())return false;
  store.set('genClient',client);get('genClient').value=client;if(!conFotos)photos.length=backs.length=refs.length=0;thumbs();await get('aDesign').onclick();await new Promise(r=>setTimeout(r));if(!dlg.open)return false;
  pdTab(0);txts=null;txtMine=false;get('pdLines').value='';fillClients(client);manual=new Set(['pdClient']);const b=brandById(client),one=ideas.length===1&&ideas[0];
  get('pdText').value=one?'Hazme 1 diseño: '+[one.title,one.sub,one.scene].filter(Boolean).map(s=>s.replace(/[.\s]+$/,'')).join('. ')+'.':'Hazme '+ideas.length+' diseños'+(b?' para '+b.name:'');
  await bankLoad();const all=dishes(),turn=store.get('driveTurn',0)||0;
  /* el chat de ideas conserva las fotos ya subidas: van una por diseño */const subidas=conFotos&&photos.length&&all[0];
  plan=ideas.map((x,i)=>{if(subidas)return {title:x.title,sub:x.sub||'',scene:x.scene||'',form:'scene',pics:[{dish:subidas,at:i%subidas.list.length}]};let dish=x.pid&&all.find(g=>g.list.some(p=>p.id===x.pid)),at=dish?dish.list.findIndex(p=>p.id===x.pid):-1;if(!dish&&(dish=x.dish&&all.find(g=>g.name===x.dish)))at=(turn+i)%dish.list.length;return {title:x.title,sub:x.sub||'',scene:x.scene||'',form:'scene',pics:dish?[{dish,at}]:[]}});
  sync();planPaint();get('pdPlan').scrollIntoView({block:'start'});return true;
 };
 // Chat de ideas: un prompt ya escrito entra como pedido, con sus textos a la vista. Conserva las fotos subidas.
 window.mrUsarPrompt=async({client,prompt,textos})=>{
  if(running){toast('Espera a que termine el pedido anterior.');return false}if(needKey())return false;
  store.set('genClient',client);get('genClient').value=client;await get('aDesign').onclick();await new Promise(r=>setTimeout(r));if(!dlg.open)return false;
  pdTab(0);plan=txts=null;txtMine=false;fillClients(client);const n=refs.length?get('pdN').value:'1';
  /* lo que describe el prompt no cambia solo la cantidad, el tamaño ni el título */manual=new Set(['pdClient','pdN','pdSize','pdTitle','pdLines']);
  get('pdN').value=n;get('pdText').value=prompt;get('pdTitle').value=textos[0]||'';get('pdLines').value=textos.slice(1).join('\n');
  await bankLoad();sync();sinDobleHorario(textos);for(const id of ['pdText','pdLines'])grow(get(id));get('pdText').scrollIntoView({block:'center'});return true;
 };
 // Un fotomontaje ya hecho pasa a diseño con su foto real: la IA pone título y fondo, sin volver a dibujar a las personas.
 window.mrDisenoConFoto=async file=>{
  if(running)return toast('Espera a que termine el pedido anterior.');if(needKey())return;
  await get('aDesign').onclick();await new Promise(r=>setTimeout(r));if(!dlg.open)return;
  pdTab(0);plan=txts=null;txtMine=false;photos=[file];backs=[];bankPick=null;manual=new Set(['pdSize']);get('pdSize').value='cur';get('pdText').value='';thumbs();await bankLoad();
  mrCollageFotos.opciones(get('pdUse'),1);get('pdUse').value='collage';manual.add('pdUse');sync();body.scrollTop=0;toast('Tu montaje ya está puesto como foto real. Escribe qué diseño quieres.',7000)};
 // Texto ya listo: el primer renglón es el título y lo demás va igual. La descripción solo pide el ambiente; la persona puede completarla.
 const AMBIENTE='Un diseño con el ambiente, los colores y las imágenes que pide el tema de estos textos. El título va grande y lo demás ordenado por importancia y fácil de leer.';
 window.mrTextoListo={es:t=>split(t).length>=4,ambiente:AMBIENTE,renglones:split};
 // Si el texto ya trae horario, los datos guardados del cliente no ponen otro encima.
 function sinDobleHorario(textos){if(!/\bhorarios?\b|\d\s*[ap]\.?\s*m\b|\d\s*(?:hrs?|horas)\b/i.test(textos.join(' '))||!['app','ai'].includes(get('pdData').value))return;
  if(!brandById(get('pdClient').value)?.hours)return;get('pdData').value='space';paint();toast('Tu texto ya trae horario: dejé libre el espacio de los datos para que no salga también el de siempre. Puedes cambiarlo en «Teléfonos, direcciones y horario».',9000)}
 function ponListo(t){const l=split(t);if(!l.length)return toast('Pega primero tu texto.');const c=clientIn(t);if(c){get('pdClient').value=c.id;manual.add('pdClient')}
  if(split(get('pdText').value).join()===l.join()||!get('pdText').value.trim())get('pdText').value=AMBIENTE;
  plan=txts=null;txtMine=false;get('pdTitle').value=l[0];get('pdLines').value=l.slice(1).join('\n');for(const id of ['pdTitle','pdLines','pdN','pdSize'])manual.add(id);
  get('pdListoBox').hidden=true;get('pdListo').setAttribute('aria-expanded','false');get('pdListoT').value='';sync();sinDobleHorario(l);grow(get('pdText'));grow(get('pdLines'));get('pdTitle').closest('label').scrollIntoView({block:'start',behavior:'smooth'})}
 get('pdListo').onclick=()=>{const b=get('pdListoBox');b.hidden=!b.hidden;get('pdListo').setAttribute('aria-expanded',String(!b.hidden));if(!b.hidden)get('pdListoT').focus()};
 addEventListener('load',()=>get('pdText').after(get('pdListoAviso')));/* pegado a su cuadro, antes de la voz y las opciones */
 get('pdListoGo').onclick=()=>ponListo(get('pdListoT').value);get('pdListoSi').onclick=()=>ponListo(get('pdText').value);
 // Corregir un pedido ya hecho: vuelve a abrirse con su texto, sus fotos y todo lo que se eligió.
 function recuerda(){
  const ids=['pdText','pdTitle','pdLines','pdN','pdClient','pdUse','pdData','pdRoom','pdRefLike','pdRefUse'],v=ids.map(id=>[id,get(id).value]),de={photos:photos.slice(),backs:backs.slice(),refs:refs.slice(),plan:plan&&plan.map(x=>({...x,pics:x.pics.map(p=>({...p}))})),txts:txts&&txts.map(x=>({...x})),bankPick:bankPick&&new Set(bankPick)};
  const pick=style,mia=txtMine,letra=store.get('pdLetra','')||'',datos=mrAcomodos.cfg(),q=get('daFinal').value,size=get('pdSize').value,[w,h]=[W,H];
  return async()=>{
   if(running)return toast('Espera a que termine el pedido anterior.');
   const cli=v.find(x=>x[0]==='pdClient')[1];store.set('genClient',cli);get('genClient').value=cli;await get('aDesign').onclick();await new Promise(r=>setTimeout(r));if(!dlg.open)return;
   pdTab(0);fillClients(cli);store.set('pdLetra',letra);mrAcomodos.guarda(datos);await bankLoad();
   photos=de.photos.slice();backs=de.backs.slice();refs=de.refs.slice();plan=de.plan&&de.plan.map(x=>({...x,pics:x.pics.map(p=>({...p}))}));txts=de.txts&&de.txts.map(x=>({...x}));txtMine=mia;bankPick=de.bankPick&&new Set(de.bankPick);style=pick;
   manual=new Set(['pdN','pdClient','pdTitle','pdSize','pdUse','pdLines','pdData']);
   const pon=()=>{for(const [id,x] of v)get(id).value=x};pon();
   const s=get('pdSize'),k=size==='cur'&&(W!==w||H!==h)?w+'x'+h:size;if(mrMedidas.lee(k))mrMedidas.opcion(s,k);else s.value=k;/* «el de mi diseño» era otro lienzo */
   get('daFinal').value=q;get('daFinal').onchange();thumbs();sync();pon();if(plan)planPaint();if(txts)txtPaint();pdStyles();letras();paint();growAll();body.scrollTop=0;
   toast('Aquí está tu pedido. Corrige lo que quieras y vuelve a crear.',6000)};
 }
 // Usa el generador completo con valores propios y devuelve después los ajustes avanzados como estaban.
 function setFiles(input,files){const dt=new DataTransfer();files.forEach(f=>dt.items.add(f));input.files=dt.files}
 get('pdGo').onclick=async()=>{
  const text=orden();
  if(running||!text)return;
  if(!plan&&freeOrder(readOrder(text)))return think();
  if(writes())return propose();/* nada se escribe en la imagen sin que la persona lo haya visto */
  if(txts&&txts.some(x=>rowTexts(x).length)){const k=txts.findIndex(x=>!rowTexts(x).length);if(k>=0){toast('Escribe el texto del diseño '+(k+1)+', o toca «Sin letras» para que ninguno lleve.',7000);return get('pdTxtList').children[k].querySelector('.pdTxtT').focus()}}
  if(plan){const k=plan.findIndex(x=>!x.title);if(k>=0){toast('Escribe el título de la idea '+(k+1)+' o quítala.');return get('pdIdeaList').children[k].querySelector('.pdIdeaT').focus()}}
  const volver=recuerda(),mine=plan&&plan.map(x=>({...x}));running=true;get('pdGo').disabled=true;let files=mine?await planFiles().catch(()=>null):null,photos=mine?files&&[]:await realPhotos().catch(()=>null);running=false;get('pdGo').disabled=false;if(!photos)return;const n=mine?mine.length:+get('pdN').value,written=mine?null:Array.from({length:n},(_,i)=>txts?rowTexts(txts[i]):typed()).filter(l=>l.length),client=get('pdClient').value;
  const b=brandById(client),noData=!!b&&!dataRows(b).length,pick=get('pdData').value,dataMode=pick==='space'?'space':noData?'none':b?pick:'ai';
  const each=photos.length>1&&get('pdUse').value==='each',size=get('pdSize').value;
  const wash=mrEntender.wantsClean(text),mute=!mine&&!written.length;
  let walls=backs.slice(0,n);
  if(wash){/* antes de diseñar: fotos limpias */
   const all=[...new Set([...photos,...(files||[]).flat(),...walls])],k=mrEntender.pending(all);
   if(k&&!confirm('Voy a quitar la marca de agua de '+k+' foto'+(k>1?'s':'')+' antes de diseñar. Cada una cuesta como una imagen. ¿Confirmas que son tuyas o que tienes permiso?'))return;
   if(needKey())return;running=true;get('pdGo').disabled=true;
   try{
    if(all.length){const fresh=await mrEntender.cleanAll(all),swap=f=>fresh[all.indexOf(f)];photos=photos.map(swap);walls=walls.map(swap);files=files&&files.map(l=>l.map(swap))}
   }catch(e){return alertErr(e)}finally{busy();running=false;paint()}
  }
  const real=!mine&&(photos.length||walls.length)&&mrCollageFotos.real(get('pdUse').value)?photos.length||walls.length<2?get('pdUse').value:'cada':false;
  if(real&&!photos.length){photos=walls;walls=[]}/* la foto de fondo también puede ir real */
  genSizeAdd(size);
  const saved=[...dlg.querySelectorAll('input,select,textarea')].filter(e=>!box.contains(e)).map(e=>e.type==='file'?[e,[...e.files]]:/checkbox|radio/.test(e.type)?[e,e.checked]:[e,e.value]);
  const hooks=['genProStyle','genProPalette','genProSaveClientPrefs'].map(k=>[k,window[k]]);
  const lines=genClientLines,letter=store.get('genDTipo','auto'),pairs=[genPhrFiles,genPhrMap];
  /* el logo se pasa al lado contrario de los datos */
  const logoLejos=pos=>{const lp=get('genLogoPos'),[a,z]=lp.value;lp.value=(pos==='arriba'?'b':pos==='abajo'?'t':a)+(pos==='izquierda'?'r':pos==='derecha'?'l':z)};
  running=true;paint();
  try{
   window.genProStyle=()=>'';window.genProPalette=()=>'';window.genProSaveClientPrefs=()=>{};
   for(const id of ['genRefs','genBgs','genElems','genStyle','daLayout','daType'])setFiles(get(id),[]);
   setFiles(get('genRefs'),photos);setFiles(get('genBgs'),walls);get('genBgMode').value='ambient';/* el pedido rápido siempre lo diseña la IA; "foto tal cual" queda en Opciones avanzadas */
   setFiles(get('genStyle'),refs);get('genRefMode').value=refCada()?'each':'mix';get('genRefLike').value=get('pdRefLike').value;
   get('genStySel').value=refs.length?'':style;get('daMesa').value='';get('daStructure').value='free';get('daMode').value='full';get('daFinish').selectedIndex=0;get('daFont').value='';store.set('genDTipo','auto');get('genDSty').value='auto';
   get('genN').value=String(n);
   get('genPrompt').value=text+(wash?'\nLas fotos ya están limpias: no dibujes marcas de agua ni firmas.':'')+'\nNo inventes precios, fechas, vigencias ni promociones que no estén en este pedido.'+(mute?'':'\nEsta descripción solo explica la escena: no la escribas en la imagen. Las únicas palabras permitidas son las de la lista de textos exactos.');
   if(mine)get('genPrompt').value='Un diseño'+(b?' de '+b.name:'')+'. No inventes precios, fechas, vigencias ni promociones.';
   const heads=mine?mine.map(x=>x.title):written.map(x=>x[0]);/* el título va primero, antes de los datos del cliente */
   get('genVar').value=heads.length?'phrases':'free';
   get('genPhrLines').value=heads.length?Array.from({length:n},(_,i)=>heads[i%heads.length]).join('\n'):'';
   get('genTexts').value='';
   document.querySelectorAll('#gpSizes [data-gsz]').forEach(c=>c.checked=c.dataset.gsz===size);
   get('genClient').value=client;genUbicSel=null;genLogoOwn=false;genClientLines=[];
   get(client||heads.length?'gm2':'gm1').checked=true;
   await genClientApply();
   if(dataMode!=='ai'){/* la IA solo dibuja los textos aprobados; en las ideas sin logo, también el nombre del negocio */
    genClientLines=[];get('genTexts').value=!mine||!b||b.logo?'':b.name||'';
    get(heads.length?'gm2':'gm1').checked=true;
    if(dataMode==='app'||dataMode==='space'){const {tipo,pos:want}=mrAcomodos.cfg(),pos=mrAcomodos.lugar(want,...medida(size));window.mrDatos=dataMode==='app'?mrAcomodos.de(b,tipo,want):mrEspacio.libre(get('pdRoom').value,want);
     logoLejos(pos)}
    else if(noData)window.mrSinDatos=true;else window.mrDatos={room:async()=>.04,bake:async u=>u,add:async()=>{}};
   }
   if(dataMode==='ai'&&mrAcomodos.datos(b)){const c=mrAcomodos.cfg(),p=mrAcomodos.lugar(c.pos,...medida(size));get('genPrompt').value+=mrAcomodos.dice(c.tipo,p);logoLejos(p);window.mrRevisa=mrAcomodos.repaso(b)}
   window.mrVolver=volver;window.mrLetra=mrLetras.pide(store.get('pdLetra',''),dataMode==='ai');{const f=mrLetras.foto(store.get('pdLetra',''));if(f)setFiles(get('daType'),[f])}
   genPhrFiles=[];genPhrMap=[];window.mrPhotoEach=each;window.mrCollage=real;
   if(written?.length)window.mrTextos=written.map(x=>x.slice(1));
   if(mine)window.mrIdeas=mine.map((x,i)=>({...x,files:files[i]}));
   await get('genGo').onclick.call(get('genGo'));
  }catch(e){alertErr(e)}finally{
   window.mrPhotoEach=window.mrCollage=false;window.mrDatos=null;window.mrLetra=null;window.mrRevisa='';window.mrIdeas=null;window.mrTextos=null;window.mrSinDatos=false;window.mrVolver=null;
   for(const [k,v] of hooks)window[k]=v;
   for(const [e,v] of saved){if(e.type==='file')setFiles(e,v);else if(/checkbox|radio/.test(e.type))e.checked=v;else e.value=v}
   store.set('genDTipo',letter);genClientLines=lines;[genPhrFiles,genPhrMap]=pairs;genLogoOwn=false;
   get('genClient').value=client;store.set('genClient',client);
   strips.forEach(f=>f());running=false;genVarShow();genCostUpd();paint();
  }
 };
 dlg.classList.add('mrQuick');
})();
