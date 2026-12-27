// Bot diseñador de Telegram: aquí solo se copia su código y se le mandan los clientes. El bot vive en el Supabase de la persona (bot/bot-telegram.js).
(()=>{
 const CFG='mr_bot';/* sin prefijo eia_: no entra en respaldos ni en la sincronización */
 const cfg=()=>{try{return JSON.parse(localStorage.getItem(CFG)||'null')}catch(e){return null}};
 const URL_OK=/^https:\/\/[a-z0-9]{12,40}\.supabase\.co\/functions\/v1\/[\w-]+$/;
 async function post(c,body){let r;
  try{r=await fetch(c.u,{method:'POST',headers:{'Content-Type':'application/json','x-mr-clave':c.k},body:JSON.stringify(body),signal:AbortSignal.timeout(60000)})}
  catch(e){throw Error(navigator.onLine?'No pude conectar con tu bot. Revisa la dirección y que “Verify JWT” esté apagado en Supabase.':'Necesitas internet para mandar tus clientes.')}
  const j=await r.json().catch(()=>null);if(r.ok&&j?.ok)return j;
  throw Error(j?.error||(r.status===401?'Supabase no dejó pasar. Apaga “Verify JWT” en tu función.':r.status===404?'No encontré el bot en esa dirección.':'El bot respondió con un error ('+r.status+').'))}
 // El logo viaja en PNG y chico: conserva la transparencia y no llena el espacio gratis.
 async function logo(src){const im=await loadImg(src),w=im.naturalWidth||im.width,h=im.naturalHeight||im.height,k=Math.min(1,800/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c.toDataURL('image/png').split(',')[1]}
 const datos=(x,h)=>({nombre:x.name,telefono:x.phone,direccion:x.address,horario:h});
 async function manda(u,k,say=()=>{}){
  const c={u:String(u||'').trim().replace(/\/+$/,''),k:String(k||'').trim()};
  if(!URL_OK.test(c.u))throw Error('La dirección debe ser como https://tuproyecto.supabase.co/functions/v1/bot');
  if(c.k.length<10)throw Error('Escribe la clave del bot, la misma que pusiste en BOT_CLAVE.');
  await loadBrands();const list=brands.filter(b=>String(b.name||'').trim()),out=[];if(!list.length)throw Error('Todavía no tienes clientes guardados.');
  for(const [i,b] of list.entries()){say('⏳ Mandando '+(i+1)+' de '+list.length+'…');const id=String(b.id).replace(/[^\w-]/g,'').slice(0,50);let con=false;
   if(b.logo){let d=null;try{d=await logo(b.logo)}catch(e){}if(d){await post(c,{logo:{id,datos:d}});con=true}}
   const h=brHours(b);out.push({id,...datos(b,h),colores:b.colors||[],logo:con,sucursales:brBranches(b).map(x=>datos(x,h))})}
  const r=await post(c,{clientes:out});localStorage.setItem(CFG,JSON.stringify(c));return r.clientes}
 async function codigo(){const r=await fetch('bot/bot-telegram.js',{cache:'no-store'});if(!r.ok)throw Error('No pude leer el código. Revisa tu internet.');return r.text()}
 window.mrBot={cfg,manda,codigo,quita:()=>localStorage.removeItem(CFG)};
})();
