// Fotos de Google Drive: una carpeta compartida por enlace, con una carpeta por platillo. Solo lectura y sin iniciar sesión.
(()=>{
 const get=id=>document.getElementById(id),CFG='mr_drive',API='https://www.googleapis.com/drive/v3/files',FOLDER='application/vnd.google-apps.folder';
 const cfg=()=>{try{return JSON.parse(localStorage.getItem(CFG)||'null')}catch(e){return null}},setCfg=c=>c?localStorage.setItem(CFG,JSON.stringify(c)):localStorage.removeItem(CFG);
 const folderId=t=>{t=t.trim();const m=/\/folders\/([\w-]{10,})/.exec(t)||/[?&]id=([\w-]{10,})/.exec(t);return m?m[1]:/^[\w-]{10,}$/.test(t)?t:''};
 async function call(path,q,raw){const c=cfg();let r;
  try{r=await fetch(API+path+'?'+new URLSearchParams({...q,key:c.key,supportsAllDrives:'true'}),{cache:'no-store'})}catch(e){throw Error(navigator.onLine?'No hay conexión con Google Drive.':'Sin internet no se pueden leer tus fotos de Drive.')}
  if(r.ok)return raw?r.blob():r.json();
  let j={};try{j=(await r.json()).error||{}}catch(e){}const why=JSON.stringify(j);
  if(/API_KEY_INVALID|API key not valid/i.test(why))throw Error('La clave de Google no es correcta. Cópiala otra vez completa.');
  if(/SERVICE_DISABLED|accessNotConfigured/i.test(why))throw Error('Falta activar Google Drive API en tu cuenta de Google (paso 2). Si acabas de activarla, espera unos minutos.');
  if(/REFERRER|referer/i.test(why))throw Error('La clave no permite esta página. En sus restricciones agrega '+location.origin+'/*');
  if(/API_KEY_SERVICE_BLOCKED/i.test(why))throw Error('La clave está limitada a otro servicio. En sus restricciones permite Google Drive API.');
  if(r.status===404)throw Error('No pude abrir la carpeta. Compártela como “Cualquier persona con el enlace”.');
  if(r.status===429||/rateLimit|quota/i.test(why))throw Error('Google pidió una pausa. Intenta otra vez en unos minutos.');
  throw Error('Google Drive no permitió leer las fotos ('+r.status+').')}
 async function inside(id){let out=[],pageToken='';do{const j=await call('',{q:`'${id}' in parents and trashed = false and (mimeType = '${FOLDER}' or mimeType contains 'image/')`,fields:'nextPageToken,files(id,name,mimeType,thumbnailLink,size)',pageSize:'1000',orderBy:'name',includeItemsFromAllDrives:'true',...(pageToken?{pageToken}:{})});out=out.concat(j.files||[]);pageToken=j.nextPageToken||''}while(pageToken&&out.length<3000);return out}
 let items=[],lost=[],todas=[],at=0,job=null;
 // Cada carpeta con fotos es un platillo; el cliente es la carpeta de arriba que se llame como él.
 async function read(){const root=await call('/'+cfg().folder,{fields:'id,name,mimeType'});if(root.mimeType!==FOLDER)throw Error('Ese enlace no es de una carpeta.');
  const who=n=>(window.mrClienteDe&&mrClienteDe(n)||{}).id||'',out=[],top=new Map();let level=[{id:root.id,name:root.name,client:who(root.name),top:''}],seen=0;
  for(let depth=0;depth<4&&level.length;depth++){const next=[];
   for(let i=0;i<level.length;i+=6)await Promise.all(level.slice(i,i+6).map(async f=>{if(++seen>200)return;
    for(const x of await inside(f.id)){
     if(x.mimeType===FOLDER){if(/^logos?$/i.test(x.name.trim()))continue;const wall=f.wall||/^fondos?$/i.test(x.name.trim());if(wall){next.push({id:x.id,name:x.name.trim(),client:f.client,top:f.top,wall});continue}const c=f.client||who(x.name),t=depth?f.top:x.name;next.push({id:x.id,name:x.name.trim(),client:c,top:t});if(depth===1&&!c)top.set(t,1)}
     else out.push({suelta:!depth||!!f.wall,fondo:!!f.wall,id:'gd:'+x.id,file:x.id,name:f.name,brandId:f.client,top:f.top,thumb:x.thumbnailLink||'',type:x.mimeType,size:+x.size||0,title:x.name})}}));level=next}
  const known=out.some(x=>x.brandId&&!x.suelta);lost=known?[...top.keys()]:[];
  // Fotos de un negocio que no está en tus clientes: no se mezclan con las de otro.
  out.sort((a,b)=>a.name.localeCompare(b.name,'es')||a.title.localeCompare(b.title,'es',{numeric:true}));
  todas=out;/* al elegir a mano se ven todas: también Fondos y las que están sueltas */
  return out.filter(x=>!x.suelta&&(x.brandId||!lost.includes(x.top)))}
 async function load(force){if(!cfg())return items=[];if(!force&&Date.now()-at<6e5)return items;if(job)return job;job=(async()=>{try{items=await read();at=Date.now();return items}finally{job=null}})();return job}
 const cache=new Map();
 // Baja la foto original y la deja lista para la IA; si el equipo no abre el formato, pide a Drive su versión JPG.
 async function file(it){if(cache.has(it.id))return cache.get(it.id);let u;
  const small=async()=>{const r=await fetch(it.thumb.replace(/=s\d+[^=]*$/,'=s1600'));if(!r.ok)throw Error();const b=await r.blob();return fileToDataURL(new File([b],'foto.jpg',{type:b.type||'image/jpeg'}),1600)};
  // Las fotos de cámara pesan de 7 a 24 MB: primero se pide la versión ligera, que alcanza para la IA.
  if(it.size>3e6&&it.thumb)try{u=await small()}catch(e){}
  if(!u)try{const b=await call('/'+it.file,{alt:'media'},true);u=await fileToDataURL(new File([b],it.title,{type:it.type}),1600)}
  catch(e){if(!it.thumb)throw e;try{u=await small()}catch(_){throw e}}
  const b=dataURLtoBlob(u),f=new File([b],it.name+'.'+(b.type.split('/')[1]||'jpg'),{type:b.type});cache.set(it.id,f);if(cache.size>30)cache.delete(cache.keys().next().value);return f}

 const dlg=document.createElement('dialog');dlg.id='dlgDrive';
 dlg.innerHTML=`<div class="dh"><h2>📁 Fotos de mi Drive</h2><button type="button" data-x aria-label="Cerrar">✕</button></div><div class="db">
 <div id="dvNew"><p>Escribe tu pedido y la app elige las fotos de la carpeta de ese platillo.</p>
  <ol><li>En Drive crea <b>Diseño MR</b>. Adentro, una carpeta con el nombre de tu cliente y, dentro de ella, una por platillo. Compártela como <b>Cualquier persona con el enlace · Lector</b>.</li>
  <li><a target="_blank" rel="noopener" href="https://console.cloud.google.com/apis/library/drive.googleapis.com">Activa Google Drive API</a> en tu cuenta de Google.</li>
  <li><a target="_blank" rel="noopener" href="https://console.cloud.google.com/apis/credentials">Crea una clave de API</a>. Limítala a <b>Google Drive API</b> y al sitio <b id="dvSite"></b></li></ol>
  <label>Enlace de la carpeta<input id="dvUrl" placeholder="https://drive.google.com/drive/folders/…" autocapitalize="off" autocorrect="off" spellcheck="false"></label>
  <label>Clave de Google Drive<input id="dvKey" type="password" placeholder="AIza…" autocomplete="off"></label>
  <p class="mjTip">Cualquiera con el enlace puede ver esa carpeta: pon solo fotos de comida y locales. La clave se queda en este equipo; repite el paso en tu otro equipo.</p>
  <button type="button" class="pri" id="dvGo">Conectar mi carpeta</button></div>
 <div id="dvOn" hidden><p id="dvSum"></p><div id="dvList"></div>
  <button type="button" class="pri" id="dvNow">🔄 Buscar fotos nuevas</button><button type="button" id="dvOff">Desconectar</button>
  <p class="mjTip">La app solo lee: no borra ni cambia nada en tu Drive. Las carpetas Logo y Fondos no se usan como platillos; las de Fondos te salen al elegir fotos de fondo.</p></div>
 <p id="dvMsg" role="status"></p></div>`;document.body.append(dlg);get('dvSite').textContent=location.origin+'/*';
 let wait=false,msg='',bad=false;const say=(t,b)=>{msg=t;bad=!!b;paint()};
 function paint(){const on=!!cfg()&&!(wait&&!get('dvNew').hidden);get('dvNew').hidden=on;get('dvOn').hidden=!on;for(const id of ['dvGo','dvNow','dvOff'])get(id).disabled=wait;
  const m=get('dvMsg');m.textContent=(bad?'⚠ ':wait?'⏳ ':'')+msg;m.classList.toggle('bad',bad);if(!on)return;
  const g=new Map();for(const x of items){const k=x.name+'\n'+x.brandId;g.set(k,(g.get(k)||0)+1)}
  get('dvSum').textContent=items.length?'Conectado. '+g.size+(g.size===1?' platillo y ':' platillos y ')+items.length+(items.length===1?' foto.':' fotos.'):wait?'Conectado.':'Conectado, pero no encontré fotos dentro de carpetas de platillos.';
  get('dvList').replaceChildren(...[...g].slice(0,80).map(([k,n])=>{const [name,id]=k.split('\n'),d=document.createElement('div');d.textContent=name+' · '+n+(n===1?' foto':' fotos')+' · '+((brandById(id)||{}).name||'todos los clientes');return d}));
  if(lost.length&&!wait&&!bad){m.textContent='⚠ No encontré en tus clientes: '+lost.join(', ')+'. Ponle a la carpeta el mismo nombre que en la app.';m.classList.add('bad')}}
 const tell=()=>document.dispatchEvent(new Event('mr-drive'));
 async function refresh(){wait=true;say('Buscando tus fotos…');try{await loadBrands();await load(true);wait=false;say('')}catch(e){wait=false;say(e.message,true)}tell()}
 function open(){say('');if(!dlg.open)dlg.showModal();if(cfg())refresh()}
 get('dvGo').onclick=async()=>{const folder=folderId(get('dvUrl').value),key=get('dvKey').value.trim();if(!folder)return say('Pega el enlace de la carpeta de Drive.',true);if(!key)return say('Pega la clave de Google Drive.',true);
  wait=true;setCfg({folder,key});say('Conectando…');try{await loadBrands();await load(true);get('dvKey').value='';wait=false;say('')}catch(e){setCfg(null);items=[];wait=false;say(e.message,true)}tell()};
 get('dvNow').onclick=refresh;get('dvOff').onclick=()=>{setCfg(null);items=[];todas=[];lost=[];at=0;cache.clear();say('Drive quedó desconectado en este equipo.');tell()};
 dlg.querySelector('[data-x]').onclick=()=>dlg.close();dlg.addEventListener('close',()=>{get('dvKey').value=''});get('bDrive').onclick=open;
 window.mrDrive={open,connect:async(u,k)=>{get('dvUrl').value=u;get('dvKey').value=k;await get('dvGo').onclick();return bad?msg:''},load,file,on:()=>!!cfg(),list:()=>cfg()?items:[],todas:()=>cfg()?todas:[]};
})();
