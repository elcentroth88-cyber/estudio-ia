// Sincronizar equipos. Los datos viajan a un espacio PRIVADO de GitHub; las claves de IA nunca salen de aquí.
// Solo `nube` conoce a GitHub: para usar otro alojamiento basta con otro objeto con las mismas funciones.
(()=>{
 const get=id=>document.getElementById(id),API='https://api.github.com',CFG='mr_sync';/* sin prefijo eia_: no entra en los respaldos */
 const DAY=864e5,KEEP=30,enc=encodeURIComponent,te=new TextEncoder();
 // Listas que viajan elemento por elemento. No viajan: diseños abiertos sin guardar, versiones, ajustes ni claves.
 const KINDS={diseno:{store:'designs'},plantilla:{store:'tpl'},cliente:{kv:'brands'},estilo:{kv:'genStyles'},receta:{kv:'recipes'},pedido:{kv:'genOrders'},platillo:{kv:'platBank'},logo:{kv:'logosMr'},acomodo:{kv:'logoPlantillas'},dato:{}};
 const NAMES={diseno:['diseño','diseños'],plantilla:['plantilla','plantillas'],cliente:['cliente','clientes'],estilo:['estilo','estilos'],receta:['receta','recetas'],pedido:['pedido','pedidos'],platillo:['foto de platillo','fotos de platillos'],logo:['logo','logos'],acomodo:['plantilla de logo','plantillas de logo'],dato:['ajuste','ajustes']};
 const LISTS=Object.fromEntries(Object.entries(KINDS).filter(([,k])=>k.kv).map(([n,k])=>[k.kv,n]));
 const single=k=>/^(newsLogo_|cpVoice_|ideasDia_)/.test(k)||k==='watermark'||k==='tplFavorites';
 const pathOf=(kind,id)=>'datos/'+kind+'/'+enc(id)+'.json',parse=p=>{const [,kind,f]=p.split('/');return [kind,decodeURIComponent(f.slice(0,-5))]};
 const cfg=()=>{try{return JSON.parse(localStorage.getItem(CFG)||'null')}catch(e){return null}},setCfg=c=>c?localStorage.setItem(CFG,JSON.stringify(c)):localStorage.removeItem(CFG);
 const here=()=>/iPhone/.test(navigator.userAgent)?'iPhone':/iPad/.test(navigator.userAgent)?'iPad':/Android/.test(navigator.userAgent)?'Android':'PC';

 /* ---- memoria de lo ya sincronizado: base aparte, para que un respaldo no la copie a otro equipo ---- */
 let sdb=null;const memo=()=>sdb||(sdb=new Promise((ok,no)=>{const r=indexedDB.open('mr-sync',1);r.onupgradeneeded=()=>r.result.createObjectStore('s');r.onsuccess=()=>ok(r.result);r.onerror=()=>{sdb=null;no(r.error)}}));
 const memoTx=async(mode,fn)=>{const d=await memo();return new Promise((ok,no)=>{const t=d.transaction('s',mode),r=fn(t.objectStore('s'));t.oncomplete=()=>ok(r&&r.result);t.onerror=()=>no(t.error)})};
 const loadState=async()=>await memoTx('readonly',s=>s.get('st'))||{head:null,base:{}},saveState=st=>memoTx('readwrite',s=>s.put(st,'st'));

 /* ---- empaquetar: JSON con las llaves en orden y las imágenes aparte, una sola vez cada una.
    No cambiar este formato sin cuidado: dos equipos deben producir exactamente el mismo texto. ---- */
 const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
 const sha1=async s=>hex(await crypto.subtle.digest('SHA-1',te.encode(s)));
 const gitSha=async s=>{const b=te.encode(s),h=te.encode('blob '+b.length+'\0'),a=new Uint8Array(h.length+b.length);a.set(h);a.set(b,h.length);return hex(await crypto.subtle.digest('SHA-1',a))};
 function isImg64(s){if(s.length<8000||!s.startsWith('data:'))return false;const i=s.indexOf(',');if(i<0||i>90||!s.slice(0,i).endsWith(';base64')||(s.length-i-1)%4)return false;try{const t=s.slice(-4);return btoa(atob(t))===t&&!/[^A-Za-z0-9+/=]/.test(s.slice(i+1))}catch(e){return false}}
 async function pack(v){const big=new Set();(function walk(x){if(typeof x==='string'){if(isImg64(x))big.add(x)}else if(x&&typeof x==='object')for(const k in x)walk(x[k])})(v);
  const name=new Map(),imgs=new Map();for(const s of big){const h=await sha1(s);name.set(s,'mrimg:'+h+':'+s.slice(0,s.indexOf(',')));imgs.set('img/'+h.slice(0,2)+'/'+h,s)}
  const tidy=x=>typeof x==='string'?name.get(x)||x:Array.isArray(x)?x.map(tidy):x&&typeof x==='object'&&typeof x.toJSON!=='function'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,tidy(x[k])])):x;
  const text=JSON.stringify(tidy(v));return {text,imgs,sha:await gitSha(text)}}
 async function unpack(text,tree,have){const refs=new Map(),data=JSON.parse(text);
  (function walk(x){if(typeof x==='string'){if(x.startsWith('mrimg:'))refs.set(x,null)}else if(x&&typeof x==='object')for(const k in x)walk(x[k])})(data);
  for(const r of refs.keys()){const h=r.slice(6,46),p='img/'+h.slice(0,2)+'/'+h;let u=have&&have.get(p);
   if(!u){const e=tree.get(p);if(!e)throw Error('Falta una imagen en el espacio de datos.');u=r.slice(47)+','+await nube.image(e.sha);if(await sha1(u)!==h)throw Error('Una imagen llegó incompleta.')}refs.set(r,u)}
  const back=x=>typeof x==='string'?refs.get(x)||x:Array.isArray(x)?x.map(back):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([k,y])=>[k,back(y)])):x;return back(data)}

 /* ---- GitHub ---- */
 class Aviso extends Error{constructor(m,stop,wait){super(m);this.stop=stop;this.wait=wait}}
 async function gh(path,{method='GET',body,raw,ok=[]}={}){const c=cfg();if(!c)throw new Aviso('Sin conexión configurada.',true);let r;
  try{r=await fetch(API+path,{method,cache:'no-store',headers:{Authorization:'Bearer '+c.token,Accept:raw?'application/vnd.github.raw+json':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(body?{'Content-Type':'application/json'}:{})},body:body&&JSON.stringify(body)})}
  catch(e){throw new Aviso('No hay conexión con GitHub. Se intentará otra vez.',false)}
  if(r.ok)return raw?r:r.json();if(ok.includes(r.status))return {status:r.status};
  let m='';try{m=(await r.json()).message||''}catch(e){}
  if(r.status===401)throw new Aviso('La clave de GitHub venció o no es correcta. Conecta otra vez con una clave nueva.',true);
  if(r.status===429||r.status===403&&/rate limit|abuse|secondary/i.test(m))throw new Aviso('GitHub pidió una pausa por tantos archivos. Sigue sola en unos minutos.',false,(+r.headers.get('retry-after')||120)*1000);
  if(r.status===403)throw new Aviso('A la clave le falta permiso. En GitHub, dale Contents: Read and write.',true);
  if(r.status===404)throw new Aviso('GitHub no encontró tu espacio. Revisa el nombre y que la clave tenga acceso a él.',true);
  throw new Aviso('GitHub respondió con un error ('+r.status+'). Se intentará otra vez.',false)}
 const repo=()=>'/repos/'+cfg().repo;
 const nube={branch:null,size:0,
  async check(){const r=await gh(repo());if(!r.private)throw new Aviso('Ese espacio es PÚBLICO y cualquiera vería tus datos. Cámbialo a privado en GitHub; mientras tanto no se sube nada.',true);
   if(r.permissions&&r.permissions.push===false)throw new Aviso('La clave solo puede leer. Dale Contents: Read and write.',true);this.branch=r.default_branch||'main';this.size=(r.size||0)/1024},
  async head(){let r=await gh(repo()+'/git/ref/heads/'+enc(this.branch),{ok:[404,409]});
   if(r.status){await gh(repo()+'/contents/LEEME.md',{method:'PUT',body:{message:'Preparar espacio',content:btoa('Datos de DISENO MR. No borres ni edites estos archivos a mano.\n')}});r=await gh(repo()+'/git/ref/heads/'+enc(this.branch))}return r.object.sha},
  async tree(head){const c=await gh(repo()+'/git/commits/'+head),t=await gh(repo()+'/git/trees/'+c.tree.sha+'?recursive=1');if(t.truncated)throw new Aviso('Tu espacio tiene demasiados archivos. Avísale a quien mantiene la app.',true);
   const m=new Map(t.tree.filter(x=>x.type==='blob').map(x=>[x.path,{sha:x.sha,size:x.size||0}]));m.id=c.tree.sha;return m},
  async text(sha){return (await gh(repo()+'/git/blobs/'+sha,{raw:true})).text()},
  async image(sha){const b=await (await gh(repo()+'/git/blobs/'+sha,{raw:true})).blob();return new Promise((ok,no)=>{const f=new FileReader();f.onload=()=>ok(f.result.slice(f.result.indexOf(',')+1));f.onerror=()=>no(f.error);f.readAsDataURL(b)})},
  async put(content,encoding){return (await gh(repo()+'/git/blobs',{method:'POST',body:{content,encoding}})).sha},
  // Devuelve null si el otro equipo subió algo primero. Nunca fuerza: así no se pisa nada.
  async commit(head,tree,entries,message){const t=await gh(repo()+'/git/trees',{method:'POST',body:{base_tree:tree.id,tree:entries.map(e=>({mode:'100644',type:'blob',...e}))}});
   const c=await gh(repo()+'/git/commits',{method:'POST',body:{message,tree:t.sha,parents:[head]}}),r=await gh(repo()+'/git/refs/heads/'+enc(this.branch),{method:'PATCH',body:{sha:c.sha,force:false},ok:[409,422]});return r.status?null:{head:c.sha,tree:t.sha}}};

 /* ---- lo que hay en este equipo ---- */
 const raw={set:idb.set.bind(idb),putDesign:idb.putDesign.bind(idb),putTpl:idb.putTpl.bind(idb),delDesign:idb.delDesign.bind(idb),delTpl:idb.delTpl.bind(idb)};
 const local=new Map();let dirty=new Set(['*']);/* '*' = revisar todo */
 const chan=window.BroadcastChannel?new BroadcastChannel('mr-sync'):null;if(chan)chan.onmessage=e=>touch(e.data,true);
 const matters=k=>k.startsWith('designs|')||k.startsWith('tpl|')||!!LISTS[k.slice(3)]||single(k.slice(3));
 function touch(k,far){if(!matters(k))return;dirty.add(k);if(!far&&chan)chan.postMessage(k);if(cfg())soon(8000)}
 idb.set=async(k,v)=>{const r=await raw.set(k,v);touch('kv|'+k);return r};
 for(const [fn,st,id] of [['putDesign','designs',d=>d.id],['putTpl','tpl',d=>d.id],['delDesign','designs',x=>x],['delTpl','tpl',x=>x]])idb[fn]=async x=>{const r=await raw[fn](x);touch(st+'|'+id(x));return r};
 const withId=a=>(Array.isArray(a)?a:[]).filter(x=>x&&typeof x==='object'&&x.id!=null);
 async function read(kind,id){const k=KINDS[kind];if(!k)return;if(k.store)return idb.tx(k.store,'readonly',s=>s.get(id));if(k.kv)return withId(await idb.get(k.kv)).filter(x=>String(x.id)===id).pop();const v=await idb.get(id);return v==null?undefined:{v}}
 const label=(kind,x)=>kind==='dato'?'':String(x.name||'').slice(0,60);
 async function note(kind,id,x){const p=pathOf(kind,id);if(x===undefined)local.delete(p);else local.set(p,{sha:(await pack(x)).sha,name:label(kind,x)})}
 async function scanList(key){const kind=LISTS[key],seen=new Set();for(const x of new Map(withId(await idb.get(key)).map(x=>[String(x.id),x])).values()){await note(kind,String(x.id),x);seen.add(pathOf(kind,String(x.id)))}
  for(const p of [...local.keys()])if(p.startsWith('datos/'+kind+'/')&&!seen.has(p))local.delete(p)}
 async function scan(){const now=dirty;dirty=new Set();try{
  if(now.has('*')){local.clear();
   for(const [st,kind] of [['designs','diseno'],['tpl','plantilla']])for(const id of await idb.tx(st,'readonly',s=>s.getAllKeys()))await note(kind,String(id),await idb.tx(st,'readonly',s=>s.get(id)));
   for(const k of Object.keys(LISTS))await scanList(k);
   for(const k of await idb.tx('kv','readonly',s=>s.getAllKeys()))if(typeof k==='string'&&single(k))await note('dato',k,await read('dato',k));return}
  for(const d of now){const i=d.indexOf('|'),st=d.slice(0,i),id=d.slice(i+1);
   if(st==='designs')await note('diseno',id,await read('diseno',id));else if(st==='tpl')await note('plantilla',id,await read('plantilla',id));
   else if(LISTS[id])await scanList(id);else await note('dato',id,await read('dato',id))}
 }catch(e){for(const d of now)dirty.add(d);throw e}}
 // Escribe un elemento (o lo quita, si x es undefined) dentro de una sola transacción.
 const stale=new Set();
 async function write(kind,id,x){const k=KINDS[kind];
  if(k.store)await idb.tx(k.store,'readwrite',s=>x===undefined?s.delete(id):s.put(x));
  else if(k.kv)await new Promise((ok,no)=>idb.open().then(db=>{const t=db.transaction('kv','readwrite'),s=t.objectStore('kv'),r=s.get(k.kv);r.onsuccess=()=>{const a=Array.isArray(r.result)?r.result.slice():[],i=a.findIndex(y=>y&&String(y.id)===id);if(x===undefined){if(i>=0)a.splice(i,1)}else if(i>=0)a[i]=x;else a.push(x);s.put(a,k.kv)};t.oncomplete=ok;t.onerror=()=>no(t.error)},no));
  else await idb.tx('kv','readwrite',s=>x===undefined?s.delete(id):s.put(x.v,id));
  stale.add(kind);if(chan)chan.postMessage(k.store?k.store+'|'+id:'kv|'+(k.kv||id));if(kind==='diseno')unlink(id,x)}
 // Si ese diseño está abierto aquí, se suelta: al guardar será otro y no pisará lo que llegó.
 function unlink(id,x){let hit=null;if(curDesign&&curDesign.id===id){hit=curDesign.name;setCur(null)}if(typeof pg!=='undefined')for(const p of pg.list||[])if(p.d&&p.d.id===id){hit=hit||p.d.name;p.d=null}
  if(hit)toast('🔄 «'+hit+'» '+(x===undefined?'se borró':'cambió')+' en tu otro equipo. Lo que tienes abierto quedó como copia aparte.'+(x===undefined?'':' La versión nueva está en Mis diseños.'),10000)}
 async function refresh(){const s=new Set(stale);stale.clear();try{if(s.has('cliente')){await loadBrands();await genClientFill();document.dispatchEvent(new Event('mr-clientes'))}if(s.has('estilo'))await genStyLoad();if(s.has('receta'))await recLoad();
  if(s.has('dato')){const v=await idb.get('watermark');if(v){Object.assign(wm,v);updWmState()}}}catch(e){console.warn(e)}}

 /* ---- sincronizar ---- */
 let running=false,again=false,timer=0,checked=false,cache=null,status='',problem=false,last={},extra=[],askDel=false;
 const say=(t,bad)=>{status=t;problem=!!bad;paint()};
 function soon(ms){if(!cfg()||cfg().off)return;clearTimeout(timer);timer=setTimeout(()=>run(),ms)}
 const busyUI=()=>[...document.querySelectorAll('dialog[open]')].some(d=>d!==dlg)||get('busy').classList.contains('show');
 async function run(manual){if(!cfg()||cfg().off&&!manual)return;if(running){again=true;return}
  if(!navigator.onLine){say('Sin internet. Tus cambios se subirán cuando vuelva.');return}
  running=true;clearTimeout(timer);let wait=0;say('Buscando cambios…');
  try{const work=()=>cycle(manual);if(navigator.locks)await navigator.locks.request('mr-sync',{ifAvailable:true},l=>l?work():Promise.reject(new Aviso('La app está abierta en otra pestaña y esa ya está sincronizando.',false)));else await work()}
  catch(e){cache=null;/* puede tener imágenes que no llegaron a confirmarse */if(!(e instanceof Aviso)){console.warn('sincronizar',e);e=new Aviso('No se pudo sincronizar: '+(e.message||e),false)}wait=e.wait||60000;if(e.stop){wait=0;const c=cfg();if(c)setCfg({...c,off:true})}say(e.message,true)}
  finally{running=false;await refresh();paint()}
  if(wait)soon(wait);else if(again){again=false;soon(1500)}}
 async function cycle(manual){const st=await loadState(),got={},sent={},add=(o,p)=>{const k=parse(p)[0];o[k]=(o[k]||0)+1};let copies=0,held=0;
  if(!checked||manual){await nube.check();checked=true;const c=cfg();if(c.off){delete c.off;setCfg(c)}}
  for(let turn=0;turn<8;turn++){
   if(dirty.size){say('Revisando tus archivos…');await scan()}
   const head=await nube.head(),base=st.base,changed=[...local].some(([p,x])=>(base[p]||{}).s!==x.sha)||Object.keys(base).some(p=>!local.has(p));
   if(head===st.head&&!changed&&!extra.length)return finish(st,got,sent,copies,held);
   if(!cache||cache.head!==head)cache={head,tree:await nube.tree(head)};const tree=cache.tree;
   const down=[],up=[],del=[],fix=[];
   for(const p of new Set([...local.keys(),...Object.keys(base),...[...tree.keys()].filter(p=>p.startsWith('datos/')&&KINDS[p.split('/')[1]])])){
    const l=(local.get(p)||{}).sha,r=(tree.get(p)||{}).sha,b=(base[p]||{}).s;
    if(l===r){if(l)base[p]={s:l,n:local.get(p).name};else delete base[p]}
    else if(l===b)down.push(p);else if(r===b)(l?up:del).push(p);else if(!l)down.push(p);else if(!r)up.push(p);else fix.push(p)}
   if((down.length||fix.length)&&busyUI()){soon(6000);say('Hay cambios de tu otro equipo. Llegarán cuando cierres la ventana abierta.');await saveState(st);return}
   /* bajar */
   let n=0,redo=false;for(const p of [...fix,...down]){const [kind,id]=parse(p),e=tree.get(p);
    if(dirty.size){redo=true;break}/* cambiaste algo mientras tanto: se vuelve a comparar */
    say('Bajando '+(++n)+' de '+(down.length+fix.length)+'…');
    const mine=await read(kind,id);let x;
    if(e){const have=mine===undefined?null:(await pack(mine)).imgs;x=await unpack(await nube.text(e.sha),tree,have);if(dirty.size){redo=true;break}}
    if(fix.includes(p)){if(kind==='dato'){if(base[p]){base[p]={s:e.sha,n:''};continue}/* gana lo de aquí; lo otro queda en el historial */}
     else{const nid=id+'-'+Date.now().toString(36)+n;await write(kind,nid,{...mine,id:nid,name:(mine.name||'Sin nombre')+' ('+here()+')'});await note(kind,nid,await read(kind,nid));copies++}}
    await write(kind,id,x);if(e){local.set(p,{sha:e.sha,name:label(kind,x)});base[p]={s:e.sha,n:label(kind,x)}}else{local.delete(p);delete base[p]}add(got,p);if(n%5===0)await saveState(st)}
   await saveState(st);if(redo)continue;if(fix.length)continue;
   /* borrar: se comprueba en el almacén, no en la memoria, y un borrado enorme se pregunta */
   const gone=[];for(const p of del){if(await read(...parse(p))===undefined)gone.push(p);else dirty.add('*')}
   if(dirty.size)continue;
   if(gone.length>5&&gone.length>Object.keys(base).length*.3&&!askDel){
    if(!manual){held=gone.length;gone.length=0}
    else if(confirm('En este equipo faltan '+gone.length+' cosas que sí están en tu espacio.\n\nAceptar: borrarlas también en el otro equipo (quedan 30 días en la papelera).\nCancelar: traerlas de vuelta a este equipo.'))askDel=true;
    else{for(const p of gone)delete base[p];st.head=null;/* obliga a comparar otra vez */await saveState(st);continue}}
   /* subir por tandas, para que un corte no obligue a empezar de nuevo */
   const list=[...up,...gone];if(!list.length&&!extra.length){st.head=head;await saveState(st);return finish(st,got,sent,copies,held)}
   let i=0,lost=false;const old=[...tree.keys()].filter(p=>p.startsWith('papelera/')&&Date.now()-+p.split('/')[1]>KEEP*DAY).slice(0,100);
   while(i<list.length||extra.length){const entries=extra.splice(0).filter(e=>tree.has(e.path)),after=[];let weight=0;
    for(const p of old.splice(0))entries.push({path:p,sha:null});
    while(i<list.length&&weight<6e6&&after.length<60){const p=list[i++],[kind,id]=parse(p);say('Subiendo '+i+' de '+list.length+'…');
     if(gone.includes(p)){entries.push({path:'papelera/'+Date.now()+'/'+kind+'/'+enc(id)+'/'+enc((base[p]||{}).n||'Sin nombre')+'.json',sha:tree.get(p).sha},{path:p,sha:null});after.push([p,null]);continue}
     const x=await read(kind,id);if(x===undefined)continue;const k=await pack(x);
     for(const [q,u] of k.imgs)if(!tree.has(q)){const c=u.slice(u.indexOf(',')+1);if(c.length>9e7)throw new Aviso('«'+label(kind,x)+'» tiene una imagen demasiado grande para sincronizar.',false);const s=await nube.put(c,'base64');entries.push({path:q,sha:s});tree.set(q,{sha:s,size:c.length*.75});weight+=c.length}
     if(k.text.length>2e6)entries.push({path:p,sha:await nube.put(k.text,'utf-8')});else entries.push({path:p,content:k.text});weight+=k.text.length;after.push([p,k.sha,label(kind,x)])}
    if(!entries.length)continue;
    const c=await nube.commit(cache.head,tree,entries,here()+': '+after.length+' cambios');if(!c){cache=null;lost=true;break}
    for(const e of entries)if(e.sha===null)tree.delete(e.path);else if(e.path.startsWith('papelera/'))tree.set(e.path,{sha:e.sha,size:0});
    for(const [p,s,nm] of after){if(s){base[p]={s,n:nm};tree.set(p,{sha:s,size:0})}else{delete base[p]}add(sent,p)}
    tree.id=c.tree;cache.head=st.head=c.head;await saveState(st)}
   askDel=false;if(lost)continue}
  await saveState(st);again=true;say('Hay muchos cambios. Sigo en un momento…')}
 const list=o=>Object.entries(o).map(([k,n])=>n+' '+NAMES[k][n===1?0:1]).join(', ');
 async function finish(st,got,sent,copies,held){await saveState(st);const c=cfg();if(c)setCfg({...c,at:Date.now()});last={got:list(got)||last.got,sent:list(sent)||last.sent};
  if(held)say('Faltan '+held+' cosas en este equipo. No se borró nada del otro. Toca Sincronizar ahora para decidir.',true);else say('Todo está al día.');
  if(list(got)&&!dlg.open)toast('🔄 Llegó de tu otro equipo: '+list(got)+(copies?'. Había cambios en los dos y se guardaron ambas versiones.':''),7000);else if(copies)toast('Había cambios en los dos equipos: se guardaron ambas versiones.',7000)}

 /* ---- ventana ---- */
 const dlg=document.createElement('dialog');dlg.id='dlgSync';
 dlg.innerHTML=`<div class="dh"><h2>🔄 Sincronizar iPhone y PC</h2><button type="button" data-x aria-label="Cerrar">✕</button></div><div class="db">
 <div id="syNew"><p>Lo que guardes en un equipo aparecerá en el otro. Usa tu propio espacio <b>privado</b> de GitHub.</p>
  <ol><li><a target="_blank" rel="noopener" href="https://github.com/new?name=mr-datos&visibility=private">Crea el espacio</a> con el nombre <b>mr-datos</b> y la opción <b>Private</b>.</li>
  <li><a target="_blank" rel="noopener" href="https://github.com/settings/personal-access-tokens/new?name=DISENO-MR&expires_in=365&contents=write">Crea una clave</a> solo para ese espacio. En <b>Expiration</b> elige un año; en <b>Repository access</b> elige <b>Only select repositories</b> → mr-datos. En <b>Permissions</b>, pon <b>Contents</b> en <b>Read and write</b>.</li>
  <li>Pégala aquí. En tu otro equipo pega la misma clave, o crea otra igual: GitHub solo la muestra una vez.</li></ol>
  <label>Nombre del espacio<input id="syRepo" value="mr-datos" autocapitalize="off" autocorrect="off" spellcheck="false"></label>
  <label>Clave de GitHub<input id="syTok" type="password" placeholder="github_pat_…" autocomplete="off"></label>
  <p class="mjTip">La clave se queda en este equipo y no entra en los respaldos. No la compartas con nadie.</p>
  <button type="button" class="pri" id="syGo">Conectar este equipo</button></div>
 <div id="syOn" hidden><p id="syMore"></p>
  <button type="button" class="pri" id="syNow">🔄 Sincronizar ahora</button>
  <button type="button" id="sySave">💾 Guardar y subir el diseño abierto</button>
  <p class="mjTip">Viajan clientes, fotos de platillos, diseños guardados, plantillas, estilos, recetas y pedidos. Un diseño abierto viaja cuando lo guardas. Tus claves de IA no viajan. Solo se sincroniza con la app abierta.</p>
  <details id="syTrash"><summary>🗑 Papelera (30 días)</summary><div></div></details>
  <button type="button" id="syOff">Desconectar este equipo</button></div>
 <p id="syMsg" role="status"></p></div>`;document.body.append(dlg);
 const trash=dlg.querySelector('#syTrash>div');
 function paint(){const c=cfg(),on=!!c;get('syNew').hidden=on;get('syOn').hidden=!on;const m=get('syMsg');m.textContent=(problem?'⚠ ':running?'⏳ ':'')+status;m.classList.toggle('bad',problem);
  for(const id of ['syNow','sySave','syGo','syOff'])get(id).disabled=running;
  if(on){const mb=nube.size;get('syMore').textContent='Conectado a '+c.repo+' en este '+here()+'. '+(c.at?'Última vez: '+new Date(c.at).toLocaleString('es-MX',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}).replace(/\.$/,'')+'. ':'')+(last.got?'Llegó: '+last.got+'. ':'')+(last.sent?'Se subió: '+last.sent+'. ':'')+(mb>=1?'Ocupa '+Math.round(mb)+' MB'+(mb>900?'; ya es mucho para GitHub, conviene pasarlo a un hosting':'')+'.':'')}}
 function open(){paint();if(!dlg.open)dlg.showModal();if(cfg()){get('syTrash').open=false;if(!running)run()}}
 dlg.querySelector('[data-x]').onclick=()=>dlg.close();dlg.addEventListener('close',()=>{get('syTok').value='';if(cfg())soon(1500)});
 get('syGo').onclick=async()=>{const token=get('syTok').value.trim();let r=get('syRepo').value.trim().replace(/^https?:\/\/github\.com\//,'').replace(/(\.git)?\/?$/,'');
  if(!token||!r)return say('Escribe el nombre del espacio y pega la clave.',true);if(!/^[\w.-]+(\/[\w.-]+)?$/.test(r))return say('El nombre del espacio solo lleva letras, números y guiones.',true);
  running=true;say('Conectando…');try{setCfg({token,repo:r});if(!r.includes('/')){r=(await gh('/user')).login+'/'+r;setCfg({token,repo:r})}
   await nube.check();checked=true;await memoTx('readwrite',s=>s.clear());cache=null;last={};dirty.add('*');get('syTok').value='';running=false;await run(true)}
  catch(e){setCfg(null);say(e.message||String(e),true)}finally{running=false;paint()}};
 get('syNow').onclick=()=>run(true);
 get('sySave').onclick=()=>{dlg.close();get('bSave').click()};
 get('syOff').onclick=async()=>{if(!confirm('¿Desconectar este equipo? No se borra nada: tus datos se quedan aquí y en tu espacio. También puedes borrar la clave en GitHub.'))return;clearTimeout(timer);setCfg(null);await memoTx('readwrite',s=>s.clear());cache=null;last={};checked=false;say('Este equipo quedó desconectado.')};
 get('syTrash').addEventListener('toggle',async()=>{if(!get('syTrash').open)return;trash.textContent='Buscando…';try{const h=await nube.head();if(!cache||cache.head!==h)cache={head:h,tree:await nube.tree(h)};
  const items=[...cache.tree].filter(([p])=>p.startsWith('papelera/')).map(([p,e])=>{const [,t,kind,id,f]=p.split('/');return {p,sha:e.sha,t:+t,kind,id:decodeURIComponent(id),name:decodeURIComponent(f.slice(0,-5))}}).filter(x=>KINDS[x.kind]&&Date.now()-x.t<KEEP*DAY).sort((a,b)=>b.t-a.t);
  trash.replaceChildren(...items.map(x=>{const d=document.createElement('div'),s=document.createElement('span'),b=document.createElement('button');s.textContent=x.name+' · '+NAMES[x.kind][0]+' · '+new Date(x.t).toLocaleDateString('es-MX',{day:'numeric',month:'short'});b.type='button';b.textContent='Recuperar';
   b.onclick=async()=>{if(running)return;b.disabled=true;try{let y=await unpack(await nube.text(x.sha),cache.tree),id=x.id;if(await read(x.kind,id)!==undefined){if(x.kind==='dato')throw Error('Ya hay otro en su lugar.');id+='-'+Date.now().toString(36);y={...y,id}}await write(x.kind,id,y);dirty.add('*');extra.push({path:x.p,sha:null});d.remove();toast('Recuperado: '+x.name);await run()}catch(e){b.disabled=false;say(e.message,true)}};d.append(s,b);return d}));if(!items.length)trash.textContent='No hay nada borrado.'}catch(e){trash.textContent=e.message}});
 get('bSync').onclick=open;
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')soon(1200)});addEventListener('online',()=>soon(1500));
 setInterval(()=>{if(document.visibilityState==='visible'&&!running&&!problem)soon(0)},120000);
 soon(7000);window.mrSync={open,run,on:()=>!!cfg(),connect:async(r,k)=>{get('syRepo').value=r;get('syTok').value=k;await get('syGo').onclick();return problem?status:''},recent:()=>{const c=cfg();return !!(c&&!c.off&&Date.now()-(c.at||0)<7*DAY)}};
})();
