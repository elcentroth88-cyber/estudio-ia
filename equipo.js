// Mi equipo: plantillas compartidas en el proyecto de Supabase de la persona. Nada se sube si no lo pide.
// Entrar al equipo depende de un código de invitación de un solo uso, no del correo.
(()=>{
 const get=id=>document.getElementById(id),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;if(t==='button')e.type='button';return e};
 const CFG='mr_team',PEND='mr_team_new';/* sin prefijo eia_: no entran en respaldos ni en la sincronización */
 const read=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}},write=(k,v)=>v?localStorage.setItem(k,JSON.stringify(v)):localStorage.removeItem(k);
 const HOST=/^https:\/\/[a-z0-9]{12,40}\.supabase\.co$/,ROLES={dueno:'Administrador',editor:'Puede cambiar originales',lector:'Solo usa copias'};
 const b64=o=>btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),unb=s=>JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g,'+').replace(/_/g,'/')))));
 const page=()=>location.origin+location.pathname;
 const SAY={MR_SIN_EQUIPO:'Tu cuenta ya no está en este equipo. Pide otra invitación al administrador.',MR_SIN_PERMISO:'Tu permiso no alcanza para hacer eso. Pídeselo al administrador.',MR_INVITACION:'Esta invitación ya se usó o venció. Pide otra.',MR_NO_ESTA:'Esa plantilla ya no está. Toca Actualizar lista.',MR_GRANDE:'La plantilla pesa demasiado. Usa fotos más ligeras o menos fotos.',MR_SIN_SESION:'Vuelve a entrar con tu correo y contraseña.'};
 class Fail extends Error{constructor(m,code){super(m);this.code=code}}
 async function send(c,path,body,token){let r;
  try{r=await fetch(c.u+path,{method:'POST',headers:{apikey:c.k,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)})}
  catch(e){throw new Fail(navigator.onLine?'No pude conectar con Supabase. Si nadie lo usó en una semana, el plan gratis se pausa: entra a supabase.com y toca Restore.':'Necesitas internet para usar Mi equipo.','NET')}
  const t=await r.text();let j=null;try{j=t?JSON.parse(t):null}catch(e){}
  if(r.ok)return j;const m=String(j&&(j.msg||j.message||j.error_description||j.error)||''),code=j&&(j.error_code||j.code)||'',mr=m.match(/MR_[A-Z_]+/);
  if(mr)throw Object.assign(new Fail(SAY[mr[0]]||m,mr[0]),{who:m.split(':')[1]});
  if(/invalid.*api key|no api key/i.test(m))throw new Fail('La clave de Supabase no corresponde a este proyecto. Copia la que dice Publishable key.','KEY');
  if(code==='PGRST202'||r.status===404)throw new Fail('A tu proyecto le falta el paso 3: pega el texto en SQL Editor y toca Run.','SQL');
  if(code==='user_already_exists'||/already registered/i.test(m))throw new Fail('Ese correo ya tiene cuenta. Marca “Ya tengo cuenta” y pon su contraseña.','DUP');
  if(code==='invalid_credentials'||/invalid login/i.test(m))throw new Fail('El correo o la contraseña no coinciden.','PASS');
  if(code==='email_not_confirmed'||/not confirmed/i.test(m))throw new Fail('Falta el paso 2: en Supabase apaga “Confirm email”. Después borra ese usuario en Authentication → Users y repite.','MAIL');
  if(code==='weak_password')throw new Fail('Usa una contraseña más larga, de 8 letras o números o más.','WEAK');
  if(r.status===429)throw new Fail('Supabase pide esperar un poco. Intenta en unos minutos.','WAIT');
  if(r.status===402||r.status===540||r.status>=520)throw new Fail('El proyecto de Supabase está en pausa o sin espacio. Revísalo en supabase.com.','OFF');
  throw new Fail('Supabase respondió: '+(m||r.status),code||String(r.status))}
 const session=(c,j)=>{const s={...c,at:j.access_token,rt:j.refresh_token,exp:Date.now()+(+j.expires_in||3600)*1000};return s};
 let renew=null;
 async function token(){let c=read(CFG);if(!c)throw new Fail(SAY.MR_SIN_SESION,'OUT');if(c.exp-Date.now()>9e4)return c;
  /* dos peticiones a la vez no deben gastar el mismo permiso de renovación */
  renew=renew||(async()=>{const go=async()=>{const now=read(CFG);if(!now)throw new Fail(SAY.MR_SIN_SESION,'OUT');if(now.exp-Date.now()>9e4)return now;try{const s=session(now,await send(now,'/auth/v1/token?grant_type=refresh_token',{refresh_token:now.rt}));write(CFG,s);return s}catch(e){if(/^(NET|WAIT|OFF)$/.test(e.code))throw e;write(CFG,{...now,out:1,exp:0});throw new Fail(SAY.MR_SIN_SESION,'OUT')}};
   return navigator.locks?navigator.locks.request('mr-team',go):go()})().finally(()=>renew=null);return renew}
 const rpc=async(fn,args={})=>{const c=await token();return send(c,'/rest/v1/rpc/'+fn,args,c.at)};
 const sha=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(x=>x.toString(16).padStart(2,'0')).join('');

 async function enter({u,k,code,name,mail,pass,has}){
  const c={u,k};let j=await send(c,has?'/auth/v1/token?grant_type=password':'/auth/v1/signup',{email:mail,password:pass});
  if(!j||!j.access_token)throw new Fail(SAY_MAIL,'MAIL');
  const s=session(c,j),me=code?await send(c,'/rest/v1/rpc/mr_unirse',{codigo:code,tu_nombre:name},s.at):await send(c,'/rest/v1/rpc/mr_yo',{},s.at);
  if(!me)throw new Fail(SAY.MR_SIN_EQUIPO,'MR_SIN_EQUIPO');
  write(CFG,{...s,name:me.nombre,rol:me.rol});list=null;return me}
 const SAY_MAIL='Falta el paso 2: en Supabase apaga “Confirm email”. Después borra tu usuario en Authentication → Users y repite.';

 /* ---------- lo que viaja ---------- */
 // Fotos sin transparencia guardadas como PNG pesan muchísimo: van como JPG, con las mismas medidas.
 async function light(p){const seen=new Map();
  const small=async u=>{if(seen.has(u))return seen.get(u);let out=u;if(u.length>400000&&/^data:image\/(png|webp|bmp)/.test(u))try{const im=await loadImg(u),c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);let solid=true;const step=512;for(let y=0;y<c.height&&solid;y+=step)for(let l=0;l<c.width&&solid;l+=step){const d=x.getImageData(l,y,Math.min(step,c.width-l),Math.min(step,c.height-y)).data;for(let i=3;i<d.length;i+=4)if(d[i]<250){solid=false;break}}
     const v=solid?c.toDataURL('image/jpeg',.9):c.toDataURL('image/webp',.9);if(v.length<u.length&&(solid||v.startsWith('data:image/webp')))out=v;c.width=c.height=0}catch(e){}seen.set(u,out);return out};
  const walk=async x=>{if(Array.isArray(x)){for(let i=0;i<x.length;i++)x[i]=typeof x[i]==='string'?await small(x[i]):(await walk(x[i]),x[i])}else if(x&&typeof x==='object')for(const k in x)if(typeof x[k]==='string')x[k]=await small(x[k]);else await walk(x[k])};
  await walk(p);return p}
 // Lo que llega de otra persona se limpia antes de abrirlo: solo imágenes incluidas y nada que parezca código.
 function clean(x,key,depth=0){if(depth>60)return null;
  if(typeof x==='string'){if(/^data:/i.test(x))return /^data:image\/(png|jpe?g|webp|gif|bmp|svg\+xml)[;,]/i.test(x)&&!/["'<>\s]/.test(x)?x:'';if(/^(src|source|url|href)$/i.test(key||''))return '';return key==='text'?x:x.replace(/[<>"`]/g,'')}
  if(Array.isArray(x))return x.map(v=>clean(v,key,depth+1));
  if(x&&typeof x==='object'){const o={};for(const k of Object.keys(x))if(!/^(__proto__|constructor|prototype)$/.test(k)&&!/[<>"'`]/.test(k))o[k]=clean(x[k],k,depth+1);return o}
  return x}
 function parse(text){const p=clean(JSON.parse(text));if(!p||p.app!=='estudio-ia'||!p.canvas||!Array.isArray(p.canvas.objects))throw new Fail('Esta plantilla está dañada.','BAD');p.W=Math.min(8000,Math.max(50,+p.W||1080));p.H=Math.min(8000,Math.max(50,+p.H||1350));for(const k of ['pageCopy','recipeRules','recipeName','recipeId'])delete p[k];return p}
 async function snap(){const p=JSON.parse(JSON.stringify(project()));for(const k of ['pageCopy','recipeRules','recipeName','recipeId'])delete p[k];
  const shot=(max,q)=>withHidden(()=>canvas.toDataURL({format:'jpeg',quality:q,multiplier:Math.min(1,max/Math.max(W,H))/zoom}));
  return {ancho:Math.round(W),alto:Math.round(H),mini:shot(380,.75),imagen:shot(1600,.88),contenido:JSON.stringify(await light(p))}}
 async function openCopy(p,name,done){const other=await pgFresh();if(other===null)return false;get('dlgTpl').close();chatReset();loadProject(p,()=>{setCur(null);undoStack=[];pushHistory();pgOpened();done&&done()});return true}

 /* ---------- ventana ---------- */
 const dlg=document.createElement('dialog');dlg.id='dlgTeam';dlg.innerHTML='<div class="dh"><h2 id="tmT">Mi equipo</h2><button type="button" data-x aria-label="Cerrar">✕</button></div><div class="db" id="tmB"></div>';document.body.append(dlg);
 dlg.querySelector('[data-x]').onclick=()=>dlg.close();const body=get('tmB');
 const show=(title,...kids)=>{get('tmT').textContent=title;body.replaceChildren(...kids.filter(Boolean));if(!dlg.open)dlg.showModal();body.scrollTop=0};
 const p=(t,c='tmP')=>el('p',c,t),btn=(t,fn,c)=>{const b=el('button',c||'',t);b.onclick=fn;return b},row=(...k)=>{const d=el('div','tmRow');d.append(...k.filter(Boolean));return d};
 const field=(label,o={})=>{const l=el('label','tmF',label),i=el('input');Object.assign(i,{type:'text',autocomplete:'off',...o});if(/password|email/.test(i.type)||o.raw)i.setAttribute('autocapitalize','off');l.append(i);return {l,i,v:()=>i.value.trim()}};
 const msg=()=>{const m=el('p','tmMsg');m.setAttribute('role','status');m.say=(t,bad)=>{m.textContent=t;m.classList.toggle('bad',!!bad);m.scrollIntoView?.({block:'nearest'})};return m};
 const act=(b,m,job)=>async()=>{b.disabled=true;try{await job()}catch(e){m.say(e.message||String(e),true)}finally{b.disabled=false}};
 async function give(url,text){if(document.body.classList.contains('mob')&&navigator.share)try{await navigator.share({text,url});return}catch(e){if(e.name==='AbortError')return}
  try{await navigator.clipboard.writeText(url);toast('Link copiado. Pégalo en WhatsApp.',5000)}catch(e){prompt('Copia este link:',url)}}
 function account(c,code,o={}){// nombre, correo y contraseña
  const n=field('Tu nombre',{maxLength:60,value:o.name||''}),e=field('Tu correo',{type:'email',autocomplete:'username'}),w=field('Contraseña para Mi equipo',{type:'password',autocomplete:'new-password',placeholder:'8 letras o números, o más'}),h=el('label','tmCheck'),hc=el('input');hc.type='checkbox';h.append(hc,' Ya tengo cuenta en este equipo');hc.checked=!!o.has;
  const m=msg(),go=el('button','pri tmBig',o.button||'Entrar');const flip=()=>{w.i.autocomplete=hc.checked?'current-password':'new-password'};hc.onchange=flip;flip();
  go.onclick=act(go,m,async()=>{const cc=typeof c==='function'?c(m):c;if(!cc)return;if(!/.+@.+\..+/.test(e.v()))return m.say('Escribe tu correo completo.',true);if(w.i.value.length<8)return m.say('La contraseña debe tener 8 letras o números, o más.',true);if(!hc.checked&&!n.v())return m.say('Escribe tu nombre para que tu equipo sepa quién eres.',true);
   m.say('Conectando…');const me=await enter({...cc,code,name:n.v(),mail:e.v(),pass:w.i.value,has:hc.checked});write(PEND,null);dlg.close();toast('Listo, '+me.nombre+'. Ya estás en Mi equipo.',5000);mrCarpeta.ir('team')});
  return [o.has?null:n.l,e.l,w.l,h,m,go]}
 function start(){show('Mi equipo',p('Guarda plantillas en una carpeta que ve todo tu equipo. Cada quien abre una copia y la original no se toca.'),
   btn('Me invitaron: tengo un link',join,'tmPick'),btn('Crear mi equipo (solo el administrador)',create,'tmPick'))}
 function join(){const f=field('Pega aquí el link de invitación',{raw:1}),m=msg();show('Entrar a un equipo',f.l,m,row(btn('‹ Regresar',start),btn('Continuar',()=>{if(!invited(f.v()))m.say('Ese link no es una invitación de DISEÑO MR.',true)},'pri')))}
 function invited(text){try{const d=unb(text.match(/equipo=([\w-]+)/)[1]);if(!HOST.test(d.u)||typeof d.k!=='string'||!/^[a-f0-9]{64}$/.test(d.c))return false;const now=read(CFG);
   show('Entrar a Mi equipo',p('Te invitaron a un equipo de DISEÑO MR. Crea tu cuenta para ver sus plantillas.'),/iPhone|iPad/.test(navigator.userAgent)&&!navigator.standalone&&p('Antes de seguir: si usas DISEÑO MR desde su ícono, no entres aquí. Copia el link, abre la app desde el ícono, entra a Plantillas → Mi equipo → Me invitaron, y pégalo. El link sirve una sola vez.','tmP tmWarn'),now&&p('Este equipo ya está conectado a otro. Si continúas, cambiarás al nuevo.','tmP tmWarn'),...account({u:d.u,k:d.k},d.c,{button:'Entrar al equipo'}));return true}catch(e){return false}}
 async function create(){let code=read(PEND)?.code;if(!code){code=[...crypto.getRandomValues(new Uint8Array(32))].map(x=>x.toString(16).padStart(2,'0')).join('');write(PEND,{code})}
  const step=(n,t,...k)=>{const s=el('section','tmStep'),h=el('h3');h.append(el('b','',n),t);s.append(h,...k);return s},link=(u,t)=>{const a=el('a','tmLink',t);a.href=u;a.target='_blank';a.rel='noopener';return a};
  const u=field('Project URL',{raw:1,placeholder:'https://….supabase.co'}),k=field('Publishable key',{raw:1,placeholder:'sb_publishable_…'}),m1=msg();
  const copy=el('button','pri','📋 Copiar el texto');copy.onclick=act(copy,m1,async()=>{const r=await fetch('equipo/supabase.sql');if(!r.ok)throw Error('No pude leer el texto. Revisa tu internet.');const t=(await r.text()).replace('__HUELLA__',await sha(code));try{await navigator.clipboard.writeText(t);m1.say('✓ Copiado. Pégalo en SQL Editor y toca Run.')}catch(e){download(new Blob([t],{type:'text/plain'}),'mi-equipo.sql.txt');m1.say('Lo descargué como archivo: ábrelo, copia todo y pégalo.')}});
  const conn=m=>{let a=u.v().replace(/\/+$/,'').replace(/\/(rest|auth)\/v1$/,'');const dash=a.match(/supabase\.com\/dashboard\/project\/([a-z0-9]+)/);if(dash)a='https://'+dash[1]+'.supabase.co';if(!HOST.test(a)){m.say('Revisa Project URL: debe verse como https://abcd….supabase.co',true);return null}
   if(/^sb_secret_/.test(k.v())||role(k.v())==='service_role'){k.i.value='';m.say('Esa es la clave secreta y no debe usarse aquí. Copia la que dice Publishable key.',true);return null}if(!/^(sb_publishable_|eyJ)/.test(k.v())){m.say('Falta la Publishable key. Empieza con sb_publishable_',true);return null}return {u:a,k:k.v()}};
  show('Crear mi equipo',p('Se hace una sola vez y es más cómodo en la PC.'),
   step('1','Crea el proyecto',p('Abre Supabase, crea tu cuenta gratis y toca New project. Nombre: diseno-mr.'),link('https://supabase.com/dashboard/projects','Abrir Supabase')),
   step('2','Apaga la confirmación por correo',p('En Authentication → Sign In / Providers → Email, apaga “Confirm email” y guarda. Nadie entra sin tu invitación, aunque cree una cuenta.')),
   step('3','Prepara la carpeta',p('Copia este texto, pégalo en SQL Editor y toca Run. Debe decir “Listo”.'),copy,m1),
   step('4','Conecta',p('En Settings → API Keys copia la Publishable key. La Project URL está en Settings → Data API. Nunca pegues la clave secreta.'),u.l,k.l,...account(conn,code,{button:'Conectar mi equipo'}).filter(Boolean)),
   btn('‹ Regresar',start))}
 const role=k=>{try{return unb(k.split('.')[1]).role}catch(e){return ''}};
 function again(){const c=read(CFG);show('Mi equipo',p('Tu sesión terminó. Entra otra vez.'),...account({u:c.u,k:c.k},null,{has:true}),btn('Cerrar mi sesión',leave))}
 function leave(){if(!confirm('¿Cerrar tu sesión de Mi equipo? Las plantillas compartidas no se borran.'))return;const c=read(CFG);if(c?.at)fetch(c.u+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey:c.k,Authorization:'Bearer '+c.at}}).catch(()=>{});write(CFG,null);list=null;dlg.close();if(get('dlgTpl').open)mrCarpeta.ir(null)}
 async function people(){const c=read(CFG),m=msg();show('Mi equipo',p('Cargando…'));
  try{const me=await rpc('mr_yo');if(!me)throw new Fail(SAY.MR_SIN_EQUIPO);write(CFG,{...read(CFG),name:me.nombre,rol:me.rol});
   if(me.rol!=='dueno')return show('Mi equipo',p(me.nombre+' · '+ROLES[me.rol]),btn('Cerrar mi sesión',leave));
   const g=await rpc('mr_gente'),ul=el('div','tmList');
   for(const x of g.miembros){const r=el('div','tmMan'),t=el('span');t.append(el('b','',x.nombre+(x.yo?' (tú)':'')));r.append(t);if(x.rol==='dueno')r.append(el('small','',ROLES.dueno));else{const s=el('select');for(const k of ['editor','lector'])s.add(new Option(ROLES[k],k));s.value=x.rol;s.setAttribute('aria-label','Permiso de '+x.nombre);s.onchange=async()=>{try{await rpc('mr_cambiar_rol',{persona:x.id,rol:s.value});m.say('✓ Permiso guardado.')}catch(e){s.value=x.rol;m.say(e.message,true)}};r.append(s,btn('Quitar',async()=>{if(!confirm('¿Quitar a '+x.nombre+' del equipo?'))return;try{await rpc('mr_quitar',{persona:x.id});people()}catch(e){m.say(e.message,true)}}))}ul.append(r)}
   for(const x of g.pendientes){const r=el('div','tmMan'),t=el('span');t.append(el('b','',x.nombre),el('small','','Invitación sin usar'));r.append(t,btn('Cancelar',async()=>{try{await rpc('mr_quitar',{persona:x.id});people()}catch(e){m.say(e.message,true)}}));ul.append(r)}
   const n=field('Nombre de la persona',{maxLength:60}),s=el('select');for(const k of ['lector','editor'])s.add(new Option(ROLES[k],k));const sl=el('label','tmF','Permiso');sl.append(s);const go=el('button','pri tmBig','Crear link de invitación');
   go.onclick=act(go,m,async()=>{if(!n.v())return m.say('Escribe el nombre.',true);const code=await rpc('mr_invitar',{nombre:n.v(),rol:s.value}),url=page()+'#equipo='+b64({u:c.u,k:c.k,c:code}),who=n.v();await people();const box=el('div','tmNew');box.append(p('Link para '+who+'. Sirve una sola vez y vence en 7 días.'),btn('Mandar o copiar el link',()=>give(url,'Te invito a Mi equipo en DISEÑO MR'),'pri tmBig'));body.prepend(box)});
   show('Mi equipo',el('h3','tmH','Personas'),ul,el('h3','tmH','Invitar'),n.l,sl,go,m,btn('Cerrar mi sesión',leave,'tmOut'))}
  catch(e){if(e.code==='OUT')return again();show('Mi equipo',p(e.message,'tmMsg bad'),row(btn('Reintentar',people,'pri'),btn('Cerrar mi sesión',leave)))}}

 /* ---------- carpeta ---------- */
 let list=null,seen=read('mr_team_seen')||{};const canEdit=()=>read(CFG)?.rol!=='lector',see=(id,v)=>{seen[id]=v;write('mr_team_seen',seen)};
 async function save(id,name,client,vista){busy('Subiendo a Mi equipo…');try{return await rpc('mr_guardar',{plantilla:id,nombre:name,cliente:client,version_vista:vista??null,...await snap()})}finally{busy();list=null}}
 function newOne(o={}){const n=field('Nombre de la plantilla',{maxLength:120,value:o.name||curDesign?.name||''}),c=field('Cliente (opcional)',{maxLength:120,value:o.client??curDesign?.client??''}),m=msg(),go=el('button','pri tmBig','Compartir con mi equipo');
  const dl=el('datalist');dl.id='tmCs';c.i.setAttribute('list','tmCs');dl.append(...brands.map(b=>new Option(b.name)));
  go.onclick=act(go,m,async()=>{if(!n.v())return m.say('Ponle nombre.',true);m.say('Subiendo…');const r=await save(null,n.v(),c.v());see(r.id,r.version);dlg.close();toast('Tu equipo ya puede ver “'+n.v()+'”.',5000);mrCarpeta.ir('team')});
  show('Guardar en Mi equipo',p('Se sube el diseño que tienes abierto, con sus fotos y textos.'),n.l,c.l,dl,m,go)}
 async function update(t){const go=async v=>{const r=await save(t.id,t.nombre,t.cliente,v);see(t.id,r.version);dlg.close();toast('Plantilla actualizada para todos. La anterior quedó en Versiones.',6000);mrCarpeta.ir('team')};
  if(!confirm('¿Reemplazar “'+t.nombre+'” con el diseño que tienes abierto? Todo tu equipo verá el cambio.'))return;
  try{await go(seen[t.id]??t.version)}catch(e){if(e.code!=='MR_CAMBIO')throw e;if(!confirm((e.who||'Alguien')+' cambió esta plantilla después de que la abriste. ¿Poner la tuya de todos modos? La otra quedará en Versiones.'))return;
   list=await rpc('mr_lista');const n=list.find(x=>x.id===t.id);if(!n)throw new Fail(SAY.MR_NO_ESTA);await go(n.version)}}
 async function open(t){busy('Abriendo la plantilla…');try{const r=await rpc('mr_abrir',{plantilla:t.id}),pr=parse(r.contenido);busy();if(await openCopy(pr,r.nombre)){dlg.close();see(t.id,r.version);toast('Esta es tu copia: cambia lo que quieras, la original no se toca.',6000)}}finally{busy()}}
 function options(t){const m=msg(),wrap=job=>async e=>{e.currentTarget.disabled=true;const b=e.currentTarget;try{await job()}catch(x){m.say(x.message||String(x),true)}finally{b.disabled=false}},im=new Image();im.src=t.mini;im.alt='';im.className='tmShot';const own=read(CFG).rol==='dueno',url=l=>page()+'#ver='+b64({u:read(CFG).u,k:read(CFG).k,t:l});
  if(t.borrada)return show(t.nombre,im,p('Está borrada. Se elimina por completo a los 30 días.'),m,btn('Recuperar',wrap(async()=>{await rpc('mr_borrar',{plantilla:t.id,si:false});list=null;dlg.close();mrCarpeta.ir('team')}),'pri tmBig'));
  show(t.nombre,im,p((t.cliente?t.cliente+' · ':'')+'Último cambio: '+t.por+', '+new Date(t.cambio).toLocaleDateString('es-MX',{day:'numeric',month:'long'})),m,btn('Abrir mi copia',wrap(()=>open(t)),'pri tmBig'),
   canEdit()&&btn('Actualizar con mi diseño abierto',wrap(()=>update(t)),'tmPick'),
   canEdit()&&btn(t.link?'Mandar el link otra vez':'Crear link para verla sin cuenta',wrap(async()=>{if(!t.link){if(!confirm('Cualquiera que tenga el link podrá ver, descargar y copiar esta plantilla. ¿Crear el link?'))return;t.link=await rpc('mr_link',{plantilla:t.id,prender:true});list=null;options(t);return}await give(url(t.link),'Mira esta plantilla: '+t.nombre)}),'tmPick'),
   canEdit()&&t.link&&btn('Apagar el link',wrap(async()=>{await rpc('mr_link',{plantilla:t.id,prender:false});t.link=null;list=null;options(t);toast('El link ya no abre.')}),'tmPick'),
   canEdit()&&btn('Versiones anteriores',wrap(()=>versions(t)),'tmPick'),
   own&&btn('Borrar',wrap(async()=>{if(!confirm('¿Borrar “'+t.nombre+'” para todo el equipo? Podrás recuperarla durante 30 días.'))return;await rpc('mr_borrar',{plantilla:t.id,si:true});list=null;dlg.close();mrCarpeta.ir('team')}),'tmPick tmDel'))}
 async function versions(t){const l=await rpc('mr_versiones_de',{plantilla:t.id}),g=el('div','tmVers');for(const v of l){const b=el('button','tmVer'),im=new Image();im.src=v.mini;im.alt='';b.append(im,el('span','',v.por+' · '+new Date(v.cambio).toLocaleString('es-MX',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})));b.onclick=async()=>{if(!confirm('¿Regresar a esta versión para todo el equipo?'))return;try{await rpc('mr_regresar',{plantilla:t.id,a_version:v.version});list=null;dlg.close();toast('Versión recuperada.');mrCarpeta.ir('team')}catch(e){alertErr(e)}};g.append(b)}
  show('Versiones anteriores',l.length?p('Se guardan las últimas 5. Toca una para regresar a ella.'):p('Todavía no hay versiones anteriores.'),g,btn('‹ Regresar',()=>options(t)))}
 async function view(head,save,grid,alive){const c=read(CFG),bar=(t,f)=>{const b=btn(t,f);head.append(b)};
  if(!c){save.hidden=true;const b=el('div','tmEmpty');b.append(p('Comparte plantillas con tu equipo. Cada persona abre una copia y la original no se toca.'),btn('Empezar',start,'pri tmBig'));grid.replaceChildren(b);return}
  bar(c.rol==='dueno'?'👥 Personas':'👤 Mi cuenta',people);bar('Actualizar lista',()=>{list=null;mrCarpeta.ir('team')});save.hidden=!canEdit();save.textContent='＋ Guardar mi diseño abierto en Mi equipo';save.onclick=()=>newOne();
  if(!list)grid.textContent='Cargando las plantillas…';
  try{list=list||await rpc('mr_lista');if(!alive())return;const live=list.filter(t=>!t.borrada),gone=list.filter(t=>t.borrada);
   const card=t=>{const d=el('div','tcard'),th=el('div','th'),im=new Image(),tn=el('div','tn',t.nombre),more=el('button','tplStar','⋯');im.src=t.mini;im.alt='';th.append(im);tn.append(el('small','',t.borrada?'Borrada':(t.cliente||t.w+' × '+t.h)+(t.link?' · 🔗':'')));more.setAttribute('aria-label','Opciones de '+t.nombre);more.onclick=e=>{e.stopPropagation();options(t)};tn.append(more);d.append(th,tn);d.tabIndex=0;d.setAttribute('role','button');d.dataset.t=t.id;if(t.borrada)d.classList.add('tmGone');d.onclick=()=>t.borrada?options(t):open(t).catch(alertErr);d.onkeydown=e=>{if(e.key==='Enter'&&e.target===d)d.click()};return d};
   grid.replaceChildren(...live.map(card),...gone.map(card));if(!list.length)grid.replaceChildren(p(canEdit()?'Todavía no hay plantillas. Abre un diseño y toca el botón amarillo para compartirlo.':'Todavía no hay plantillas compartidas.'))}
  catch(e){if(!alive())return;if(e.code==='OUT'){again();grid.textContent='Entra otra vez para ver las plantillas.'}else{if(/^MR_SIN_EQUIPO$/.test(e.code))people();grid.replaceChildren(p(e.message,'tmMsg bad'))}}}

 /* ---------- links que llegan ---------- */
 async function shared(d){const c={u:d.u,k:d.k};show('Plantilla compartida',p('Cargando…'));try{const r=await send(c,'/rest/v1/rpc/mr_ver',{ficha:d.t,completa:false});if(!r)return show('Plantilla compartida',p('Este link ya no está disponible. Pide otro a quien te lo mandó.'));
   const src=clean(r.imagen);if(!/^data:image\//.test(src))throw Error('Esta plantilla está dañada.');const im=new Image();im.src=src;im.alt=r.nombre;im.className='tmShot big';const m=msg(),a=el('button','tmPick','✏ Abrir una copia para editar');
   a.onclick=act(a,m,async()=>{m.say('Abriendo…');const f=await send(c,'/rest/v1/rpc/mr_ver',{ficha:d.t,completa:true});if(!f)throw Error('Este link ya no está disponible.');if(await openCopy(parse(f.contenido),r.nombre)){dlg.close();toast('Esta es tu copia: cambia lo que quieras.',5000)}});
   show(r.nombre,im,m,btn('⬇ Descargar imagen',()=>download(dataURLtoBlob(src),r.nombre.replace(/[^\p{L}\p{N} _-]/gu,'').trim()+'.jpg'),'pri tmBig'),a)}catch(e){show('Plantilla compartida',p(e.message,'tmMsg bad'))}}
 function hash(){const h=location.hash;if(/^#equipo=/.test(h)){history.replaceState(null,'',location.pathname+location.search);if(!invited(h))toast('Ese link de invitación está incompleto. Pide otro.',7000)}
  else if(/^#ver=/.test(h)){history.replaceState(null,'',location.pathname+location.search);try{const d=unb(h.slice(5));if(!HOST.test(d.u)||!/^[a-f0-9]{64}$/.test(d.t)||typeof d.k!=='string')throw 0;shared(d)}catch(e){toast('Ese link está incompleto. Pide otro.',7000)}}}
 addEventListener('hashchange',hash);const wait=()=>get('splash')?setTimeout(wait,150):hash();wait();
 window.mrEquipo={on:()=>!!read(CFG),view,canEdit,newOne,start,people,clean};
})();
