// Opciones avanzadas de Diseño completo: los mismos menús del pedido rápido (fotos de Drive, datos del negocio y letra del título).
(()=>{
 const get=id=>document.getElementById(id),dlg=get('dlgGen');if(!dlg||!window.mrAcomodos||!window.mrDriveElegir)return;
 const quick=()=>dlg.classList.contains('mrQuick'),boton=(id,t)=>{const b=document.createElement('button');b.type='button';if(id)b.id=id;b.textContent=t;return b};

 /* ---------- fotos de Drive ---------- */
 const deDrive=new WeakSet(),MAX=12,ponFotos=(input,files)=>{const dt=new DataTransfer();files.forEach(f=>dt.items.add(f));input.files=dt.files};
 const FOTOS={genRefs:['Fotos principales'],genBgs:['Fotos de fondo',true],genStyle:['Referencias de estilo'],genElems:['Elementos de otros flyers']},antes={};
 for(const [id,[titulo,fondo]] of Object.entries(FOTOS)){
  const input=get(id);if(!input)continue;const b=boton(id+'Dv','📁 De mi Drive');b.className='gnDrive';input.after(b);
  b.onclick=async e=>{e.preventDefault();const has=[...input.files];if(has.length>=MAX)return toast('Ya tienes '+MAX+' fotos. Quita una para agregar otra.');
   try{const got=await mrDriveElegir({titulo,cabe:MAX-has.length,cliente:get('genClient').value,fondo});if(!got||!got.length)return;got.forEach(f=>deDrive.add(f));ponFotos(input,[...input.files,...got]);input.dispatchEvent(new Event('change',{bubbles:true}))}catch(err){alertErr(err)}};
 }
 // "Elegir archivos" reemplaza la lista: las que vinieron de Drive se conservan.
 dlg.addEventListener('change',e=>{const id=e.target.id;if(!FOTOS[id])return;if(e.isTrusted){const keep=(antes[id]||[]).filter(f=>deDrive.has(f)),now=[...e.target.files];if(keep.length&&now.length){if(keep.length+now.length>MAX)toast('Se usan hasta '+MAX+' fotos');ponFotos(e.target,[...keep,...now].slice(0,MAX))}}antes[id]=[...e.target.files];if(id==='genRefs')usoVer()},true);

 const uso=document.createElement('label');uso.id='gnUseBox';uso.hidden=true;uso.innerHTML='Cómo usar tus fotos principales<select id="gnUse"><option value="all">Todas las fotos en cada diseño</option><option value="each">Una foto distinta en cada diseño</option><option value="collage">Collage con todas las fotos</option></select>';
 get('genRefs').closest('label').after(uso);
 function usoVer(){const n=get('genRefs').files.length;uso.hidden=!n;mrCollageFotos.opciones(get('gnUse'),n)}
 const parecido=document.createElement('label');parecido.id='gnLikeBox';parecido.hidden=true;parecido.innerHTML='¿Qué tanto se deben parecer a tus referencias?<select id="genRefLike"><option value="style">Mismo estilo, acomodo nuevo</option><option value="layout">Muy parecidos, mismo acomodo</option></select>';
 get('genStyle').closest('label').after(parecido);parecido.after(get('genRefModeBox'));/* se había quedado fuera de los pasos y no se veía */get('genStyle').addEventListener('change',()=>parecerVer());
 function parecerVer(){parecido.hidden=!get('genStyle').files.length}

 /* ---------- datos del negocio ---------- */
 const box=document.createElement('section');box.id='gnDatos';
 box.innerHTML=`<label>📍 Teléfonos, direcciones y horario<select id="gnData"></select></label>
  <label id="gnRoomBox" hidden>Tamaño del espacio libre<select id="gnRoom"><option value="s">Chico · 1 o 2 renglones</option><option value="m">Mediano · una sucursal con horario</option><option value="l">Grande · varias sucursales</option></select></label>
  <div id="gnPosBox" hidden><div class="acHead">¿Dónde van los datos?</div><div id="gnPos" class="acPos" role="group" aria-label="Dónde van los datos"></div></div>
  <div id="gnLookBox" hidden><div class="acHead">Estilo de los datos</div><div id="gnLook" class="acTipos" aria-label="Estilo de los datos"></div></div>
  <p id="gnNote" class="muted" role="status"></p>`;
 (get('genBgMode').closest('label')||get('genBgs').closest('label')).after(box);
 // Solo los datos y la sucursal que están marcados en el paso Cliente.
 function cliente(){
  const b=brandById(get('genClient').value);if(!b)return null;const on=id=>get(id).checked,br=genBranchCur(b);
  const pasa=x=>({...x,phone:on('gcPhone')?x.phone:'',address:on('gcAddr')?x.address:'',hours:on('gcHours')?x.hours:''});
  const x={...b,...pasa(br&&br!=='*'?{...brLoc(b,br)}:b),branches:br==='*'?brBranches(b).map(pasa).filter(q=>q.phone||q.address||q.hours):[],social:on('gcSocial')?b.social:''};
  delete x.label;return x;
 }
 const llave=has=>has?'pdDataCli':'pdDataSin';let has=null,look='';
 const modo=()=>get('gnData').value,original=()=>get('genBgs').files.length>0&&get('genBgMode').value==='original',capas=()=>original()||!['full','classic'].includes(get('daMode').value);
 const sinTexto=()=>get('gm1').checked&&get('genVar').value!=='phrases';
 // Con los datos fuera de la lista de textos, la IA no los escribe otra vez.
 window.mrDatosAparte=()=>!quick()&&!!get('genClient').value&&modo()!=='ai';
 async function textos(){if(quick())return;const m=get('gm1').checked;await genClientApply();if(m)get('gm1').checked=true;window.genTipoDraw?.();nota()}
 function nota(){const m=modo(),t=[];if(m==='ai'){if(sinTexto())t.push('Elegiste “Sin textos”: la IA no dibujará los datos. Marca “Con estos textos exactos” o elige que los ponga la app.');else if(!capas())t.push('La IA puede cambiar un número: revísalos antes de publicar.')}
  if(m==='app')t.push('Se usan los datos marcados en el paso Cliente. Después puedes mover y corregir cada texto.');
  if((m==='app'||m==='space')&&original())t.push('Tu foto se conserva completa y los datos van encima.');
  get('gnNote').textContent=t.join(' ');get('gnLetNote').textContent=capas()?'Con “Conservar foto original” o por capas, los textos los pone la app y esta letra no se usa.':sinTexto()?'Se usa cuando el diseño lleva textos.':''}
 function pinta(){
  if(quick()||!dlg.open)return;const b=cliente(),si=!!b&&!!mrAcomodos.datos(b);
  if(si!==has){has=si;const l=[['space','Dejar el espacio libre · los pongo yo'],...(si?[['app','Los pone la app · exactos y corregibles'],['ai','Los dibuja la IA · revísalos']]:[]),['none',si?'No ponerlos':'Sin espacio para datos']],v=store.get(llave(si),si?'app':'none');
   get('gnData').replaceChildren(...l.map(([k,t])=>new Option(t,k)));get('gnData').value=l.some(x=>x[0]===v)?v:si?'app':'none'}
  const d=modo(),c=mrAcomodos.cfg(),app=d==='app'||d==='ai',[w,h]=genSizesSel()[0];
  get('gnRoomBox').hidden=d!=='space'||mrAcomodos.lado(c.pos);get('gnPosBox').hidden=!app&&d!=='space';get('gnLookBox').hidden=!app;
  if(app||d==='space')mrAcomodos.botones(get('gnPos'),c.pos,pos=>{mrAcomodos.guarda({pos});pinta()});
  const key=app?JSON.stringify([b.id,b.phone,b.address,b.hours,b.social,b.branches,b.colors,c.pos,c.franja,w,h]):'';
  if(key!==look){look=key;if(app)mrAcomodos.galeria(get('gnLook'),{b,...c,w,h,pick:tipo=>{mrAcomodos.guarda({tipo});resumen()}}).catch(e=>console.error(e))}
  nota();resumen();
 }
 const resumen=()=>window.genProSummary?.();
 window.mrDatosResumen=()=>{if(quick()||!has&&modo()!=='space')return '';const c=mrAcomodos.cfg(),x=window.mrEstilosDatos.by(c.tipo),lugar={abajo:'abajo',arriba:'arriba',izquierda:'a la izquierda',derecha:'a la derecha'}[c.pos];
  return 'Dirección y teléfonos: <b>'+({app:'los pone la app · '+(x?x[1]:'')+' · '+lugar,ai:sinTexto()?'no salen (elegiste “Sin textos”)':'los dibuja la IA',space:'espacio libre '+lugar,none:'no'})[modo()]+'</b><br>'};
 get('gnData').onchange=()=>{store.set(llave(has),modo());pinta();textos().catch(alertErr)};
 get('gnRoom').onchange=()=>store.set('pdRoom',get('gnRoom').value);

 /* ---------- letra del título ---------- */
 const let_=document.createElement('section');let_.id='gnLetraBox';let_.innerHTML='<div class="acHead" id="gnLetHead">✨ Letra del título con efecto · la dibuja la IA</div><div id="gnLetras" class="mrLetras" role="group" aria-labelledby="gnLetHead"></div><p id="gnLetNote" class="muted" role="status"></p>';
 (get('genTipos')?.parentElement||get('genStyBox')).after(let_);
 const letras=()=>mrLetras.fila(get('gnLetras'),store.get('gnLetra','')||'',get('genPhrLines').value.split('\n')[0]||'',id=>{store.set('gnLetra',id);if(id){store.set('genDTipo','auto');window.genTipoDraw?.()}}).catch(e=>console.error(e));
 // Tipografía simple y letra con efecto se excluyen: manda la última que se tocó.
 get('genTipos')?.addEventListener('click',e=>{if(e.target.closest('[data-tipo]')&&store.get('gnLetra','')){store.set('gnLetra','');letras()}});

 /* ---------- cuándo repintar ---------- */
 const entra=()=>{if(quick()||!dlg.open)return;const t=get('genTipos')?.parentElement;if(t&&t.nextElementSibling!==let_)t.after(let_);has=null;look='';get('gnRoom').value=store.get('pdRoom','m')||'m';usoVer();parecerVer();pinta();letras();textos().catch(e=>console.error(e))};
 let era=quick();new MutationObserver(()=>{const q=quick();if(q!==era){era=q;if(!q)entra()}}).observe(dlg,{attributes:true,attributeFilter:['class']});
 dlg.addEventListener('change',e=>{if(e.target.closest('#gnDatos'))return;setTimeout(pinta,90)});
 dlg.addEventListener('click',e=>{if(quick())return;if(e.target.closest('[data-gv]'))setTimeout(nota,40);if(e.target.closest('[data-gs="2"],#gpNext'))letras()});
 const info=get('genClientInfo');if(info)new MutationObserver(()=>pinta()).observe(info,{childList:true,characterData:true,subtree:true});

 /* ---------- corregir un pedido: deja el formulario como estaba al pedirlo ---------- */
 const campos=()=>[...dlg.querySelectorAll('input,select,textarea')].filter(e=>!e.closest('#mrPedido')&&e.id!=='daReport');
 function recuerda(){
  const pro=genProSel.get(),guardado=['genDTipo','gnLetra','acomodo'].map(k=>[k,store.get(k,'')]),logo=[genLogo,get('genLogoInfo').textContent.split(' · ')[0],genLogoOwn],frases=[genPhrFiles.slice(),genPhrMap.slice()],lineas=genClientLines.slice(),ubic=genUbicSel;
  const v=campos().map(e=>[e,e.type==='file'?[...e.files]:/checkbox|radio/.test(e.type)?e.checked:e.value]),medida=[W,H];
  const pon=()=>{for(const [e,x] of v){if(e.type==='file')ponFotos(e,x);else if(/checkbox|radio/.test(e.type))e.checked=x;else e.value=x}};
  return async()=>{
   store.set('genClient',v.find(x=>x[0].id==='genClient')[1]);await get('aDesign').onclick();await new Promise(r=>setTimeout(r));if(!dlg.open)return;
   get('pdAdvanced').click();for(const [k,x] of guardado)if(x!=='')store.set(k,x);
   genUbicSel=ubic;genClientLines=lineas.slice();[genPhrFiles,genPhrMap]=[frases[0].slice(),frases[1].slice()];genProSel.set(pro);pon();genBranchFill();
   for(const [e] of v)if(e.type==='file')e.dispatchEvent(new Event('change',{bubbles:true}));
   genLogoSet(logo[0],logo[1]);genLogoOwn=logo[2];pinta();await new Promise(r=>setTimeout(r,150));pon();
   if((W!==medida[0]||H!==medida[1])&&dlg.querySelector('[data-gsz=cur]').checked){const k=medida.join('x');genSizeAdd(k);for(const c of dlg.querySelectorAll('[data-gsz]'))if(c.dataset.gsz===k)c.checked=true;dlg.querySelector('[data-gsz=cur]').checked=false}
   genVarShow();genRefUI();window.genTipoDraw?.();letras();genCostUpd();dlg.querySelector('[data-gs="1"]').click();toast('Aquí está tu pedido. Corrige lo que quieras y vuelve a crear.',6000)};
 }

 /* ---------- generar ---------- */
 const go=get('genGo'),sigue=go.onclick;let corre=false;
 go.onclick=async function(e){
  if(quick()||corre)return sigue.call(this,e);
  corre=true;window.mrVolver=recuerda();let tipo=null;const lp=get('genLogoPos'),logo=lp.value,guarda=window.genProSaveClientPrefs;
  try{
   const b=cliente(),d=modo(),c=mrAcomodos.cfg(),[w,h]=genSizesSel()[0],pos=mrAcomodos.lugar(c.pos,w,h);
   await textos();
   if(get('genPrompt').value.trim())try{guarda?.()}catch(err){}
   window.genProSaveClientPrefs=()=>{};/* el logo se mueve solo para esta vez */
   if(d==='app'&&b)window.mrDatos=mrAcomodos.de(b,c.tipo,c.pos);
   else if(d==='space')window.mrDatos=mrEspacio.libre(get('gnRoom').value,c.pos);
   else if(d==='none'&&has)window.mrDatos={room:async()=>.04,bake:async u=>u,add:async()=>{}};
   const dibuja=d==='ai'&&!sinTexto()&&!capas();
   if(dibuja){window.mrDice=mrAcomodos.dice(c.tipo,pos);window.mrRevisa=mrAcomodos.repaso(b)}
   if(d==='app'||d==='space'||dibuja){const [a,z]=logo;if(pos==='abajo'&&a==='b')lp.value='t'+z;else if(pos==='arriba'&&a==='t')lp.value='b'+z;else if(pos==='izquierda'&&z!=='r')lp.value=a+'r';else if(pos==='derecha'&&z!=='l')lp.value=a+'l'}
   window.mrLetra=capas()?null:mrLetras.pide(store.get('gnLetra','')||'',dibuja);
   if(window.mrLetra){const f=mrLetras.foto(store.get('gnLetra',''));if(f&&get('daMode').value==='classic'){window.mrLetra=null;toast('En modo «Rápido» no se usa la imagen de tu letra. Elige otro modo para imitarla.',8000)}else if(f){tipo=[...get('daType').files];ponFotos(get('daType'),[f])}}
   window.mrPhotoEach=!uso.hidden&&get('gnUse').value==='each';window.mrCollage=!uso.hidden&&mrCollageFotos.real(get('gnUse').value)&&get('gnUse').value;
   await sigue.call(this,e);
  }catch(err){alertErr(err)}finally{
   corre=false;if(tipo)ponFotos(get('daType'),tipo);lp.value=logo;window.genProSaveClientPrefs=guarda;window.mrDatos=null;window.mrLetra=null;window.mrRevisa='';window.mrDice='';window.mrPhotoEach=window.mrCollage=false;window.mrVolver=null;
  }
 };
})();
