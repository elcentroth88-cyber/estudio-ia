// Mini chat de ideas: se le piden frases, títulos o ideas a la IA, contesta en lista numerada con emojis y las que gusten pasan a diseño.
(()=>{
 const get=id=>document.getElementById(id),el=(t,c,s)=>{const e=document.createElement(t);if(c)e.className=c;if(s!=null)e.textContent=s;return e};
 const gen=get('dlgGen'),host=get('pdDiarias');if(!gen||!host)return;
 const btn=(t,c,f)=>{const b=el('button',c,t);b.type='button';b.onclick=f;return b};
 const dlg=el('dialog');dlg.id='dlgChatIdeas';
 dlg.innerHTML=`<div class="dh"><h2>💬 Chat de ideas</h2><div><button type="button" id="ciNew">Empezar de nuevo</button> <button type="button" data-x aria-label="Cerrar">✕</button></div></div>
  <div class="db"><div id="ciList" aria-live="polite"></div></div>
  <div id="ciFoot"><div id="ciSel" hidden><button type="button" id="ciCopy"></button><button type="button" id="ciProm"></button><button type="button" class="pri" id="ciGo"></button></div>
  <div id="ciTips"></div>
  <form id="ciForm"><textarea id="ciIn" rows="1" maxlength="2000" enterkeyhint="send" aria-label="Pide ideas a la IA" placeholder="Pide frases, títulos o ideas…"></textarea><button class="pri" id="ciSend" aria-label="Enviar">➤</button></form></div>`;
 document.body.append(dlg);dlg.querySelector('[data-x]').onclick=()=>dlg.close();

 const MAX=mrCuantas.MAX,KEEP=24;/* mensajes que se recuerdan en este equipo */
 let msgs=store.get('chatIdeas',[])||[],running=false,turno=0,pensando='';const picked=new Map();/* idea → cliente de su respuesta */
 if(!Array.isArray(msgs))msgs=[];
 const save=()=>{msgs=msgs.slice(-KEEP);store.set('chatIdeas',msgs)};
 const clean=(v,m)=>String(v??'').replace(/\s+/g,' ').trim().slice(0,m),line=x=>(x.e?x.e+' ':'')+x.t;
 const quick=()=>gen.classList.contains('mrQuick'),lista=m=>[m.intro,...m.ideas.map((x,i)=>(i+1)+'. '+line(x)),m.end,...(m.proms||[]).map(x=>'Prompt'+(x.h?' de «'+x.h+'»':'')+': '+x.p)].filter(Boolean).join('\n');

 const SYS='Eres un redactor creativo mexicano que platica con una persona que hace diseños para redes sociales. Te pide frases, títulos, promociones, textos o ideas de cualquier tema (negocios, felicitaciones, noticias, eventos, avisos) y tú contestas con una lista lista para usarse, con el tono que pide el tema. Escribes en español de México con ortografía, acentos y signos ¡! ¿? correctos. Las ideas de una lista son distintas entre sí: no repitas el mismo arranque ni el nombre del negocio en todas. Evita frases gastadas, groserías, marcas ajenas y letras de canciones. NUNCA inventes precios, descuentos, promociones, fechas, horarios, teléfonos, servicios ni premios: úsalos solo si la persona los da. Responde solo JSON.';
 // Carpetas con fotos del cliente, para que cada frase llegue al diseño con una foto que le quede.
 function carpetas(id){if(!id)return [];let l=[];try{l=[...bancoPlatillos.list()]}catch(e){}if(window.mrDrive&&mrDrive.on())l=l.concat(mrDrive.list());return [...new Set(l.filter(i=>i.brandId===id&&i.name).map(i=>i.name))].slice(0,40)}
 function clienteDe(text){const said=mrClienteDe(text);if(said)return said.id;const last=msgs.filter(m=>m.ideas).pop();
  const id=last?last.client:(get(quick()?'pdClient':'genClient').value||'');return brandById(id)?id:''}
 async function ask(text,past,client){
  const b=brandById(client),fs=carpetas(client),known=b?String(b.phrases||'').split('\n').map(x=>x.trim()).filter(Boolean):[];
  const q='Hoy es '+new Date().toLocaleDateString('es-MX',{weekday:'long',day:'numeric',month:'long',year:'numeric'})+'.\n'
   +(b?'Cliente en uso: '+b.name+(b.extra?' · '+String(b.extra).slice(0,300):'')+'. Si el pedido es claramente para alguien más, no lo menciones.\n':'')
   +(known.length?'Frases que ya usa, como guía de tono: '+known.slice(0,12).join(' / ')+'\n':'')
   +(fs.length?'Carpetas con fotos del cliente: '+fs.map((n,i)=>(i+1)+'. '+n).join(' | ')+'\n':'')
   +(past.length?'Conversación hasta ahora:\n'+past.map(m=>m.me?'Persona: '+m.me:'Tú: '+lista(m)).join('\n').slice(-6000)+'\n':'')
   +'Pedido nuevo de la persona: '+JSON.stringify(text)+'\n'
   +'Da exactamente la cantidad que pida, hasta 40; si no dice cuántas, da 10. Si pide más, no repitas las anteriores. Si pide cambiar alguna o todas, devuelve la lista ya corregida. Si solo pregunta algo o saluda, contesta en "intro" y deja "ideas" vacía.\n'
   +'JSON: {"intro":"vacío, o una frase breve solo si hace falta aclarar algo","ideas":[{"emoji":"un emoji que quede con la idea","texto":"la frase o idea completa, de un renglón, sin número, sin emoji y sin comillas; hasta 14 palabras si no pide otra medida","titulo":"solo si el texto es una explicación y no una frase para publicar: el título corto que llevaría el diseño","carpeta":'+(fs.length?'número de la carpeta que mejor queda, o 0':'0')+',"escena":"qué se vería en el diseño, máximo 15 palabras, sin textos ni precios"}],"cierre":"una despedida o remate corto con uno o dos emojis, relacionado con el pedido, o vacío"}';
  const raw=await aiText(SYS,q);let j;try{j=parseJsonLoose(raw,'{','}')}catch(e){throw Error('La respuesta de la IA llegó incompleta. Intenta otra vez.')}
  const m={ideas:(Array.isArray(j.ideas)?j.ideas:[]).map(x=>typeof x==='string'?{texto:x}:x||{}).map(x=>({e:clean(x.emoji,12),t:clean(x.texto,300).replace(/^\d+[.)]\s+/,'').replace(/^["“”]+|["“”]+$/g,''),h:clean(x.titulo,80),d:fs[Number(x.carpeta)-1]||'',s:clean(x.escena,200)})).filter(x=>x.t).slice(0,40),intro:clean(j.intro,900),end:clean(j.cierre,200),client};
  if(!m.ideas.length&&!m.intro)throw Error('La IA no devolvió ideas. Intenta otra vez.');return m}

 // Una idea se vuelve prompt: la descripción completa que necesita una IA de imágenes, con los textos exactos aparte.
 const PSYS='Eres director de arte en México. Conviertes ideas en prompts para que una IA de imágenes haga un diseño para redes sociales terminado, de calidad profesional y del tema que sea, sin volverlo publicidad si no lo es. Cada prompt se entiende solo, sin leer la conversación, y va en español, en un párrafo de 80 a 140 palabras: qué pieza es y para quién, protagonista, escena y ambiente, composición y jerarquía (qué va arriba, al centro y abajo), encuadre, luz, paleta de colores, estilo de las letras, elementos decorativos y acabado. Escribe entre comillas, tal cual, los textos que van en la imagen, y pide que no aparezca ningún otro. NUNCA inventes precios, descuentos, promociones, fechas, teléfonos, direcciones, servicios ni premios: úsalos solo si la persona los dio. Si es para un negocio, pide respetar su logotipo y sus fotos reales si se adjuntan. No menciones marcas ajenas, artistas ni programas. Responde solo JSON.';
 const largo=(v,m)=>String(v??'').replace(/[ \t]+/g,' ').trim().slice(0,m),sinNum=v=>clean(v,140).replace(/^["“”]+|["“”]+$/g,'');
 async function aPrompt(text,ideas,past,client){
  const b=brandById(client);
  const q=(b?'Cliente en uso: '+b.name+(b.extra?' · '+String(b.extra).slice(0,300):'')+(b.colors?.length?' · colores de su marca: '+[].concat(b.colors).slice(0,5).join(', '):'')+'. Si la idea es claramente para alguien más, no lo menciones.\n':'')
   +(ideas.length?'Convierte en prompt cada una de estas '+ideas.length+' ideas, una por prompt y en este orden:\n'+ideas.map((x,i)=>(i+1)+'. Texto principal: '+JSON.stringify(x.h||x.t)+(x.h?' · Idea: '+x.t:'')+(x.s?' · Escena sugerida: '+x.s:'')).join('\n')+'\nEl texto principal va exacto.\n'
    :(past.length?'Conversación hasta ahora:\n'+past.map(m=>m.me?'Persona: '+m.me:'Tú: '+lista(m)).join('\n').slice(-6000)+'\n':'')+'Pedido nuevo de la persona: '+JSON.stringify(text)+'\nHaz un prompt por cada idea que pida convertir, hasta '+MAX+'. Si dice un número, es el de la última lista. Si trae su propia idea, usa esa. Si pide cambiar un prompt anterior, devuélvelo ya corregido. Si no se sabe cuál idea quiere, pregúntalo en "intro" y deja "prompts" vacía.\n')
   +'JSON: {"intro":"vacío, o una pregunta breve si hace falta","prompts":[{"titulo":"texto principal que va en la imagen, o vacío si va sin letras","textos":["otros textos exactos que van en la imagen, solo si la persona los dio"],"prompt":"el prompt completo"}]}';
  let j;const raw=await aiText(PSYS,q);try{j=parseJsonLoose(raw,'{','}')}catch(e){throw Error('La respuesta de la IA llegó incompleta. Intenta otra vez.')}
  const proms=(Array.isArray(j.prompts)?j.prompts:[]).slice(0,ideas.length||MAX).map((x,i)=>({h:ideas[i]?ideas[i].h||ideas[i].t:sinNum(x?.titulo),l:[].concat(x?.textos??[]).map(sinNum).filter(Boolean).slice(0,6),p:largo(x?.prompt,1500)})).filter(x=>x.p);
  if(!proms.length&&(ideas.length||!clean(j.intro,900)))throw Error('La IA no devolvió el prompt. Intenta otra vez.');
  return {ideas:[],intro:clean(j.intro,900),end:'',proms,client}}
 /* "corrige este texto: …" sí va con la IA */const pideAlgo=t=>pidePrompt(t)||/^\s*[¿¡]?(?:p[aá]sa|da(?:me)?\b|haz|hac|escrib|mejora|corrig|corrij|resum|acort|cambi|conviert|convert|traduc|revis|orden|reescrib|quiero|necesito|puedes|podr[ií]as|ideas|frases|t[ií]tulos)/i.test(t);
 const pidePrompt=t=>/\bprom(?:p?t|p)s?\b/i.test(t);

 async function send(text,elegidas){
  text=text.trim();if(running||!text)return;
  if(!elegidas&&mrTextoListo.es(text)&&!pideAlgo(text)){/* pegó un texto terminado: no hace falta la IA */const l=mrTextoListo.renglones(text);msgs.push({me:text},{ideas:[],listo:{h:l[0],l:l.slice(1),p:mrTextoListo.ambiente},client:clienteDe(text)});get('ciIn').value='';grow();picked.clear();save();paint(true);return}
  if(needKey())return;const t=++turno,past=msgs.slice(-8),client=elegidas?picked.get(elegidas[0])||'':clienteDe(text),marcadas=new Map(picked);
  running=true;msgs.push({me:text});if(!elegidas){get('ciIn').value='';grow()}pensando=elegidas||pidePrompt(text)?'📝 Escribiendo el prompt…':'✨ Pensando ideas…';picked.clear();paint(true);
  try{const m=elegidas||pidePrompt(text)?await aPrompt(text,elegidas||[],past,client):await ask(text,past,client);if(t!==turno)return;msgs.push(m);save();running=false;paint();
   const all=get('ciList').querySelectorAll('.ciMe');all[all.length-1]?.scrollIntoView({block:'start',behavior:'smooth'})}
  catch(e){if(t!==turno)return;msgs.pop();running=false;if(elegidas)marcadas.forEach((c,x)=>picked.set(x,c));paint(true);get('ciList').append(el('p','ciBad','⚠ '+(e&&e.aborted?'Operación cancelada':aiErrorMsg(e))));bottom();if(!elegidas&&!get('ciIn').value){get('ciIn').value=text;grow()}}
 }

 const bottom=()=>{const d=dlg.querySelector('.db');d.scrollTop=d.scrollHeight};
 const grow=()=>{const t=get('ciIn');t.style.height='auto';if(t.scrollHeight)t.style.height=Math.min(140,t.scrollHeight+2)+'px'};
 function toggle(x,m,b){if(picked.has(x))picked.delete(x);else{if(picked.size>=MAX)return toast('Se hacen hasta '+MAX+' diseños a la vez.');if([...picked.values()].some(c=>c!==m.client))picked.clear();picked.set(x,m.client)}marks();foot()}
 let rows=[],altos=[];const marks=()=>rows.forEach(([x,b])=>b.setAttribute('aria-pressed',String(picked.has(x))));
 function answer(m){const c=el('div','ciAi');if(m.intro)c.append(el('p','',m.intro));
  if(m.ideas.length){const ol=el('ol');for(const x of m.ideas){const li=el('li'),b=btn('','',()=>toggle(x,m,b));if(x.e)b.append(el('span','ciE',x.e));b.append(el('span','',x.t));rows.push([x,b]);li.append(b);ol.append(li)}c.append(ol)}
  if(m.listo){const d=el('section','ciProm'),fila=el('div','ciPromB');fila.append(btn('✨ Hacer diseño con este texto','pri',()=>usar(m.listo,m).catch(alertErr)));d.append(el('b','','📋 Tu texto ya está listo'),el('p','ciPromT','Lo pongo tal cual en el diseño: '+(1+m.listo.l.length)+' renglones, con «'+m.listo.h+'» como título. Si prefieres que lo cambie, escríbeme cómo.'),fila);c.append(d)}
  for(const x of m.proms||[]){const d=el('section','ciProm'),t=el('textarea'),fila=el('div','ciPromB');t.value=x.p;t.maxLength=1500;t.setAttribute('aria-label','Prompt'+(x.h?' de '+x.h:''));
   const alto=()=>{t.style.height='auto';if(t.scrollHeight)t.style.height=t.scrollHeight+2+'px'};t.oninput=()=>{x.p=t.value;alto()};t.onchange=save;altos.push(alto);
   fila.append(btn('📋 Copiar prompt','',async()=>toast(await copyText(x.p.trim())?'Prompt copiado.':'No se pudo copiar.')),btn('✨ Usar en mi diseño','pri',()=>usar(x,m).catch(alertErr)));
   d.append(el('b','','📝 Prompt para diseño'));if(x.h)d.append(el('p','ciPromT','Texto: '+[x.h,...x.l].join(' · ')));d.append(t,fila);c.append(d)}
  if(m.end)c.append(el('p','ciEnd',m.end));
  if(m.ideas.length)c.append(btn('📋 Copiar todo','ciAll',async()=>toast(await copyText(lista(m))?'Lista copiada.':'No se pudo copiar.')));
  return c}
 function tips(){const last=msgs[msgs.length-1],b=brandById(clienteDe('')),para=b?' para '+b.name:'';
  const l=running?[]:last&&last.proms&&last.proms.length?['Haz el prompt más elegante','Haz el prompt más llamativo','Haz el prompt más sencillo']:last&&last.ideas&&last.ideas.length?['Dame 10 más','Más cortas','Más divertidas','Más elegantes']:msgs.length?[]:['Pásame 10 frases de fin de año'+para,'Dame 10 títulos virales'+para,'Dame 10 ideas de publicaciones'+para];
  get('ciTips').classList.toggle('ciFirst',!msgs.length);get('ciTips').replaceChildren(...l.map(t=>btn(t,'',()=>send(t))))}
 function foot(){const n=picked.size;get('ciSel').hidden=!n;get('ciTips').hidden=!!n;get('ciProm').textContent=n===1?'📝 Convertir en prompt':'📝 Convertir en '+n+' prompts';get('ciProm').disabled=get('ciGo').disabled=running;get('ciCopy').textContent='📋 Copiar '+n;get('ciGo').textContent='✨ Hacer '+n+(n===1?' diseño':' diseños');get('ciSend').disabled=running;get('ciNew').hidden=!msgs.length}
 function paint(down){rows=[];altos=[];const wrap=get('ciList');
  wrap.replaceChildren(...(msgs.length?msgs.map(m=>m.me?el('div','ciMe',m.me):answer(m)):[el('p','ciHi','Pídeme frases, títulos o ideas como en un chat. Te las doy en lista y tocas las que te gusten para copiarlas, convertirlas en prompt o hacerlas diseño. También puedes escribir tu propia idea y pedirme su prompt.')]));
  if(running)wrap.append(el('p','ciWait',pensando));marks();tips();foot();altos.forEach(f=>f());if(down)bottom()}

 get('ciForm').onsubmit=e=>{e.preventDefault();send(get('ciIn').value)};get('ciIn').oninput=grow;
 get('ciIn').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send(get('ciIn').value)}};
 get('ciNew').onclick=()=>{if(!confirm('Se borra esta conversación. ¿Seguimos?'))return;turno++;running=false;msgs=[];picked.clear();save();paint();get('ciIn').focus()};
 // En el orden de la lista, aunque se hayan tocado en otro.
 const chosen=()=>rows.map(r=>r[0]).filter(x=>picked.has(x));
 get('ciCopy').onclick=async()=>toast(await copyText(chosen().map(line).join('\n'))?'Copiado.':'No se pudo copiar.');
 get('ciProm').onclick=()=>{const l=chosen();if(l.length)send(l.length===1?'Convierte en prompt: '+l[0].t:'Convierte en prompt estas '+l.length+' ideas',l)};
 // El prompt pasa al formulario con sus textos a la vista; no se crea ninguna imagen todavía.
 async function usar(x,m){const prompt=x.p.trim(),textos=[x.h,...x.l].filter(Boolean);if(!prompt)return toast('El prompt está vacío.');
  if(gen.open&&!quick()){const put=(id,v)=>{const e=get(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))};
   put('genPrompt',prompt);if(textos.length){const has=get('genTexts').value.split('\n').map(t=>t.trim()).filter(Boolean);put('genTexts',[...new Set([...textos,...has])].join('\n'));if(get('gm1').checked)get('gm2').click();if(get('genVar').value==='phrases'){get('genVar').value='free';get('genVar').onchange()}}
   dlg.close();return get('genPrompt').scrollIntoView({block:'center'})}
  dlg.close();if(gen.open)gen.close();if(!await mrUsarPrompt({client:m.client,prompt,textos}))dlg.showModal()}
 get('ciGo').onclick=async()=>{const l=chosen(),title=x=>x.h||x.t;if(!l.length||running)return;
  try{
   if(gen.open&&!quick()){/* opciones avanzadas: una frase por diseño, sin tocar lo demás */
    const ta=get('genPhrLines'),has=get('genVar').value==='phrases'?ta.value.split('\n').map(x=>x.trim()).filter(Boolean):[],all=[...new Set([...has,...l.map(title)])];
    if(all.length>MAX)toast('Se usan hasta '+MAX+' frases.');get('genVar').value='phrases';get('genVar').onchange();ta.value=all.slice(0,MAX).join('\n');ta.dispatchEvent(new Event('input',{bubbles:true}));
    dlg.close();get('genPhrBox').scrollIntoView({block:'center'})}
   else{const client=picked.get(l[0])||'';dlg.close();if(gen.open)gen.close();if(!await mrPlanear({client,conFotos:true,ideas:l.map(x=>({title:title(x),sub:'',scene:x.s,dish:x.d}))}))return dlg.showModal()}
   picked.clear();marks();foot()}
  catch(e){alertErr(e)}};

 async function open(){await loadBrands();if(!dlg.open)dlg.showModal();paint();bottom();if(!matchMedia('(pointer:coarse)').matches)get('ciIn').focus()}
 const entrada=id=>{const b=btn('💬 Chat de ideas','ciOpen',e=>{e.preventDefault();open().catch(alertErr)});b.id=id;return b};
 host.before(entrada('pdChat'));get('genPrompt')?.closest('label').after(entrada('gnChat'));window.mrChatIdeas={open};
})();
