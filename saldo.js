// "¿Qué IA hará las imágenes?": OpenAI, Google o Muse, justo antes de mandar el pedido. Es el mismo ajuste del engrane.
(()=>{
 const rows=[],NAME={openai:'OpenAI',gemini:'Google',muse:'Muse'},KEY={openai:'key',gemini:'gemKey',muse:'museKey'},FIELD={openai:'setKey',gemini:'setGemKey',muse:'setMuseKey'};
 const money=v=>'$'+(v&&v<.01?'0.01':v.toFixed(2));
 const month=()=>{const d=new Date(),from=new Date(d.getFullYear(),d.getMonth(),1).getTime(),r={openai:0,gemini:0,muse:0};for(const x of spendLog())if(x.t>=from)r[x.p==='muse'?'muse':x.g||x.k==='Gemini'?'gemini':'openai']+=+x.c||0;return r};
 function paint(){
  const now=engineNow(),m=month();
  for(const row of rows){row.querySelectorAll('button').forEach(b=>{const k=b.dataset.e,ok=settings[KEY[k]];b.setAttribute('aria-pressed',String(k===now&&!!ok));b.querySelector('small').textContent=!ok?'Falta la clave':'Este mes: '+money(m[k])})}
 }
 function choose(k){
  if(!settings[KEY[k]]){
   document.querySelectorAll('dialog[open]').forEach(d=>d.close());openSettings();const s=document.getElementById('setEngine');s.value=k;s.onchange?.();
   const f=document.getElementById(FIELD[k]);setTimeout(()=>{const c=f.closest('details');if(c)c.open=true;f.scrollIntoView({block:'center'});f.focus()},80);
   return toast('Pega aquí tu clave de '+NAME[k]+' y toca Guardar.',7000)}
  if(engineNow()===k)return paint();
  settings.engine=k;store.set('settings',settings);updBadge();window.refreshDelivery?.();genCostUpd();window.mrPrecios?.forEach(f=>f());paint();
  toast('Tus imágenes las hará '+NAME[k]+', con ese saldo.');
 }
 /* la fila va pegada al botón que manda el pedido */
 function add(dlg,where){
  const el=document.querySelector(where),d=document.getElementById(dlg);if(!el||!d)return;const row=document.createElement('div');row.className='mrSaldo';row.setAttribute('role','group');row.setAttribute('aria-label','Qué IA hará las imágenes');
  row.innerHTML='<span>¿Qué IA hará las imágenes?</span><button type="button" data-e="openai"><b>OpenAI</b><small></small></button><button type="button" data-e="gemini"><b>Google</b><small></small></button><button type="button" data-e="muse"><b>Muse</b><small></small></button>';
  row.onclick=e=>{const b=e.target.closest('button');if(b)choose(b.dataset.e)};el.before(row);rows.push(row);
  new MutationObserver(()=>d.open&&paint()).observe(d,{attributes:true,attributeFilter:['open']});
 }
 add('dlgGen','#pdGo');add('dlgGen','#mjGo');add('dlgGen','#pp-fondo');add('dlgGen','#gpSteps');
 for(const d of ['dlgLetters','dlgElem','dlgZone','dlgEdit']){const db=document.querySelector('#'+d+' .db');if(!db)continue;const end=document.createElement('i');end.hidden=true;db.append(end);add(d,'#'+d+' .db>i:last-child')}
 /* los motores son fijos: estos menús ya no se eligen */
 for(const id of ['setModel','setQuality','setGemModel']){const l=document.getElementById(id).closest('label');if(l)l.style.display='none'}
 if(settings.engine!=='openai'&&settings.engine&&!settings[KEY[settings.engine]]){settings.engine='openai';store.set('settings',settings);updBadge()}
 paint();window.mrSaldo={paint,choose,month};window.mrPrecios?.forEach(f=>f());
})();
