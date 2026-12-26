// Ajustes ordenado: todas las claves juntas arriba y, después, IA, gasto y uso sin internet.
(()=>{
 const get=id=>document.getElementById(id),dlg=get('dlgSettings');if(!dlg)return;
 const body=dlg.querySelector('.db'),row=id=>get(id).closest('label');dlg.querySelector('h2').textContent='⚙ Ajustes';
 const link=(u,t)=>`<a target="_blank" rel="noopener" href="${u}">${t}</a>`;
 const old=[...body.children];
 const sec=(t,...kids)=>{const s=document.createElement('section'),h=document.createElement('h3');s.className='kvSec';h.textContent=t;s.append(h,...kids.filter(Boolean));body.append(s);return s};
 const note=t=>{const p=document.createElement('p');p.className='kvNote';p.innerHTML=t;return p};
 const say=(c,t,bad)=>{c.msg.textContent=t||'';c.msg.classList.toggle('bad',!!bad)};
 // Una tarjeta por servicio: nombre, para qué sirve y si ya está puesta.
 function card(icon,name,use,steps){const d=document.createElement('details');d.className='kvCard';d.innerHTML=`<summary><span class="kvIcon">${icon}</span><span class="kvName"><b>${name}</b><small>${use}</small></span><span class="kvPill"></span></summary><div class="kvBody"><p class="kvNote">${steps}</p><div class="kvFields"></div><p class="kvMsg" role="status"></p><div class="kvBtns"></div></div>`;
  return {d,pill:d.querySelector('.kvPill'),fields:d.querySelector('.kvFields'),msg:d.querySelector('.kvMsg'),btns:d.querySelector('.kvBtns')}}
 const btn=(t,fn,pri)=>{const b=document.createElement('button');b.type='button';b.textContent=t;if(pri)b.className='pri';b.onclick=fn;return b};
 const field=(label,ph,secret)=>{const l=document.createElement('label'),i=document.createElement('input');l.append(label,i);i.placeholder=ph;i.autocomplete='off';i.spellcheck=false;i.setAttribute('autocapitalize','off');if(secret)i.type='password';return {l,i}};
 const eye=i=>{const b=btn('👁 Ver',()=>{const show=i.type==='password';i.type=show?'text':'password';b.textContent=show?'🙈 Ocultar':'👁 Ver'});eyes.push(()=>{i.type='password';b.textContent='👁 Ver'});return b},eyes=[];
 const label=(id,t)=>{const l=row(id);[...l.childNodes].find(n=>n.nodeType===3).textContent=t;return l};
 // Evita pegar una clave en el lugar de otra.
 const KIND=[[/^sk-/,'OpenAI'],[/^(github_pat_|ghp_)/,'GitHub'],[/^AIza/,'Google'],[/^LLM_/,'Muse']];
 const wrong=(v,who)=>{const k=KIND.find(k=>k[0].test(v));return k&&k[1]!==who?'Esta parece una clave de '+k[1]+'. Pégala en su lugar.':''};
 const watch=(c,i,who)=>i.addEventListener('input',()=>{const w=wrong(i.value.trim(),who);say(c,w,!!w)});

 const oa=card('🟢','OpenAI','Crea imágenes y lee tus pedidos','Crea la clave en '+link('https://platform.openai.com/api-keys','platform.openai.com')+' y carga saldo en <b>Billing</b>.');
 const ge=card('🔵','Google Gemini','Crea imágenes con Nano Banana 3','Crea la clave en '+link('https://aistudio.google.com/apikey','aistudio.google.com')+' con tu cuenta de Google y conecta la facturación.');
 const mu=card('🟣','Muse (Meta)','Opcional: crea imágenes por $0.01 cada una','Entra a '+link('https://dev.meta.ai/platform','dev.meta.ai')+', abre <b>API keys</b> y toca <b>Create API key</b>. Cópiala en ese momento: solo se muestra una vez. Se paga por uso. Muse solo dibuja: para leer tu pedido y tus fotos se sigue usando tu clave de OpenAI o de Google.');
 const dr=card('📁','Google Drive','Toma las fotos de tus platillos','Crea la clave en '+link('https://console.cloud.google.com/apis/credentials','Google Cloud')+'. Es distinta de la de Gemini. Comparte la carpeta como <b>Cualquier persona con el enlace · Lector</b>.');
 const gi=card('🔄','GitHub','Sincroniza tu iPhone y tu PC','Usa un espacio <b>privado</b> y una clave solo para ese espacio.');
 const px=card('🔎','Pexels','Opcional y gratis: busca fotos para tus diseños','Crea tu cuenta y pide la clave en '+link('https://www.pexels.com/api/','pexels.com/api')+'. No cobra.');
 const fa=card('🧩','fal.ai','Opcional: separa un diseño en capas','Solo la necesitas para separar capas con Qwen. Crea la clave en '+link('https://fal.ai/dashboard/keys','fal.ai')+'.');
 const bo=card('🤖','Bot diseñador','Opcional: pídele diseños por Telegram','Tu bot vive en tu cuenta de Supabase. Aquí copias su código y le mandas tus clientes con logo, teléfonos y direcciones. Vuelve a mandarlos cuando cambies algo.');
 sec('🔑 Mis claves',note('Se guardan solo en este equipo: pon las mismas en tu iPhone y en tu PC. No viajan en el respaldo ni al sincronizar.'),oa.d,ge.d,mu.d,dr.d,gi.d,px.d,fa.d,bo.d);
 function keep(c,id,prop,who){const i=get(id);c.fields.append(label(id,'Clave de '+who));watch(c,i,who==='Google Gemini'?'Google':who);
  c.btns.append(btn('Guardar clave',()=>{const v=i.value.trim(),w=wrong(v,who==='Google Gemini'?'Google':who);if(w)return say(c,w,true);
   if(!v&&settings[prop]&&!confirm('¿Quitar la clave de '+who+' de este equipo?')){i.value=settings[prop];return}
   settings={...settings,[prop]:v};if(!v&&(prop==='gemKey'&&settings.engine==='gemini'||prop==='museKey'&&settings.engine==='muse')){settings.engine='openai';get('setEngine').value='openai'}
   store.set('settings',settings);updBadge();window.mrSaldo?.paint();paint();say(c,v?'✓ Clave guardada en este equipo.':'Clave quitada.')},true),eye(i))}
 keep(oa,'setKey','key','OpenAI');get('setTest').textContent='Probar';oa.btns.append(get('setTest'));
 keep(ge,'setGemKey','gemKey','Google Gemini');get('setGemTest').textContent='Probar (unos $0.03)';ge.btns.append(get('setGemTest'));
 keep(mu,'setMuseKey','museKey','Muse');get('setMuseTest').textContent='Probar (cuesta $0.01)';mu.btns.append(get('setMuseTest'));
 {const f=field('Clave de Pexels','Pega aquí tu clave',true);px.fields.append(f.l);watch(px,f.i,'Pexels');
  px.btns.append(btn('Conectar',async()=>{say(px,'Revisando la clave…');try{await mrStock.conecta(f.i.value);f.i.value='';say(px,'✓ Pexels quedó conectado en este equipo.')}catch(e){say(px,e.message,true)}paint()},true),eye(f.i),btn('Quitar',()=>{if(mrStock.on()&&confirm('¿Quitar la clave de Pexels de este equipo?')){mrStock.quita();say(px,'Clave quitada.');paint()}}))}
 {const c=mrBot.cfg(),u=field('Dirección del bot','https://tuproyecto.supabase.co/functions/v1/bot'),k=field('Clave del bot','La que pusiste en BOT_CLAVE',true);u.i.value=c?.u||'';k.i.value=c?.k||'';bo.fields.append(u.l,k.l);
  const go=btn('Mandar mis clientes',async()=>{go.disabled=true;say(bo,'⏳ Conectando…');try{const n=await mrBot.manda(u.i.value,k.i.value,t=>say(bo,t));say(bo,'✓ Tu bot ya conoce a '+n+(n===1?' cliente.':' clientes.'))}catch(e){say(bo,e.message,true)}finally{go.disabled=false;paint()}},true);
  bo.btns.append(go,eye(k.i),btn('📋 Copiar el código del bot',async()=>{try{/* Safari exige que la copia empiece en el mismo toque */
   const t=mrBot.codigo();if(window.ClipboardItem&&navigator.clipboard?.write)await navigator.clipboard.write([new ClipboardItem({'text/plain':t.then(x=>new Blob([x],{type:'text/plain'}))})]);else await navigator.clipboard.writeText(await t);say(bo,'✓ Código copiado. Pégalo en Supabase → Edge Functions.')}catch(e){say(bo,'No pude copiarlo: '+(e.message||e),true)}}))}
 fa.fields.append(label('setFalKey','Clave de fal.ai'));get('setFalKey').addEventListener('input',()=>{paint();say(fa,'Se guarda al escribirla.')});fa.btns.append(eye(get('setFalKey')));

 function linked(c,a,b,on,connect,open,more){c.fields.append(a.l,b.l);watch(c,b.i,c===gi?'GitHub':'Google');
  const go=btn('Guardar y conectar',async()=>{const w=wrong(b.i.value.trim(),c===gi?'GitHub':'Google');if(w)return say(c,w,true);go.disabled=true;say(c,'⏳ Conectando…');
   try{const bad=await connect(a.i.value,b.i.value);if(!bad){a.i.value=b.i.value='';}say(c,bad||'✓ Conectado.',!!bad)}catch(e){say(c,e.message||String(e),true)}finally{go.disabled=false;paint()}},true),view=btn(more,open);
  c.btns.append(go,eye(b.i),view);c.show=()=>{const y=on();for(const e of [a.l,b.l,go,c.btns.children[1]])e.hidden=y;view.textContent=y?more:'Ver los pasos'};c.on=on;c.pending=()=>!on()&&!!b.i.value.trim()}
 linked(dr,field('Enlace de la carpeta','https://drive.google.com/drive/folders/…'),field('Clave de Google Drive','AIza…',true),()=>mrDrive.on(),(u,k)=>mrDrive.connect(u,k),()=>mrDrive.open(),'Ver fotos o desconectar');
 linked(gi,field('Nombre de tu espacio privado','mr-datos'),field('Clave de GitHub','github_pat_…',true),()=>mrSync.on(),(r,k)=>mrSync.connect(r,k),()=>mrSync.open(),'Sincronizar o desconectar');

 const pill=(c,on,yes='✓ Lista',no='Falta')=>{c.pill.textContent=on?yes:no;c.pill.classList.toggle('ok',!!on)};
 function paint(){pill(oa,settings.key);pill(ge,settings.gemKey);pill(mu,settings.museKey,'✓ Lista','Opcional');pill(dr,mrDrive.on(),'✓ Conectada','Sin conectar');pill(gi,mrSync.on(),'✓ Conectada','Sin conectar');pill(px,mrStock.on(),'✓ Conectada','Opcional');pill(fa,get('setFalKey').value.trim(),'✓ Lista','Opcional');pill(bo,mrBot.cfg(),'✓ Conectado','Opcional');dr.show();gi.show()}
 label('setEngine','¿Qué IA hace las imágenes?');get('setEngine').options[0].text='OpenAI · GPT Image 2.6 Sunburst';get('setEngine').options[1].text='Google · Nano Banana 3';get('setEngine').options[2].text='Meta · Muse Image 2';
 sec('✨ Imágenes con IA',row('setEngine'),note('La calidad empieza en <b>Media</b>. Puedes subirla en cada pedido.'),row('setGemFallback'),row('setAutoPhoto'));
 const reset=row('spendReset'),rg=get('setBudget').closest('.grid2');
 sec('💲 Gasto',get('spendBox'),rg,note('Es un cálculo por imagen. El cobro exacto está en tu cuenta de OpenAI y en la de Google o Meta.'));
 const off=get('offlineState').closest('fieldset');sec('📴 Usar sin internet',...[...off.children].filter(e=>e.tagName!=='LEGEND'));
 // Modelo y calidad ya son fijos: se conservan ocultos porque la app los lee.
 const box=document.createElement('div');box.hidden=true;box.append(...['setModel','setQuality','setGemModel'].map(row));body.append(box);
 const gem=get('gemBox');
 for(const e of old)if(!e.querySelector('input,select,button')||e===off||e.id==='gemBox'||e.classList.contains('grid2')&&e!==rg)if(e.parentElement===body)e.remove();
 if(gem){gem.replaceChildren();box.append(gem)}/* index.html todavía lo busca al cambiar de IA */
 get('setSave').textContent='Guardar ajustes';
 get('setSave').addEventListener('click',e=>{const c=[dr,gi].find(c=>c.pending()),k=[[oa,'setKey','OpenAI'],[ge,'setGemKey','Google'],[mu,'setMuseKey','Muse']].find(([,id,w])=>wrong(get(id).value.trim(),w));
  if(k){e.stopImmediatePropagation();k[0].d.open=true;say(k[0],wrong(get(k[1]).value.trim(),k[2]),true);k[0].d.scrollIntoView({block:'nearest'})}
  else if(c){e.stopImmediatePropagation();c.d.open=true;say(c,'Falta tocar “Guardar y conectar”.',true);c.d.scrollIntoView({block:'nearest'})}},true);
 new MutationObserver(()=>{if(!dlg.open)return;eyes.forEach(f=>f());for(const c of [oa,ge,mu,dr,gi,px,fa,bo]){say(c,'');c.d.open=false}paint();if(!settings.key&&!settings.gemKey&&!settings.museKey)oa.d.open=true;body.scrollTop=0}).observe(dlg,{attributes:true,attributeFilter:['open']});
 for(const id of ['dlgDrive','dlgSync'])get(id).addEventListener('close',paint);document.addEventListener('mr-drive',paint);
 window.mrClaves={open:()=>openSettings(),paint};
})();
